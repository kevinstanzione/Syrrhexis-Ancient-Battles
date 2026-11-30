// Movement (rulebook chapter 15) and the movement parts of Unit Types, Terrain and Special
// Characters. Pure functions: `simulate` takes a unit and a movement plan and returns where the
// unit ends up, what it spent, and every problem. The reducer runs the same simulation, so a
// move is legal in the log only if it was legal on screen.
//
// A plan is { action, steps }. action: "standard" | "run" | "hold".
// Closed Order steps:
//   { t: "fwd", d }                 move directly forward d inches
//   { t: "turn", dir: "L"|"R", deg } template turn (pivot on the front-right corner to turn left,
//                                    the front-left corner to turn right), 0 < deg <= 45
//   { t: "about" }                  About Face (180° about the tray centre)
//   { t: "open" }                   Light units: leave the tray (half the Move Allowance)
// Open Order steps:
//   { t: "model", i, x, y }         move model i in a straight line to (x, y)
//   { t: "group", dx, dy }          move every model by (dx, dy)
//   { t: "face", i, facing }        turn model i in place (free); i = -1 turns every model
// Special moves (Musician, Commander), after the main move:
//   { t: "special", by: "musician"|"commander", move: "fwd"|"back"|"left"|"right"|"turnL"|"turnR"|"toward"|"away", deg }
window.SYR_MOVE = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN;
  const EPS = 1e-6;
  const cost = d => (d <= EPS ? 0 : Math.ceil(d - EPS));          // each part of a divided move rounds up

  // ---------- Unit facts ----------
  const family = t => (/Warrior/.test(t) ? "Warrior" : /Cavalry/.test(t) ? "Cavalry" : /Warmachine/.test(t) ? "Warmachine" : t);
  const hasRule = (u, r) => u.stats.rules.some(x => x === r || x.startsWith(r + " ("));
  // Move value for this game: the profile's Move after gear (from the builder), minus 1 for Phalanx.
  // The Phalanx penalty applies even while Phalanx is negated.
  const moveValue = u => u.stats.move - (u.stats.rules.includes("Phalanx") ? 1 : 0);

  // Unwieldy (X): turn cost for Closed Order units. Weapons (largest), Heavy Armor (1) and the
  // unit rule all stack, the same way the builder works out Open Order Move.
  function unwieldy(u) {
    let x = 0;
    Object.entries(u.stats.weapons || {}).forEach(([name, w]) => { const m = /Unwieldy \((\d+)\)/.exec(w.ability || ""); if (m && u.stats.equip.includes(name)) x = Math.max(x, +m[1]); });
    if (u.stats.body === "Heavy Armor") x += 1;
    u.stats.rules.forEach(r => { const m = /^Unwieldy \((\d+)\)$/.exec(r); if (m) x += +m[1]; });
    return x;
  }

  function surefooted(u, type) {
    return u.stats.rules.some(r => r === "Surefooted" || (r.startsWith("Surefooted (") && r.slice(12, -1).split(/\s*,\s*/).includes(type)));
  }

  // ---------- Terrain under a point ----------
  // Returns "Sand" | "Stony Plain" | "Marsh" | "Woodland" | null for the ground at pt, for unit u.
  function groundAt(state, pt, u) {
    const feats = state.terrain.features;
    const inF = f => G.pointInPoly(pt, T.corners(f));
    if (feats.some(f => f.ground === "Road" && inF(f))) return null;             // the Straight Road ignores terrain
    const prepared = feats.some(f => f.ground === "Prepared" && inF(f));
    if (prepared) return null;                                                    // Major Terrain types have no effect in Prepared Ground
    let g = null;
    feats.forEach(f => {
      if (!f.ground || !inF(f) || (f.ground !== "Stony Plain" && f.ground !== "Marsh")) return;
      if (f.cardId === "chinampas" && u && u.owner === f.owner && !u.stats.rules.includes("Mercenary")) return;   // Chinampas: owner's own troops ignore it
      g = f.ground;
    });
    if (g) return g;
    const m = state.terrain.major;
    if (m && pt.x >= m.rect.x0 && pt.x <= m.rect.x1 && pt.y >= m.rect.y0 && pt.y <= m.rect.y1) return m.type;
    return null;
  }

  // Points spread over a polygon (corners, edge midpoints and a grid inside), for terrain tests.
  function samples(poly, step) {
    step = step || 0.4;
    const pts = poly.slice();
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; pts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
    const bb = G.bounds(poly);
    for (let y = bb.y0 + step / 2; y < bb.y1; y += step) for (let x = bb.x0 + step / 2; x < bb.x1; x += step) if (G.pointInPoly({ x, y }, poly)) pts.push({ x, y });
    return pts;
  }
  function terrainTouched(state, polys, u) {
    const out = new Set();
    polys.forEach(p => samples(p).forEach(pt => { const g = groundAt(state, pt, u); if (g) out.add(g); }));
    return out;
  }

  // ---------- Geometry of a Closed Order tray ----------
  const trayPoly = (u, p) => G.rectCorners(p.x, p.y, u.tray.w, u.tray.d, p.facing);
  // Swept area of moving forward d: one long rectangle from the old rear edge to the new front edge.
  function sweepForward(u, p, d) {
    const f = G.forward(p.facing);
    return G.rectCorners(p.x + f.x * d / 2, p.y + f.y * d / 2, u.tray.w, u.tray.d + d, p.facing);
  }
  function turnPose(u, p, dir, deg) {
    const c = trayPoly(u, p), pivot = dir === "R" ? c[0] : c[1], a = dir === "R" ? deg : -deg;
    const ctr = G.rotateAbout({ x: p.x, y: p.y }, pivot, a);
    return { x: ctr.x, y: ctr.y, facing: G.norm(p.facing + a) };
  }
  function sweepTurn(u, p, dir, deg) {
    const out = [];
    for (let a = 5; a < deg; a += 5) out.push(trayPoly(u, turnPose(u, p, dir, a)));
    out.push(trayPoly(u, turnPose(u, p, dir, deg)));
    return out;
  }
  const modelPoly = (m, p) => G.rectCorners(p.x, p.y, m.w, m.d, p.facing);
  // Swept area of a base moving in a straight line: the hull of its start and end squares.
  function sweepModel(m, a, b) {
    const pa = modelPoly(m, a), pb = modelPoly(m, b);
    return hull(pa.concat(pb));
  }
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    p.forEach(q => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    p.slice().reverse().forEach(q => { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  // ---------- Obstacles ----------
  const others = (state, u) => state.unitOrder.map(id => state.units[id]).filter(o => o.status === "table" && o.id !== u.id);
  const boardPoly = s => [{ x: 0, y: 0 }, { x: s.board.w, y: 0 }, { x: s.board.w, y: s.board.h }, { x: 0, y: s.board.h }];
  const onBoard = (s, poly) => poly.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS);

  // Checks one swept polygon. Collects blockers into r.errors and crossings into r.flags.
  function checkSweep(state, u, poly, r, action) {
    if (!onBoard(state, poly)) r.errors.add("would leave the board");
    const hit = others(state, u).find(o => U.footprints(o).some(z => G.polysOverlap(poly, z)));
    if (hit) r.errors.add(`would move through ${hit.name}`);
    state.terrain.features.forEach(f => {
      if (T.isGround(f) || !G.polysOverlap(poly, T.corners(f))) return;
      const fam = family(u.type);
      if (f.kind === "wall") {
        if (!["Warrior", "Cavalry"].includes(fam)) r.errors.add(`${u.type} units cannot cross walls`);
        else if (action !== "standard" && action !== "run") r.errors.add("walls can only be crossed during a Standard Move or Run");
        else r.flags.wall = f.name;
      } else if (f.kind === "trench") {
        if (["Cavalry", "Chariot", "Elephant", "Warmachine"].includes(fam)) r.errors.add(`${u.type} units cannot cross ${f.name}`);
        else r.flags.trench = f.name;
      } else if (f.cardId === "lilia") {
        if (["Cavalry", "Chariot", "Elephant"].includes(fam)) r.flags.lilia = true;
      } else r.errors.add(`would move through ${f.name}`);
    });
  }

  // ---------- Simulation ----------
  function simulate(state, unitId, plan, opts) {
    opts = opts || {};
    const u0 = state.units[unitId];
    const r = { errors: new Set(), end: new Set(), warnings: new Set(), flags: {}, sweeps: [], effects: { breakTokens: 0, hits: [], tokens: null }, notes: [] };
    if (!u0 || u0.status !== "table") { r.errors.add("Unit is not on the table"); return finish(r, null); }
    const u = JSON.parse(JSON.stringify(u0));
    const action = plan.action, steps = plan.steps || [];
    const mv = moveValue(u);
    const fam = family(u.type);
    r.move = mv;
    let base = action === "run" ? mv * 2 : action === "hold" ? 0 : mv;

    // Marsh at the start of the activation (Elephants, Chariots, Warmachines).
    const startPolys = U.footprints(u);
    const whollyIn = (type) => startPolys.every(p => samples(p).every(pt => groundAt(state, pt, u) === type));
    if (["Elephant", "Chariot", "Warmachine"].includes(fam) && !surefooted(u, "Marsh") && whollyIn("Marsh")) {
      r.effects.breakTokens += 2; r.notes.push("Began wholly in a Marsh: 2 Break Tokens");
      if (fam === "Elephant") { base /= 2; r.notes.push("Marsh: Move halved"); }
      else {
        const helper = others(state, u).find(o => o.order === "closed" && (o.stats.unitStrength || 0) > (u.stats.unitStrength || 0) && U.footprints(o).some(a => startPolys.some(b => G.polyDistance(a, b) <= 0.02)));
        if (helper) { base /= 2; r.notes.push(`Marsh: Move halved (helped by ${helper.name})`); }
        else { base = 0; r.notes.push("Stuck in a Marsh: cannot move without a larger Closed Order unit in contact"); }
      }
    }

    let spent = 0;                       // Closed Order spend (and the cost of leaving a tray)
    let pose = { x: u.x, y: u.y, facing: u.facing };
    let turns = 0, lastTurn = null, sinceTurn = Infinity, about = false, special = 0;
    const modelSpent = u.models.map(() => 0);
    const modelPose = u.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
    const sweepPolys = [];
    const chariotGap = (same) => (((u.crew || {}).horses || 0) >= 3 ? (same ? 2 : 3) : (same ? 1 : 2));

    for (const st of steps) {
      if (st.t === "special") { special++; continue; }      // applied after the main move
      if (action === "hold" && !(u.order === "open" && st.t === "face")) { r.errors.add("A unit that Holds does not move (Open Order models may turn in place)"); continue; }
      if (u.order === "closed") {
        if (st.t === "fwd") {
          if (!(st.d > 0)) { r.errors.add("Forward moves must be positive"); continue; }
          const sw = sweepForward(u, pose, st.d); checkSweep(state, u, sw, r, action); sweepPolys.push(sw);
          const f = G.forward(pose.facing); pose = { x: pose.x + f.x * st.d, y: pose.y + f.y * st.d, facing: pose.facing };
          spent += cost(st.d); sinceTurn += st.d;
        } else if (st.t === "turn") {
          const deg = Math.min(45, Math.max(0, +st.deg || 45));
          if (about) r.errors.add("About Face is the unit's only turn this activation");
          if (action === "run" && turns >= 1) r.errors.add("A Running Closed Order unit may only turn once");
          if (lastTurn && lastTurn !== st.dir && sinceTurn < 1 - EPS) r.errors.add("Move forward at least 1″ before turning the other way");
          if (fam === "Chariot" && lastTurn) {
            const need = chariotGap(lastTurn === st.dir);
            if (sinceTurn < need - EPS) r.errors.add(`Wheeled Vehicle: move ${need}″ between ${lastTurn === st.dir ? "turns in the same direction" : "turns in alternate directions"}`);
          }
          const sw = sweepTurn(u, pose, st.dir, deg); sw.forEach(p => { checkSweep(state, u, p, r, action); sweepPolys.push(p); });
          pose = turnPose(u, pose, st.dir, deg);
          spent += 1 + unwieldy(u); turns++; lastTurn = st.dir; sinceTurn = 0;
        } else if (st.t === "about") {
          if (turns) r.errors.add("About Face is the unit's only turn this activation");
          if (action === "run") { /* Run allows one turn; About Face counts as it */ }
          about = true; turns++;
          const p2 = { x: pose.x, y: pose.y, facing: G.norm(pose.facing + 180) };
          checkSweep(state, u, trayPoly(u, p2), r, action);
          pose = p2; spent += Math.ceil(mv / 2 - EPS);
        } else if (st.t === "open") {
          if (!u.canChooseOrder) { r.errors.add(`${u.name} cannot leave its tray`); continue; }
          u.x = pose.x; u.y = pose.y; u.facing = pose.facing;
          const tp = U.trayModelPoses(u);
          u.models.forEach((m, i) => { Object.assign(modelPose[i], tp[i]); });
          u.order = "open"; r.flags.leftTray = true;
          spent += (action === "run" ? mv * 2 : mv) / 2;
        } else r.errors.add(`Step "${st.t}" is for Open Order units`);
      } else {
        // Open Order: each model has its own budget.
        const move1 = (i, to) => {
          const m = u.models[i], a = modelPose[i];
          if (!m) { r.errors.add(`No model ${i}`); return; }
          const d = Math.hypot(to.x - a.x, to.y - a.y);
          const b = { x: to.x, y: to.y, facing: a.facing };
          const sw = sweepModel(m, a, b); checkSweep(state, u, sw, r, action); sweepPolys.push(sw);
          modelSpent[i] += cost(d); Object.assign(modelPose[i], b);
        };
        if (st.t === "model") move1(st.i, st);
        else if (st.t === "group") u.models.forEach((m, i) => move1(i, { x: modelPose[i].x + st.dx, y: modelPose[i].y + st.dy }));
        else if (st.t === "face") (st.i === -1 ? u.models.map((_, i) => i) : [st.i]).forEach(i => { if (modelPose[i]) modelPose[i].facing = G.norm(st.facing); });
        else r.errors.add(`Step "${st.t}" is for Closed Order units`);
      }
    }

    // Allowance: terrain first (whole move limited to Move), then walls and trenches halve it.
    const touched = terrainTouched(state, sweepPolys, u);
    let allowance = base;
    const openWarrior = fam === "Warrior" && u.order === "open";
    const capBy = [];
    touched.forEach(g => {
      if (g === "Stony Plain" || g === "Woodland") { if (!openWarrior && !surefooted(u, g)) capBy.push(g); }
      if (g === "Marsh") capBy.push(g);
    });
    if (capBy.length && allowance > mv) { allowance = mv; r.notes.push(`${capBy.join(" and ")}: Move Allowance limited to Move ${mv}″`); }
    if (r.flags.wall || r.flags.trench) { allowance /= 2; r.notes.push(`Crossing ${r.flags.wall || r.flags.trench}: Move Allowance halved`); }
    r.allowance = allowance;

    // Terrain hazards for big units.
    const models = u.modelCount;
    if (touched.has("Stony Plain") && ["Chariot", "Elephant", "Warmachine"].includes(fam) && !surefooted(u, "Stony Plain")) {
      r.effects.breakTokens += 1; r.effects.hits.push({ n: fam === "Warmachine" ? 1 : models, strength: 6, why: "Stony Plain" });
    }
    if (touched.has("Marsh") && ["Chariot", "Elephant", "Warmachine"].includes(fam) && !surefooted(u, "Marsh")) r.effects.breakTokens += 2;
    if (touched.has("Woodland") && ["Chariot", "Elephant"].includes(fam) && !surefooted(u, "Woodland")) r.effects.breakTokens += 2;
    if (touched.has("Woodland") && fam === "Warmachine") r.errors.add("Warmachines cannot enter a Woodland");
    if (r.flags.lilia) { r.effects.breakTokens += 1; r.effects.hits.push({ n: models, strength: 5, why: "Līlia" }); }

    // Spend against allowance.
    if (u.order === "closed" || r.flags.leftTray) {
      if (spent > allowance + EPS) r.errors.add(`Spent ${fmt(spent)}″ of ${fmt(allowance)}″`);
    }
    if (u.order === "open") {
      const left = allowance - (r.flags.leftTray ? spent : 0);
      modelSpent.forEach((s, i) => { if (s > left + EPS) r.errors.add(`Model ${i + 1} moved ${fmt(s)}″ of ${fmt(left)}″`); });
    }
    r.spent = spent; r.modelSpent = modelSpent;
    r.remaining = u.order === "open" ? Math.max(0, allowance - (r.flags.leftTray ? spent : 0) - Math.max(0, ...modelSpent)) : Math.max(0, allowance - spent);

    // Apply the end pose.
    if (u.order === "closed") { u.x = pose.x; u.y = pose.y; u.facing = pose.facing; }
    else { u.models.forEach((m, i) => Object.assign(m, modelPose[i])); const c = U.centre(u); u.x = c.x; u.y = c.y; }

    // Special moves (Musician, Commander) after the Movement Step.
    if (special) applySpecials(state, u, plan, r, action);

    endChecks(state, u, r, action, plan);
    r.sweeps = sweepPolys;
    r.unit = u;
    return finish(r, u);
  }

  // Musician and Commander: a 1" shift or one turn, if the unit has no Action Token.
  function applySpecials(state, u, plan, r, action) {
    const specials = plan.steps.filter(s => s.t === "special");
    if (action !== "standard") { r.errors.add("Special moves need a unit without an Action Token (Standard Move only)"); return; }
    const by = {};
    const enemyEdgeDir = state.players[u.owner].edge === "bottom" ? -1 : 1;   // y direction toward the enemy board edge
    specials.forEach(s => {
      if (by[s.by]) { r.errors.add(`Only one ${s.by} special move`); return; }
      by[s.by] = true;
      if (s.by === "musician" && !u.stats.chars.includes("Musician")) { r.errors.add(`${u.name} has no Musician`); return; }
      if (s.by === "commander") {
        const cmd = state.unitOrder.map(id => state.units[id]).find(o => o.owner === u.owner && o.status === "table" && o.stats.chars.includes("Commander"));
        if (!cmd) { r.errors.add("No Commander on the table"); return; }
        const range = u.stats.chars.includes("Standard Bearer") ? 18 : 6;
        const d = cmd.id === u.id ? 0 : Math.min(...U.footprints(cmd).flatMap(a => U.footprints(u).map(b => G.polyDistance(a, b))));
        if (d > range + EPS) { r.effects.tokens = "run"; r.notes.push(`Commander order failed (${fmt(d)}″, range ${range}″): Run Action Token`); return; }
        r.notes.push(`Commander order (${fmt(d)}″)`);
      }
      const big = ["Chariot", "Elephant"].includes(family(u.type));
      if (u.order === "closed") {
        if (big && !["fwd", "back"].includes(s.move)) { r.errors.add("Chariots and Elephants only shift 1″ forward or back"); return; }
        const f = G.forward(u.facing), rt = G.right(u.facing);
        const v = { fwd: f, back: { x: -f.x, y: -f.y }, right: rt, left: { x: -rt.x, y: -rt.y } }[s.move];
        const startPoly = trayPoly(u, u);
        if (v) {
          const np = { x: u.x + v.x, y: u.y + v.y, facing: u.facing };
          const sw = hull(startPoly.concat(trayPoly(u, np))); checkSweep(state, u, sw, r, action); r.sweepsExtra = (r.sweepsExtra || []).concat([sw]);
          u.x = np.x; u.y = np.y;
        } else if (s.move === "turnL" || s.move === "turnR") {
          const deg = Math.min(45, Math.max(0, +s.deg || 45)), dir = s.move === "turnL" ? "L" : "R";
          sweepTurn(u, u, dir, deg).forEach(p => checkSweep(state, u, p, r, action));
          Object.assign(u, turnPose(u, u, dir, deg));
        } else r.errors.add(`Unknown special move ${s.move}`);
      } else {
        if (s.move !== "toward" && s.move !== "away") { r.errors.add("Open Order units shift 1″ toward or away from the enemy side"); return; }
        const dy = (s.move === "toward" ? 1 : -1) * enemyEdgeDir;
        u.models.forEach(m => { const a = { x: m.x, y: m.y, facing: m.facing }, b = { x: m.x, y: m.y + dy, facing: m.facing }; checkSweep(state, u, sweepModel(m, a, b), r, action); m.y += dy; });
        const c = U.centre(u); u.x = c.x; u.y = c.y;
      }
    });
    // "They may not begin or end this shift within 1" of any enemy unit."
    r.flags.special = true;
  }

  // Rules about where the move ENDS (Cohesion, 1" from enemies, clear of walls). These only
  // matter once the player finishes, so they are kept apart from problems along the path:
  // while a move is being planned, models can be out of Cohesion part-way through.
  function endChecks(state, u, r, action) {
    const fp = U.footprints(u), end = r.end;
    if (!fp.every(p => onBoard(state, p))) end.add("would end off the board");
    const hit = others(state, u).find(o => U.footprints(o).some(z => fp.some(a => G.polysOverlap(a, z))));
    if (hit) end.add(`would end on top of ${hit.name}`);
    state.terrain.features.forEach(f => {
      if (T.isGround(f) || f.cardId === "lilia") return;
      if (fp.some(a => G.polysOverlap(a, T.corners(f)))) end.add(f.kind === "wall" || f.kind === "trench" ? `must end clear of ${f.name}` : `would end on ${f.name}`);
    });
    if (action !== "hold") {
      const near = others(state, u).filter(o => o.owner !== u.owner).find(o => U.footprints(o).some(z => fp.some(a => G.polyDistance(a, z) <= 1 + EPS)));
      if (near) end.add(`would end within 1″ of ${near.name}`);
    }
    if (u.order === "open" && !SYR_SETUP.cohesion(u)) end.add("models would be out of 1″ Cohesion");
  }

  const fmt = v => (Math.round(v * 10) / 10).toString();
  // ok: the whole move is legal. pathErrors: problems along the way (moving through units,
  // over the allowance...). endIssues: problems with where it ends, checked when finishing.
  function finish(r, u) {
    const pathErrors = [...r.errors], endIssues = [...(r.end || [])];
    return { ok: !pathErrors.length && !endIssues.length, errors: pathErrors.concat(endIssues), pathErrors, endIssues, warnings: [...r.warnings], notes: r.notes, flags: r.flags, effects: r.effects, allowance: r.allowance, move: r.move, spent: r.spent, modelSpent: r.modelSpent, remaining: r.remaining, sweeps: r.sweeps.concat(r.sweepsExtra || []), unit: u };
  }

  // ---------- Reducer handlers ----------
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const handlers = {
    // One unit's Movement Step: the unit whose Order Token was just flipped in the Activation
    // Phase, or a unit that just arrived from Reserve (a Standard Move, never a Run or Charge).
    "unit/activate"(s, p) {
      const u = s.units[p.unit]; need(u && u.status === "table", "That unit is not on the table");
      const reserveMove = s.phase === "reserves" && s.turn && s.turn.reserves && s.turn.reserves.moving === u.id;
      need(reserveMove || (s.phase === "activation" && s.turn && s.turn.activating === u.id), s.phase === "activation" ? "Only the unit whose Order Token was flipped can activate" : "Units activate in the Activation Phase");
      need(["standard", "run", "hold"].includes(p.plan && p.plan.action), "Choose Standard Move, Run or Hold");
      need(!reserveMove || p.plan.action === "standard", "A unit arriving from Reserve makes a Standard Move");
      need(u.tokens.action !== "flee", "A Fleeing unit cannot choose an action");
      // A Hold Action Token lasts until the unit's next activation.
      if (u.tokens.action === "hold" && !reserveMove) u.tokens.action = null;
      const r = simulate(s, u.id, p.plan);
      need(r.ok, `${u.name}: ${r.errors.join("; ")}`);
      const v = r.unit;
      u.order = v.order; u.x = v.x; u.y = v.y; u.facing = v.facing;
      u.models.forEach((m, i) => { m.x = v.models[i].x; m.y = v.models[i].y; m.facing = v.models[i].facing; });
      u.tokens.action = r.effects.tokens || (p.plan.action === "standard" ? null : p.plan.action);
      u.tokens.break += r.effects.breakTokens;
      // Hits from terrain (Stony Plain, Līlia) are rolled now: wound, save, Damage. No Suppression.
      r.effects.hits.forEach(h => SYR_COMBAT.resolveHits(s, u, h.n, h.strength, h.why));
      // Moving or turning matters for Shooting (On the Move, Braced Shot, Unwieldy).
      const steps = p.plan.steps || [];
      const moved = steps.some(x => ["fwd", "model", "group", "about", "open"].includes(x.t) || (x.t === "special" && !/^turn/.test(x.move)));
      const turned = steps.some(x => x.t === "turn" || x.t === "face" || x.t === "about" || (x.t === "special" && /^turn/.test(x.move)));
      u.lastMove = { action: p.plan.action, spent: r.spent, modelSpent: u.order === "open" ? r.modelSpent : undefined, allowance: r.allowance, notes: r.notes, round: s.round, reserve: reserveMove || undefined, moved: moved || turned && u.order === "closed", turned };
      if (!reserveMove) u.activatedRound = s.round;
      SYR_ROUNDS.afterActivation(s, u, reserveMove);
    }
  };

  return { simulate, moveValue, unwieldy, groundAt, family, turnPose, trayPoly, hasRule, cost, handlers };
})();
