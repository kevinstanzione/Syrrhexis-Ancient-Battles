// Online play. Two browsers (up to four in a 2v2 game) share one game: every action is an event in
// the game log, so playing online means sending events between the players.
//
// The host's browser is the authority: it applies every event (its own and the guests') and sends
// each one to every guest, so the copies can't drift apart. A guest checks an action against the
// rules locally first (so refusals are instant), then asks the host to apply it. Undo, redo, a new
// game or a loaded game on the host send the whole game to the guests again.
//
// 1v1: the host sits on one side and the guest on the other. 2v2: four seats (a side and a teammate,
// "p1a"); a browser holds one seat, or both seats of one team when teammates share a device.
//
// The connection is a "transport" with the shape of PeerJS (the browsers find each other through the
// free PeerJS service, then talk directly). netlocal.js is a second one, for tests on one computer.
window.SYR_NET = (function () {
  function create(opts) {
  opts = opts || {};
  const SU = SYR_SETUP;
  const PEERJS_URL = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  const PREFIX = "syrrhexis-table-";
  let ctx = null;                 // { store, toast, render }
  let role = null;                // "host" | "guest" | null
  let seat = null;                // "p1" | "p2": the side sitting at this browser
  let mates = null;               // 2v2: the teammates at this browser, ["a"], ["b"] or both
  let code = null;                // the code the guest types to join
  let status = "offline";         // offline | loading | waiting | connecting | connected | disconnected
  let peer = null, conn = null;   // conn: a guest's connection to the host
  let links = [];                 // host: the guests, { id, c, key, side, mates } (side null: no seat yet)
  let seatMap = {};               // guest, 2v2: who holds each seat, as the host last said
  let key = null;                 // names this browser to the host, so a dropped player gets their seat back
  const owners = {};              // host, 2v2: the key of the browser that chose each seat
  const orig = {};                // the store's own methods, kept while online

  const other = p => (p === "p1" ? "p2" : "p1");
  const teams = () => !!(ctx && ctx.store.state.teams);
  const live = () => (role === "host" ? links.some(l => l.side && l.c.open) : !!(conn && conn.open));
  const later = opts.later || ((f, ms) => setTimeout(f, ms));
  const rid = () => Math.random().toString(36).slice(2, 12);
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- Transport: PeerJS ----------
  const PeerClass = () => opts.Peer || window.Peer;
  function withPeer(go) {
    if (PeerClass()) { go(); return; }
    const s = document.createElement("script"), mine = code, was = role;
    s.src = /[?&]net=local\b/.test(location.search) ? "js/netlocal.js" : PEERJS_URL;
    s.onload = () => { if (role === was && code === mine) go(); };
    s.onerror = () => fail(new Error("Couldn't load PeerJS: check your internet connection"));
    document.head.appendChild(s);
  }
  const newCode = () => Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

  // The last online game, so a reload or a dropped connection can carry on with the same code.
  const MEMO = "syrrhexis-table-online";
  // Kept per window first, so two windows of one browser don't take each other's seat.
  const stores = () => (opts.storage ? [opts.storage] : [window.sessionStorage, window.localStorage]);
  const remember = () => { const v = JSON.stringify(teams() ? { role, code, seat, mates, key } : { role, code, seat }); try { stores().forEach(x => x.setItem(MEMO, v)); } catch (_) { /* no storage */ } };
  const memo = () => { try { for (const x of stores()) { const v = x.getItem(MEMO); if (v) return JSON.parse(v); } } catch (_) { /* no storage */ } return null; };
  const forget = () => { try { stores().forEach(x => x.removeItem(MEMO)); } catch (_) { /* no storage */ } };
  let retryTimer = null, retries = 0;

  // Host: a guest's connection.
  function wireLink(l) {
    l.c.on("data", m => { try { fromGuest(l, m); } catch (e) { ctx.store.recordError(e, { where: "net.receive", msg: m && m.t }); } });
    l.c.on("close", () => {
      if (!links.includes(l)) return;
      links = links.filter(x => x !== l);
      if (!l.side) return;
      // Keep hosting with the same code: the player can come straight back.
      status = live() ? "connected" : "waiting"; clearWaits();
      const who = l.mates ? label(l.side, l.mates) : name(l.side);
      ctx.toast(`${who} dropped out. They can rejoin with code ${code}; your game is kept.`, true);
      if (l.mates) { seatsChanged(); broadcast({ t: "note", message: `${who} dropped out: they can rejoin with code ${code}`, bad: true }); }
      changed();
    });
    l.c.on("error", e => ctx.toast(`Connection problem: ${e.message || e}`, true));
  }
  // Guest: the connection to the host.
  function wire(c) {
    c.on("data", m => { if (conn !== c) return; try { fromHost(m); } catch (e) { ctx.store.recordError(e, { where: "net.receive", msg: m && m.t }); } });
    c.on("close", () => {
      if (conn !== c) return;
      conn = null;
      if (role === "guest") {
        status = "reconnecting"; retries = 0; scheduleRejoin();
        ctx.toast("Lost the host: trying to reconnect…", true);
      }
      changed();
    });
    c.on("error", e => ctx.toast(`Connection problem: ${e.message || e}`, true));
  }
  // Guest: try the same code again every few seconds for about half a minute.
  function scheduleRejoin() {
    clearTimeout(retryTimer);
    if (role !== "guest" || live()) return;
    if (retries++ >= 10) { status = "disconnected"; ctx.toast(`Couldn't reach the host. Rejoin with code ${code} when they are back.`, true); changed(); return; }
    retryTimer = later(() => {
      if (role !== "guest" || live() || !peer) return;
      if (peer.disconnected) { try { peer.reconnect(); } catch (_) { /* tried */ } }
      connectToHost();
      retryTimer = later(() => { if (!live()) scheduleRejoin(); }, 2500);
    }, 3000);
  }
  function connectToHost() {
    const c = peer.connect(PREFIX + code, { reliable: true });
    conn = c; wire(c);
    c.on("open", () => { if (conn !== c) { c.close(); return; } clearTimeout(retryTimer); status = "connected"; wrapGuest(); send({ t: "hello", v: 2, key, want: mates ? { side: seat, mates } : null }); if (!mates) remember(); changed(); });
  }
  const send = m => { if (conn && conn.open) conn.send(m); };                       // guest to host
  const tell = (l, m) => { if (l.c && l.c.open) l.c.send(m); };                     // host to one guest
  const broadcast = m => links.forEach(l => { if (l.side) tell(l, m); });           // host to every seated guest

  // ---------- Hosting and joining ----------
  // reuse: host again with the same code (after a reload), so the other player rejoins as before.
  // hostMates (2v2): the teammates at this browser.
  function host(mySeat, reuse, hostMates) {
    const again = reuse && memo();
    // Hosting again needs the same kind of game. An empty 2v2 game isn't kept over a reload: start one.
    if (again && !!cleanMates(again.mates) !== teams()) {
      if (ctx.store.events.length || teams()) { ctx.toast(`That was a ${teams() ? "1v1" : "2v2"} game: load its save first, then host again`, true); return; }
      ctx.store.newGame({ teams: true });
    }
    leave(true);
    role = "host"; seat = mySeat === "p2" ? "p2" : "p1"; status = "loading";
    mates = teams() ? cleanMates(hostMates) || ["a"] : null; key = (again && again.key) || rid();
    changed();
    withPeer(() => tryOpen(0));
    function tryOpen(attempts) {
      if (role !== "host") return;
      code = reuse && attempts < 6 ? reuse : newCode();
      const pr = peer = new (PeerClass())(PREFIX + code);
      pr.on("open", () => { if (peer !== pr) return; if (teams()) { (mates || []).forEach(m => { owners[seat + m] = key; }); wrapHost(); seatsChanged(); } status = live() ? "connected" : "waiting"; remember(); changed(); });
      pr.on("disconnected", () => { if (role === "host" && peer === pr && !pr.destroyed) { try { pr.reconnect(); } catch (_) { /* tried */ } } });
      pr.on("connection", c => {
        if (!teams() && live()) { c.on("open", () => { c.send({ t: "busy" }); setTimeout(() => c.close(), 500); }); return; }
        const l = { id: rid(), c, key: null, side: null, mates: null };
        links.push(l); wireLink(l);
        // 1v1: the only other seat. 2v2: the guest says hello, then chooses a seat.
        if (!teams()) c.on("open", () => { l.side = other(seat); status = "connected"; wrapHost(); sendSync(); ctx.toast(`Connected: the other player is ${name(other(seat))}`); changed(); });
      });
      pr.on("error", e => {
        if (peer !== pr) return;
        // The old code can stay taken for a little while after a reload: wait and try it again.
        if (e.type === "unavailable-id" && attempts < 8) { pr.destroy(); later(() => tryOpen(attempts + 1), reuse ? 3000 : 0); return; }
        if (e.type === "network" || e.type === "server-error" || e.type === "socket-error") { ctx.toast("Connection to the PeerJS service lost: reconnecting…", true); return; }
        fail(e);
      });
    }
  }
  // again: come back to the seat this browser had (the "Rejoin" button).
  function join(theirCode, again) {
    const last = again && memo();
    leave(true);
    const c0 = String(theirCode || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(c0)) { ctx.toast("Enter the 5-character code the host gave you", true); return; }
    role = "guest"; code = c0; status = "loading"; key = (last && last.key) || rid();
    if (last && last.mates) { seat = last.seat; mates = last.mates; }
    changed();
    withPeer(() => {
      const pr = peer = new (PeerClass())();
      pr.on("open", () => { if (peer !== pr) return; status = "connecting"; changed(); connectToHost(); });
      pr.on("disconnected", () => { if (role === "guest" && peer === pr && !pr.destroyed) { try { pr.reconnect(); } catch (_) { /* tried */ } } });
      pr.on("error", e => {
        if (peer !== pr || status === "reconnecting") return;   // the retries carry on
        fail(e.type === "peer-unavailable" ? new Error(`No game is being hosted with code ${code}`) : e);
      });
    });
  }
  function leave(quiet) {
    clearTimeout(retryTimer);
    if (!quiet) forget();   // leaving on purpose: no "rejoin" offer next time
    unwrap();
    const old = links.map(l => l.c).concat(conn || []); links = []; conn = null;
    old.forEach(c => { try { c.close(); } catch (_) { /* already closed */ } });
    try { if (peer) peer.destroy(); } catch (_) { /* already gone */ }
    peer = null; role = null; seat = null; mates = null; seatMap = {}; code = null; key = null; status = "offline";
    Object.keys(owners).forEach(k => delete owners[k]);
    if (!quiet) changed();
  }
  function fail(e) {
    ctx.toast(`Online: ${e.message || e.type || e}`, true);
    leave(true); changed();
  }

  // ---------- Seats (2v2) ----------
  const cleanMates = v => { const m = ["a", "b"].filter(x => (v || []).includes(x)); return m.length ? m : null; };
  const SEATS = ["p1a", "p1b", "p2a", "p2b"];
  const holderOf = (p, m) => (role === "host" ? (seat === p && mates && mates.includes(m) ? me() : links.find(l => l.side === p && l.mates && l.mates.includes(m) && l.c.open)) : null);
  const held = (p, m) => (role === "host" ? !!holderOf(p, m) : !!seatMap[p + m]);
  const me = () => ({ id: "host", side: seat, mates });
  // "Player 1", or "Team 1" for both seats of a team.
  const label = (p, ms) => (ms && ms.length === 1 ? SU.whoName(ctx.store.state, p, ms[0]) : name(p));
  function seatsChanged() {
    const map = {}; SEATS.forEach(k => { map[k] = !!holderOf(k.slice(0, 2), k[2]); });
    seatMap = map;
    links.forEach(l => { if (l.key) tell(l, { t: "seats", seats: map, you: l.side ? { side: l.side, mates: l.mates } : null, names: Object.fromEntries(SEATS.map(k => [k, SU.whoName(ctx.store.state, k.slice(0, 2), k[2])]).concat([["p1", name("p1")], ["p2", name("p2")]])) }); });
  }
  // Host: give a guest the seats it asks for. A player who dropped out gets their own seat back, from
  // a teammate who was filling in or from their own old connection.
  function giveSeats(l, want) {
    const side = want && (want.side === "p1" || want.side === "p2") ? want.side : null, ms = want && cleanMates(want.mates);
    if (!side || !ms) return "Choose a seat";
    for (const m of ms) { const h = holderOf(side, m); if (h && h.id !== l.id && owners[side + m] !== l.key && h.key !== l.key) return `${SU.whoName(ctx.store.state, side, m)}’s seat is taken`; }
    ms.forEach(m => {
      const h = holderOf(side, m); if (!h || h.id === l.id) return;
      if (h.id === "host") mates = mates.filter(x => x !== m);
      else {
        h.mates = h.mates.filter(x => x !== m);
        if (!h.mates.length) { h.side = null; h.mates = null; if (h.key === l.key) { links = links.filter(x => x !== h); try { h.c.close(); } catch (_) { /* gone */ } } }
      }
    });
    l.side = side; l.mates = ms; ms.forEach(m => { owners[side + m] = l.key; });
    status = "connected"; clearWaits(); sendSync(l); seatsChanged(); remember(); changed();
    ctx.toast(`${label(side, ms)} joined`); links.forEach(x => { if (x !== l && x.side) tell(x, { t: "note", message: `${label(side, ms)} joined` }); });
    return null;
  }
  // A teammate's empty seat: play their units from this device too, or give the seat up again.
  function changeSeat(who, m, take) {
    if (!who.side || !who.mates || !["a", "b"].includes(m)) return "No seat to change";
    if (take) { if (holderOf(who.side, m)) return "That seat is taken"; }
    else if (!who.mates.includes(m) || who.mates.length < 2) return "You need one seat";
    const ms = take ? cleanMates(who.mates.concat(m)) : who.mates.filter(x => x !== m);
    if (who.id === "host") { mates = ms; remember(); } else who.mates = ms;
    if (!take) delete owners[who.side + m];
    clearWaits(); seatsChanged(); changed();
    return null;
  }

  // ---------- Messages ----------
  // Host: the whole game, to one guest or to all of them.
  function sendSync(one) {
    clearWaits(true);   // a resync (undo, a new game...) drops any half-agreed shared step
    const f = orig.saveFile ? orig.saveFile() : ctx.store.saveFile();
    (one ? [one] : links).forEach(l => { if (l.side) tell(l, { t: "sync", initial: f.initial, events: f.events, seat: l.side, mates: l.mates || undefined }); });
    sendWaits();
  }
  function fromGuest(l, m) {
    if (!m || !m.t) return;
    if (teams()) {
      if (m.t === "hello") {
        if (!m.key) { tell(l, { t: "err", message: "This game needs the newest version of the table: reload the page and join again" }); return; }
        l.key = m.key;
        // Everyone else sees which seats are free and picks one.
        if (!m.want || giveSeats(l, m.want)) seatsChanged();
        return;
      }
      if (m.t === "take") { const why = giveSeats(l, m.want); if (why) { tell(l, { t: "err", message: why }); seatsChanged(); } return; }
      if (!l.side) return;
      if (m.t === "claim" || m.t === "release") { const why = changeSeat(l, m.mate, m.t === "claim"); if (why) tell(l, { t: "err", message: why }); return; }
    }
    if (m.t === "hello" || m.t === "needSync") sendSync(l);
    else if (m.t === "do") {
      const why = seatProblem(ctx.store.state, m.type, m.payload, l);
      if (why) { tell(l, { t: "err", message: why }); return; }
      const r = perform(l, m.type, m.payload);
      if (!r.ok) tell(l, { t: "err", message: r.error });
    } else if (m.t === "undo") { if (orig.undo()) sendSync(); }
    else if (m.t === "redo") { if (orig.redo()) sendSync(); }
  }
  function fromHost(m) {
    if (!m || !m.t) return;
    if (m.t === "sync") { seat = m.seat; mates = m.mates || null; if (status !== "connected") status = "connected"; orig.reset(m.initial, m.events, { quiet: true }); if (mates) remember(); changed(); }
    else if (m.t === "ev") { if (ctx.store.applyRemote(m.ev) !== true) send({ t: "needSync" }); }
    else if (m.t === "err") ctx.toast(m.message, true);
    else if (m.t === "note") ctx.toast(m.message, !!m.bad);
    else if (m.t === "seats") {
      seatMap = m.seats || {}; seatNames = m.names || {};
      if (m.you) { status = "connected"; seat = m.you.side; mates = m.you.mates; remember(); }
      else { status = "choosing"; seat = null; mates = null; open = true; }
      changed();
    }
    else if (m.t === "waiting") {
      const before = remoteWaits; remoteWaiting = m.waiting; remoteWaits = m.team || {};
      changed();
      if (mates) Object.values(remoteWaits).forEach(w => waitToast(w, before));
      else if (m.waiting && m.waiting.from !== seat) ctx.toast(`${name(m.waiting.from)} is ready to ${stepName(m.waiting.type)}: click it too to go on`);
    }
    else if (m.t === "busy") { ctx.toast("That game already has two players", true); leave(); }
  }
  let seatNames = {};
  let open = false;     // the Play online panel

  // ---------- Seat checks ----------
  // Who must make an action online: the player it names, else the owner of the unit it acts on,
  // else either player (shared steps such as starting the round or resolving a Melee).
  // Manual adjust stays open to both (every manual change is flagged in the log).
  function actor(state, type, payload) {
    const p = payload || {};
    if (p.manual) return null;
    if (p.player === "p1" || p.player === "p2") return p.player;
    const u = p.unit && state.units && state.units[p.unit];
    if (u) return u.owner;
    // 2v2: no Combat Move, or no unit to recall, is the choice of the team that had it.
    const cb = state.teams && state.turn && state.turn.combat;
    if (cb && type === "melee/move" && cb.pending) return cb.pending.winner;
    if (cb && type === "melee/recall" && cb.recall) return cb.recall.player;
    return null;
  }
  // 2v2: which teammate must make it: the one it names, the one whose card it is, or the one whose
  // unit it is about. null: either of them (the team's choices, such as a Pass).
  function mateFor(state, type, payload) {
    const p = payload || {}, side = actor(state, type, payload);
    if (!state.teams || !side || type === "activation/begin") return null;
    if (p.mate === "a" || p.mate === "b") return p.mate;
    if (/^cards\/(play|battle|respond)$/.test(type) && p.slot != null) return SU.slotMate(state, side, p.slot);
    const su = state.setup || {};
    if (type === "terrain/place" && su.pendingPlacement) return SU.slotMate(state, side, su.pendingPlacement.slot);
    const of = id => { const u = id && state.units[id]; return u && u.owner === side ? u.mate : null; };
    if (p.unit) return of(p.unit);
    const w = SYR_CARDS.windowOpen(state), x = (w && w.player === side && w.ctx) || null;
    if (x) return of(x.fallBackAsk || x.bumpAsk || x.rtdAssign || x.mallet || x.halfPick || x.bumpPlace || (x.challenge && x.challenge.b));
    return null;
  }
  // Shared steps (no player or unit of their own, e.g. starting a round, resolving a Melee, the
  // Morale steps) go ahead only once both players have asked for them. The host keeps the first
  // request; when the other player makes the same request, it is applied. For a Melee, each
  // player's own choices (weapons, Collision target, split attacks) are kept for their own units.
  //
  // 2v2: one seat of each team is enough, except that a Melee waits for everyone with a unit in it.
  // A few choices give something up for the whole team (not answering with a card, passing in the
  // terrain step, being Ready, ending the Reserves): those wait for both teammates.
  let waiting = null;              // the step both sides must ask for: { key, type, payload, from, reqs: [{ id, side, mates, payload }] }
  let teamWait = {};               // 2v2, by side: the same, for a choice both teammates must make
  let remoteWaiting = null, remoteWaits = {};   // on a guest: what the host is holding
  const sharedKey = (type, payload) => type + (payload && payload.melee ? ":" + payload.melee : "");
  const isShared = (state, type, payload) => !(payload && payload.manual) && actor(state, type, payload) === null && !/^(game\/note|game\/options)$/.test(type);
  const has = (state, p, m, ids) => { const c = state.players[p].cards; return SU.mateSlots(state, p, m).some(i => ids.includes(c.deck[i]) && !c.played.some(x => x.slot === i)); };
  // Who must ask for an action before it is done: null (just the player making it), { scope: "both" },
  // or { scope: side, need: [teammates] }.
  function agreement(state, type, payload) {
    const p = payload || {};
    if (isShared(state, type, p)) return { scope: "both" };
    if (!state.teams || p.manual || !p.player) return null;
    let need = null;
    if (type === "window/pass") { const w = SYR_CARDS.windowOpen(state); if (w && w.cards && w.cards.length && !mateFor(state, type, p)) need = ["a", "b"].filter(m => has(state, p.player, m, w.cards)); }
    else if (type === "cards/respond" && p.slot == null) need = ["a", "b"].filter(m => has(state, p.player, m, ["sappers"]));
    else if (type === "reserve/done") need = ["a", "b"].filter(m => SYR_ROUNDS.inReserve(state, p.player).some(u => u.mate === m));
    else if (type === "terrain/pass" || type === "setup/ready") need = ["a", "b"];
    return need && { scope: p.player, need: need.filter(m => held(p.player, m)) };
  }
  // The seats an agreement still waits for, as { side, mate } (mate null: anyone on that side).
  function missing(state, rec, ag) {
    const got = (p, m) => rec.reqs.some(r => r.side === p && (!m || !r.mates || r.mates.includes(m)));
    if (ag.scope !== "both") return ag.need.filter(m => !got(ag.scope, m)).map(m => ({ side: ag.scope, mate: m }));
    const out = ["p1", "p2"].filter(p => !got(p)).map(p => ({ side: p, mate: null }));
    if (state.teams && rec.type === "melee/resolve") {
      const cb = state.turn && state.turn.combat, m = cb && cb.melees.find(x => x.id === rec.payload.melee);
      SEATS.forEach(k => { const p = k.slice(0, 2), t = k[2]; if (held(p, t) && !got(p, t) && m && m.units.some(id => state.units[id].owner === p && state.units[id].mate === t && state.units[id].status === "table")) { const i = out.findIndex(x => x.side === p && !x.mate); if (i >= 0) out.splice(i, 1); out.push({ side: p, mate: t }); } });
    }
    return out;
  }
  // A Melee is resolved with each player's own choices for their own units.
  function merge(state, rec) {
    const last = rec.reqs[rec.reqs.length - 1];
    if (rec.type !== "melee/resolve") return last.payload;
    const out = Object.assign({}, last.payload, { choices: {} });
    rec.reqs.forEach(q => Object.entries((q.payload && q.payload.choices) || {}).forEach(([id, c]) => { const u = state.units[id]; if (u && u.owner === q.side && (!q.mates || q.mates.includes(u.mate) || !held(u.owner, u.mate))) out.choices[id] = c; }));
    return out;
  }
  // Host: do an allowed action for a seat (`who`: { id, side, mates }), or hold it until everyone it
  // needs has asked for it. Returns the dispatch result, or { ok: true, waiting: true }.
  function perform(who, type, payload) {
    const state = ctx.store.state, ag = agreement(state, type, payload), by = who.mates && who.mates.length === 1 ? who.side + who.mates[0] : who.side;
    let use = payload;
    if (ag) {
      const n = ctx.store.events.length;
      // Check it first, then wait for the others to ask for the same step.
      try { SYR_STATE.apply(state, { seq: n + 1, type, payload: clone(payload || {}), at: "", round: state.round, phase: state.phase, by }); } catch (e) { return { ok: false, error: e.message, rule: !!e.rule }; }
      const both = ag.scope === "both", k = sharedKey(type, payload), old = both ? waiting : teamWait[ag.scope];
      const rec = old && old.key === k ? old : { key: k, type, payload: clone(payload || {}), from: who.side, reqs: [], at: n, step: stepOf(state) };
      rec.reqs = rec.reqs.filter(r => r.id !== who.id).concat({ id: who.id, side: who.side, mates: who.mates, payload: clone(payload || {}) });
      rec.missing = missing(state, rec, ag);
      if (rec.missing.length) { if (both) waiting = rec; else teamWait[ag.scope] = rec; sendWaits(); return { ok: true, waiting: true }; }
      if (both) waiting = null; else delete teamWait[ag.scope];
      use = merge(state, rec);
    }
    const r = orig.dispatch(type, use, { by });
    if (r.ok) broadcast({ t: "ev", ev: r.event });
    if (dropStale() || ag) sendWaits();
    return r;
  }
  // 2v2: a half-made choice lapses when its moment has passed (the game moved on, or for an answer
  // to a card, anything happened at all).
  const stepOf = s => [s.phase, s.round, s.setup && s.setup.step, s.setup && s.setup.terrainTurn, s.turn && s.turn.active].join("|");
  function dropStale() {
    if (!teams()) return false;
    const s = ctx.store.state, n = ctx.store.events.length, old = r => r && (r.step !== stepOf(s) || (/^(window\/pass|cards\/respond)$/.test(r.type) && r.at !== n));
    let any = false;
    if (old(waiting)) { waiting = null; any = true; }
    ["p1", "p2"].forEach(p => { if (old(teamWait[p])) { delete teamWait[p]; any = true; } });
    return any;
  }
  function clearWaits(quiet) { waiting = null; teamWait = {}; if (!quiet) sendWaits(); }
  // What everyone is told about a held step.
  const brief = r => r && { key: r.key, type: r.type, from: r.from, by: r.reqs.map(q => q.side + (q.mates || []).join("")), missing: (r.missing || []).map(x => x.side + (x.mate || "")) };
  function sendWaits() {
    const before = remoteWaits, w = brief(waiting), tw = {}; ["p1", "p2"].forEach(p => { if (teamWait[p]) tw[p] = brief(teamWait[p]); });
    remoteWaits = Object.assign({}, tw, w ? { both: w } : {});
    broadcast({ t: "waiting", waiting: w || null, team: teams() ? remoteWaits : undefined });
    changed();
    if (teams()) Object.values(remoteWaits).forEach(x => waitToast(x, before));
  }
  const isMe = k => !!seat && k.startsWith(seat) && (k.length === 2 || (mates || []).some(m => k.includes(m, 2)));
  const labelOf = k => label(k.slice(0, 2), k.length === 3 ? [k[2]] : null);
  const waitText = w => (w.missing.some(isMe) && !w.by.some(isMe) ? `${w.by.map(labelOf).join(" and ")} ${w.by.length > 1 ? "are" : "is"} ready to ${stepName(w.type)}: click it too to go on` : `Waiting for ${w.missing.map(labelOf).join(" and ")} to ${stepName(w.type)} too`);
  function waitToast(w, before) {
    if (!w || !w.by || !(w.missing.some(isMe) || w.by.some(isMe))) return;
    if (Object.values(before || {}).some(b => b && b.key === w.key && b.by.join() === w.by.join() && b.missing.join() === w.missing.join())) return;
    ctx.toast(waitText(w));
  }
  const stepName = t => ({ "round/start": "start the round", "round/advance": "go on to the next phase", "morale/break": "take the Break tests", "morale/flee": "make the Flee moves", "melee/resolve": "resolve the Melee", "setup/begin": "begin setup", "window/pass": "let it go unanswered", "cards/respond": "let the Obstacle stand", "terrain/pass": "pass", "setup/ready": "say Ready", "reserve/done": "end the Reserves" }[t] || t);
  // who: { side, mates }. Returns why this seat can't make the action, or null.
  function seatProblem(state, type, payload, who) {
    const a = actor(state, type, payload), p = payload || {};
    // 2v2: an army or a name can be entered for a seat nobody has taken yet.
    if (state.teams && /^player\/(setArmy|rename)$/.test(type) && p.mate && !held(p.player, p.mate)) return null;
    if (a && a !== who.side) return `That is ${name(a)}’s to do`;
    const m = a && who.mates ? mateFor(state, type, payload) : null;
    return m && !who.mates.includes(m) ? `That is ${SU.whoName(state, a, m)}’s to do` : null;
  }

  // ---------- Routing the store's actions while online ----------
  function keep() { ["dispatch", "undo", "redo", "newGame", "loadFile", "reset", "saveFile"].forEach(k => { if (!orig[k]) orig[k] = ctx.store[k]; }); }
  function unwrap() {
    waiting = null; teamWait = {}; remoteWaiting = null; remoteWaits = {}; Object.keys(orig).forEach(k => { ctx.store[k] = orig[k]; delete orig[k]; }); }
  // A 1v1 game has two seats and a 2v2 game four, so an online game can't change from one to the other.
  const modeOk = is2v2 => { if (!role || !!is2v2 === teams()) return true; ctx.toast(`Leave the online game first: it is a ${teams() ? "2v2" : "1v1"} game`, true); return false; };
  function wrapHost() {
    keep(); const s = ctx.store;
    s.dispatch = (type, payload, meta) => {
      const why = seatProblem(s.state, type, payload, me()); if (why) return { ok: false, error: why, rule: true };
      if (live() || teams()) {
        const r = perform(me(), type, payload);
        if (r.waiting && !teams()) ctx.toast(`Waiting for ${name(other(seat))} to ${stepName(type)} too`);
        return r;
      }
      return orig.dispatch(type, payload, Object.assign({ by: seat }, meta || {}));
    };
    s.undo = () => { const r = orig.undo(); if (r) sendSync(); return r; };
    s.redo = () => { const r = orig.redo(); if (r) sendSync(); return r; };
    s.newGame = o => { if (!modeOk(o && o.teams)) return null; const r = orig.newGame(o); sendSync(); return r; };
    s.loadFile = o => { const g = o && (o.game || o); if (g && g.initial && !modeOk(g.initial.teams)) return null; const r = orig.loadFile(o); sendSync(); return r; };
    s.reset = (a, b, o) => { const r = orig.reset(a, b, o); sendSync(); return r; };
  }
  function wrapGuest() {
    keep(); const s = ctx.store;
    s.dispatch = (type, payload) => {
      // Check it against the rules here first, so a refusal shows at once; the host applies it.
      const st = s.state, ev = { seq: s.events.length + 1, type, payload: clone(payload || {}), at: "", round: st.round, phase: st.phase, by: seat };
      if (!seat) return { ok: false, error: "Choose a seat first", rule: true };
      const why = seatProblem(st, type, payload, { side: seat, mates }); if (why) return { ok: false, error: why, rule: true };
      try { SYR_STATE.apply(st, ev); } catch (e) { return { ok: false, error: e.message, rule: !!e.rule }; }
      if (!live()) return { ok: false, error: "Not connected to the host" };
      send({ t: "do", type, payload: ev.payload });
      if (!mates && isShared(st, type, ev.payload)) ctx.toast(remoteWaiting && remoteWaiting.key === sharedKey(type, ev.payload) ? "Going on" : `Waiting for ${name(other(seat))} to ${stepName(type)} too`);
      return { ok: true, pending: true };
    };
    s.undo = () => { if (!live()) return false; send({ t: "undo" }); return true; };
    s.redo = () => { if (!live()) return false; send({ t: "redo" }); return true; };
    const hostOnly = () => { ctx.toast("Online: only the host can start or load a game", true); return null; };
    s.newGame = hostOnly; s.loadFile = hostOnly;
  }

  // ---------- Panel ----------
  const name = p => { const s = ctx.store.state; return (s.players[p] && s.players[p].name) || (p === "p1" ? "Player 1" : "Player 2"); };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function changed() { renderPanel(); if (ctx && ctx.render) ctx.render(); }
  function renderPanel() {
    const btn = document.querySelector("#btn-online"), el = document.querySelector("#net");
    const w = role === "host" ? (waiting && { type: waiting.type, from: waiting.from }) : remoteWaiting;
    if (btn && status === "reconnecting") { btn.textContent = "Online: reconnecting…"; }
    else if (btn && teams() && (status === "connected" || status === "waiting")) {
      const w2 = Object.values(remoteWaits).find(x => x.missing.some(isMe) || x.by.some(isMe)), n = SEATS.filter(k => seatMap[k]).length;
      btn.textContent = w2 ? (w2.missing.some(isMe) && !w2.by.some(isMe) ? `${labelOf(w2.by[0])} is ready to ${stepName(w2.type)}` : `Waiting for ${w2.missing.map(labelOf).join(" and ")}`)
        : role === "host" && n < 4 ? `Online: code ${code} (${n} of 4 seats)` : `Online: you are ${label(seat, mates)}`;
    }
    else if (btn && status === "choosing") btn.textContent = "Online: choose a seat";
    else if (btn) btn.textContent = status === "connected" ? (w ? (w.from === seat ? `Waiting for ${name(other(seat))}` : `${name(w.from)} is ready to ${stepName(w.type)}`) : `Online: you are ${name(seat)}`) : status === "waiting" ? `Online: code ${code}` : "Play online";
    if (!el) return;
    el.hidden = !open;
    if (!open) return;
    let h = `<h3>Play online</h3>`;
    const last = memo();
    if ((status === "offline" || status === "disconnected") && last && last.code) {
      h += last.role === "host"
        ? `<p>Your last online game: <button class="primary" data-net="rehost" data-seat="${esc(last.seat)}" data-mates="${esc((last.mates || []).join(""))}" data-code="${esc(last.code)}">Host again with code ${esc(last.code)}</button></p>`
        : `<p>Your last online game: <button class="primary" data-net="rejoin" data-code="${esc(last.code)}">Rejoin game ${esc(last.code)}</button></p>`;
    }
    if (status === "reconnecting") h += `<p>Lost the host: trying to reconnect to game <b>${esc(code)}</b>…</p><p><button data-net="leave">Stop</button></p>`;
    if (status === "offline" || status === "disconnected") {
      h += `<p>Peer-to-peer: the two browsers connect directly through the free PeerJS service. No account needed.</p>
        ${teams() ? `<p><b>Host</b> this 2v2 game (your current game is kept) and sit as</p>${seatRows("host", () => true, k => label(k.slice(0, 2), [k[2]]), name)}`
          : `<p><b>Host</b> this game (your current game is kept) and sit as <button data-net="host" data-seat="p1">${esc(name("p1"))}</button> <button data-net="host" data-seat="p2">${esc(name("p2"))}</button></p>`}
        <p><b>Join</b> a game: <input id="net-code" maxlength="5" placeholder="CODE" size="7"> <button data-net="join" class="primary">Join</button></p>
        <p class="muted">Each browser holds the whole game, including ${teams() ? "every hand" : "both hands"} of Command cards. The screen only shows you your own hand.</p>`;
    } else if (status === "loading" || status === "connecting") h += `<p>Connecting…</p><p><button data-net="leave">Cancel</button></p>`;
    else if (status === "choosing") {
      const nm = k => seatNames[k] || k;
      h += `<p>This is a 2v2 game. Choose your seat, or take both seats of a team if you share this device.</p>${seatRows("take", k => !seatMap[k], nm, nm)}<p><button data-net="leave">Leave</button></p>`;
    } else if (teams() && (status === "waiting" || status === "connected")) h += teamHtml();
    else if (status === "waiting") h += `<p>Give the other player this code: <b class="code">${esc(code)}</b> <button data-net="copy">Copy</button></p><p class="muted">Waiting for them to join… You are ${esc(name(seat))}.</p><p><button data-net="leave">Stop hosting</button></p>`;
    else if (status === "connected") h += `<p>Connected. You are <b>${esc(name(seat))}</b>${role === "host" ? " (host)" : ""}.</p><p class="muted">${role === "host" ? "Your browser keeps the game; the other player's moves come through it." : "The host's browser keeps the game. Undo and redo ask the host."}</p><p><button data-net="leave">Leave the online game</button></p>`;
    el.innerHTML = h;
  }
  // 2v2: a row of seat buttons per team, each teammate and both together.
  function seatRows(act, free, nm, team) {
    return ["p1", "p2"].map(p => {
      const ks = ["a", "b"].map(m => p + m), b = (ms, text, on) => `<button data-net="${act}" data-seat="${p}" data-mates="${ms}" ${on ? "" : "disabled"}>${text}</button>`;
      return `<p>${esc(team(p))}: ${ks.map(k => b(k[2], esc(nm(k)) + (free(k) ? "" : " (taken)"), free(k))).join(" ")} ${b("ab", "Both, on one device", ks.every(free))}</p>`;
    }).join("");
  }
  function teamHtml() {
    const mateOf = mates && mates.length === 1 ? (mates[0] === "a" ? "b" : "a") : null, n = SEATS.filter(k => seatMap[k]).length;
    let h = n < 4 ? `<p>Give the other players this code: <b class="code">${esc(code)}</b> <button data-net="copy">Copy</button></p>` : `<p>All four seats are taken. Code <b class="code">${esc(code)}</b>, if someone has to rejoin.</p>`;
    h += `<p>You are <b>${esc(label(seat, mates))}</b>${role === "host" ? " (host)" : ""}.</p>`;
    h += SEATS.map(k => `<div class="kv">${esc(labelOf(k))} <span class="muted">(${esc(name(k.slice(0, 2)))})</span>: ${isMe(k) ? "this device" : seatMap[k] ? "connected" : `<span class="bad">empty</span>`}</div>`).join("");
    if (mateOf && !seatMap[seat + mateOf]) h += `<p><button data-net="claim" data-mate="${mateOf}">Play ${esc(label(seat, [mateOf]))}’s units here too</button></p>`;
    if (mates && mates.length === 2) h += `<p>${mates.map(m => `<button data-net="release" data-mate="${m}">Free ${esc(label(seat, [m]))}’s seat</button>`).join(" ")}</p>`;
    h += `<p class="muted">${role === "host" ? "Your browser keeps the game; the other players' moves come through it." : "The host's browser keeps the game. Undo and redo ask the host."}</p><p><button data-net="leave">${role === "host" ? "Stop hosting" : "Leave the online game"}</button></p>`;
    return h;
  }
  const ask = (m, take) => { if (role === "host") { const why = changeSeat(me(), m, take); if (why) ctx.toast(why, true); } else send({ t: take ? "claim" : "release", mate: m }); };
  function onClick(e) {
    const b = e.target.closest("[data-net]"); if (!b) return;
    const d = b.dataset;
    if (d.net === "host") host(d.seat, null, (d.mates || "").split(""));
    else if (d.net === "take") take(d.seat, d.mates.split(""));
    else if (d.net === "claim" || d.net === "release") ask(d.mate, d.net === "claim");
    else if (d.net === "rehost") host(d.seat, d.code, (d.mates || "").split(""));
    else if (d.net === "rejoin") join(d.code, true);
    else if (d.net === "join") join((document.querySelector("#net-code") || {}).value);
    else if (d.net === "leave") leave();
    else if (d.net === "copy") { try { navigator.clipboard.writeText(code); ctx.toast("Code copied"); } catch (_) { /* no clipboard */ } }
  }

  function init(c) {
    ctx = c;
    const btn = document.querySelector("#btn-online"), el = document.querySelector("#net");
    if (btn) btn.addEventListener("click", () => { open = !open; renderPanel(); });
    if (el) el.addEventListener("click", onClick);
    renderPanel();
  }

  const take = (side, ms) => send({ t: "take", want: { side, mates: ms } });
  // Is this browser in an online game, even if the connection is down for a moment?
  const online = () => ["connected", "choosing", "reconnecting"].includes(status) || (status === "waiting" && teams());
  return {
    init, host, join, leave, actor, online, take, changeSeat: ask, modeOk,
    seat: () => (online() || status === "waiting" ? seat : null),   // the side at this browser, when online
    mates: () => (online() ? mates : null),                         // 2v2: the teammates at this browser
    // Does this player's secret or choice belong on this screen? Always, when not online.
    mine: (p, m) => !online() || (seat === p && (!mates || !m || mates.includes(m))),
    // May this screen show that side's secrets? Teammates may see each other's (ruling #109).
    sees: p => !online() || seat === p,
    // 2v2, online: do both teammates share this browser?
    shared: () => online() && !!mates && mates.length === 2,
    role: () => role,
    info: () => ({ status, code, key, seat, mates, seats: Object.assign({}, seatMap), waits: remoteWaits })
  };
  }
  return Object.assign(create(), { create });
})();
