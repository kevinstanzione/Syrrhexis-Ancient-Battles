// Table UI: wires the store, the canvas and the side panels together.
(function () {
  const G = SYR_GEOM, U = SYR_UNITS, S = SYR_STATE, R = SYR_RENDER;
  const RULES = window.NHB_RULES || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const store = S.createStore();
  // For poking at from the browser console while debugging (camera set below).
  window.SYR_TABLE = { store };

  // Catch everything, so a crash always ends up in the debug report.
  window.addEventListener("error", e => store.recordError(e.error || new Error(e.message), { where: "window.onerror", source: e.filename, line: e.lineno, col: e.colno }));
  window.addEventListener("unhandledrejection", e => store.recordError(e.reason instanceof Error ? e.reason : new Error(String(e.reason)), { where: "unhandledrejection" }));
  const guard = (name, fn) => function () { try { return fn.apply(this, arguments); } catch (err) { store.recordError(err, { where: name }); toast(`Something went wrong (${err.message}). Use Debug report to send the details.`, true); render(); } };

  // ---------- UI state (not part of the game) ----------
  const canvas = $("#board"), ctx = canvas.getContext("2d");
  const cam = R.createCamera();
  window.SYR_TABLE.cam = cam;
  let dpr = window.devicePixelRatio || 1;
  let selection = null;          // unit id
  let placing = null;            // { unitId, facing } while dropping a unit from the roster
  let mouse = null;              // last pointer position in board inches
  let drag = null;               // { kind: "pan" | "unit" | "model", ... }
  let importFor = null;
  let hover = null;              // unit id under the pointer

  const st = () => store.state;
  const unitById = id => st().units[id];
  const defaultFacing = owner => (st().players[owner].edge === "bottom" ? 0 : 180);

  // ---------- Toast and hint ----------
  let toastTimer = null;
  function toast(msg, bad) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false; t.classList.toggle("bad", !!bad);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 5000 : 2500);
  }
  function hint() {
    let h = "";
    if (placing) h = "Click to place. Q / E turn 45°, R about face. Esc cancels.";
    else if (selection && unitById(selection) && unitById(selection).status === "table") h = "Drag to move. Q / E turn 45°, R about face. Alt-drag moves one Open Order model. Delete takes it off the table.";
    else h = "Drag the board to pan, scroll to zoom. Pick a unit in a roster to place it.";
    if (mouse && mouse.x >= 0 && mouse.y >= 0 && mouse.x <= st().board.w && mouse.y <= st().board.h) h += `   ·   ${mouse.x.toFixed(1)}″, ${mouse.y.toFixed(1)}″`;
    $("#hint").textContent = h;
  }

  // ---------- Dispatch helper ----------
  function act(type, payload) {
    store.crumb("dispatch", { type });
    const r = store.dispatch(type, payload);
    if (!r.ok) toast(r.error, true);
    return r;
  }

  // ---------- Geometry helpers on live state ----------
  // Unit with a pose applied, without touching the store (for previews and checks).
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
  // Pose that puts a unit's centre at (x, y) with the given facing.
  function poseAt(u, x, y, facing) {
    if (u.order === "closed") return { x, y, facing };
    return { x, y, facing, models: U.layoutOpen(u, x, y, facing) };
  }
  // Translate / rotate an existing pose.
  function shiftPose(u, p, dx, dy) {
    if (u.order === "closed") return { x: p.x + dx, y: p.y + dy, facing: p.facing };
    return { x: p.x + dx, y: p.y + dy, facing: p.facing, models: p.models.map(m => ({ x: m.x + dx, y: m.y + dy, facing: m.facing })) };
  }
  function turnPose(u, p, deg) {
    if (u.order === "closed") return { x: p.x, y: p.y, facing: G.norm(p.facing + deg) };
    const c = { x: p.x, y: p.y };
    return { x: p.x, y: p.y, facing: G.norm(p.facing + deg), models: p.models.map(m => Object.assign(G.rotateAbout(m, c, deg), { facing: G.norm(m.facing + deg) })) };
  }

  // Which placed units overlap another unit or leave the board.
  function problems(units) {
    const fp = units.map(u => ({ id: u.id, polys: U.footprints(u) }));
    const bad = new Set(), b = st().board;
    for (let i = 0; i < fp.length; i++) {
      for (const p of fp[i].polys) if (p.some(q => q.x < -1e-6 || q.y < -1e-6 || q.x > b.w + 1e-6 || q.y > b.h + 1e-6)) bad.add(fp[i].id);
      for (let j = i + 1; j < fp.length; j++) {
        if (fp[i].polys.some(a => fp[j].polys.some(c => G.polysOverlap(a, c)))) { bad.add(fp[i].id); bad.add(fp[j].id); }
      }
    }
    return bad;
  }
  function onTable(except) { return st().unitOrder.map(unitById).filter(u => u.status === "table" && u.id !== except); }
  function poseProblem(u, p) {
    const c = posed(u, p), others = onTable(u.id);
    const b = st().board;
    if (U.footprints(c).some(poly => poly.some(q => q.x < -1e-6 || q.y < -1e-6 || q.x > b.w + 1e-6 || q.y > b.h + 1e-6))) return "off the board";
    const hit = others.find(o => U.footprints(c).some(a => U.footprints(o).some(z => G.polysOverlap(a, z))));
    return hit ? `overlapping ${hit.name}` : null;
  }
  function outsideZone(u, p) {
    const c = posed(u, p), b = st().board, edge = st().players[u.owner].edge;
    return U.footprints(c).some(poly => poly.some(q => edge === "bottom" ? q.y < b.h - b.deployDepth - 1e-6 : q.y > b.deployDepth + 1e-6));
  }

  function hitTest(pt) {
    const order = st().unitOrder.slice().reverse();
    for (const id of order) {
      const u = unitById(id);
      if (u.status !== "table") continue;
      if (u.order === "closed") { if (G.pointInPoly(pt, U.footprints(u)[0])) return { unit: id, model: null }; }
      else {
        const i = u.models.findIndex(m => m.x != null && G.pointInPoly(pt, G.rectCorners(m.x, m.y, m.w, m.d, m.facing)));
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
      // During a drag, draw the dragged unit at its preview pose.
      let view = st();
      if (drag && (drag.kind === "unit" || drag.kind === "model") && drag.preview) {
        view = Object.assign({}, view, { units: Object.assign({}, view.units, { [drag.unitId]: posed(unitById(drag.unitId), drag.preview) }) });
      }
      const overlaps = problems(view.unitOrder.map(id => view.units[id]));
      let ghost = null;
      if (placing && mouse) {
        const u = unitById(placing.unitId), p = poseAt(u, mouse.x, mouse.y, placing.facing);
        ghost = { unit: posed(u, p), overlap: !!poseProblem(u, p) };
      }
      R.draw(ctx, { state: view, cam, selection, hover, ghost, overlaps, dpr });
      hint();
    }));
  }

  function render() {
    renderPlayers(); renderInfo(); renderLog(); renderBar(); drawBoard();
  }

  function renderBar() {
    $("#btn-undo").disabled = !store.canUndo();
    $("#btn-redo").disabled = !store.canRedo();
    const s = st();
    $("#phase").textContent = s.round ? `Round ${s.round} · ${s.phase}` : `Setup · ${s.unitOrder.length} units`;
    const n = store.errors.length, b = $("#err-count");
    b.hidden = !n; b.textContent = n;
  }

  function renderPlayers() {
    const s = st();
    $("#players").innerHTML = Object.values(s.players).map(pl => {
      const a = pl.army;
      const units = s.unitOrder.map(id => s.units[id]).filter(u => u.owner === pl.id);
      const placed = units.filter(u => u.status === "table").length;
      return `<section class="panel player" data-player="${pl.id}">
        <h2><i class="chip" style="background:${pl.color}"></i><input class="name" data-act="rename" value="${esc(pl.name)}" aria-label="Player name"></h2>
        ${a ? `<div class="army-sum"><b>${esc(a.armyName)}</b><span><b>${a.points}</b> pts</span><span>Army Morale <b>${a.startMorale}</b></span><span>${placed}/${units.length} on table</span></div>
          ${(a.warnings || []).map(w => `<div class="warn">${esc(w)}</div>`).join("")}
          ${(a.skipped || []).length ? `<div class="warn">Not found in the army data, skipped: ${esc(a.skipped.join(", "))}</div>` : ""}
          <ul class="roster">${units.map(u => `<li data-unit="${u.id}" class="${u.status} ${selection === u.id ? "sel" : ""} ${placing && placing.unitId === u.id ? "placing" : ""}">
            <span class="nm" title="${esc(u.desc)}">${esc(u.name)}</span>
            ${u.canChooseOrder ? `<button class="small ord" data-act="order" data-unit="${u.id}" ${u.status === "table" && u.order === "open" ? "disabled" : ""} title="Closed or Open Order">${u.order === "closed" ? "Closed" : "Open"}</button>` : ""}
            <span class="st">${u.status === "table" ? "placed" : u.status}</span></li>`).join("")}</ul>`
          : `<p class="muted">No army yet.</p>`}
        <p><button class="small" data-act="import" data-player="${pl.id}" ${s.phase !== "setup" ? "disabled" : ""}>${a ? "Replace list" : "Import list"}</button></p>
      </section>`;
    }).join("");
  }

  function ruleText(name) {
    const base = name.replace(/\s*\(.*\)$/, "");
    const sections = ["model", "weapon", "chars", "types"];
    for (const sec of sections) {
      const t = RULES[sec] && (RULES[sec][name] || RULES[sec][base] || RULES[sec][base + " (X)"] || RULES[sec][name.replace(/ \S+$/, " X")]);
      if (t) return typeof t === "string" ? t : (t.text || JSON.stringify(t));
    }
    return "";
  }

  function renderInfo() {
    const u = selection && unitById(selection);
    if (!u) { $("#info").innerHTML = `<h2>Unit</h2><p class="muted">Select a unit on the table or in a roster.</p>`; return; }
    const s = u.stats, h = s.health, pl = st().players[u.owner];
    const formation = u.order === "closed" ? `${u.ranks} ranks of ${u.files}` : `${u.models.filter(m => m.kind !== "engine").length} models, Open Order`;
    const custom = s.custom || {};
    // Collision and Exposed Flanks only apply on a tray; a Light unit in Open Order loses them.
    const rules = u.order === "open" ? s.rules.filter(r => r !== "Collision" && r !== "Exposed Flanks") : s.rules;
    const tags = [...rules, ...Object.keys(custom), ...s.chars];
    $("#info").innerHTML = `
      <h2><i class="chip" style="background:${pl.color};width:12px;height:12px;border-radius:3px;display:inline-block"></i>${esc(u.name)}</h2>
      <div class="sub">${esc(u.type)} · ${esc(formation)}${u.desc ? ` · ${esc(u.desc)}` : ""}</div>
      <div class="stats">
        <div><b>${s.move}</b><span>Move</span></div><div><b>${s.training}</b><span>Training</span></div>
        <div><b>${s.armor.value} <small>(${esc(s.armor.save)})</small></b><span>Armor</span></div>
        <div><b>${h.hp - u.damage}/${h.hp}</b><span>Health</span></div>
        <div><b>${u.order === "open" && s.unitStrengthOpen != null ? s.unitStrengthOpen : s.unitStrength}</b><span>Unit Str.</span></div>
        <div><b>${s.contribution}</b><span>Morale</span></div>
        <div><b>${s.points}</b><span>Points</span></div>
        <div><b>${h.weakened}/${h.half}/${h.mass}</b><span>Breaks</span></div>
      </div>
      <table class="wpn"><tr><th>Weapon</th><th>L/R</th><th>Acc</th><th>Str</th><th>Ability</th></tr>
        ${Object.entries(s.weapons).map(([n, w]) => `<tr><td>${esc(n)}</td><td>${esc(w.length)}</td><td>${esc(w.accuracy)}</td><td>${esc(w.strength)}</td><td>${esc(w.ability)}</td></tr>`).join("")}</table>
      <div class="tags">${tags.map(t => `<span title="${esc(custom[t] || ruleText(t) || "See the rulebook")}">${esc(t)}</span>`).join("")}</div>
      <div class="kv">Armor: <b>${esc([s.body, s.shield, s.barding].filter(Boolean).join(", ") || "none")}</b></div>
      ${(s.armor.notes || []).map(n => `<div class="kv muted">${esc(n)}</div>`).join("")}
      ${s.armor.mixedNote ? `<div class="kv muted">${esc(s.armor.mixedNote)}</div>` : ""}
      ${s.viaCard ? `<div class="kv muted">Via ${esc(s.viaCard)}</div>` : ""}
      ${u.status === "table" ? `<div class="kv muted">Position ${u.x.toFixed(2)}″, ${u.y.toFixed(2)}″ · facing ${Math.round(u.facing)}°</div>` : ""}
      <div class="kv muted">Unit id ${esc(u.id)} · profile ${esc(u.profileId)}</div>`;
  }

  function describe(ev) {
    const p = ev.payload || {}, u = p.unit && unitById(p.unit), n = u ? u.name : p.unit;
    switch (ev.type) {
      case "player/setArmy": return `${st().players[p.player].name} imported ${p.army.armyName} (${p.army.units.length} units)`;
      case "player/rename": return `${p.player} renamed to ${p.name}`;
      case "unit/place": return `Placed ${n}`;
      case "unit/setPose": return `Moved ${n}`;
      case "model/setPose": return `Moved a model of ${n}`;
      case "unit/unplace": return `Took ${n} off the table`;
      case "unit/setOrder": return `${n} to ${p.order === "open" ? "Open" : "Closed"} Order`;
      case "game/note": return `Note: ${p.text}`;
      default: return ev.type;
    }
  }
  function renderLog() {
    const evs = store.events;
    $("#log-count").textContent = `${evs.length} events`;
    $("#log").innerHTML = evs.slice(-80).reverse().map(ev => `<li value="${ev.seq}" title="${esc(ev.type)} · ${esc(ev.at)} · state ${esc(ev.h)}">${esc(describe(ev))}</li>`).join("");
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
  function openImport(player) {
    importFor = player;
    const lists = builderLists();
    $("#import-who").textContent = st().players[player].name;
    $("#import-saved").innerHTML = lists.length
      ? `<option value="">Choose…</option>` + lists.map((l, i) => `<option value="${i}">${esc(l.label)}</option>`).join("")
      : `<option value="">No saved lists found in this browser</option>`;
    $("#import-saved")._lists = lists;
    $("#import-json").value = ""; $("#import-err").textContent = "";
    $("#import-dlg").showModal();
  }
  function importList(player, list) {
    const army = U.buildArmy(list, player);
    const r = act("player/setArmy", { player, list, army });
    if (r.ok) toast(`Imported ${army.armyName}: ${army.units.length} units`);
    return r;
  }
  $("#import-dlg").addEventListener("close", guard("import", () => {
    if ($("#import-dlg").returnValue !== "ok") return;
    const raw = $("#import-json").value.trim(), idx = $("#import-saved").value;
    let list = null;
    try {
      if (raw) list = JSON.parse(raw);
      else if (idx !== "") list = $("#import-saved")._lists[+idx].list;
    } catch (e) { toast("That isn't valid JSON", true); return; }
    if (!list) return;
    importList(importFor, list);
  }));

  // ---------- Player panel events ----------
  $("#players").addEventListener("click", guard("players.click", e => {
    const b = e.target.closest("[data-act]");
    if (b && b.dataset.act === "import") { store.crumb("click", "import"); openImport(b.dataset.player); return; }
    if (b && b.dataset.act === "order") {
      const u = unitById(b.dataset.unit);
      store.crumb("click", { order: u.id });
      if (u.status === "table") {
        // Light units leave their tray on the table: models start where the tray was.
        act("unit/setOrder", { unit: u.id, order: "open", models: U.trayModelPoses(u) });
      } else act("unit/setOrder", { unit: u.id, order: u.order === "closed" ? "open" : "closed" });
      return;
    }
    const li = e.target.closest("li[data-unit]");
    if (!li || b) return;
    const u = unitById(li.dataset.unit);
    store.crumb("click", { roster: u.id });
    selection = u.id;
    if (u.status !== "table") placing = { unitId: u.id, facing: defaultFacing(u.owner) };
    else placing = null;
    render();
  }));
  $("#players").addEventListener("change", guard("players.change", e => {
    if (e.target.dataset.act !== "rename") return;
    const p = e.target.closest("[data-player]").dataset.player;
    if (e.target.value.trim() && e.target.value !== st().players[p].name) act("player/rename", { player: p, name: e.target.value.trim() });
  }));

  // ---------- Pointer input on the board ----------
  const evPt = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  canvas.addEventListener("pointerdown", guard("pointerdown", e => {
    canvas.setPointerCapture(e.pointerId);
    const sp = evPt(e), bp = R.toBoard(cam, sp);
    if (e.button === 1 || e.button === 2) { drag = { kind: "pan", sx: sp.x, sy: sp.y, cx: cam.x, cy: cam.y }; canvas.classList.add("panning"); return; }
    if (placing) {
      const u = unitById(placing.unitId), p = poseAt(u, bp.x, bp.y, placing.facing);
      const bad = poseProblem(u, p);
      if (bad) { toast(`Can't place ${u.name}: ${bad}`, true); return; }
      const r = act("unit/place", Object.assign({ unit: u.id }, p));
      if (r.ok && outsideZone(u, p)) toast(`${u.name} is outside its deployment zone`);
      if (r.ok) placing = null;
      return;
    }
    const hit = hitTest(bp);
    if (hit) {
      selection = hit.unit;
      const u = unitById(hit.unit);
      const single = e.altKey && u.order === "open";
      drag = { kind: single ? "model" : "unit", unitId: u.id, model: hit.model, start: bp, base: poseOf(u), preview: null, moved: false };
      store.crumb("pick", { unit: u.id, model: single ? hit.model : null });
      render();
    } else {
      if (selection) { selection = null; render(); }
      drag = { kind: "pan", sx: sp.x, sy: sp.y, cx: cam.x, cy: cam.y };
      canvas.classList.add("panning");
    }
  }));

  canvas.addEventListener("pointermove", guard("pointermove", e => {
    const sp = evPt(e), bp = R.toBoard(cam, sp);
    mouse = bp;
    if (!drag) { const h = hitTest(bp); hover = h ? h.unit : null; }
    if (drag && drag.kind === "pan") {
      cam.touched = true;
      cam.x = drag.cx - (sp.x - drag.sx) / cam.zoom; cam.y = drag.cy - (sp.y - drag.sy) / cam.zoom;
    } else if (drag && (drag.kind === "unit" || drag.kind === "model")) {
      const dx = bp.x - drag.start.x, dy = bp.y - drag.start.y;
      if (Math.hypot(dx, dy) * cam.zoom > 3) drag.moved = true;
      if (drag.moved) {
        const u = unitById(drag.unitId);
        if (drag.kind === "unit") drag.preview = shiftPose(u, drag.base, dx, dy);
        else {
          const p = S.clone(drag.base), m = p.models[drag.model];
          m.x += dx; m.y += dy; drag.preview = p;
        }
      }
    }
    drawBoard();
  }));

  canvas.addEventListener("pointerup", guard("pointerup", e => {
    canvas.classList.remove("panning");
    const d = drag; drag = null;
    if (!d || d.kind === "pan" || !d.moved || !d.preview) { drawBoard(); return; }
    const u = unitById(d.unitId);
    const bad = poseProblem(u, d.preview);
    if (bad) { toast(`Can't move ${u.name} there: ${bad}`, true); render(); return; }
    if (d.kind === "unit") act("unit/setPose", Object.assign({ unit: u.id }, d.preview));
    else { const m = d.preview.models[d.model]; act("model/setPose", { unit: u.id, model: d.model, x: m.x, y: m.y, facing: m.facing }); }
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
    if (placing) { placing.facing = G.norm(placing.facing + deg); drawBoard(); return; }
    const u = selection && unitById(selection);
    if (!u || u.status !== "table") return;
    const p = turnPose(u, poseOf(u), deg), bad = poseProblem(u, p);
    if (bad) { toast(`Can't turn ${u.name}: ${bad}`, true); return; }
    act("unit/setPose", Object.assign({ unit: u.id }, p));
  }
  document.addEventListener("keydown", guard("keydown", e => {
    if (e.target.matches("input, textarea, select")) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && e.shiftKey && k === "d") { e.preventDefault(); downloadDebug(); return; }
    if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); store.crumb("key", "undo"); store.undo(); return; }
    if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); store.crumb("key", "redo"); store.redo(); return; }
    if (mod) return;
    if (k === "escape") { placing = null; selection = null; render(); }
    else if (k === "q") turnSelected(-45);
    else if (k === "e") turnSelected(45);
    else if (k === "r") turnSelected(180);
    else if (k === "f") { cam.touched = false; refit(); drawBoard(); }
    else if ((k === "delete" || k === "backspace") && selection && unitById(selection).status === "table") act("unit/unplace", { unit: selection });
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
    const ui = { selection, placing, camera: Object.assign({}, cam), canvas: { w: canvas.width, h: canvas.height, dpr } };
    download(`syrrhexis-debug-${stamp()}.json`, store.debugReport(ui));
    toast("Debug report downloaded");
  }
  $("#btn-debug").addEventListener("click", guard("debug", downloadDebug));
  $("#btn-undo").addEventListener("click", guard("undo", () => { store.crumb("click", "undo"); store.undo(); }));
  $("#btn-redo").addEventListener("click", guard("redo", () => { store.crumb("click", "redo"); store.redo(); }));
  $("#btn-fit").addEventListener("click", () => { cam.touched = false; refit(); drawBoard(); });
  $("#btn-save").addEventListener("click", guard("save", () => { store.crumb("click", "save"); download(`syrrhexis-game-${stamp()}.json`, store.saveFile()); }));
  $("#btn-new").addEventListener("click", guard("new", () => {
    if (store.events.length && !confirm("Start a new game? The current one is lost unless you saved it.")) return;
    store.crumb("click", "new game"); selection = placing = null; store.newGame();
  }));
  $("#btn-sample").addEventListener("click", guard("sample", () => {
    if (store.events.length && !confirm("Replace the current game with the sample armies?")) return;
    store.crumb("click", "sample game"); selection = placing = null; store.newGame();
    importList("p1", SYR_SAMPLES.p1); importList("p2", SYR_SAMPLES.p2);
  }));
  $("#file-load").addEventListener("change", guard("load", e => {
    const f = e.target.files[0]; if (!f) return;
    store.crumb("click", { load: f.name });
    f.text().then(guard("load.parse", txt => {
      const r = store.loadFile(JSON.parse(txt));
      selection = placing = null;
      toast(r.mismatches.length ? `Loaded, but ${r.mismatches.length} events replayed differently (see Debug report)` : `Loaded ${store.events.length} events`, !!r.mismatches.length);
    }));
    e.target.value = "";
  }));

  // ---------- Start ----------
  store.subscribe(() => render());
  // Keep the board fitted to the window until the player pans or zooms by hand.
  const refit = () => R.fit(cam, st().board, canvas.width / dpr, canvas.height / dpr);
  new ResizeObserver(guard("resize", () => { resize(); if (!cam.touched) refit(); drawBoard(); })).observe(canvas.parentElement);
  resize(); refit();
  const auto = store.readAutosave();
  if (auto && auto.events && auto.events.length) {
    try { store.loadFile(auto); toast(`Resumed your last game (${auto.events.length} events)`); }
    catch (e) { store.recordError(e, { where: "autosave restore" }); toast("Couldn't resume the last game; starting fresh", true); }
  }
  render();
})();
