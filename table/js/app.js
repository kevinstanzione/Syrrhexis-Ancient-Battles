// Table UI: wires the store, the canvas and the side panels together.
(function () {
  const G = SYR_GEOM, U = SYR_UNITS, S = SYR_STATE, R = SYR_RENDER, SU = SYR_SETUP, T = SYR_TERRAIN;
  const RULES = window.NHB_RULES || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const store = S.createStore();
  // For poking at from the browser console while debugging (camera set below).
  window.SYR_TABLE = { store };

  // Catch everything, so a crash always ends up in the debug report.
  window.addEventListener("error", e => store.recordError(e.error || new Error(e.message), { where: "window.onerror", source: e.filename, line: e.lineno, col: e.colno }));
  window.addEventListener("unhandledrejection", e => store.recordError(e.reason instanceof Error ? e.reason : new Error(String(e.reason)), { where: "unhandledrejection" }));
  function fail(err, where) { store.recordError(err, { where }); toast(`Something went wrong (${err.message}). Use Debug report to send the details.`, true); render(); }
  const guard = (name, fn) => function () { try { return fn.apply(this, arguments); } catch (err) { fail(err, name); } };

  // ---------- UI state (not part of the game) ----------
  const canvas = $("#board"), ctx = canvas.getContext("2d");
  const cam = R.createCamera();
  window.SYR_TABLE.cam = cam;
  let dpr = window.devicePixelRatio || 1;
  let selection = null;          // unit id
  let placing = null;            // { unitId, facing } while dropping a unit from the roster
  let featurePose = { facing: 0, length: null };   // ghost settings for the terrain feature being placed
  let mouse = null;              // last pointer position in board inches
  let drag = null;               // { kind: "pan" | "unit" | "model", ... }
  let importFor = null;
  let hover = null;              // unit id under the pointer
  let manual = false;            // Manual adjust: free moves, flagged in the log
  let lastTouch = null;          // was the last pointer on the board a finger? (null: none yet)
  // Action bar toggles standing in for held keys: Fine (Shift: smaller turns and steps),
  // Single model (Alt+drag) and Move group (Shift+drag in an Open Order move).
  const tools = { fine: false, single: false, group: false };
  const moveEvent = e => ({ shiftKey: e.shiftKey || tools.group, altKey: e.altKey });

  const st = () => store.state;
  const unitById = id => st().units[id];
  const defaultFacing = owner => (st().players[owner].edge === "bottom" ? 0 : 180);
  const DEPLOY_STEPS = ["deploy", "scout", "ambush"];
  const inDeploy = () => DEPLOY_STEPS.includes(st().setup.step);
  const pendingFeature = () => st().setup.pendingPlacement;

  // ---------- Toast and hint ----------
  let toastTimer = null;
  function toast(msg, bad) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false; t.classList.toggle("bad", !!bad);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 5000 : 2500);
  }
  // Touch: the last pointer on the board was a finger (or, before any, the device is touch-first).
  const coarse = window.matchMedia("(pointer: coarse)");
  const touchy = () => (lastTouch == null ? coarse.matches : lastTouch);
  function hint() {
    let h = "";
    const pf = pendingFeature(), t = touchy();
    if (pf) h = t ? `Place ${T.FEATURES[pf.cardId].name}: tap the board. Turn and length with the buttons above.` : `Place ${T.FEATURES[pf.cardId].name}: click the board. Q / E turn (Shift: 15°)${T.FEATURES[pf.cardId].adjustLength ? ", [ ] length" : ""}.`;
    else if (placing) h = (t ? "Tap to place. Turn with the buttons above." : `Click to place. Q / E turn 45°, R about face. Esc cancels.`) + (!manual && st().setup.step === "deploy" ? " Stays inside your zone." : "");
    else if (selection && unitById(selection) && unitById(selection).status === "table" && canDrag(unitById(selection))) h = t ? "Drag to move. Turn with the buttons above." : "Drag to move. Q / E turn 45°, R about face. Alt-drag moves one Open Order model. Delete takes it back.";
    else h = t ? "Pinch to zoom, drag to pan." : "Drag the board to pan, scroll to zoom.";
    if (SYR_MOVEUI.active()) h = t ? "Planning a move: see the Battle panel. Finish with the button above." : "Planning a move: see the panel on the left. Enter finishes, Esc cancels.";
    if (manual) h = "MANUAL ADJUST: moves are free and flagged in the log. " + h;
    // The pointer's position in inches, until Round 1 starts (no premeasuring in the battle, like the grid).
    if (!st().round && mouse && mouse.x >= 0 && mouse.y >= 0 && mouse.x <= st().board.w && mouse.y <= st().board.h) h += `   ·   ${mouse.x.toFixed(1)}″, ${mouse.y.toFixed(1)}″`;
    $("#hint").textContent = h;
  }

  // ---------- Dispatch helper ----------
  function act(type, payload) {
    store.crumb("dispatch", { type });
    const r = store.dispatch(type, payload);
    if (!r.ok) toast(r.error, true);
    return r;
  }
  const withManual = p => (manual ? Object.assign({ manual: true }, p) : p);

  // ---------- What the player may do right now ----------
  // Bumped Open Order models being placed by their player (a response window).
  const bumpWin = () => { const w = window.SYR_CARDS && SYR_CARDS.windowOpen(st()); return w && w.ctx.bumpPlace ? w : null; };
  function canDrag(u) {
    if (manual) return true;
    const bw = bumpWin(); if (bw && bw.ctx.bumpPlace === u.id) return true;
    return inDeploy() && st().setup.pending === u.id;
  }
  function canStartPlacing(u) {
    if (u.status === "table") return null;
    if (manual) return true;
    const s = st();
    if (s.phase === "reserves") {
      if (u.status !== "reserve") return null;
      if (u.owner !== s.turn.active) return `It is ${s.players[s.turn.active].name}’s turn in the Reserves Phase`;
      if (s.turn.reserves.moving) return "Finish the last arriving unit's move first";
      return true;
    }
    if (!inDeploy()) return null;
    if (u.owner !== s.setup.turn) return `It is ${s.players[s.setup.turn].name}’s turn to deploy`;
    if (s.setup.pending) return "Confirm or take back the unit you are placing first";
    const mode = SU.modeOf(s, u);
    if (mode !== s.setup.step) return `${u.name} is declared ${mode === "reserve" ? "for Reserve" : mode === "deploy" ? "to deploy normally" : `for ${mode}`}`;
    return true;
  }

  // ---------- Geometry helpers on live state ----------
  function posed(u, p) {
    const c = S.clone(u);
    c.status = "table";
    if (c.order === "closed") { c.x = p.x; c.y = p.y; c.facing = G.norm(p.facing); }
    else c.models.forEach((m, i) => Object.assign(m, p.models[i]));
    return c;
  }
  function poseOf(u) {
    return u.order === "closed" ? { x: u.x, y: u.y, facing: u.facing } : { x: u.x, y: u.y, facing: u.facing, models: u.models.map(m => ({ x: m.x, y: m.y, facing: m.facing })) };
  }
  function poseAt(u, x, y, facing) {
    // Arriving from Reserve, a Closed Order unit stands with its rear edge on the edge it arrives
    // from, facing in (#89 side edges, #92 its own edge), and an Open Order unit as a compact block
    // against it (#93): near an edge the preview snaps to that.
    if (u.status === "reserve" && st().phase === "reserves") {
      const s = st(), W = s.board.w, H = s.board.h, bottom = s.players[u.owner].edge === "bottom";
      const reach = u.order === "closed" ? u.tray.d : 3, ownDist = bottom ? H - y : y;
      const edge = x <= reach ? "left" : x >= W - reach ? "right" : ownDist <= reach ? "own" : null;
      if (edge && u.order === "closed") {
        const hd = u.tray.d / 2;
        if (edge === "left") return { x: hd, y, facing: 90 };
        if (edge === "right") return { x: W - hd, y, facing: 270 };
        return { x, y: bottom ? H - hd : hd, facing: bottom ? 0 : 180 };
      }
      if (edge) {
        const models = SYR_ROUNDS.arrivalBlock(s, u, edge, edge === "own" ? x : y), f = models[0].facing;
        return { x, y, facing: f, models };
      }
    }
    if (u.order === "closed") return { x, y, facing };
    return { x, y, facing, models: U.layoutOpen(u, x, y, facing) };
  }
  function shiftPose(u, p, dx, dy) {
    if (u.order === "closed") return { x: p.x + dx, y: p.y + dy, facing: p.facing };
    return { x: p.x + dx, y: p.y + dy, facing: p.facing, models: p.models.map(m => ({ x: m.x + dx, y: m.y + dy, facing: m.facing })) };
  }
  function turnPose(u, p, deg) {
    if (u.order === "closed") return { x: p.x, y: p.y, facing: G.norm(p.facing + deg) };
    const c = { x: p.x, y: p.y };
    return { x: p.x, y: p.y, facing: G.norm(p.facing + deg), models: p.models.map(m => Object.assign(G.rotateAbout(m, c, deg), { facing: G.norm(m.facing + deg) })) };
  }
  // Deploying normally, a unit (or one dragged model of it) stays inside its deployment zone: a pose
  // beyond an edge slides back to it. Scouting or Ambushing, it slides to the nearest spot that keeps its
  // distances (setup.js shiftToLimits), if there is one. Manual adjust is free.
  let limits = {};   // placeLimits of the unit being placed, kept until the game changes
  function zonePose(u, p, model) {
    const s = st(), step = s.setup.step;
    if (manual || !DEPLOY_STEPS.includes(step)) return p;
    const c = posed(u, p), m = model != null && c.models[model];
    const fp = m ? [G.rectCorners(m.x, m.y, m.w, m.d, m.facing)] : U.footprints(c);
    let d = null;
    if (step === "deploy") d = SU.shiftInto(fp, SU.zone(s, u.owner));
    else {
      if (limits.state !== s || limits.id !== u.id) limits = { state: s, id: u.id, L: SU.placeLimits(s, u, step) };
      d = SU.shiftToLimits(fp, m ? SU.modelLimits(limits.L, c, model) : limits.L);
    }
    const { dx, dy } = d || { dx: 0, dy: 0 };
    if (!dx && !dy) return p;
    if (!m) return shiftPose(u, p, dx, dy);
    const q = S.clone(p); q.models[model].x += dx; q.models[model].y += dy; return q;
  }
  // Overlap / off-board check for a preview pose, using the same rules as the reducer.
  function poseProblem(u, p) {
    const s = Object.assign({}, st(), { units: Object.assign({}, st().units, { [u.id]: posed(u, p) }) });
    const h = SU.hardProblems(s, s.units[u.id]);
    return h.length ? h[0] : null;
  }
  // Units in an illegal spot, worked out again only when the state changes (not on every redraw).
  let probMemo = { view: null, bad: null };
  function problems(view) {
    if (probMemo.view === view) return probMemo.bad;
    const bad = new Set();
    probMemo = { view, bad };
    view.unitOrder.forEach(id => { const u = view.units[id]; if (u.status === "table" && SU.hardProblems(view, u).length) bad.add(id); });
    return bad;
  }

  // tol (inches): with a finger, also accept the nearest unit within that distance when nothing is
  // directly under it (tested at 8 points round the touch).
  function hitTest(pt, tol) {
    const h = hitAt(pt);
    if (h || !tol) return h;
    for (let a = 0; a < 360; a += 45) { const r = G.rad(a), h2 = hitAt({ x: pt.x + Math.cos(r) * tol, y: pt.y + Math.sin(r) * tol }); if (h2) return h2; }
    return null;
  }
  function hitAt(pt) {
    const order = st().unitOrder.slice().reverse();
    for (const id of order) {
      const u = unitById(id);
      if (u.status !== "table") continue;
      if (u.order === "closed") { if (G.pointInPoly(pt, U.footprints(u)[0])) return { unit: id, model: null }; }
      else {
        const bw = bumpWin(), dr = bw && bw.ctx.bumpPlace === id && SYR_ROUNDUI.bumpDraft(st());
        const ms = dr ? u.models.map((m, k) => Object.assign({}, m, dr.models[k])) : u.models;   // the hand-placed spots
        const i = ms.findIndex(m => m.x != null && G.pointInPoly(pt, G.rectCorners(m.x, m.y, m.w, m.d, m.facing)));
        if (i >= 0) return { unit: id, model: i };
      }
    }
    return null;
  }

  // ---------- Rendering ----------
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  }
  let rafPending = false;
  function drawBoard() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(guard("draw", () => {
      rafPending = false;
      let view = st();
      const mv = SYR_MOVEUI.view(view);
      if (mv) view = mv.state;
      const bwv = bumpWin(), bdr = bwv && SYR_ROUNDUI.bumpDraft(st());
      if (bdr) { const bu = unitById(bdr.unit), bp0 = poseOf(bu); bp0.models = bdr.models; view = Object.assign({}, view, { units: Object.assign({}, view.units, { [bu.id]: posed(bu, bp0) }) }); }
      if (drag && (drag.kind === "unit" || drag.kind === "model") && drag.preview) {
        view = Object.assign({}, view, { units: Object.assign({}, view.units, { [drag.unitId]: posed(unitById(drag.unitId), drag.preview) }) });
      }
      const overlaps = problems(view);
      let ghost = null, featureGhost = null, activeZone = null;
      if (placing && mouse) {
        const u = unitById(placing.unitId), p = zonePose(u, poseAt(u, mouse.x, mouse.y, placing.facing));
        ghost = { unit: posed(u, p), overlap: !!poseProblem(u, p) };
      }
      const ap = !ghost && window.SYR_ROUNDUI && SYR_ROUNDUI.alignPose ? SYR_ROUNDUI.alignPose(st()) : null;
      if (ap) ghost = { unit: posed(unitById(ap.unit), ap.pose), overlap: false };
      const pf = pendingFeature();
      if (pf && mouse) {
        const f = SU.makeFeature(st(), pf.player, pf.cardId, { x: mouse.x, y: mouse.y, facing: featurePose.facing, length: featurePose.length }, 0);
        featureGhost = { f, bad: SU.checkFeature(st(), f).length > 0 };
      }
      const su = st().setup;
      if (pf) {
        const place = T.FEATURES[pf.cardId].place;
        activeZone = place === "own" || place === "trenchStart" || place === "road" ? SU.zone(st(), pf.player) : place === "within6" ? SU.zone(st(), pf.player, 6) : place === "neutral" || place === "outsideZones" ? SU.neutral(st()) : null;
      } else if (su.step === "deploy" && su.turn) activeZone = SU.zone(st(), su.turn);
      const lastRec = (st().combatLog || []).slice(-1)[0];
      const shotLine = lastRec && lastRec.round === st().round && lastRec.plan && lastRec.plan.lof ? { from: lastRec.plan.lof.from, to: lastRec.plan.lof.to, failed: !!lastRec.failed } : null;
      R.draw(ctx, { state: view, cam, selection, hover, ghost, featureGhost, activeZone, overlaps, dpr, plan: mv, shotLine, uiScale: uiScale(), patterns: ui.patterns });
      hint();
    }));
  }

  function render() {
    if (placing && unitById(placing.unitId) && unitById(placing.unitId).status === "table") placing = null;
    if (!SYR_MOVEUI.render() && !SYR_ROUNDUI.render()) SYR_SETUPUI.render();
    renderPlayers(); renderInfo(); renderLog(); renderBar(); renderActionBar(); followSelection(); drawBoard();
  }

  // ---------- Action bar (over the board) ----------
  // Buttons for what the keyboard does in the current situation, so a touch screen needs no keys.
  // Each button calls the same function as its key.
  function actionBarItems() {
    const B = (ab, label, title, on) => ({ ab, label, title, on });
    const fine = B("fine", "Fine", "Smaller steps: the same as holding Shift", tools.fine);
    const pf = pendingFeature();
    if (pf) {
      const def = T.FEATURES[pf.cardId], out = [];
      if (def.rotate) out.push(B("turnL", "⟲", `Turn left ${tools.fine ? 15 : 45}° (Q)`), B("turnR", "⟳", `Turn right ${tools.fine ? 15 : 45}° (E)`), fine);
      if (def.adjustLength) out.push(B("lenMinus", "Length −", "Shorter by 1″ ([)"), B("lenPlus", "Length +", "Longer by 1″ (])"));
      return out;
    }
    if (SYR_MOVEUI.active() && !manual) {
      const id = SYR_MOVEUI.planUnit(), mv = SYR_MOVEUI.view(st()), v = mv && mv.state.units[id];
      if (!v) return [];
      const open = v.order === "open", deg = tools.fine ? 5 : 45;
      return [B("mq", "⟲", `Turn left ${deg}° (Q)`), B("me", "⟳", `Turn right ${deg}° (E)`)]
        .concat(open ? [] : [B("mr", "About Face", "R")])
        .concat([B("mw", tools.fine ? "+½″" : "Forward", tools.fine ? "½″ more forward (Shift+W)" : "Forward the full amount (W)"), fine])
        .concat(open ? [B("group", "Move group", "Dragging a model moves them all (Shift+drag)", tools.group)] : [])
        .concat([B("mundo", "Undo step", "Backspace"), B("mfinish", "Finish", "Enter")]);
    }
    if (placing) return [B("turnL", "⟲", `Turn left ${tools.fine ? 15 : 45}° (Q)`), B("turnR", "⟳", `Turn right ${tools.fine ? 15 : 45}° (E)`), B("about", "About Face", "R"), fine, B("cancel", "Cancel", "Esc")];
    const u = selection && unitById(selection);
    if (u && u.status === "table" && canDrag(u)) {
      const out = [B("turnL", "⟲", `Turn left ${tools.fine ? 15 : 45}° (Q)`), B("turnR", "⟳", `Turn right ${tools.fine ? 15 : 45}° (E)`), B("about", "About Face", "R"), fine];
      if (u.order === "open") out.push(B("single", "Single model", "Dragging moves one model only (Alt+drag)", tools.single));
      if (inDeploy() || manual) out.push(B("remove", "Remove", "Take the unit back off the table (Delete)"));
      return out;
    }
    return [];
  }
  let toolsFor = null;
  function renderActionBar() {
    // Single model and Move group last for one unit or one move, not for the rest of the game.
    const key = `${selection}|${SYR_MOVEUI.planUnit() || ""}`;
    if (key !== toolsFor) { toolsFor = key; tools.single = tools.group = false; }
    const el = $("#actionbar"), items = ui.actionBar ? actionBarItems() : [];
    el.hidden = !items.length;
    const html = items.map(i => `<button class="small${i.on ? " on" : ""}" data-ab="${i.ab}" title="${esc(i.title)}"${i.on != null ? ` aria-pressed="${!!i.on}"` : ""}>${esc(i.label)}</button>`).join("");
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  const moveKey = (key, shiftKey) => SYR_MOVEUI.key({ key, shiftKey: !!shiftKey, preventDefault() {} });
  $("#actionbar").addEventListener("click", guard("actionbar", e => {
    const b = e.target.closest("[data-ab]"); if (!b) return;
    const a = b.dataset.ab, step = tools.fine ? 15 : 45;
    store.crumb("click", { actionbar: a });
    switch (a) {
      case "fine": tools.fine = !tools.fine; render(); break;
      case "single": tools.single = !tools.single; render(); break;
      case "group": tools.group = !tools.group; render(); break;
      case "turnL": turnSelected(-step); break;
      case "turnR": turnSelected(step); break;
      case "about": turnSelected(180); break;
      case "lenMinus": changeLength(-1); break;
      case "lenPlus": changeLength(1); break;
      case "cancel": placing = null; render(); break;
      case "remove": if (selection && unitById(selection).status === "table") act("unit/unplace", withManual({ unit: selection })); break;
      case "mq": moveKey("q", tools.fine); break;
      case "me": moveKey("e", tools.fine); break;
      case "mr": moveKey("r"); break;
      case "mw": moveKey("w", tools.fine); break;
      case "mundo": moveKey("backspace"); break;
      case "mfinish": moveKey("enter"); break;
      default: break;
    }
    renderActionBar();
  }));

  function renderBar() {
    $("#btn-undo").disabled = !store.canUndo();
    $("#btn-redo").disabled = !store.canRedo();
    const s = st();
    $("#phase").textContent = s.phase === "setup" ? `Setup · ${SU.STEP_TITLES[s.setup.step]}` : s.phase === "over" ? "Game over" : s.round ? `Round ${s.round} · ${s.phase}` : "Ready for Round 1";
    const n = store.errors.length, b = $("#err-count"), mb = $("#menu-err");
    b.hidden = !n; b.textContent = n;
    // Debug report in the Menu: show the error count on the Menu button too.
    mb.hidden = !n || !$("#menu-slot").contains(b); mb.textContent = n;
    $("#btn-manual").classList.toggle("on", manual);
  }

  // One panel per player: the two sides in 1v1; in 2v2 a team panel (shared Army Morale) followed by
  // its two teammates' rosters.
  function renderPlayers() {
    const s = st();
    const html = Object.values(s.players).map(pl => (s.teams ? teamPanel(s, pl) + SU.mates(s).map(m => playerPanel(s, pl, m)).join("") : playerPanel(s, pl, null))).join("");
    $("#players").innerHTML = html;
  }
  // An army's colour as a small square, with its pattern in colorblind mode (the board's own: render.js).
  function armyChip(owner, mate) { const a = R.army(owner, mate); return `<i class="chip${ui.patterns ? " pat-" + a.pattern : ""}" style="background-color:${a.color}"></i>`; }
  function teamPanel(s, pl) {
    const a = pl.army, units = s.unitOrder.map(id => s.units[id]).filter(u => u.owner === pl.id);
    return `<section class="panel player team" data-player="${pl.id}">
        <h2>${armyChip(pl.id)}<input class="name" data-act="rename" value="${esc(pl.name)}" aria-label="Team name">${s.firstPlayer === pl.id ? `<small title="First Player">1st</small>` : ""}</h2>
        ${a ? `<div class="army-sum"><span><b>${a.points}</b> pts</span><span>Shared Army Morale <b>${a.morale}</b>/${a.startMorale}</span><span>${units.filter(u => u.status === "table").length}/${units.length} on table</span></div>` : `<p class="muted">Waiting for both teammates’ lists.</p>`}
      </section>`;
  }
  // In the battle a roster row shows the unit's tokens (the board's own list, so a face-down Order Token
  // stays secret) and its Health left.
  const TOKEN_NAMES = { R: "Run token", C: "Charge token", H: "Hold token", F: "Flee token" };
  const CAT_NAMES = { weakened: "Weakened", half: "Half Strength", mass: "Mass Casualties" };
  function battleState(u) {
    if (u.status === "removed") return `<span class="st" title="${esc(u.removedWhy || "")}">removed</span>`;
    const toks = u.status !== "table" ? "" : R.tokenList(u).map(([txt, col, kind]) => {
      const what = kind === "order" ? (txt ? `Order Token ${txt}` : "Order Token, face down") : kind === "break" ? `${txt} Break Token${txt === "1" ? "" : "s"}` : TOKEN_NAMES[txt];
      return `<i class="tok ${kind || "action"}" style="background:${col}" title="${esc(what)}" role="img" aria-label="${esc(what)}">${esc(txt)}</i>`;
    }).join("");
    const hp = u.stats.health.hp, left = Math.max(0, hp - u.damage), cat = CAT_NAMES[u.healthCat];
    return `${toks ? `<span class="toks">${toks}</span>` : ""}${u.status === "reserve" ? `<span class="st">reserve</span>` : ""}<span class="hp${cat ? ` ${u.healthCat}` : ""}" title="${left} of ${hp} Health left${cat ? `: ${cat}` : ""}">${left}/${hp}</span>`;
  }
  function playerPanel(s, side, mate) {
      const step = s.setup.step, pl = mate ? side.members[mate] : side, a = pl.army;
      const units = s.unitOrder.map(id => s.units[id]).filter(u => u.owner === side.id && (!mate || u.mate === mate));
      const placedN = units.filter(u => u.status === "table").length;
      const deck = a ? (!mate && pl.cards ? pl.cards.deck : a.deck) : [];
      const roster = units.map(u => {
        const mode = SU.modeOf(s, u);
        const modes = ["deploy", "reserve"].concat(u.stats.rules.includes("Scout") ? ["scout"] : [], u.stats.rules.includes("Ambush") ? ["ambush"] : []);
        const declareSel = step === "declare" && !s.setup.ready[u.owner]
          ? `<select class="mode" data-act="mode" data-unit="${u.id}">${modes.map(m => `<option value="${m}" ${m === mode ? "selected" : ""}>${{ deploy: "Deploy", reserve: "Reserve", scout: "Scout", ambush: "Ambush" }[m]}</option>`).join("")}</select>`
          : (s.phase === "setup" && s.setup.step !== "armies" && mode !== "deploy" ? `<span class="st">${mode}</span>` : "");
        const orderOk = u.canChooseOrder && (u.status !== "table" || (s.setup.pending === u.id && u.order === "closed") || manual);
        return `<li data-unit="${u.id}" class="${u.status} ${selection === u.id ? "sel" : ""} ${placing && placing.unitId === u.id ? "placing" : ""} ${s.setup.pending === u.id ? "pending" : ""}">
            <span class="nm" title="${esc([u.name, u.desc].filter(Boolean).join(" · "))}">${esc(u.name)}</span>
            ${u.canChooseOrder && (!s.round || (orderOk && u.status !== "removed")) ? `<button class="small ord" data-act="order" data-unit="${u.id}" ${orderOk ? "" : "disabled"} title="Closed or Open Order">${u.order === "closed" ? "Closed" : "Open"}</button>` : ""}
            ${declareSel}
            ${s.round ? battleState(u) : `<span class="st">${u.status === "table" ? (s.setup.pending === u.id ? "placing" : "placed") : u.status === "reserve" ? "reserve" : ""}</span>`}</li>`;
      }).join("");
      return `<section class="panel player${mate ? " mate" : ""}" data-player="${side.id}"${mate ? ` data-mate="${mate}"` : ""}>
        <h2>${armyChip(side.id, mate)}<input class="name" data-act="rename" value="${esc(pl.name)}" aria-label="Player name">${!mate && s.firstPlayer === pl.id ? `<small title="First Player">1st</small>` : ""}</h2>
        ${a ? `<div class="army-sum"><b>${esc(a.armyName)}</b><span><b>${a.points}</b> pts</span><span>${mate ? `Adds <b>${a.startMorale}</b> Army Morale` : `Army Morale <b>${a.morale}</b>/${a.startMorale}`}</span><span>${placedN}/${units.length} on table</span></div>
          ${(a.warnings || []).map(w => `<div class="warn">${esc(w)}</div>`).join("")}
          ${(a.skipped || []).length ? `<div class="warn">Not found in the army data, skipped: ${esc(a.skipped.join(", "))}</div>` : ""}
          <details class="deck"><summary>Command deck (${deck.length})</summary>${deck.map(id => { const c = SU.card(id); return `<div title="${esc(c ? c.text : "")}">${esc(c ? c.name : id)}</div>`; }).join("") || `<span class="muted">None</span>`}</details>
          <ul class="roster">${roster}</ul>`
          : `<p class="muted">No army yet.</p>`}
        ${step === "armies" ? `<p><button class="small" data-act="import" data-player="${side.id}"${mate ? ` data-mate="${mate}"` : ""}>${a ? "Replace list" : "Import list"}</button></p>` : ""}
      </section>`;
  }

  function ruleText(name) {
    const base = name.replace(/\s*\(.*\)$/, "");
    for (const sec of ["model", "weapon", "chars", "types"]) {
      const t = RULES[sec] && (RULES[sec][name] || RULES[sec][base] || RULES[sec][base + " (X)"] || RULES[sec][name.replace(/ \S+$/, " X")]);
      if (t) return typeof t === "string" ? t : (t.text || JSON.stringify(t));
    }
    return "";
  }

  // Hover text for a weapon's Ability column: the rule text of every weapon rule it names.
  function abilityText(ab) {
    if (!ab) return "";
    const hits = (RULES.weaponPatterns || []).filter(([re]) => re.test(ab)).map(([, k]) => `${k.replace(/ \(X\)$/, "")}: ${typeof RULES.weapon[k] === "string" ? RULES.weapon[k] : ""}`);
    return hits.length ? hits.join("\n\n") : ab;
  }

  function renderInfo() {
    const u = selection && unitById(selection);
    if (!u) { $("#info").innerHTML = `<h2>Unit</h2><p class="muted">Select a unit on the table or in a roster.</p>`; return; }
    const s = u.stats, h = s.health;
    const formation = u.order === "closed" ? `${u.ranks} ranks of ${u.files}` : `${u.models.filter(m => m.kind !== "engine").length} models, Open Order`;
    const custom = s.custom || {};
    const rules = u.order === "open" ? s.rules.filter(r => r !== "Collision" && r !== "Exposed Flanks") : s.rules;
    const byType = U.typeAbilities(u);
    const tags = [...new Set([...rules, ...Object.keys(byType), ...Object.keys(custom), ...s.chars])];
    const granted = (u.grants || []).map(g => `${g.rule} (from ${SU.card(g.card) ? SU.card(g.card).name : g.card})`);
    $("#info").innerHTML = `
      <h2>${armyChip(u.owner, st().teams ? u.mate : "")}${esc(u.name)}</h2>
      <div class="sub">${esc(u.type)} · ${esc(formation)}${u.mate ? ` · ${esc(SU.commander(st(), u))}, ${esc(st().players[u.owner].name)}` : ""}${u.desc ? ` · ${esc(u.desc)}` : ""}</div>
      <div class="stats">
        <div><b>${SYR_MOVE.moveValue(u)}</b><span>Move${SYR_MOVE.moveValue(u) !== s.move ? " (Phalanx)" : ""}</span></div><div><b>${s.training}</b><span>Training</span></div>
        <div><b>${s.armor.value} <small>(${esc(s.armor.save)})</small></b><span>Armor</span></div>
        <div><b>${h.hp - u.damage}/${h.hp}</b><span>Health${u.healthCat && u.healthCat !== "full" ? ` · ${{ weakened: "Weakened", half: "Half", mass: "Mass Cas." }[u.healthCat]}` : ""}</span></div>
        <div><b>${u.order === "open" && s.unitStrengthOpen != null ? s.unitStrengthOpen : s.unitStrength}</b><span>Unit Str.</span></div>
        <div><b>${s.contribution}</b><span>Morale</span></div>
        <div><b>${s.points}</b><span>Points</span></div>
        <div><b>${h.weakened}/${h.half}/${h.mass}</b><span>Breaks</span></div>
      </div>
      <table class="wpn"><tr><th>Weapon</th><th>L/R</th><th>Acc</th><th>Str</th><th>Ability</th></tr>
        ${Object.entries(s.weapons).map(([n, w]) => `<tr><td>${esc(n)}</td><td>${esc(w.length)}</td><td>${esc(w.accuracy)}</td><td>${esc(w.strength)}</td><td title="${esc(abilityText(w.ability))}" class="${(RULES.weaponPatterns || []).some(([re]) => re.test(w.ability || "")) ? "hastip" : ""}">${esc(w.ability)}</td></tr>`).join("")}</table>
      ${kitPanel(u)}
      <div class="tags">${tags.map(t => `<span title="${esc(custom[t] || byType[t] || ruleText(t) || "See the rulebook")}">${esc(t)}</span>`).join("")}</div>
      ${granted.length ? `<div class="kv">Granted: ${(u.grants || []).map((g, i) => `<b title="${esc(ruleText(g.rule) || "See the card")}">${esc(granted[i])}</b>`).join(", ")}</div>` : ""}
      <div class="kv">Armor: <b>${esc([s.body, s.shield, s.barding].filter(Boolean).join(", ") || "none")}</b></div>
      ${(s.armor.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}
      ${s.armor.mixedNote ? `<div class="kv muted">${esc(s.armor.mixedNote)}</div>` : ""}
      ${s.viaCard ? `<div class="kv muted">Via ${esc(s.viaCard)}</div>` : ""}
      ${u.alive != null && u.alive !== u.modelCount ? `<div class="kv">Models left: <b>${u.alive}</b> of ${u.modelCount}</div>` : ""}
      ${u.tokens.accPen || u.tokens.strPen || u.tokens.trnPen ? `<div class="kv bad">Penalties: ${[u.tokens.accPen ? `${u.tokens.accPen} Accuracy` : "", u.tokens.strPen ? `${u.tokens.strPen} Strength` : "", u.tokens.trnPen ? `${u.tokens.trnPen} Training` : ""].filter(Boolean).join(", ")}</div>` : ""}
      ${u.status === "removed" ? `<div class="kv bad">Removed: ${esc(u.removedWhy || "")}</div>` : ""}
      ${u.status === "table" ? `<div class="kv muted">${st().round ? "Facing" : `Position ${u.x.toFixed(2)}″, ${u.y.toFixed(2)}″ · facing`} ${Math.round(u.facing)}°</div>` : ""}`;
  }

  // Mixed Units with per-model weapons: where each weapon stands (Closed Order, front rank first),
  // or how many carry each (Open Order: the board shows which base is which). While the unit is
  // deploying its owner can swap two models by clicking them; after that the ranks are fixed.
  let arrSel = null;   // { unit, i }: the first model clicked
  function canArrange(u) {
    const s = st();
    return !!u.arrangeable && u.order === "closed" && (manual || u.status === "unplaced" || u.status === "reserve" || (s.phase === "setup" && s.setup.pending === u.id));
  }
  function kitPanel(u) {
    const ms = (u.models || []).filter(m => m.kind === "model");
    if (!ms.some(m => m.kit)) return "";
    const L = U.kitLabels(u), main = m => U.kitMain(u, m);
    const lab = m => { const k = main(m); return k ? [k].concat((m.kit || []).filter(x => x !== k)).map(x => L[x]).join("/") : "–"; };   // e.g. "Te/At": spear and Atlatl
    const legend = Object.entries(L).map(([n, a]) => `<b>${esc(a)}</b> ${esc(n)}`).join(" · ");
    if (u.order !== "closed" || !u.files) {
      const count = {}; ms.forEach(m => { const k = (m.kit || []).join(", ") || "sidearm only"; count[k] = (count[k] || 0) + 1; });
      return `<div class="kv">Models: ${Object.entries(count).map(([k, n]) => `<b>${n}</b> ${esc(k)}`).join(", ")}</div><div class="kv muted">${legend}</div>`;
    }
    const can = canArrange(u), rows = [];
    for (let r = 0; r * u.files < ms.length; r++) {
      rows.push(`<div class="kitrow"><span class="muted">${r === 0 ? "Front" : `Rank ${r + 1}`}</span>${ms.slice(r * u.files, (r + 1) * u.files).map((m, f) => {
        const i = r * u.files + f, on = arrSel && arrSel.unit === u.id && arrSel.i === i;
        return `<button class="kit${on ? " on" : ""}" ${can ? `data-arr="${i}" data-unit="${esc(u.id)}"` : "disabled"} title="${esc((m.kit || []).join(", ") || "sidearm only")}">${esc(lab(m))}</button>`;
      }).join("")}</div>`);
    }
    return `<div class="kits">${rows.join("")}<div class="kv muted">${legend}</div>${can ? `<div class="kv muted">Click two models to swap them. The ranks are fixed once the unit is deployed.</div>` : ""}</div>`;
  }
  $("#info").addEventListener("click", guard("info.click", e => {
    const b = e.target.closest("[data-arr]"); if (!b) return;
    const u = unitById(b.dataset.unit), i = +b.dataset.arr;
    if (!u || !canArrange(u)) return;
    if (!arrSel || arrSel.unit !== u.id) { arrSel = { unit: u.id, i }; render(); return; }
    if (arrSel.i === i) { arrSel = null; render(); return; }
    const n = u.models.filter(m => m.kind === "model").length, order = Array.from({ length: n }, (_, k) => k);
    [order[arrSel.i], order[i]] = [order[i], order[arrSel.i]];
    arrSel = null;
    store.crumb("click", { arrange: u.id });
    act("unit/arrange", withManual({ unit: u.id, order }));
  }));

  // Log lines never reveal secret cards: hand picks only say that a hand was chosen.
  function describe(ev) {
    const s = st(), p = ev.payload || {}, u = p.unit && unitById(p.unit), n = u ? u.name : p.unit;
    const pn = (id, mate) => (s.players[id] ? SU.whoName(s, id, mate) : id);
    const who = p.player && p.slot != null && s.teams ? SU.slotMate(s, p.player, p.slot) : p.mate;   // 2v2: the teammate (a card's slot says whose it is)
    const cardOf = (pl, slot) => { const c = s.players[pl] && s.players[pl].cards && SU.card(s.players[pl].cards.deck[slot]); return c ? c.name : "a card"; };
    const m = p.manual ? " (manual)" : "";
    switch (ev.type) {
      case "player/setArmy": return `${pn(p.player, p.mate)} imported ${p.army.armyName} (${p.army.units.length} units)`;
      case "player/rename": return `${p.player} renamed to ${p.name}`;
      case "unit/place": return `Placed ${n}${m}`;
      case "unit/setPose": return `Moved ${n}${m}`;
      case "unit/bumpPlace": return `${pn(p.player)} placed the Bumped models of ${n}`;
      case "unit/stampedeAssign": return `${pn(p.player)} assigned the leftover Health and Special Characters after the Stampede split`;
      case "unit/halfModels": return `${pn(p.player)} chose which models of ${n} are removed`;
      case "model/setPose": return `Moved a model of ${n}${m}`;
      case "unit/unplace": return `Took back ${n}${m}`;
      case "unit/arrange": return `Arranged the ranks of ${n}${m}`;
      case "unit/setOrder": return `${n} to ${p.order === "open" ? "Open" : "Closed"} Order${m}`;
      case "game/note": return `Note: ${p.text}`;
      case "setup/begin": return `Setup began; ${pn(s.firstPlayer)} is the First Player`;
      case "setup/major": return `${pn(p.player)} chose the Major Terrain ${p.what}: ${p.value}`;
      case "cards/pickHand": return `${pn(p.player, p.mate)} chose their hand`;
      case "cards/play": return `${pn(p.player, who)} played ${cardOf(p.player, p.slot)}`;
      case "cards/respond": return p.slot != null ? `${pn(p.player, who)} played Sappers` : `${pn(p.player)} did not respond`;
      case "terrain/place": return `${pn(p.player)} placed a terrain feature`;
      case "terrain/pass": return `${pn(p.player)} passed`;
      case "deploy/declare": return `${n}: ${p.mode}`;
      case "setup/ready": return `${pn(p.player)} is ready`;
      case "deploy/chooseFirst": return `${pn(p.first)} goes first`;
      case "deploy/bye": return `${pn(p.player)} used a Bye`;
      case "deploy/reserve": return `${n} had no legal spot: into Reserve`;
      case "deploy/confirm": return `${pn(p.player)} confirmed a deployment`;
      case "unit/activate": return `${n}: ${{ standard: "Standard Move", run: "Run", hold: "Hold", testudo: "Testūdō" }[p.plan.action]}${p.plan.steps.length ? ` (${p.plan.steps.length} step${p.plan.steps.length > 1 ? "s" : ""})` : ""}`;
      case "unit/shoot": return `${n} shoots at ${unitById(p.target) ? unitById(p.target).name : p.target} with ${p.weapon}${p.aim ? " (Aim)" : ""}${p.volley ? " (Volley)" : ""}`;
      case "unit/burnFeature": return `${n} shoots Flaming Ammunition at a Flammable Obstacle`;
      case "cards/releaseWagons": return `${pn(p.player)} released the Rolling Wagons`;
      case "cards/releaseBeasts": return `${pn(p.player)} set the ${p.card === "alpm" ? "Fire Oxen" : "Flaming Pigs"} alight`;
      case "unit/holdFire": return `${n} does not shoot`;
      case "unit/charge": return `${n} ${p.feign === "retreat" ? "Feign Retreat at" : p.feign ? "Feign Charge at" : "charges"} ${unitById(p.target) ? unitById(p.target).name : p.target}`;
      case "melee/resolve": return "Melee resolved";
      case "morale/break": return "Break tests";
      case "cards/battle": return `${pn(p.player, who)} played ${cardOf(p.player, p.slot)}`;
      case "unit/concursatio": return `${n}: Concursatio ${p.dist ? `moves ${p.dist}″ away` : "stays"}`;
      case "unit/inspire": return `${n} inspires ${p.target ? (unitById(p.target) || {}).name || p.target : "every friendly unit within 12″"}`;
      case "cards/discard": return `${pn(p.player)} discarded ${(SYR_SETUP.card(p.cardId) || {}).name || p.cardId}`;
      case "unit/goad": return `${n}: ${p.accept ? "chases (goaded)" : "is not goaded"}`;
      case "unit/guardSwap": return `${n} (Guard) swaps Order Tokens with ${unitById(p.with) ? unitById(p.with).name : p.with}`;
      case "musician/choose": return `${pn(p.player)}’s Army Musician: ${p.choice === "none" ? "no change" : p.choice === "charge" ? "Hold → Charge" : "Charge → Hold"}`;
      case "morale/flee": return p.unit ? `${n} flees` : "Flee moves";
      case "unit/rally": return `${n} tries to Rally ${unitById(p.target) ? unitById(p.target).name : p.target}`;
      case "unit/setTokens": return `${n}: tokens set${"action" in p ? ` (Action ${p.action || "none"})` : ""}${"break" in p ? ` (${p.break} Break)` : ""}${m}`;
      case "melee/move": return p.kind === "none" ? "No Combat Move" : `Combat Move: ${n} ${p.kind}${p.target && unitById(p.target) ? ` ${unitById(p.target).name}` : ""}`;
      case "round/start": return `Round ${ev.round + 1} begins`;
      case "reserve/arrive": return `${n} arrives from Reserve`;
      case "reserve/done": return `${pn(p.player)} is done with Reserves`;
      case "orders/assign": return `${pn(p.player, p.mate)} placed their Order Tokens`;
      case "activation/flip": return `${pn(p.player)} flipped ${s.teams ? "their Order Tokens" : "an Order Token"}`;
      case "activation/begin": return `${n} activates`;
      case "activation/pass": return `${pn(p.player)} passed`;
      case "round/advance": return ev.phase === "combat" ? "Morale Phase" : "End of the Round";
      case "setup/oblique": return p.done ? "Oblique Advance finished" : `Oblique Advance: ${n} ${p.offset > 0 ? "+" : ""}${p.offset}″`;
      default: return ev.type;
    }
  }
  // Each line is an event; one that rolled dice or cost Army Morale shows its results under it, in the
  // Battle panel's style. Redrawn only when the events change (a drag redraws the panels all the time).
  let logKey = null;
  function renderLog() {
    const evs = store.events, outs = store.outcomes || [], last = evs[evs.length - 1], key = last ? `${evs.length}|${last.at}|${last.h}|${evs[0].at}` : "";
    if (key === logKey) return;
    logKey = key;
    const el = $("#log"), top = el.scrollTop, tall = el.scrollHeight;
    $("#log-count").textContent = `${evs.length} events`;
    const from = Math.max(0, evs.length - 300);
    el.innerHTML = evs.slice(from).map((ev, k) => {
      let r = { html: "", full: false };
      if (outs[from + k]) try { r = SYR_ROUNDUI.outcomeHtml(st(), outs[from + k]); } catch (e) { store.recordError(e, { where: "log", seq: ev.seq }); }
      const cls = [ev.payload && ev.payload.manual ? "manual" : "", r.html ? "res" : "", ev.type === "round/start" ? "round" : ""].filter(Boolean).join(" ");
      return `<li value="${ev.seq}" class="${cls}" title="${esc(ev.type)} · ${esc(ev.at)} · state ${esc(ev.h)}">${r.full ? "" : `<div class="what">${esc(describe(ev))}</div>`}${r.html}</li>`;
    }).reverse().join("");
    if (top > 4) el.scrollTop = top + el.scrollHeight - tall;   // reading further down: stay there
  }

  // ---------- Import ----------
  function builderLists() {
    const out = [];
    try {
      const cur = JSON.parse(localStorage.getItem("nhb-current") || "null");
      if (cur && cur.units && cur.units.length) out.push({ label: `Current list in the builder${cur.name ? `: ${cur.name}` : ""}`, list: cur });
      const lists = JSON.parse(localStorage.getItem("nhb-lists") || "{}");
      Object.entries(lists).forEach(([name, l]) => out.push({ label: name, list: l }));
    } catch (e) { store.recordError(e, { where: "builderLists" }); }
    return out;
  }
  // Lists to import: the builder's saved lists ("s" + index), then the sample lists by army ("x" + id).
  function openImport(player, mate) {
    importFor = { player, mate: mate || null };
    const lists = builderLists();
    $("#import-who").textContent = SU.whoName(st(), player, mate);
    const saved = lists.length
      ? `<optgroup label="Saved in this browser">${lists.map((l, i) => `<option value="s${i}">${esc(l.label)}</option>`).join("")}</optgroup>`
      : `<option value="" disabled>No saved lists found in this browser</option>`;
    const samples = window.NHB_DATA.armies.map(a => {
      const mine = (st().teams ? SYR_SAMPLES.lists2v2 : SYR_SAMPLES.lists).filter(l => l.armyId === a.id);
      return mine.length ? `<optgroup label="Sample lists: ${esc(a.name)}">${mine.map(l => `<option value="x${esc(l.id)}">${esc(l.name)}</option>`).join("")}</optgroup>` : "";
    }).join("");
    $("#import-saved").innerHTML = `<option value="">Choose…</option>` + saved + samples;
    $("#import-saved")._lists = lists;
    $("#import-json").value = ""; $("#import-err").textContent = ""; $("#import-about").textContent = "";
    $("#import-dlg").showModal();
  }
  function pickedList(v) {
    if (!v) return null;
    if (v[0] === "s") return ($("#import-saved")._lists[+v.slice(1)] || {}).list || null;
    const l = SYR_SAMPLES.byId(v.slice(1));
    return l ? JSON.parse(JSON.stringify(l)) : null;
  }
  $("#import-saved").addEventListener("change", guard("import.pick", () => {
    const v = $("#import-saved").value, l = v[0] === "x" ? SYR_SAMPLES.byId(v.slice(1)) : null;
    let pts = "";
    try { if (l) pts = ` ${U.buildArmy(l, importFor.player).points} pts.`; } catch (e) { store.recordError(e, { where: "import.about" }); }
    $("#import-about").textContent = l ? `${l.about}${pts}` : "";
  }));
  function importList(player, list, mate) {
    const army = U.buildArmy(list, player, mate || undefined);
    const r = act("player/setArmy", mate ? { player, mate, list, army } : { player, list, army });
    if (r.ok) toast(`Imported ${army.armyName}: ${army.units.length} units`);
    return r;
  }
  $("#import-dlg").addEventListener("close", guard("import", () => {
    if ($("#import-dlg").returnValue !== "ok") return;
    const raw = $("#import-json").value.trim(), idx = $("#import-saved").value;
    let list = null;
    try {
      if (raw) list = JSON.parse(raw);
      else list = pickedList(idx);
    } catch (e) { toast("That isn't valid JSON", true); return; }
    if (!list) return;
    importList(importFor.player, list, importFor.mate);
  }));

  // ---------- Player panel events ----------
  $("#players").addEventListener("click", guard("players.click", e => {
    const b = e.target.closest("[data-act]");
    if (b && b.dataset.act === "import") { store.crumb("click", "import"); openImport(b.dataset.player, b.dataset.mate); return; }
    if (b && b.dataset.act === "order") {
      const u = unitById(b.dataset.unit);
      store.crumb("click", { order: u.id });
      if (u.status === "table") act("unit/setOrder", withManual({ unit: u.id, order: "open", models: U.trayModelPoses(u) }));
      else act("unit/setOrder", { unit: u.id, order: u.order === "closed" ? "open" : "closed" });
      return;
    }
    if (b) return;
    const li = e.target.closest("li[data-unit]");
    if (!li) return;
    const u = unitById(li.dataset.unit);
    store.crumb("click", { roster: u.id });
    selection = u.id;
    const ok = canStartPlacing(u);
    if (ok === true) placing = { unitId: u.id, facing: defaultFacing(u.owner) };
    else { placing = null; if (typeof ok === "string") toast(ok); }
    render();
  }));
  $("#players").addEventListener("change", guard("players.change", e => {
    const d = e.target.dataset;
    if (d.act === "mode") { act("deploy/declare", { unit: d.unit, mode: e.target.value }); return; }
    if (d.act !== "rename") return;
    const { player: p, mate } = e.target.closest("[data-player]").dataset, v = e.target.value.trim();
    if (v && e.target.value !== SU.whoName(st(), p, mate)) act("player/rename", mate ? { player: p, mate, name: v } : { player: p, name: v });
  }));

  // ---------- Pointer input on the board ----------
  const evPt = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  // Fingers on the board: one finger works like the mouse; two pinch-zoom and pan. A second finger
  // landing drops any one-finger drag without committing it. After a pinch, the board ignores the
  // fingers until all are lifted.
  const pointers = new Map();
  let gesture = null;
  const touchTol = () => (lastTouch ? 10 / cam.zoom : 0);   // ~10 screen px of slack for a finger
  function startGesture() {
    const [a, b] = [...pointers.values()];
    if (drag && drag.kind !== "pan") store.crumb("gesture", "drag dropped");
    drag = null; SYR_MOVEUI.dropDrag(); canvas.classList.remove("panning");
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    gesture = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), zoom0: cam.zoom, anchor: R.toBoard(cam, mid), done: false };
    drawBoard();
  }
  function moveGesture() {
    const [a, b] = [...pointers.values()];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d = Math.hypot(a.x - b.x, a.y - b.y);
    cam.touched = true;
    cam.zoom = Math.max(4, Math.min(200, gesture.zoom0 * d / gesture.d0));
    cam.x = gesture.anchor.x - mid.x / cam.zoom; cam.y = gesture.anchor.y - mid.y / cam.zoom;
    drawBoard();
  }

  canvas.addEventListener("pointerdown", guard("pointerdown", e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    lastTouch = e.pointerType === "touch";
    const sp = evPt(e);
    pointers.set(e.pointerId, sp);
    if (gesture) return;
    if (pointers.size === 2) { startGesture(); return; }
    if (pointers.size > 2) return;
    const bp = R.toBoard(cam, sp);
    if (e.button === 1 || e.button === 2) { drag = { kind: "pan", sx: sp.x, sy: sp.y, cx: cam.x, cy: cam.y }; canvas.classList.add("panning"); return; }
    if (SYR_MOVEUI.active() && !manual) {
      if (SYR_MOVEUI.pointerDown(bp, moveEvent(e), hitTest(bp, touchTol()), touchTol())) { drawBoard(); return; }
      drag = { kind: "pan", sx: sp.x, sy: sp.y, cx: cam.x, cy: cam.y }; canvas.classList.add("panning"); return;
    }
    const pf = pendingFeature();
    if (pf) {
      act("terrain/place", { player: pf.player, x: bp.x, y: bp.y, facing: featurePose.facing, length: featurePose.length });
      return;
    }
    if (placing) {
      const u = unitById(placing.unitId), p = zonePose(u, poseAt(u, bp.x, bp.y, placing.facing));
      const bad = poseProblem(u, p);
      if (bad) { toast(`Can't place ${u.name}: ${bad}`, true); return; }
      if (st().phase === "reserves" && !manual) {
        const r = act("reserve/arrive", Object.assign({ player: u.owner, unit: u.id }, p));
        if (r.ok) { placing = null; selection = u.id; SYR_MOVEUI.begin(u.id, "standard"); }
        return;
      }
      const r = act("unit/place", withManual(Object.assign({ unit: u.id }, p)));
      if (r.ok) { placing = null; selection = u.id; render(); }
      return;
    }
    const hit = hitTest(bp, touchTol());
    if (hit) {
      selection = hit.unit;
      const u = unitById(hit.unit);
      const bw = !manual && bumpWin();
      if (bw && bw.ctx.bumpPlace === u.id && hit.model != null) {
        const dr = SYR_ROUNDUI.bumpDraft(st()), base = poseOf(u); base.models = dr.models.map(m => Object.assign({}, m));
        drag = { kind: "model", bump: true, unitId: u.id, model: hit.model, start: bp, base, preview: null, moved: false };
      } else if (canDrag(u) && !bw) {
        const single = (e.altKey || tools.single) && u.order === "open";
        drag = { kind: single ? "model" : "unit", unitId: u.id, model: hit.model, start: bp, base: poseOf(u), preview: null, moved: false };
      }
      store.crumb("pick", { unit: u.id, model: hit.model });
      render();
    } else {
      boardTapped();
      if (selection) { selection = null; render(); }
      drag = { kind: "pan", sx: sp.x, sy: sp.y, cx: cam.x, cy: cam.y };
      canvas.classList.add("panning");
    }
  }));

  canvas.addEventListener("pointermove", guard("pointermove", e => {
    const sp = evPt(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, sp);
    if (gesture) { if (!gesture.done && pointers.size >= 2) moveGesture(); return; }
    const bp = R.toBoard(cam, sp);
    mouse = bp;
    if (!drag && e.pointerType !== "touch") { const h = hitTest(bp); hover = h ? h.unit : null; }
    if (SYR_MOVEUI.pointerMove(bp)) { render(); return; }
    if (drag && drag.kind === "pan") {
      cam.touched = true;
      cam.x = drag.cx - (sp.x - drag.sx) / cam.zoom; cam.y = drag.cy - (sp.y - drag.sy) / cam.zoom;
    } else if (drag && (drag.kind === "unit" || drag.kind === "model")) {
      const dx = bp.x - drag.start.x, dy = bp.y - drag.start.y;
      if (Math.hypot(dx, dy) * cam.zoom > 3) drag.moved = true;
      if (drag.moved) {
        const u = unitById(drag.unitId);
        if (drag.kind === "unit") drag.preview = zonePose(u, shiftPose(u, drag.base, dx, dy));
        else { const p = S.clone(drag.base), m = p.models[drag.model]; m.x += dx; m.y += dy; drag.preview = drag.bump ? p : zonePose(u, p, drag.model); }
      }
    }
    drawBoard();
  }));

  function pointerEnd(e) {
    pointers.delete(e.pointerId);
    if (!gesture) return false;
    gesture.done = true;                       // one finger left: wait for it to lift too
    if (!pointers.size) gesture = null;
    return true;
  }
  canvas.addEventListener("pointercancel", guard("pointercancel", e => {
    if (pointerEnd(e)) return;
    drag = null; SYR_MOVEUI.dropDrag(); canvas.classList.remove("panning"); drawBoard();
  }));
  canvas.addEventListener("pointerup", guard("pointerup", e => {
    if (pointerEnd(e)) return;
    if (e.pointerType === "touch") mouse = null;   // no hover position once the finger lifts
    canvas.classList.remove("panning");
    if (SYR_MOVEUI.pointerUp()) return;
    const d = drag; drag = null;
    if (!d || d.kind === "pan" || !d.moved || !d.preview) { drawBoard(); return; }
    const u = unitById(d.unitId);
    if (d.bump) { const m = d.preview.models[d.model]; SYR_ROUNDUI.moveBumpModel(st(), d.model, m.x, m.y); render(); return; }
    const bad = poseProblem(u, d.preview);
    if (bad) { toast(`Can't move ${u.name} there: ${bad}`, true); render(); return; }
    if (d.kind === "unit") act("unit/setPose", withManual(Object.assign({ unit: u.id }, d.preview)));
    else { const m = d.preview.models[d.model]; act("model/setPose", withManual({ unit: u.id, model: d.model, x: m.x, y: m.y, facing: m.facing })); }
  }));
  canvas.addEventListener("pointerleave", () => { mouse = null; drawBoard(); });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("wheel", guard("wheel", e => {
    e.preventDefault();
    cam.touched = true;
    R.zoomAt(cam, evPt(e), Math.exp(-e.deltaY * 0.0015));
    drawBoard();
  }), { passive: false });

  // ---------- Keyboard ----------
  function turnSelected(deg) {
    const pf = pendingFeature();
    if (pf && !T.FEATURES[pf.cardId].rotate) return;
    if (pf) { if (T.FEATURES[pf.cardId].rotate) featurePose.facing = G.norm(featurePose.facing + deg); drawBoard(); return; }
    if (placing) { placing.facing = G.norm(placing.facing + deg); drawBoard(); return; }
    const u = selection && unitById(selection);
    if (!u || u.status !== "table" || !canDrag(u)) return;
    // Deploying (normally, Scouting or Ambushing) a unit may face any direction (#91).
    if (u.order === "closed" && !manual && !inDeploy()) { toast("Turn a Closed Order unit with a move"); return; }
    const p = zonePose(u, turnPose(u, poseOf(u), deg)), bad = poseProblem(u, p);
    if (bad) { toast(`Can't turn ${u.name}: ${bad}`, true); return; }
    act("unit/setPose", withManual(Object.assign({ unit: u.id }, p)));
  }
  function changeLength(d) {
    const pf = pendingFeature(); if (!pf) return;
    const def = T.FEATURES[pf.cardId]; if (!def.adjustLength) return;
    const cur = featurePose.length == null ? def.adjustLength.max : featurePose.length;
    featurePose.length = Math.max(def.adjustLength.min, Math.min(def.adjustLength.max, cur + d));
    toast(`${def.name}: ${featurePose.length}″ long`); drawBoard();
  }
  document.addEventListener("keydown", guard("keydown", e => {
    if ((e.target.matches && e.target.matches("input, textarea, select")) || SYR_SETUPUI.isOpen() || SYR_ROUNDUI.isOpen()) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && e.shiftKey && k === "d") { e.preventDefault(); downloadDebug(); return; }
    if (!mod && !e.altKey && (k === "1" || k === "2")) { togglePanel(k === "1" ? "left" : "right"); return; }
    if (!mod && SYR_MOVEUI.active() && SYR_MOVEUI.key(e)) { e.preventDefault(); return; }
    if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); store.crumb("key", "undo"); store.undo(); return; }
    if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); store.crumb("key", "redo"); store.redo(); return; }
    if (mod) return;
    const step = e.shiftKey ? 15 : 45;
    if (k === "escape") { hidePop(); placing = null; selection = null; render(); }
    else if (k === "q") turnSelected(-step);
    else if (k === "e") turnSelected(step);
    else if (k === "r") turnSelected(180);
    else if (k === "[") changeLength(-1);
    else if (k === "]") changeLength(1);
    else if (k === "f") { cam.touched = false; refit(); drawBoard(); }
    else if ((k === "delete" || k === "backspace") && selection && unitById(selection).status === "table") act("unit/unplace", withManual({ unit: selection }));
  }));

  // ---------- Top bar ----------
  function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  function downloadDebug() {
    store.crumb("click", "debug report");
    const ui = { selection, placing, manual, featurePose, movePlan: SYR_MOVEUI.debug(), camera: Object.assign({}, cam), canvas: { w: canvas.width, h: canvas.height, dpr } };
    download(`syrrhexis-debug-${stamp()}.json`, store.debugReport(ui));
    toast("Debug report downloaded");
  }
  $("#btn-debug").addEventListener("click", guard("debug", downloadDebug));
  $("#btn-undo").addEventListener("click", guard("undo", () => { store.crumb("click", "undo"); store.undo(); }));
  $("#btn-redo").addEventListener("click", guard("redo", () => { store.crumb("click", "redo"); store.redo(); }));
  $("#btn-fit").addEventListener("click", () => { cam.touched = false; refit(); drawBoard(); });
  $("#btn-manual").addEventListener("click", () => { manual = !manual; store.crumb("click", { manual }); toast(manual ? "Manual adjust on: moves are free and flagged in the log" : "Manual adjust off"); render(); });
  $("#btn-save").addEventListener("click", guard("save", () => { store.crumb("click", "save"); download(`syrrhexis-game-${stamp()}.json`, store.saveFile()); }));
  $("#btn-new").addEventListener("click", guard("new", () => {
    if (store.events.length && !confirm("Start a new game? The current one is lost unless you saved it.")) return;
    store.crumb("click", "new game"); selection = placing = null; SYR_AI.setSeat(null); store.newGame();
  }));
  $("#btn-new-ai").addEventListener("click", guard("new ai", () => {
    if (window.SYR_NET && SYR_NET.online()) { toast("The AI can't play online games: leave the online game first", true); return; }
    if (store.events.length && !confirm("Start a new game against the AI? The current one is lost unless you saved it.")) return;
    store.crumb("click", "new game vs AI"); selection = placing = null; store.newGame(); SYR_AI.setSeat("p2");
    toast("The AI plays Player 2. Import a list for each player to begin.");
  }));
  $("#btn-sample").addEventListener("click", guard("sample", () => {
    if (store.events.length && !confirm("Replace the current game with the sample armies?")) return;
    store.crumb("click", "sample game"); selection = placing = null; store.newGame();
    importList("p1", SYR_SAMPLES.p1); importList("p2", SYR_SAMPLES.p2);
  }));
  // 2v2 games (2V2-PLAN.md): four players on one screen. Not online and without the AI for now.
  const teamsOffline = () => { if (window.SYR_NET && SYR_NET.online()) { toast("2v2 games can't be played online yet: leave the online game first", true); return false; } return true; };
  function newTeams() { selection = placing = null; SYR_MOVEUI.cancel(); store.newGame({ teams: true }); }
  $("#btn-new2v2").addEventListener("click", guard("new 2v2", () => {
    if (!teamsOffline() || (store.events.length && !confirm("Start a new 2v2 game? The current one is lost unless you saved it."))) return;
    store.crumb("click", "new 2v2 game"); newTeams();
  }));
  $("#btn-sample2v2").addEventListener("click", guard("sample 2v2", () => {
    if (!teamsOffline() || (store.events.length && !confirm("Replace the current game with a 2v2 sample game?"))) return;
    store.crumb("click", "sample 2v2 game"); newTeams();
    const refused = SYR_SAMPLES.importTeams(store); if (refused.length) toast(refused[0], true);
  }));
  // The AI plays 1v1 only: in a 2v2 game it is never asked what to do next.
  if (window.SYR_AIPLAY) { const next = SYR_AIPLAY.next; SYR_AIPLAY.next = (s, ...rest) => (s && s.teams ? null : next(s, ...rest)); }

  $("#btn-quick").addEventListener("click", guard("quick", () => {
    if (store.events.length && !confirm("Replace the current game with a quick battle?")) return;
    store.crumb("click", "quick battle"); selection = placing = null; SYR_MOVEUI.cancel();
    // Two random sample lists, set up and deployed by the AI (samples.js randomBattle). It takes a
    // few seconds, so say so first and start once the message is on screen.
    toast("Setting up a quick battle…");
    setTimeout(guard("quick.setup", () => {
      store.newGame();
      const r = SYR_SAMPLES.randomBattle(store);
      r.refused.forEach(x => store.crumb("quick battle refused", x));
      if (r.stuck) { store.recordError(new Error(`Quick battle setup stopped: ${r.stuck}`), { where: "quick battle", refused: r.refused.slice(-5) }); toast(`Quick battle setup stopped (${r.stuck}). Use Debug report to send the details.`, true); }
      else toast(`Quick battle: ${r.lists[0].name} against ${r.lists[1].name}. Ready for Round 1.`);
    }), 50);
  }));
  $("#file-load").addEventListener("change", guard("load", e => {
    const f = e.target.files[0]; if (!f) return;
    store.crumb("click", { load: f.name });
    f.text().then(guard("load.parse", txt => {
      const obj = JSON.parse(txt), g = obj && (obj.game || obj);
      if (g && g.initial && g.initial.teams && !teamsOffline()) return;
      const r = store.loadFile(obj);
      selection = placing = null;
      toast(r.mismatches.length ? `Loaded, but ${r.mismatches.length} events replayed differently (see Debug report)` : `Loaded ${store.events.length} events`, !!r.mismatches.length);
    }));
    e.target.value = "";
  }));

  // ---------- Hover text on click or tap ----------
  // Clicking or tapping anything with hover text (rule tags, weapon abilities, deck cards...) in the side
  // panels shows the same text in a small popover that stays until the next click. Touch screens have no
  // hover, and with a mouse the browser hides its own hover text on a click.
  const pop = document.createElement("div");
  pop.className = "tip-pop"; pop.hidden = true; document.body.appendChild(pop);
  let popFor = null;
  function hidePop() { pop.hidden = true; popFor = null; }
  document.addEventListener("click", e => {
    const el = e.target.closest && e.target.closest("#info [title], #setup [title], #players [title], #screen [title]");
    // Buttons and inputs do their own job; only plain text with hover text gets a popover.
    if (!el || el.closest("button, input, select, a, summary, li[data-unit]") || !el.title.trim()) { if (!pop.hidden && !pop.contains(e.target)) hidePop(); return; }
    if (popFor === el) { hidePop(); return; }
    popFor = el; pop.textContent = el.title; pop.hidden = false;
    const r = el.getBoundingClientRect(), W = window.innerWidth;
    pop.style.left = Math.max(8, Math.min(W - pop.offsetWidth - 8, r.left)) + "px";
    const below = r.bottom + 6, h = pop.offsetHeight;
    pop.style.top = (below + h < window.innerHeight - 8 ? below : Math.max(8, r.top - h - 6)) + "px";
  }, true);
  document.addEventListener("scroll", () => { if (!pop.hidden) hidePop(); }, true);

  // ---------- Screen layout (table/LAYOUT-PLAN.md) ----------
  // Per-browser settings, not part of the game: text size, which side panels are open, the action bar.
  const UI_KEY = "syr-table-ui";
  const ui = (() => { let v = null; try { v = JSON.parse(localStorage.getItem(UI_KEY) || "null"); } catch (e) { /* private mode */ } return Object.assign({ scale: "auto", left: true, right: true, drawer: false, actionBar: true, patterns: false, tab: "battle" }, v || {}); })();
  const saveUi = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* private mode */ } };
  const SCALES = { small: 0.875, normal: 1, large: 1.15 };
  const uiScale = () => SCALES[ui.scale] || (window.innerWidth >= 2000 ? SCALES.large : SCALES.normal);
  function applyScale() {
    const v = String(uiScale());
    if (document.documentElement.style.getPropertyValue("--ui-scale") !== v) document.documentElement.style.setProperty("--ui-scale", v);
    $("#ui-scale").value = ui.scale;
  }
  // Layout modes (table/LAYOUT-PLAN.md):
  //   wide   - both side columns beside the board;
  //   narrow - up to 1150px, mouse: the right column is a drawer over the board;
  //   tablet - up to 1150px, touch: the Battle panel on the left, Unit / Rosters / Log as tabs in the drawer;
  //   phone  - under 700px wide or 500px tall: the board, and every panel as a tab in a sheet below
  //            it (beside it in landscape). Experimental.
  const coarseMq = window.matchMedia("(pointer: coarse)");
  function layoutMode() {
    const W = window.innerWidth, H = window.innerHeight;
    if (W < 700 || H < 500) return "phone";
    if (W <= 1150) return coarseMq.matches ? "tablet" : "narrow";
    return "wide";
  }
  const isDrawer = m => m === "narrow" || m === "tablet";
  const TAB_NAMES = { battle: "Battle", unit: "Unit", rosters: "Rosters", log: "Log" };
  const tabsFor = m => (m === "phone" ? ["battle", "unit", "rosters", "log"] : m === "tablet" ? ["unit", "rosters", "log"] : []);
  const tabStrip = document.createElement("nav");
  tabStrip.className = "tabs"; tabStrip.setAttribute("role", "tablist");
  let curMode = null;
  // Put each panel where the mode wants it. Only moves nodes when the mode changes.
  function placePanels(m) {
    if (m === curMode) return;
    curMode = m;
    const L = $("#side-left"), Rt = $("#side-right"), sheet = $("#sheet");
    const setup = $("#setup"), players = $("#players"), info = $("#info"), log = $("#logpanel");
    if (m === "phone") [tabStrip, setup, info, players, log].forEach(n => sheet.appendChild(n));
    else {
      [setup, players].forEach(n => L.appendChild(n));
      [info, log].forEach(n => Rt.appendChild(n));
      if (m === "tablet") { Rt.insertBefore(tabStrip, info); Rt.appendChild(players); }
      else tabStrip.remove();
    }
    ["wide", "narrow", "tablet", "phone"].forEach(k => $("#layout").classList.toggle(k, k === m));
    $("#layout").classList.toggle("tabbed", !!tabsFor(m).length);
    applyTabs();
  }
  function applyTabs() {
    const list = tabsFor(curMode);
    if (!list.includes(ui.tab)) ui.tab = list[0];
    tabStrip.innerHTML = list.map(t => `<button role="tab" data-tab-btn="${t}" aria-selected="${t === ui.tab}" class="${t === ui.tab ? "on" : ""}">${TAB_NAMES[t]}</button>`).join("");
    document.querySelectorAll("[data-tab]").forEach(p => p.classList.toggle("tab-on", p.dataset.tab === ui.tab));
  }
  function showTab(t) { if (ui.tab === t) return; ui.tab = t; applyTabs(); }
  tabStrip.addEventListener("click", e => {
    const b = e.target.closest("[data-tab-btn]"); if (!b) return;
    store.crumb("click", { tab: b.dataset.tabBtn });
    showTab(b.dataset.tabBtn);
    if (curMode === "tablet" && !ui.drawer) { ui.drawer = true; applyPanels(); }
  });

  // Open or closed side panels. In a drawer mode the right panel is a drawer, closed by default.
  function applyPanels() {
    const L = $("#layout"), m = layoutMode();
    placePanels(m);
    L.classList.toggle("left-off", !ui.left);
    L.classList.toggle("right-off", isDrawer(m) ? !ui.drawer : !ui.right);
    document.querySelectorAll(".collapse-h").forEach(b => {
      const left = b.dataset.side === "left", open = left ? ui.left : isDrawer(m) ? ui.drawer : ui.right;
      const what = left ? (m === "tablet" ? "the Battle panel" : "the Battle panel and rosters") : m === "tablet" ? "Unit, Rosters and Log" : "Unit info and the Game log";
      b.title = `${open ? "Hide" : "Show"} ${what} (${left ? 1 : 2})`;
    });
  }
  function togglePanel(side) {
    const m = layoutMode();
    if (m === "phone") return;
    if (side === "left") ui.left = !ui.left;
    else if (isDrawer(m)) ui.drawer = !ui.drawer;
    else ui.right = !ui.right;
    store.crumb("click", { panel: side });
    saveUi(); applyPanels();
  }
  // Selecting a unit shows it: the Unit tab on a phone, the drawer's Unit tab on a tablet.
  let lastSelShown = null;
  function followSelection() {
    if (selection === lastSelShown) return;
    lastSelShown = selection;
    if (!selection) return;
    if (curMode === "phone") showTab("unit");
    else if (curMode === "tablet") { showTab("unit"); if (!ui.drawer) { ui.drawer = true; applyPanels(); } }
  }
  // On a phone, anything that happens in the game brings the Battle tab back (it holds the choices).
  function followGame() { if (curMode === "phone") showTab("battle"); }
  // On a tablet, tapping empty board closes the drawer.
  function boardTapped() { if (curMode === "tablet" && ui.drawer) { ui.drawer = false; applyPanels(); } }
  document.querySelectorAll(".collapse-h").forEach(b => b.addEventListener("click", () => togglePanel(b.dataset.side)));

  // The top bar never clips: when it doesn't fit, groups move into the Menu one at a time: first
  // the less used buttons (#bar-more), then Undo / Redo / Fit / Manual adjust.
  // Measured, so it follows the text size and the button labels.
  const bar = $("#bar");
  const FOLD = [["#bar-more", "#bar-right", "#menu"], ["#bar-main", "#bar", "#phase"]];
  function fitBar() {
    // Everything back in the bar, in order, then fold until it fits.
    FOLD.slice().reverse().forEach(([el, home, before]) => { const n = $(el); if (n.parentElement !== $(home)) $(home).insertBefore(n, $(before)); });
    const slot = $("#menu-slot");
    for (const [el] of FOLD) {
      if (bar.scrollWidth <= bar.clientWidth) break;
      slot.appendChild($(el));
    }
    bar.classList.toggle("folded", slot.children.length > 1);
    document.documentElement.style.setProperty("--bar-h", bar.offsetHeight + "px");
    renderBar();
  }
  const menuList = $("#menu-list");
  function setMenu(open) { menuList.hidden = !open; $("#btn-menu").setAttribute("aria-expanded", String(open)); }
  $("#btn-menu").addEventListener("click", e => { e.stopPropagation(); setMenu(menuList.hidden); });
  document.addEventListener("click", e => {
    if (menuList.hidden || $("#btn-menu").contains(e.target)) return;
    // Clicking a button or link in the menu closes it; the settings and opening New Game or Reference keep it open.
    if (!$("#menu").contains(e.target) || e.target.closest("#menu-slot button, #menu-slot .refmenu-list a")) setMenu(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menuList.hidden) setMenu(false); });
  $("#ui-scale").addEventListener("change", e => { ui.scale = e.target.value; saveUi(); applyScale(); fitBar(); drawBoard(); });
  $("#ui-actionbar").checked = ui.actionBar;
  $("#ui-actionbar").addEventListener("change", e => { ui.actionBar = e.target.checked; saveUi(); render(); });
  $("#ui-patterns").checked = ui.patterns;
  $("#ui-patterns").addEventListener("change", e => { ui.patterns = e.target.checked; saveUi(); render(); });
  // Watch the page's own size (window resize events don't always fire, e.g. under device emulation).
  // onLayout is cheap and changes nothing when nothing changed, so it is safe to call often.
  // It runs again shortly after, because the window's reported width can lag its layout by a frame.
  let layoutTimer = null;
  function layoutNow() { if (ui.scale === "auto") applyScale(); applyPanels(); fitBar(); }
  function onLayout() { layoutNow(); clearTimeout(layoutTimer); layoutTimer = setTimeout(guard("layout", layoutNow), 150); }
  new ResizeObserver(guard("layout", onLayout)).observe(document.body);
  window.addEventListener("resize", guard("layout", onLayout));
  window.SYR_TABLE.ui = ui;
  // The board follows the system's light or dark setting, like the rest of the page (table.css).
  { const mq = window.matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", () => drawBoard()); }

  // ---------- Start ----------
  applyScale(); applyPanels();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitBar());
  SYR_SETUPUI.init({ store, act, toast, render, fail, st });
  if (window.SYR_NET) SYR_NET.init({ store, toast, render });
  if (window.SYR_AI) SYR_AI.init({ store, toast, render });
  // The New Game and Reference menus close after picking something, clicking elsewhere or Escape.
  const refMenus = [...document.querySelectorAll(".refmenu")];
  document.addEventListener("click", e => refMenus.forEach(m => { if (m.open && (!m.contains(e.target) || e.target.closest(".refmenu-list a, .refmenu-list button"))) m.open = false; }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") refMenus.forEach(m => { m.open = false; }); });
  SYR_MOVEUI.init({ store, act, toast, render, fail, st, selection: () => selection });
  SYR_ROUNDUI.init({ store, act, toast, render, fail, st, select: id => { selection = id; render(); }, selection: () => selection });
  let boardW = st().board.w;
  store.subscribe(() => {
    // A different board (2v2 is 6' wide): fit it to the window.
    if (st().board.w !== boardW) { boardW = st().board.w; cam.touched = false; refit(); }
    // A new terrain card to place starts with default settings.
    const pf = pendingFeature(), key = pf ? `${pf.cardId}:${pf.slot}` : null;
    if (key !== featurePose.key) featurePose = { key, facing: pf ? defaultFacing(pf.player) : 0, length: null };
    followGame();
    render();
  });
  // Keep the board fitted to the window until the player pans or zooms by hand.
  const refit = () => R.fit(cam, st().board, canvas.width / dpr, canvas.height / dpr);
  new ResizeObserver(guard("resize", () => { onLayout(); resize(); if (!cam.touched) refit(); drawBoard(); })).observe(canvas.parentElement);
  resize(); refit(); fitBar();
  const auto = store.readAutosave();
  if (auto && auto.events && auto.events.length) {
    try { store.loadFile(auto); toast(`Resumed your last game (${auto.events.length} events)`); }
    catch (e) { store.recordError(e, { where: "autosave restore" }); toast(`Couldn't resume the last game (${e.message}); starting fresh`, true); store.newGame(); }
  }
  render();
})();
