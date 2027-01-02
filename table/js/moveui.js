// Movement UI: plans a unit's activation step by step, previews it with the same simulation the
// reducer uses, and sends one "unit/activate" event when the player finishes.
window.SYR_MOVEUI = (function () {
  const G = SYR_GEOM, M = SYR_MOVE, U = SYR_UNITS;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const f1 = v => (Math.round(v * 10) / 10).toString();
  let ctx = null;
  let plan = null;       // { unitId, action, steps }
  let drag = null;       // { kind: "fwd" | "model" | "group", start, i, preview step }
  let lastSim = null;

  const st = () => ctx.st();
  const active = () => !!plan;
  const unit = () => plan && st().units[plan.unitId];

  function begin(unitId, action) {
    plan = { unitId, action, steps: [] }; selModel = null;
    ctx.store.crumb("move", { begin: unitId, action });
    ctx.render();
  }
  // Strict movement (a game option, RULINGS #59 to #61): no takebacks once a step has begun.
  const strict = () => !!(st().options && st().options.strictMoves);
  const closedPlan = () => { const u = unit(); return u && u.order === "closed" && !plan.steps.some(x => x.t === "open"); };
  function cancel() {
    if (strict() && plan && plan.steps.length) { ctx.toast("Strict movement: the declared action can't be changed once a step has begun (#61)"); return; }
    plan = null; drag = null; ctx.render();
  }
  // #61: a started forward move goes at least 0.5", or as far as it legally can if that is less.
  function commitForward() {
    const l = plan.steps[plan.steps.length - 1];
    if (!strict() || !l || l.t !== "fwd" || l.d >= 0.5 - 1e-9) return;
    const pre = plan.steps.slice(0, -1);
    for (let d = 0.5; d > l.d + 1e-9; d = Math.round((d - 0.05) * 100) / 100) {
      const r = M.simulate(st(), plan.unitId, { action: plan.action, steps: pre.concat([{ t: "fwd", d }]) });
      if (!r.pathErrors.length) { l.d = d; return; }
    }
  }
  let selModel = null;   // Open Order: a model clicked (not dragged); Q / E then turn just it
  const specialMade = () => !!plan && plan.steps.some(x => x.t === "special");
  const AFTER_SPECIAL = "A Special Move ends the Movement Step: undo it (Backspace) to move or turn further";
  function push(step) {
    if (step.t !== "special" && specialMade()) { ctx.toast(AFTER_SPECIAL); ctx.render(); return; }
    if (strict() && closedPlan()) {
      const l = plan.steps[plan.steps.length - 1];
      // Editing the current forward move, not a new step.
      if (step.t === "fwd" && l && l.t === "fwd") { l.d = Math.round((l.d + step.d) * 100) / 100; ctx.render(); return; }
      commitForward();
      if (step.t === "turn" || step.t === "about") {
        // #61 (e): a turn can't be started if it can't be paid for.
        const r = M.simulate(st(), plan.unitId, { action: plan.action, steps: plan.steps.concat([step]) });
        if ((r.spent || 0) > (r.allowance || 0) + 1e-6) { ctx.toast("Strict movement: not enough Move left to pay for that (#61)"); ctx.render(); return; }
      }
    }
    if (strict() && !closedPlan() && step.t === "model") {
      // #60: a model is final once another model has moved after it.
      const mine = plan.steps.map((x, k) => (x.t === "model" && x.i === step.i ? k : -1)).filter(k => k >= 0).pop();
      if (mine != null && plan.steps.slice(mine + 1).some(x => (x.t === "model" && x.i !== step.i) || x.t === "group")) { ctx.toast("Strict movement: that model is final, another model has moved since (#60)"); ctx.render(); return; }
    }
    plan.steps.push(step); ctx.store.crumb("move", { step: step.t }); ctx.render();
  }
  function undoStep() {
    if (strict() && plan && plan.steps.length) { ctx.toast("Strict movement: steps can't be taken back (#61); edit the current step instead"); return; }
    if (plan && plan.steps.length) { plan.steps.pop(); ctx.render(); }
  }
  // #59 (strict): a move that can't end legally goes back to the start and the Movement Step ends.
  function returnToStart() { const r = ctx.act("unit/activate", { unit: plan.unitId, plan: { action: plan.action, steps: [] } }); if (r.ok) { plan = null; drag = null; ctx.render(); } }
  function finish() {
    commitForward();
    const r = ctx.act("unit/activate", { unit: plan.unitId, plan: { action: plan.action, steps: plan.steps } });
    if (r.ok) { plan = null; drag = null; ctx.render(); }
  }

  // Simulation of the plan, including a step being dragged right now.
  function simulate() {
    if (!plan) return null;
    const steps = drag && drag.preview ? plan.steps.concat([drag.preview]) : plan.steps;
    lastSim = M.simulate(st(), plan.unitId, { action: plan.action, steps });
    return lastSim;
  }

  // ---------- Board input (called by app.js) ----------
  // tol (inches): touch slack, so a finger next to a model still picks it.
  function pointerDown(bp, e, hit, tol) {
    if (!plan) return false;
    const u = unit();
    if (plan.action === "hold" && u.order === "closed") return false;
    const sim = simulate(), v = sim && sim.unit;
    if (!v) return true;
    if (v.order === "closed") {
      if (!near(bp, U.footprints(v)[0], tol)) return false;     // empty board: let the app pan
      if (specialMade()) { ctx.toast(AFTER_SPECIAL); return true; }
      drag = { kind: "fwd", start: bp, facing: v.facing, preview: null };
      return true;
    }
    // Open Order: grab the model under the pointer (in its planned position).
    let i = v.models.findIndex(m => m.x != null && G.pointInPoly(bp, G.rectCorners(m.x, m.y, m.w, m.d, m.facing)));
    if (i < 0 && tol) i = v.models.findIndex(m => m.x != null && near(bp, G.rectCorners(m.x, m.y, m.w, m.d, m.facing), tol));
    if (i < 0) { if (selModel != null) { selModel = null; ctx.render(); } return false; }
    if (plan.action === "hold") { selModel = selModel === i ? null : i; ctx.render(); return true; }
    if (specialMade()) { ctx.toast(AFTER_SPECIAL); return true; }
    drag = e.shiftKey ? { kind: "group", start: bp, preview: null } : { kind: "model", i, start: bp, from: { x: v.models[i].x, y: v.models[i].y }, preview: null };
    return true;
  }
  function near(bp, poly, tol) {
    if (G.pointInPoly(bp, poly)) return true;
    for (let a = 0; tol && a < 360; a += 45) { const r = G.rad(a); if (G.pointInPoly({ x: bp.x + Math.cos(r) * tol, y: bp.y + Math.sin(r) * tol }, poly)) return true; }
    return false;
  }
  // A second finger landed: forget the drag in progress without adding a step.
  function dropDrag() { if (drag) { drag = null; if (ctx) ctx.render(); } }
  function pointerMove(bp) {
    if (!plan || !drag) return false;
    const dx = bp.x - drag.start.x, dy = bp.y - drag.start.y;
    if (drag.kind === "fwd") {
      const f = G.forward(drag.facing), d = Math.max(0, dx * f.x + dy * f.y);
      drag.preview = d > 0.02 ? { t: "fwd", d: Math.round(d * 20) / 20 } : null;
    } else if (drag.kind === "group") drag.preview = Math.hypot(dx, dy) > 0.02 ? { t: "group", dx: Math.round(dx * 20) / 20, dy: Math.round(dy * 20) / 20 } : null;
    else drag.preview = Math.hypot(dx, dy) > 0.02 ? { t: "model", i: drag.i, x: drag.from.x + dx, y: drag.from.y + dy } : null;
    // Keep it where the rules allow: the legal spot closest to the pointer.
    if (drag.preview) drag.preview = M.fitStep(st(), plan.unitId, { action: plan.action, steps: plan.steps }, drag.preview, drag.memo = drag.memo || {});
    return true;
  }
  function pointerUp() {
    if (!plan || !drag) return false;
    const p = drag.preview, d0 = drag; drag = null;
    if (!p && !d0.memo && d0.kind === "model") selModel = selModel === d0.i ? null : d0.i;   // a click picks the model (again: unpicks it)
    if (p) push(p); else ctx.render();
    return true;
  }
  function key(e) {
    if (!plan) return false;
    const k = e.key.toLowerCase(), u = unit(), sim = lastSim || simulate(), closed = sim && sim.unit && sim.unit.order === "closed";
    if (k === "escape") { cancel(); return true; }
    if (k === "enter") { finish(); return true; }
    if (k === "backspace" || k === "delete") { undoStep(); return true; }
    if (k === "q" || k === "e") {
      if (closed) {
        const dir = k === "q" ? "L" : "R";
        // Shift+Q / E turn 5° (like Shift+W): it grows the last turn if it went the same way, and
        // takes 5° off it if it went the other way (taking the last 5° off removes the turn).
        if (e.shiftKey) {
          const ld = lastTurnDir();
          if (ld === dir && lastTurn().deg < 45) { trimTurn(5); ctx.render(); }
          else if (ld && ld !== dir) { if (lastTurn().deg <= 5 && !strict()) undoStep(); else { trimTurn(-5); ctx.render(); } }
          else push({ t: "turn", dir, deg: 5 });
        } else push({ t: "turn", dir, deg: 45 });
      } else if (sim && sim.unit) {
        // A picked model turns on its own; otherwise every model turns. Shift: 5° instead of 45°.
        const i = selModel != null && sim.unit.models[selModel] && sim.unit.models[selModel].x != null ? selModel : -1;
        const fNow = sim.unit.models[i < 0 ? 0 : i].facing, deg = e.shiftKey ? 5 : 45;
        push({ t: "face", i, facing: G.norm(fNow + (k === "q" ? -deg : deg)) });
      }
      return true;
    }
    if (k === "r" && closed) { push({ t: "about" }); return true; }
    if ((k === "a" || k === "d") && closed && canSide()) { side(k === "a" ? "L" : "R", e.shiftKey ? 0.5 : 1); return true; }
    if (k === "w" && plan.action !== "hold") { forward(e.shiftKey ? "half" : "full"); return true; }
    return !!u;
  }

  // W: forward the full amount left. Shift+W: ½" more. Both extend the current forward step
  // instead of adding a new one: it is the same part of the move, so it isn't rounded.
  // If the full amount ends somewhere illegal, stop at the furthest legal point instead.
  function forward(mode) {
    if (specialMade()) { ctx.toast(AFTER_SPECIAL); return; }
    const u = unit(), steps = plan.steps, last = steps[steps.length - 1];
    const sim0 = simulate(); if (!sim0 || !sim0.unit) return;
    const closed = sim0.unit.order === "closed";
    const facing = closed ? sim0.unit.facing : sim0.unit.models[0].facing;
    const f = G.forward(facing);
    // The step being extended, if the last one already goes straight ahead.
    const extends_ = last && (closed ? last.t === "fwd" : (last.t === "group" && Math.abs(last.dx * f.y - last.dy * f.x) < 1e-6 && last.dx * f.x + last.dy * f.y > 0));
    const prefix = extends_ ? steps.slice(0, -1) : steps.slice();
    const base = !extends_ ? 0 : closed ? last.d : Math.hypot(last.dx, last.dy);
    const make = D => prefix.concat(D > 0 ? [closed ? { t: "fwd", d: round(D) } : { t: "group", dx: round(f.x * D), dy: round(f.y * D) }] : []);
    const test = D => M.simulate(st(), plan.unitId, { action: plan.action, steps: make(D) });
    // Legal for W: nothing wrong along the path, and no end-of-move problem that wasn't already
    // there (a skirmisher left out of Cohesion part-way through the plan doesn't stop W).
    const before = new Set(test(base).endIssues);
    const legal = D => { const r = test(D); return !r.pathErrors.length && r.endIssues.every(x => before.has(x)); };
    let D;
    if (mode === "half") D = base + 0.5;
    else {
      const pre = M.simulate(st(), plan.unitId, { action: plan.action, steps: prefix });
      D = Math.max(base, Math.floor((pre.remaining || 0) * 100 + 1e-6) / 100);
      if (D > base && !legal(D)) {
        // Furthest legal distance, in 0.05" steps (legality is not monotonic near units, so walk down).
        let best = base;
        for (let x = D; x > base; x = Math.round((x - 0.05) * 100) / 100) if (legal(x)) { best = x; break; }
        D = best;
      }
    }
    if (D <= base + 1e-9) { ctx.toast(mode === "half" ? "No room to move" : "No legal move further forward"); return; }
    plan.steps = make(D);
    ctx.store.crumb("move", { forward: mode, d: round(D) });
    ctx.render();
  }
  const round = v => Math.round(v * 100) / 100;
  // Closed Order sidestep (#87): Standard Move only, not Chariots, Elephants or war engines. A
  // sidestep the same way as the last step makes that step longer (one part of the move).
  function canSide() { const u = unit(); return plan.action === "standard" && u && !u.isWarmachine && !["Chariot", "Elephant", "Warmachine"].includes(M.family(u.type)); }
  function side(dir, d) {
    if (specialMade()) { ctx.toast(AFTER_SPECIAL); return; }
    const l = plan.steps[plan.steps.length - 1];
    if (l && l.t === "side" && l.dir === dir) { l.d = round(l.d + d); ctx.render(); return; }
    if (l && l.t === "side" && l.dir !== dir && !strict()) { l.d = round(l.d - d); if (l.d <= 1e-9) plan.steps.pop(); ctx.render(); return; }
    push({ t: "side", dir, d });
  }

  // ---------- Drawing (app.js merges this into the view) ----------
  function view(state) {
    if (!plan) return null;
    const sim = simulate();
    if (!sim || !sim.unit) return null;
    const units = Object.assign({}, state.units, { [plan.unitId]: sim.unit });
    return { state: Object.assign({}, state, { units }), start: state.units[plan.unitId], sweeps: sim.sweeps, bad: sim.pathErrors.length > 0, selModel: selModel != null && sim.unit.order === "open" ? { unit: plan.unitId, i: selModel } : null };
  }

  // ---------- Panel ----------
  function render() {
    const el = $("#setup"), s = st();
    if (!el || !plan) return false;
    let body = `<h2>Round ${s.round} <small>${s.phase === "reserves" ? "Arriving from Reserve" : "Movement Step"}</small></h2>`;
    {
      const u = unit(), sim = simulate(), closed = sim.unit && sim.unit.order === "closed";
      const hasMus = u.stats.chars.includes("Musician");
      const cmds = s.unitOrder.map(id => s.units[id]).filter(o => o.owner === u.owner && o.status === "table" && o.stats.chars.includes("Commander")), cmd = cmds.length > 0;
      const specials = plan.steps.filter(x => x.t === "special").map(x => x.by);
      body += `<p><b>${esc(u.name)}</b>: ${{ standard: "Standard Move", run: "Run", hold: "Hold", testudo: "Testūdō (Hold, up to half its Move)" }[plan.action]}</p>`;
      body += `<div class="meter-row"><span>Allowance <b>${f1(sim.allowance || 0)}″</b></span><span>Spent <b>${closed ? f1(sim.spent || 0) : f1(Math.max(0, ...(sim.modelSpent || [0])) + (sim.flags.leftTray ? sim.spent : 0))}″</b></span><span>Left <b>${f1(sim.remaining || 0)}″</b></span></div>`;
      if (plan.action !== "hold" && specials.length) body += `<p class="muted">Special Move made: it ends the Movement Step${specials.length < 2 && hasMus && cmd ? " (the other Special Move may still combine with it)" : ""}. Undo it (Backspace) to move or turn further.</p>`;
      else if (plan.action !== "hold") {
        body += closed
          ? `<p class="muted">Drag the tray forward, or W to go the full amount (Shift+W: ½″ more). Q / E turn 45°, Shift+Q / E turn 5° (adding to or taking off the last turn; the −5° / +5° buttons trim it too, Musician turns included), R about face, A / D sidestep 1″ (Shift: ½″; 2″ of allowance per 1″, Standard Move only), Backspace undoes a step.</p>
             <div class="choice"><button class="small" data-mv="turn" data-dir="L">⟲ Turn left</button><button class="small" data-mv="turn" data-dir="R">Turn right ⟳</button><button class="small" data-mv="about">About Face</button>${canSide() ? `<button class="small" data-mv="side" data-dir="L">← Sidestep 1″</button><button class="small" data-mv="side" data-dir="R">Sidestep 1″ →</button>` : ""}${u.canChooseOrder && u.order === "closed" && !plan.steps.some(x => x.t === "open") ? `<button class="small" data-mv="open">Leave tray (½ allowance)</button>` : ""}</div>`
          : `<p class="muted">Drag a model to move it; Shift-drag moves them all. W moves them all forward the full amount (Shift+W: ½″ more). Q / E turn every model 45° in place (free); click a model first to turn just that one (Shift+Q / E: 5°). Backspace undoes a step.</p>`;
      } else body += `<p class="muted">Holding: the unit stays put${u.order === "open" ? " (models may turn in place with Q / E; click a model first to turn just that one)" : ""}.</p>`;
      if (!closed && selModel != null) body += `<p class="muted">Model ${selModel + 1} picked: Q / E turn only it. Click it again, or empty ground, to turn them all.</p>`;
      const trum = plan.action === "hold" && hasMus && SYR_CARDS.trumpets(s, u);   // Trumpets of the Divisions
      if ((plan.action === "standard" && (hasMus || cmd)) || trum) {
        const opts = closed
          ? (["Chariot", "Elephant"].includes(M.family(u.type)) ? [["fwd", "1″ forward"], ["back", "1″ back"]] : [["fwd", "↑ 1″"], ["back", "↓ 1″"], ["left", "← 1″"], ["right", "→ 1″"], ["turnL", "⟲ turn"], ["turnR", "turn ⟳"]])
          : [["toward", "1″ toward the enemy"], ["away", "1″ away"]];
        [["musician", hasMus, trum ? "Musician (Trumpets: up to 2″, keeps Hold)" : "Musician"], ...(s.teams && cmds.length > 1 ? cmds.map(c => ["commander", !trum, `Commander order from ${esc(c.name)}`, c.id]) : [["commander", cmd && !trum, "Commander order"]])].forEach(([by, has, label, cid], i) => {
          if (!has) return;
          if (cid && specials.includes(by)) { if (i === 1) body += `<p class="muted">Commander order used.</p>`; return; }
          body += specials.includes(by) ? `<p class="muted">${label} used.</p>` : `<div class="choice"><span>${label}</span>${opts.map(([m, l]) => `<button class="small" data-mv="special" data-by="${by}" data-move="${m}"${cid ? ` data-cmd="${esc(cid)}"` : ""}>${l}</button>`).join("")}</div>`;
        });
      }
      // The Straight Road (#95): up to 2" more along the road at the end of a Standard Move or Run.
      const roadF = (plan.action === "standard" || plan.action === "run") && !specials.length && M.roadUnder(s, u);
      const roadStep = plan.steps.find(x => x.t === "road");
      if (roadStep) body += `<div class="choice"><span>Straight Road: <b>${f1(roadStep.d)}″</b> more along the road (up to 2″)</span><button class="small" data-mv="roadtrim" data-by="-0.25" ${roadStep.d <= 0.25 ? "disabled" : ""}>−¼″</button><button class="small" data-mv="roadtrim" data-by="0.25" ${roadStep.d >= 2 ? "disabled" : ""}>+¼″</button></div>`;
      else if (roadF) {
        const ax = G.forward(roadF.facing), toward = (s.players[u.owner].edge === "bottom" ? -1 : 1) * ax.y >= 0 ? 1 : -1;
        body += `<div class="choice"><span>Straight Road (at the end of the move)</span>${closed ? `<button class="small" data-mv="road">2″ more ahead</button>` : `<button class="small" data-mv="road" data-dir="${toward}">2″ toward the enemy</button><button class="small" data-mv="road" data-dir="${-toward}">2″ away</button>`}</div>`;
      }
      const lt = lastTurn(), ltd = lt ? (lt.deg != null ? lt.deg : 45) : 0, strictOn = strict();
      if (lt) body += `<div class="choice"><span>Last turn: <b>${ltd}°</b></span><button class="small" data-mv="trim" data-by="-5" ${ltd <= (strictOn ? 0 : 5) ? "disabled" : ""}>−5°</button><button class="small" data-mv="trim" data-by="5" ${ltd >= 45 ? "disabled" : ""}>+5°</button></div>`;
      const lf = strictOn && closed && plan.steps[plan.steps.length - 1];
      if (lf && lf.t === "fwd") body += `<div class="choice"><span>Forward: <b>${f1(lf.d)}″</b></span><button class="small" data-mv="fwdtrim" data-by="-0.25" ${lf.d <= 0.5 ? "disabled" : ""}>−¼″</button><button class="small" data-mv="fwdtrim" data-by="0.25">+¼″</button></div>`;
      if (strictOn) body += `<p class="muted"><b>Strict movement</b>: begun steps can't be taken back; only the current step can be edited.</p>`;
      const ls = lastShift();
      if (ls) { const mx = shiftMax(ls), dd = ls.d != null ? ls.d : mx; body += `<div class="choice"><span>${ls.by === "musician" ? "Musician" : "Commander"} move: <b>${f1(dd)}″</b> (up to ${mx}″)</span><button class="small" data-mv="shift" data-by="-0.25" ${dd <= 0.25 ? "disabled" : ""}>−¼″</button><button class="small" data-mv="shift" data-by="0.25" ${dd >= mx ? "disabled" : ""}>+¼″</button></div>`; }
      sim.notes.forEach(n => { body += `<div class="kv muted">${esc(n)}</div>`; });
      if (sim.effects.breakTokens) body += `<div class="kv bad">Gains ${sim.effects.breakTokens} Break Token${sim.effects.breakTokens > 1 ? "s" : ""}</div>`;
      sim.effects.hits.forEach(h => { body += `<div class="kv bad">Suffers ${h.n} hit${h.n > 1 ? "s" : ""} at Strength ${h.strength} (${esc(h.why)})</div>`; });
      // Path problems are shown at once; where the move ends is only checked when finishing.
      if (sim.pathErrors.length) body += `<ul class="probs">${sim.pathErrors.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
      if (sim.endIssues.length) body += `<div class="pending"><b>Before you finish</b><ul>${sim.endIssues.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
      if (sim.ok) body += `<p class="good">Legal move.</p>`;
      if (strictOn && closed && !sim.ok && plan.steps.length) body += `<div class="pending">If these steps can't end legally whatever you edit, the move is undone (#59): <button data-mv="restart">Return to start and end the Movement Step</button></div>`;
      body += `<p><button class="primary" data-mv="finish" ${sim.ok ? "" : `disabled title="${esc(sim.errors.join("; "))}"`}>Finish (Enter)</button> <button data-mv="undo" ${plan.steps.length && !strictOn ? "" : "disabled"}>Undo step</button> <button data-mv="cancel" ${strictOn && plan.steps.length ? "disabled" : ""}>Cancel (Esc)</button></p>`;
      body += `<p class="muted">Steps: ${plan.steps.length ? plan.steps.map(describeStep).join(" → ") : "none yet"}</p>`;
    }
    el.innerHTML = body;
    return true;
  }
  // The last step, if it is a turn that can be trimmed (a Turn Template turn, or a Musician or Commander turn).
  function lastTurn() { const l = plan && plan.steps[plan.steps.length - 1]; return l && (l.t === "turn" || (l.t === "special" && /^turn/.test(l.move))) ? l : null; }
  function lastTurnDir() { const l = lastTurn(); return !l ? null : l.t === "turn" ? l.dir : l.move === "turnL" ? "L" : "R"; }
  // Make the last turn bigger (+) or smaller (-), 5° to 45°.
  function trimTurn(by) { const l = lastTurn(); if (!l) return false; l.deg = Math.max(strict() ? 0 : 5, Math.min(45, (l.deg != null ? l.deg : 45) + by)); return true; }
  // Strict: the current forward move's distance can be edited, never below the 0.5" minimum.
  function trimForward(by) { const l = plan.steps[plan.steps.length - 1]; if (!l || l.t !== "fwd") return false; l.d = Math.max(0.5, Math.round((l.d + by) * 100) / 100); return true; }
  // The last step, if it is a Musician or Commander shift (up to 1", #54): its distance can be trimmed.
  function lastShift() { const l = plan && plan.steps[plan.steps.length - 1]; return l && l.t === "special" && !/^turn/.test(l.move) ? l : null; }
  function shiftMax(l) { const s = st(), u = unit(); return l.by === "musician" && SYR_CARDS.trumpets(s, u) ? 2 : 1; }
  function trimShift(by) { const l = lastShift(); if (!l) return false; const mx = shiftMax(l); l.d = Math.max(0.25, Math.min(mx, (l.d != null ? l.d : mx) + by)); return true; }
  function describeStep(x) {
    switch (x.t) {
      case "fwd": return `forward ${f1(x.d)}″`;
      case "turn": return `turn ${x.dir === "L" ? "left" : "right"} ${x.deg}°`;
      case "about": return "about face";
      case "side": return `sidestep ${x.dir === "L" ? "left" : "right"} ${f1(x.d)}″`;
      case "open": return "leave tray";
      case "model": return `model ${x.i + 1}`;
      case "group": return `all ${f1(Math.hypot(x.dx, x.dy))}″`;
      case "face": return "turn models";
      case "road": return `Straight Road ${f1(x.d)}″`;
      case "special": return /^turn/.test(x.move) ? `${x.by} turn ${x.move === "turnL" ? "left" : "right"} ${x.deg || 45}°` : `${x.by} ${x.move}${x.d != null ? ` ${f1(x.d)}″` : ""}`;
      default: return x.t;
    }
  }

  function onClick(e) {
    const b = e.target.closest("[data-mv]"); if (!b) return;
    const d = b.dataset;
    ctx.store.crumb("click", { move: d.mv });
    switch (d.mv) {
      case "turn": push({ t: "turn", dir: d.dir, deg: 45 }); break;
      case "about": push({ t: "about" }); break;
      case "side": side(d.dir, 1); break;
      case "open": push({ t: "open" }); break;
      case "special": push(Object.assign({ t: "special", by: d.by, move: d.move, deg: 45 }, d.cmd ? { cmd: d.cmd } : {})); break;
      case "trim": if (trimTurn(+d.by)) ctx.render(); break;
      case "road": push({ t: "road", d: 2, dir: d.dir != null ? +d.dir : 1 }); break;
      case "roadtrim": { const rs = plan.steps.find(x => x.t === "road"); if (rs) { rs.d = Math.max(0.25, Math.min(2, Math.round((rs.d + +d.by) * 100) / 100)); ctx.render(); } break; }
      case "fwdtrim": if (trimForward(+d.by)) ctx.render(); break;
      case "restart": returnToStart(); break;
      case "shift": if (trimShift(+d.by)) ctx.render(); break;
      case "finish": finish(); break;
      case "undo": undoStep(); break;
      case "cancel": cancel(); break;
      default: break;
    }
  }

  function init(c) {
    ctx = c;
    $("#setup").addEventListener("click", e => { if (!plan) return; try { onClick(e); } catch (err) { ctx.fail(err, "move.click"); } });
  }

  return { init, render, active, begin, dropDrag, pointerDown, pointerMove, pointerUp, key, view, cancel, planUnit: () => plan && plan.unitId, debug: () => plan && JSON.parse(JSON.stringify(plan)) };
})();
