// Online play. Two browsers share one game: every action is an event in the game log, so playing
// online means sending events between the players.
//
// The host's browser is the authority: it applies every event (its own and the guest's) and
// sends each one to the guest, so the two copies can't drift apart. The guest checks an action
// against the rules locally first (so refusals are instant), then asks the host to apply it.
// Undo, redo, a new game or a loaded game on the host send the whole game to the guest again.
//
// The connection is a "transport" with open / send / receive / close. Today the only transport is
// peer-to-peer (PeerJS: the browsers find each other through the free PeerJS service, then talk
// directly). A hosted relay server can be added later as a second transport with the same shape.
window.SYR_NET = (function () {
  const PEERJS_URL = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  const PREFIX = "syrrhexis-table-";
  let ctx = null;                 // { store, toast, render }
  let role = null;                // "host" | "guest" | null
  let seat = null;                // "p1" | "p2": the player sitting at this browser
  let code = null;                // the code the guest types to join
  let status = "offline";         // offline | loading | waiting | connecting | connected | disconnected
  let peer = null, conn = null;
  const orig = {};                // the store's own methods, kept while online

  const other = p => (p === "p1" ? "p2" : "p1");
  const live = () => !!(conn && conn.open);
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- Transport: PeerJS ----------
  function loadPeerJS() {
    if (window.Peer) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PEERJS_URL; s.onload = resolve;
      s.onerror = () => reject(new Error("Couldn't load PeerJS: check your internet connection"));
      document.head.appendChild(s);
    });
  }
  const newCode = () => Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

  // The last online game, so a reload or a dropped connection can carry on with the same code.
  const MEMO = "syrrhexis-table-online";
  const remember = () => { try { localStorage.setItem(MEMO, JSON.stringify({ role, code, seat })); } catch (_) { /* no storage */ } };
  const memo = () => { try { return JSON.parse(localStorage.getItem(MEMO) || "null"); } catch (_) { return null; } };
  const forget = () => { try { localStorage.removeItem(MEMO); } catch (_) { /* no storage */ } };
  let retryTimer = null, retries = 0;

  function wire(c) {
    c.on("data", m => { try { receive(m); } catch (e) { ctx.store.recordError(e, { where: "net.receive", msg: m && m.t }); } });
    c.on("close", () => {
      if (conn !== c) return;
      conn = null;
      if (role === "host") {
        // Keep hosting with the same code: the other player can come straight back.
        status = "waiting"; waiting = null;
        ctx.toast(`${name(other(seat))} dropped out. They can rejoin with code ${code}; your game is kept.`, true);
      } else if (role === "guest") {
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
    retryTimer = setTimeout(() => {
      if (role !== "guest" || live() || !peer) return;
      if (peer.disconnected) { try { peer.reconnect(); } catch (_) { /* tried */ } }
      connectToHost();
      retryTimer = setTimeout(() => { if (!live()) scheduleRejoin(); }, 2500);
    }, 3000);
  }
  function connectToHost() {
    const c = peer.connect(PREFIX + code, { reliable: true });
    conn = c; wire(c);
    c.on("open", () => { clearTimeout(retryTimer); status = "connected"; wrapGuest(); send({ t: "hello" }); remember(); changed(); });
  }
  const send = m => { if (live()) conn.send(m); };

  // ---------- Hosting and joining ----------
  // reuse: host again with the same code (after a reload), so the other player rejoins as before.
  async function host(mySeat, reuse) {
    if (ctx.store.state.teams) { ctx.toast("2v2 games can't be played online yet: share one screen", true); return; }
    leave(true);
    role = "host"; seat = mySeat === "p2" ? "p2" : "p1"; status = "loading"; changed();
    try { await loadPeerJS(); } catch (e) { fail(e); return; }
    const tryOpen = attempts => {
      code = reuse && attempts < 6 ? reuse : newCode();
      peer = new Peer(PREFIX + code);
      peer.on("open", () => { status = "waiting"; remember(); changed(); });
      peer.on("disconnected", () => { if (role === "host" && peer && !peer.destroyed) { try { peer.reconnect(); } catch (_) { /* tried */ } } });
      peer.on("connection", c => {
        if (live()) { c.on("open", () => { c.send({ t: "busy" }); setTimeout(() => c.close(), 500); }); return; }
        conn = c; wire(c);
        c.on("open", () => { status = "connected"; wrapHost(); sendSync(); ctx.toast(`Connected: the other player is ${name(other(seat))}`); changed(); });
      });
      peer.on("error", e => {
        // The old code can stay taken for a little while after a reload: wait and try it again.
        if (e.type === "unavailable-id" && attempts < 8) { peer.destroy(); setTimeout(() => tryOpen(attempts + 1), reuse ? 3000 : 0); return; }
        if (e.type === "network" || e.type === "server-error" || e.type === "socket-error") { ctx.toast("Connection to the PeerJS service lost: reconnecting…", true); return; }
        fail(e);
      });
    };
    tryOpen(0);
  }
  async function join(theirCode) {
    leave(true);
    const c0 = String(theirCode || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(c0)) { ctx.toast("Enter the 5-character code the host gave you", true); return; }
    role = "guest"; code = c0; status = "loading"; changed();
    try { await loadPeerJS(); } catch (e) { fail(e); return; }
    peer = new Peer();
    peer.on("open", () => { status = "connecting"; changed(); connectToHost(); });
    peer.on("disconnected", () => { if (role === "guest" && peer && !peer.destroyed) { try { peer.reconnect(); } catch (_) { /* tried */ } } });
    peer.on("error", e => {
      if (status === "reconnecting") return;   // the retries carry on
      fail(e.type === "peer-unavailable" ? new Error(`No game is being hosted with code ${code}`) : e);
    });
  }
  function leave(quiet) {
    clearTimeout(retryTimer);
    if (!quiet) forget();   // leaving on purpose: no "rejoin" offer next time
    unwrap();
    try { if (conn) conn.close(); } catch (_) { /* already closed */ }
    try { if (peer) peer.destroy(); } catch (_) { /* already gone */ }
    conn = null; peer = null; role = null; seat = null; code = null; status = "offline";
    if (!quiet) changed();
  }
  function fail(e) {
    ctx.toast(`Online: ${e.message || e.type || e}`, true);
    leave(true); changed();
  }

  // ---------- Messages ----------
  function sendSync() {
    waiting = null;   // a resync (undo, a new game...) drops any half-agreed shared step
    const f = orig.saveFile ? orig.saveFile() : ctx.store.saveFile();
    send({ t: "sync", initial: f.initial, events: f.events, seat: other(seat) }); send({ t: "waiting", waiting: null });
  }
  function receive(m) {
    if (!m || !m.t) return;
    if (role === "host") {
      if (m.t === "hello" || m.t === "needSync") sendSync();
      else if (m.t === "do") {
        const why = seatProblem(ctx.store.state, m.type, m.payload, other(seat));
        if (why) { send({ t: "err", message: why }); return; }
        if (isShared(ctx.store.state, m.type, m.payload)) { sharedRequest(m.type, m.payload, other(seat)); return; }
        const r = orig.dispatch(m.type, m.payload, { by: other(seat) });
        if (r.ok) send({ t: "ev", ev: r.event }); else send({ t: "err", message: r.error });
      } else if (m.t === "undo") { if (orig.undo()) sendSync(); }
      else if (m.t === "redo") { if (orig.redo()) sendSync(); }
    } else if (role === "guest") {
      if (m.t === "sync") { seat = m.seat; orig.reset(m.initial, m.events, { quiet: true }); changed(); }
      else if (m.t === "ev") { if (ctx.store.applyRemote(m.ev) !== true) send({ t: "needSync" }); }
      else if (m.t === "err") ctx.toast(m.message, true);
      else if (m.t === "waiting") { remoteWaiting = m.waiting; changed(); if (m.waiting && m.waiting.from !== seat) ctx.toast(`${name(m.waiting.from)} is ready to ${stepName(m.waiting.type)}: click it too to go on`); }
      else if (m.t === "busy") { ctx.toast("That game already has two players", true); leave(); }
    }
  }

  // ---------- Seat checks ----------
  // Who must make an action online: the player it names, else the owner of the unit it acts on,
  // else either player (shared steps such as starting the round or resolving a Melee).
  // Manual adjust stays open to both (every manual change is flagged in the log).
  function actor(state, type, payload) {
    const p = payload || {};
    if (p.manual) return null;
    if (p.player === "p1" || p.player === "p2") return p.player;
    const u = p.unit && state.units && state.units[p.unit];
    return u ? u.owner : null;
  }
  // Shared steps (no player or unit of their own, e.g. starting a round, resolving a Melee, the
  // Morale steps) go ahead only once both players have asked for them. The host keeps the first
  // request; when the other player makes the same request, it is applied. For a Melee, each
  // player's own choices (weapons, Collision target, split attacks) are kept for their own units.
  let waiting = null;   // { key, type, payload, from }
  const sharedKey = (type, payload) => type + (payload && payload.melee ? ":" + payload.melee : "");
  const isShared = (state, type, payload) => !(payload && payload.manual) && actor(state, type, payload) === null && !/^(game\/note|game\/options)$/.test(type);
  function merge(state, first, second) {
    if (first.type !== "melee/resolve") return second.payload;
    const out = Object.assign({}, second.payload, { choices: {} });
    [first, second].forEach(req => Object.entries((req.payload && req.payload.choices) || {}).forEach(([id, c]) => { const u = state.units[id]; if (u && u.owner === req.from) out.choices[id] = c; }));
    return out;
  }
  // Host: a shared request from `from`. Returns the dispatch result, or { ok: true, waiting: true }.
  function sharedRequest(type, payload, from) {
    const key = sharedKey(type, payload);
    if (waiting && waiting.key === key && waiting.from !== from) {
      const first = waiting; waiting = null;
      const r = orig.dispatch(type, merge(ctx.store.state, first, { type, payload, from }), { by: from });
      if (r.ok) send({ t: "ev", ev: r.event }); else send({ t: "err", message: r.error });
      send({ t: "waiting", waiting: null }); changed();
      return r;
    }
    waiting = { key, type, payload: clone(payload || {}), from };
    send({ t: "waiting", waiting: { key, type, from } }); changed();
    return { ok: true, waiting: true };
  }
  const stepName = t => ({ "round/start": "start the round", "round/advance": "go on to the next phase", "morale/break": "take the Break tests", "morale/flee": "make the Flee moves", "melee/resolve": "resolve the Melee", "setup/begin": "begin setup" }[t] || t);
  let remoteWaiting = null;   // on the guest: what the host is holding

  function seatProblem(state, type, payload, who) {
    const a = actor(state, type, payload);
    return a && a !== who ? `That is ${name(a)}’s to do` : null;
  }

  // ---------- Routing the store's actions while online ----------
  function keep() { ["dispatch", "undo", "redo", "newGame", "loadFile", "reset", "saveFile"].forEach(k => { if (!orig[k]) orig[k] = ctx.store[k]; }); }
  function unwrap() {
    waiting = null; remoteWaiting = null; Object.keys(orig).forEach(k => { ctx.store[k] = orig[k]; delete orig[k]; }); }
  function wrapHost() {
    keep(); const s = ctx.store;
    s.dispatch = (type, payload, meta) => {
      const why = seatProblem(s.state, type, payload, seat); if (why) return { ok: false, error: why, rule: true };
      if (live() && isShared(s.state, type, payload)) {
        // Check it first, then wait for the other player to ask for the same step.
        try { SYR_STATE.apply(s.state, { seq: s.events.length + 1, type, payload: clone(payload || {}), at: "", round: s.state.round, phase: s.state.phase, by: seat }); } catch (e) { return { ok: false, error: e.message, rule: !!e.rule }; }
        const r = sharedRequest(type, payload, seat);
        if (r.waiting) ctx.toast(`Waiting for ${name(other(seat))} to ${stepName(type)} too`);
        return r;
      }
      const r = orig.dispatch(type, payload, Object.assign({ by: seat }, meta || {})); if (r.ok) send({ t: "ev", ev: r.event }); return r;
    };
    s.undo = () => { const r = orig.undo(); if (r) sendSync(); return r; };
    s.redo = () => { const r = orig.redo(); if (r) sendSync(); return r; };
    s.newGame = o => { const r = orig.newGame(o); sendSync(); return r; };
    s.loadFile = o => { const r = orig.loadFile(o); sendSync(); return r; };
    s.reset = (a, b, o) => { const r = orig.reset(a, b, o); sendSync(); return r; };
  }
  function wrapGuest() {
    keep(); const s = ctx.store;
    s.dispatch = (type, payload) => {
      // Check it against the rules here first, so a refusal shows at once; the host applies it.
      const st = s.state, ev = { seq: s.events.length + 1, type, payload: clone(payload || {}), at: "", round: st.round, phase: st.phase, by: seat };
      const why = seatProblem(st, type, payload, seat); if (why) return { ok: false, error: why, rule: true };
      try { SYR_STATE.apply(st, ev); } catch (e) { return { ok: false, error: e.message, rule: !!e.rule }; }
      if (!live()) return { ok: false, error: "Not connected to the host" };
      send({ t: "do", type, payload: ev.payload });
      if (isShared(st, type, ev.payload)) ctx.toast(remoteWaiting && remoteWaiting.key === sharedKey(type, ev.payload) ? "Going on" : `Waiting for ${name(other(seat))} to ${stepName(type)} too`);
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
  let open = false;
  function changed() { renderPanel(); if (ctx && ctx.render) ctx.render(); }
  function renderPanel() {
    const btn = document.querySelector("#btn-online"), el = document.querySelector("#net");
    const w = role === "host" ? (waiting && { type: waiting.type, from: waiting.from }) : remoteWaiting;
    if (btn && status === "reconnecting") { btn.textContent = "Online: reconnecting…"; }
    else if (btn) btn.textContent = status === "connected" ? (w ? (w.from === seat ? `Waiting for ${name(other(seat))}` : `${name(w.from)} is ready to ${stepName(w.type)}`) : `Online: you are ${name(seat)}`) : status === "waiting" ? `Online: code ${code}` : "Play online";
    // Offline, Play online is in the New Game menu; the bar only has a button while a game is on.
    if (btn) { const was = btn.dataset.shown, now = status === "offline" || status === "disconnected" ? "" : btn.textContent; btn.hidden = !now; btn.dataset.shown = now; if ((was || "") !== now) window.dispatchEvent(new Event("resize")); }
    if (!el) return;
    el.hidden = !open;
    if (!open) return;
    let h = `<button class="small net-close" data-net="close">Close</button><h3>Play online</h3>`;
    const last = memo();
    if ((status === "offline" || status === "disconnected") && last && last.code) {
      h += last.role === "host"
        ? `<p>Your last online game: <button class="primary" data-net="rehost" data-seat="${esc(last.seat)}" data-code="${esc(last.code)}">Host again with code ${esc(last.code)}</button></p>`
        : `<p>Your last online game: <button class="primary" data-net="rejoin" data-code="${esc(last.code)}">Rejoin game ${esc(last.code)}</button></p>`;
    }
    if (status === "reconnecting") h += `<p>Lost the host: trying to reconnect to game <b>${esc(code)}</b>…</p><p><button data-net="leave">Stop</button></p>`;
    if (status === "offline" || status === "disconnected") {
      h += `<p>Peer-to-peer: the two browsers connect directly through the free PeerJS service. No account needed.</p>
        <p><b>Host</b> this game (your current game is kept) and sit as <button data-net="host" data-seat="p1">${esc(name("p1"))}</button> <button data-net="host" data-seat="p2">${esc(name("p2"))}</button></p>
        <p><b>Join</b> a game: <input id="net-code" maxlength="5" placeholder="CODE" size="7"> <button data-net="join" class="primary">Join</button></p>
        <p class="muted">Each browser holds the whole game, including both hands of Command cards. The screen only shows you your own hand.</p>`;
    } else if (status === "loading" || status === "connecting") h += `<p>Connecting…</p><p><button data-net="leave">Cancel</button></p>`;
    else if (status === "waiting") h += `<p>Give the other player this code: <b class="code">${esc(code)}</b> <button data-net="copy">Copy</button></p><p class="muted">Waiting for them to join… You are ${esc(name(seat))}.</p><p><button data-net="leave">Stop hosting</button></p>`;
    else if (status === "connected") h += `<p>Connected. You are <b>${esc(name(seat))}</b>${role === "host" ? " (host)" : ""}.</p><p class="muted">${role === "host" ? "Your browser keeps the game; the other player's moves come through it." : "The host's browser keeps the game. Undo and redo ask the host."}</p><p><button data-net="leave">Leave the online game</button></p>`;
    el.innerHTML = h;
  }
  function onClick(e) {
    const b = e.target.closest("[data-net]"); if (!b) return;
    const d = b.dataset;
    if (d.net === "close") { open = false; renderPanel(); }
    else if (d.net === "host") host(d.seat);
    else if (d.net === "rehost") host(d.seat, d.code);
    else if (d.net === "rejoin") join(d.code);
    else if (d.net === "join") join((document.querySelector("#net-code") || {}).value);
    else if (d.net === "leave") leave();
    else if (d.net === "copy") { try { navigator.clipboard.writeText(code); ctx.toast("Code copied"); } catch (_) { /* no clipboard */ } }
  }

  function init(c) {
    ctx = c;
    const btn = document.querySelector("#btn-online"), el = document.querySelector("#net");
    if (btn) btn.addEventListener("click", () => { open = !open; renderPanel(); });
    const start = document.querySelector("#btn-online-new");
    if (start) start.addEventListener("click", () => { open = true; renderPanel(); });
    if (el) el.addEventListener("click", onClick);
    renderPanel();
  }

  return {
    init, host, join, leave, actor,
    online: () => status === "connected",
    seat: () => (status === "connected" || status === "waiting" ? seat : null),   // the player at this browser, when online
    role: () => role
  };
})();
