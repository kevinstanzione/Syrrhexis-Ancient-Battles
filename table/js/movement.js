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
//   { t: "side", dir: "L"|"R", d }  sidestep d inches directly sideways, 2" of allowance per 1" (Standard Move only; #87)
//   { t: "open" }                   Light units: leave the tray (half the Move Allowance)
// Open Order steps:
//   { t: "model", i, x, y }         move model i in a straight line to (x, y)
//   { t: "group", dx, dy }          move every model by (dx, dy)
//   { t: "face", i, facing }        turn model i in place (free); i = -1 turns every model
// Special moves (Musician, Commander), after the main move:
//   { t: "special", by: "musician"|"commander", (cmd: which Commander's unit, when a 2v2 team has two) move: "fwd"|"back"|"left"|"right"|"turnL"|"turnR"|"toward"|"away", deg }
// The Straight Road (#95), after the main move and before any Special Move:
//   { t: "road", d, dir }           up to 2" more along the road (Closed Order: straight ahead; Open Order: dir +1 / -1 along it)
window.SYR_MOVE = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN;
  const EPS = 1e-6;
  // Divided moves: a part of the move that comes before a turn (or leaving the tray) rounds up to the inch,
  // so players needn't measure it to a fraction to know what's left. The last part is never rounded: it
  // only has to fit in what's left (ruling, 2026-11-30). A turn followed by one move rounds nothing.
  const cost = d => (d <= EPS ? 0 : Math.ceil(d - EPS));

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
    Object.entries(u.stats.weapons || {}).forEach(([name, w]) => { const m = /Unwieldy \((\d+)\)/.exec(w.ability || ""); if (m && u.stats.equip.includes(name) && (!/With Shield/i.test(w.ability) || u.stats.shield)) x = Math.max(x, +m[1]); });   // "With Shield equipped: ... Unwieldy (1)" needs a shield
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
    if (feats.some(f => f.ground === "Caltrops" && inF(f))) return "Caltrops";     // Difficult Terrain (and hits for mounted units)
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
  // What a path may not cross: a unit's bases, and for an enemy Open Order unit the whole area of
  // its formation, so a move can't slip between its models (ruling #27).
  function pathBody(o, mover) {
    if (o.order === "closed" || !mover || o.owner === mover.owner) return U.footprints(o);
    const pts = U.footprints(o).flat();
    return pts.length ? [hull(pts)] : [];
  }
  // edgeOk: a turn may swing past the board edge, and may even finish partly off it, if the rest of
  // the move brings the unit wholly back on (ruling #39, 2026-12-01). Units and impassable terrain
  // still block it; where the move ends is checked separately.
  // `ignore`: ids of units the sweep may cross (by id, never by name: two units can share one).
  function checkSweep(state, u, poly, r, action, edgeOk, ignore) {
    if (!edgeOk && !onBoard(state, poly)) r.errors.add("would leave the board");
    const hit = others(state, u).find(o => !(ignore || []).includes(o.id) && pathBody(o, u).some(z => G.polysOverlap(poly, z)));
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

  // ---------- Being "within" terrain ----------
  // A unit is within terrain if ANY part of it is (Measuring Distances; ruling 2026-11-30).
  function groundsUnder(s, u) { return u.status === "table" ? terrainTouched(s, U.footprints(u), u) : new Set(); }
  // Difficult Terrain: no +1 Strength from a Charge token, no +1 Accuracy from a Hold token.
  // Surefooted units ignore it in the terrain they are Surefooted in.
  function inDifficult(s, u) { if (window.SYR_CARDS && s.turn && SYR_CARDS.downpourChariot(s, u)) return true; return [...groundsUnder(s, u)].some(g => !surefooted(u, g)); }
  // Abilities a Stony Plain, Marsh or Woodland negates. Surefooted units keep Evasion, Feign
  // Charge and Feign Retreat in terrain they are Surefooted in; Evasion is only negated in a Marsh.
  const NEGATED = ["Feign Charge", "Feign Retreat", "Phalanx", "Shieldwall", "Pavise", "Reach", "Collision", "Momentum", "Evasion"];
  function negatedIn(s, u, ability) {
    if (!NEGATED.includes(ability)) return false;
    if (u.negatedBy && u.negatedBy.round === s.round && u.negatedBy.list.includes(ability)) return true;   // e.g. Elephants of the Hydaspes
    const gs = groundsUnder(s, u);
    const types = ability === "Evasion" ? ["Marsh"] : ["Stony Plain", "Marsh", "Woodland"];
    return types.some(t => gs.has(t) && !(["Evasion", "Feign Charge", "Feign Retreat"].includes(ability) && surefooted(u, t)));
  }

  // ---------- Terrain hazards ----------
  // What moving through terrain does to Chariots, Elephants and Warmachines ("every time any
  // movement has them move within"), and Līlia to mounted units. Applies to every kind of
  // movement: activations, charges, Pile In, Bumps and Combat Moves (ruling, 2026-11-30).
  function hazards(u, touched, lilia) {
    const fam = family(u.type), n = u.alive != null ? u.alive : u.modelCount, out = { breakTokens: 0, hits: [] };
    const big = ["Chariot", "Elephant", "Warmachine"].includes(fam);
    if (touched.has("Stony Plain") && big && !surefooted(u, "Stony Plain")) { out.breakTokens += 1; out.hits.push({ n: fam === "Warmachine" ? 1 : n, strength: 6, why: "Stony Plain" }); }
    if (touched.has("Marsh") && big && !surefooted(u, "Marsh")) out.breakTokens += 2;
    if (touched.has("Woodland") && (fam === "Chariot" || fam === "Elephant") && !surefooted(u, "Woodland")) out.breakTokens += 2;
    if (lilia) { out.breakTokens += 1; out.hits.push({ n, strength: 5, why: "Līlia" }); }
    // Caltrops: a Cavalry, Chariot or Elephant unit moving into the strip: 1 Hit at Strength 4 per model in contact.
    if (touched.has("Caltrops") && ["Cavalry", "Chariot", "Elephant"].includes(fam)) { out.hits.push({ n: u.order === "closed" ? Math.min(u.files || n, n) : n, strength: 4, why: "Caltrops" }); out.caltrops = true; }
    return out;
  }
  // Apply hazards for a move that isn't an activation (charge, Pile In, Bump, Combat Move):
  // `before` and `after` are the unit's footprints at the start and end of the move.
  function applyHazards(s, u, before, after, why) {
    if (!["Chariot", "Elephant", "Warmachine", "Cavalry"].includes(family(u.type))) return null;
    // A unit that didn't move takes no hazard (e.g. a defender that others piled onto).
    if (before.every((p, i) => after[i] && p.every((q, k) => Math.abs(q.x - after[i][k].x) < 1e-6 && Math.abs(q.y - after[i][k].y) < 1e-6))) return null;
    const polys = before.map((p, i) => hull(p.concat(after[i] || p)));
    const touched = window.SYR_CARDS && s.turn ? SYR_CARDS.dropMarsh(s, u, terrainTouched(s, polys, u)) : terrainTouched(s, polys, u);
    const lilia = ["Cavalry", "Chariot", "Elephant"].includes(family(u.type)) && s.terrain.features.some(f => f.cardId === "lilia" && polys.some(p => G.polysOverlap(p, T.corners(f))));
    const hz = hazards(u, touched, lilia);
    if (hz.caltrops) u.chargeBroken = { round: s.round, why: "Caltrops" };   // it loses the +1 Strength from its Charge token this round
    if (!hz.breakTokens && !hz.hits.length) return null;
    u.tokens.break += hz.breakTokens;
    hz.hits.forEach(h => SYR_COMBAT.resolveHits(s, u, h.n, h.strength, `${h.why} (${why})`));
    return hz;
  }

  // ---------- The Straight Road (#95) ----------
  // The road a unit has at least half of its tray (Open Order: half of its models) on, or null.
  // `pose` (Closed Order) or `models` (Open Order) test the unit somewhere else.
  function roadUnder(s, u, pose, models) {
    const rs = s.terrain.features.filter(f => f.ground === "Road");
    if (!rs.length) return null;
    return rs.find(f => {
      const rp = T.corners(f), on = pt => G.pointInPoly(pt, rp);
      if (u.order === "closed") {
        const p = pose || u, poly = trayPoly(u, p), bb = G.bounds(poly);
        let n = 0, k = 0;
        for (let y = bb.y0 + 0.125; y < bb.y1; y += 0.25) for (let x = bb.x0 + 0.125; x < bb.x1; x += 0.25) if (G.pointInPoly({ x, y }, poly)) { n++; if (on({ x, y })) k++; }
        return n > 0 && k >= n / 2 - EPS;
      }
      const ms = (models || u.models).filter(m => m.x != null);
      return ms.length > 0 && ms.filter(m => on(m)).length >= ms.length / 2 - EPS;
    }) || null;
  }
  // The flat extra move: never doubled, outside the Move Allowance, and only for a Standard Move or Run
  // (a Charge gets it in charge.js) that had half the unit on the road at its start and its end.
  function applyRoad(state, u0, u, st, r, action) {
    const ROAD = 2;
    if (action !== "standard" && action !== "run") { r.errors.add("The Straight Road's extra move follows a Standard Move, Run or Charge"); return; }
    const road = roadUnder(state, u0), half = "The Straight Road: at least half the unit must be on the road for its whole move";
    if (!road) { r.errors.add(half); return; }
    const ax = G.forward(road.facing), f = G.forward(u.facing);
    if (u.order === "closed" && Math.abs(f.x * ax.y - f.y * ax.x) > Math.sin(Math.PI / 180)) { r.errors.add("The Straight Road: the unit must face along the road to move along it"); return; }
    if (roadUnder(state, u) !== road) { r.errors.add(half); return; }
    const d = Math.min(ROAD, Math.max(0, st.d != null ? +st.d : ROAD));
    if (d <= EPS) return;
    if (u.order === "closed") {
      const p = { x: u.x, y: u.y, facing: u.facing }, sw = sweepForward(u, p, d);
      checkSweep(state, u, sw, r, action); r.sweepsExtra = (r.sweepsExtra || []).concat([sw]);
      u.x += f.x * d; u.y += f.y * d;
    } else {
      const sg = st.dir === -1 ? -1 : 1, v = { x: ax.x * sg * d, y: ax.y * sg * d };
      u.models.forEach(m => { if (m.x == null) return; const a = { x: m.x, y: m.y, facing: m.facing }, b = { x: m.x + v.x, y: m.y + v.y, facing: m.facing }, sw = sweepModel(m, a, b); checkSweep(state, u, sw, r, action); r.sweepsExtra = (r.sweepsExtra || []).concat([sw]); m.x = b.x; m.y = b.y; });
      const c = U.centre(u); u.x = c.x; u.y = c.y;
    }
    if (roadUnder(state, u) !== road) r.errors.add("The Straight Road: the extra move must stay on the road");
    r.flags.road = d; r.notes.push(`The Straight Road: ${fmt(d)}″ more along the road`);
  }

  // ---------- Simulation ----------
  function simulate(state, unitId, plan, opts) {
    opts = opts || {};
    const u0 = state.units[unitId];
    const r = { errors: new Set(), end: new Set(), warnings: new Set(), flags: {}, sweeps: [], effects: { breakTokens: 0, hits: [], tokens: null }, notes: [] };
    if (!u0 || u0.status !== "table") { r.errors.add("Unit is not on the table"); return finish(r, null); }
    const u = JSON.parse(JSON.stringify(u0));
    const action = plan.action, steps = plan.steps || [];
    const mbo = window.SYR_CARDS && state.turn ? SYR_CARDS.moveBonus(state, u0, action === "run" ? "run" : "move") : { bonus: 0, notes: [] };
    const mv = moveValue(u) + mbo.bonus;
    const fam = family(u.type);
    r.move = mv;
    // Testūdō: the Hold action, moving up to half the Move (the unit keeps its Hold token).
    let base = action === "run" ? mv * 2 : action === "hold" ? 0 : action === "testudo" ? mv / 2 : mv;
    mbo.notes.forEach(n => r.notes.push(n));
    if (window.SYR_CARDS && state.turn && SYR_CARDS.bribed(state, u0) && action !== "hold") base = 0;

    // Marsh at the start of the activation (Elephants, Chariots, Warmachines).
    let marshHalf = null;
    const startPolys = U.footprints(u);
    const whollyIn = (type) => startPolys.every(p => samples(p).every(pt => groundAt(state, pt, u) === type));
    if (["Elephant", "Chariot", "Warmachine"].includes(fam) && !surefooted(u, "Marsh") && whollyIn("Marsh") && !(window.SYR_CARDS && state.turn && SYR_CARDS.orontes(state, u))) {
      r.effects.breakTokens += 2; r.notes.push("Began wholly in a Marsh: 2 Break Tokens");
      // #95: the halving comes after the terrain limit, so a Run that starts in the Marsh ends up at half Move.
      if (fam === "Elephant") marshHalf = "Marsh: Move Allowance halved";
      else {
        const helper = others(state, u).find(o => o.order === "closed" && (o.stats.unitStrength || 0) > (u.stats.unitStrength || 0) && U.footprints(o).some(a => startPolys.some(b => G.polyDistance(a, b) <= 0.02)));
        if (helper) marshHalf = `Marsh: Move Allowance halved (helped by ${helper.name})`;
        else { base = 0; r.notes.push("Stuck in a Marsh: cannot move without a larger Closed Order unit in contact"); }
      }
    }

    let spent = 0;                       // Closed Order spend (and the cost of leaving a tray)
    let pose = { x: u.x, y: u.y, facing: u.facing };
    let turns = 0, lastTurn = null, sinceTurn = Infinity, about = false, special = 0;
    const modelSpent = u.models.map(() => 0);
    let leg = 0;                                         // Closed Order: forward distance since the last turn
    const endLeg = () => { spent += cost(leg); leg = 0; };
    const modelLeg = u.models.map(() => null);           // Open Order: { d, dir, broken } per model
    const endModelLeg = i => { if (modelLeg[i]) modelSpent[i] += cost(modelLeg[i].d); modelLeg[i] = null; };
    const modelPose = u.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
    const sweepPolys = [];
    const chariotGap = (same) => (((u.crew || {}).horses || 0) >= 3 ? (same ? 2 : 3) : (same ? 1 : 2));

    let road = null;
    for (const st of steps) {
      if (st.t === "special") { special++; continue; }      // applied after the main move
      if (st.t === "road") {
        if (special) r.errors.add("The Straight Road's extra move comes before any Special Move");
        else if (road) r.errors.add("Only one extra move along the Straight Road");
        road = st; continue;
      }
      if (road) { r.errors.add("The Straight Road's extra move comes at the end of the move: no moving or turning after it"); continue; }
      // A Special Move comes "at the end of the unit's Movement Step": nothing but the other Special
      // Move may follow it (the table used to apply it last whatever the order, so a forward move made
      // after a Commander turn went the old way).
      if (special) { r.errors.add("A Special Move comes at the end of the Movement Step: no moving or turning after it"); continue; }
      if (action === "hold" && !(u.order === "open" && st.t === "face")) { r.errors.add("A unit that Holds does not move (Open Order models may turn in place)"); continue; }
      if (u.order === "closed") {
        if (st.t === "fwd") {
          if (!(st.d > 0)) { r.errors.add("Forward moves must be positive"); continue; }
          // A move may step on from a pose a turn left partly off the board, never off it (#39).
          const sw = sweepForward(u, pose, st.d); checkSweep(state, u, sw, r, action, !onBoard(state, trayPoly(u, pose))); sweepPolys.push(sw);
          const f = G.forward(pose.facing); pose = { x: pose.x + f.x * st.d, y: pose.y + f.y * st.d, facing: pose.facing };
          leg += st.d; sinceTurn += st.d;
        } else if (st.t === "turn") {
          const deg = Math.min(45, Math.max(0, st.deg != null ? +st.deg : 45));   // 0° still costs and counts as a turn (#61 d)
          if (about) r.errors.add("About Face is the unit's only turn this activation");
          if (action === "run" && turns >= 1) r.errors.add("A Running Closed Order unit may only turn once");
          if (lastTurn && lastTurn !== st.dir && sinceTurn < 1 - EPS) r.errors.add("Move forward at least 1″ before turning the other way");
          // Wheeled Vehicle (Mule Cart turns as a Chariot; Kikkuli's Horses ignore it).
          const cust = k => !!(u.stats.custom && u.stats.custom[k]);
          if ((fam === "Chariot" || cust("Mule Cart")) && !cust("Kikkuli's Horses") && lastTurn) {
            const need = chariotGap(lastTurn === st.dir);
            if (sinceTurn < need - EPS) r.errors.add(`Wheeled Vehicle: move ${need}″ between ${lastTurn === st.dir ? "turns in the same direction" : "turns in alternate directions"}`);
          }
          const sw = sweepTurn(u, pose, st.dir, deg); sw.forEach(p => { checkSweep(state, u, p, r, action, true); sweepPolys.push(p); });
          pose = turnPose(u, pose, st.dir, deg);
          // Rhombus: the first turn each activation is free; Right Wheel: the first turn is free if it's to the right.
          const freeTurn = turns === 0 && ((u.stats.custom && u.stats.custom["Rhombus"]) || (u.stats.custom && u.stats.custom["Right Wheel"] && st.dir === "R"));
          endLeg(); spent += freeTurn ? 0 : 1 + unwieldy(u); turns++; lastTurn = st.dir; sinceTurn = 0;
          if (freeTurn) r.notes.push(u.stats.custom["Rhombus"] ? "Rhombus: the first turn is free" : "Right Wheel: the first turn to the right is free");
        } else if (st.t === "side") {
          // Closed Order sidestep (Kevin 2026-12-03, RULINGS #87): during a Standard Move, directly
          // sideways at 2" of Move Allowance per 1". Not Chariots, Elephants or war engines.
          if (!(st.d > 0)) { r.errors.add("A sidestep must be a positive distance"); continue; }
          if (action !== "standard") r.errors.add("A sidestep is only part of a Standard Move (not a Run or Charge)");
          if (["Chariot", "Elephant", "Warmachine"].includes(fam) || u.isWarmachine) r.errors.add(`${u.type} units cannot sidestep`);
          const rt = G.right(pose.facing), sg = st.dir === "L" ? -1 : 1;
          const sw = G.rectCorners(pose.x + rt.x * sg * st.d / 2, pose.y + rt.y * sg * st.d / 2, u.tray.w + st.d, u.tray.d, pose.facing);
          checkSweep(state, u, sw, r, action, !onBoard(state, trayPoly(u, pose))); sweepPolys.push(sw);
          pose = { x: pose.x + rt.x * sg * st.d, y: pose.y + rt.y * sg * st.d, facing: pose.facing };
          // A part of the move that is not the last rounds up to the inch, as forward moves do.
          const last = steps.slice(steps.indexOf(st) + 1).every(x => x.t === "special");
          endLeg(); spent += 2 * (last ? st.d : cost(st.d));
        } else if (st.t === "about") {
          if (turns) r.errors.add("About Face is the unit's only turn this activation");
          if (action === "run") { /* Run allows one turn; About Face counts as it */ }
          about = true; turns++;
          const p2 = { x: pose.x, y: pose.y, facing: G.norm(pose.facing + 180) };
          checkSweep(state, u, trayPoly(u, p2), r, action); sweepPolys.push(trayPoly(u, p2));
          endLeg(); pose = p2; spent += Math.ceil(mv / 2 - EPS) + unwieldy(u);   // #94: half its Move Value, rounded up, plus Unwieldy (X)
        } else if (st.t === "open") {
          if (!u.canChooseOrder) { r.errors.add(`${u.name} cannot leave its tray`); continue; }
          u.x = pose.x; u.y = pose.y; u.facing = pose.facing;
          const tp = U.trayModelPoses(u);
          u.models.forEach((m, i) => { Object.assign(modelPose[i], tp[i]); });
          endLeg(); u.order = "open"; r.flags.leftTray = true;
          spent += (action === "run" ? mv * 2 : mv) / 2;
        } else r.errors.add(`Step "${st.t}" is for Open Order units`);
      } else {
        // Open Order: each model has its own budget.
        const move1 = (i, to) => {
          const m = u.models[i], a = modelPose[i];
          if (!m) { r.errors.add(`No model ${i}`); return; }
          const d = Math.hypot(to.x - a.x, to.y - a.y);
          const b = { x: to.x, y: to.y, facing: a.facing };
          const sw = sweepModel(m, a, b); checkSweep(state, u, sw, r, action, !onBoard(state, modelPoly(m, a))); sweepPolys.push(sw);
          // A straight continuation (same direction, no turn in between) is the same part of the move.
          const dir = d > EPS ? { x: (to.x - a.x) / d, y: (to.y - a.y) / d } : null, L = modelLeg[i];
          if (dir && L && !L.broken && L.dir && Math.abs(L.dir.x * dir.y - L.dir.y * dir.x) < 1e-6 && L.dir.x * dir.x + L.dir.y * dir.y > 0) L.d += d;
          else if (d > EPS) { endModelLeg(i); modelLeg[i] = { d, dir, broken: false }; }
          Object.assign(modelPose[i], b);
        };
        if (st.t === "model") move1(st.i, st);
        else if (st.t === "group") u.models.forEach((m, i) => move1(i, { x: modelPose[i].x + st.dx, y: modelPose[i].y + st.dy }));
        else if (st.t === "face") (st.i === -1 ? u.models.map((_, i) => i) : [st.i]).forEach(i => { if (modelPose[i]) { modelPose[i].facing = G.norm(st.facing); if (modelLeg[i]) modelLeg[i].broken = true; } });
        else r.errors.add(`Step "${st.t}" is for Closed Order units`);
      }
    }

    spent += leg; modelLeg.forEach((L, i) => { if (L) modelSpent[i] += L.d; });   // the last part is exact
    // Allowance: terrain first (whole move limited to Move), then walls, trenches and a Marsh start halve it.
    const touched = window.SYR_CARDS && state.turn ? SYR_CARDS.dropMarsh(state, u, terrainTouched(state, sweepPolys, u)) : terrainTouched(state, sweepPolys, u);
    let allowance = base;
    const openWarrior = fam === "Warrior" && u.order === "open";
    const capBy = [];
    touched.forEach(g => {
      if (g === "Stony Plain" || g === "Woodland") { if (!openWarrior && !surefooted(u, g)) capBy.push(g); }
      if (g === "Marsh") capBy.push(g);
    });
    if (capBy.length && allowance > mv) { allowance = mv; r.notes.push(`${capBy.join(" and ")}: Move Allowance limited to Move ${mv}″`); }
    // #95: Move Value (with modifiers), then the action's allowance, then the terrain limit, then halving, then turns.
    if (r.flags.wall || r.flags.trench) { allowance /= 2; r.notes.push(`Crossing ${r.flags.wall || r.flags.trench}: Move Allowance halved`); }
    if (marshHalf) { allowance /= 2; r.notes.push(marshHalf); }
    r.allowance = allowance;

    if (touched.has("Woodland") && fam === "Warmachine") r.errors.add("Warmachines cannot enter a Woodland");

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

    if (road) applyRoad(state, u0, u, road, r, action);
    // Special moves (Musician, Commander) after the Movement Step.
    if (special) applySpecials(state, u, plan, r, action);

    // Terrain hazards for big units: the whole move, including turns in place, an About Face and
    // Commander or Musician special moves (ruling #25).
    const tAll = terrainTouched(state, sweepPolys.concat(r.sweepsExtra || []), u);
    const hz = hazards(u, window.SYR_CARDS && state.turn ? SYR_CARDS.dropMarsh(state, u, tAll) : tAll, r.flags.lilia);
    r.effects.breakTokens += hz.breakTokens; r.effects.hits.push(...hz.hits);

    endChecks(state, u, r, action, plan);
    r.sweeps = sweepPolys;
    r.unit = u;
    return finish(r, u);
  }

  // Musician and Commander: a 1" shift or one turn, if the unit has no Action Token.
  function applySpecials(state, u, plan, r, action) {
    const specials = plan.steps.filter(s => s.t === "special");
    const tr = window.SYR_CARDS && state.turn && SYR_CARDS.trumpets(state, u);   // Trumpets of the Divisions
    if (action !== "standard" && !(tr && action === "hold" && specials.every(x => x.by === "musician"))) { r.errors.add("Special moves need a unit without an Action Token (Standard Move only)"); return; }
    const by = {};
    const enemyEdgeDir = state.players[u.owner].edge === "bottom" ? -1 : 1;   // y direction toward the enemy board edge
    specials.forEach(s => {
      if (by[s.by]) { r.errors.add(`Only one ${s.by} special move`); return; }
      by[s.by] = true;
      if (s.by === "musician" && !u.stats.chars.includes("Musician")) { r.errors.add(`${u.name} has no Musician`); return; }
      if (s.by === "musician" && SYR_CARDS.specialMoveBlocked(state, u)) { r.errors.add("Din of Battle: no Musician Special Moves within 12″ of the enemy Army Musician"); return; }
      if (s.by === "commander") {
        const cmd = state.unitOrder.map(id => state.units[id]).find(o => (!s.cmd || o.id === s.cmd) && o.owner === u.owner && o.status === "table" && o.stats.chars.includes("Commander") && !SYR_CARDS.retinueOff(state, o));
        if (!cmd) { r.errors.add("No Commander on the table"); return; }
        if (SYR_CARDS.specialMoveBlocked(state, u)) { r.errors.add("Din of Battle: no Commander or Musician Special Moves within 12″ of the enemy Army Musician"); return; }
        const range = (u.stats.chars.includes("Standard Bearer") ? 18 : 6) * SYR_CARDS.cmdRange(state) * (SYR_CARDS.amun(state, u.owner) ? 2 : 1);   // Amun My Father: doubled
        const d = cmd.id === u.id ? 0 : Math.min(...U.footprints(cmd).flatMap(a => U.footprints(u).map(b => G.polyDistance(a, b))));
        if (d > range + EPS) { r.effects.tokens = "run"; r.notes.push(`Commander order failed (${fmt(d)}″, range ${range}″): Run Action Token`); return; }
        r.notes.push(`Commander order (${fmt(d)}″)`);
      }
      // Up to 1" (#54), or up to 2" for a Musician with Trumpets of the Divisions; s.d chooses less.
      const kMax = tr && s.by === "musician" ? 2 : 1, k = s.d != null ? Math.min(kMax, Math.max(0, +s.d)) : kMax;
      const big = ["Chariot", "Elephant"].includes(family(u.type));
      if (u.order === "closed") {
        if (big && !["fwd", "back"].includes(s.move)) { r.errors.add("Chariots and Elephants only shift 1″ forward or back"); return; }
        const f = G.forward(u.facing), rt = G.right(u.facing);
        const v0 = { fwd: f, back: { x: -f.x, y: -f.y }, right: rt, left: { x: -rt.x, y: -rt.y } }[s.move], v = v0 && { x: v0.x * k, y: v0.y * k };
        const startPoly = trayPoly(u, u);
        if (v) {
          const np = { x: u.x + v.x, y: u.y + v.y, facing: u.facing };
          const sw = hull(startPoly.concat(trayPoly(u, np))); checkSweep(state, u, sw, r, action, !onBoard(state, startPoly));   // may bring it back on (#59) r.sweepsExtra = (r.sweepsExtra || []).concat([sw]);
          u.x = np.x; u.y = np.y;
        } else if (s.move === "turnL" || s.move === "turnR") {
          const deg = Math.min(45, Math.max(0, s.deg != null ? +s.deg : 45)), dir = s.move === "turnL" ? "L" : "R";
          const swT = sweepTurn(u, u, dir, deg);
          swT.forEach(p => { checkSweep(state, u, p, r, action, true); r.sweepsExtra = (r.sweepsExtra || []).concat([p]); });
          Object.assign(u, turnPose(u, u, dir, deg));
        } else r.errors.add(`Unknown special move ${s.move}`);
      } else {
        if (s.move !== "toward" && s.move !== "away") { r.errors.add("Open Order units shift 1″ toward or away from the enemy side"); return; }
        const dy = (s.move === "toward" ? 1 : -1) * enemyEdgeDir * k;
        u.models.forEach(m => { const a = { x: m.x, y: m.y, facing: m.facing }, b = { x: m.x, y: m.y + dy, facing: m.facing }, sw = sweepModel(m, a, b); checkSweep(state, u, sw, r, action, !onBoard(state, modelPoly(m, a))); r.sweepsExtra = (r.sweepsExtra || []).concat([sw]); m.y += dy; });
        const c = U.centre(u); u.x = c.x; u.y = c.y;
      }
    });
    // "They may not begin or end this shift within 1" of any enemy unit."
    r.flags.special = true;
  }

  // Rules about where the move ENDS (Cohesion, 1" from enemies, clear of walls). These only
  // matter once the player finishes, so they are kept apart from problems along the path:
  // while a move is being planned, models can be out of Cohesion part-way through.
  function endChecks(state, u, r, action, plan) {
    // #84: a unit on the Fossa may Hold there or turn in place; only a move that goes somewhere must end off it.
    const inPlace = action === "hold" || !((plan && plan.steps) || []).some(x => ["fwd", "side", "model", "group", "open", "road"].includes(x.t) || (x.t === "special" && !/^turn/.test(x.move)));
    const fp = U.footprints(u), end = r.end;
    // A move that goes nowhere is the "undone" move of the rules: the unit stays where it began and
    // keeps its action, even if it began within 1" of an enemy (say, after a Melee ended) or on a wall.
    const still = !((plan && plan.steps) || []).length, stays = action !== "hold" && still;
    // (A Flee move or a Pile In can leave a corner just past the edge: found by AI vs AI.)
    if (!still && !fp.every(p => onBoard(state, p))) end.add("would end off the board");
    const hit = others(state, u).find(o => U.footprints(o).some(z => fp.some(a => G.polysOverlap(a, z))));
    // (A unit that stays where it stands is never refused for it either: it could never act again.)
    if (hit && !still) end.add(`would end on top of ${hit.name}`);
    state.terrain.features.forEach(f => {
      if (T.isGround(f) || f.cardId === "lilia") return;
      if (f.kind === "trench" && inPlace) return;
      if (still) return;   // a unit that doesn't move is never refused for where it already stands (#84)
      if (fp.some(a => G.polysOverlap(a, T.corners(f)))) end.add(f.kind === "wall" || f.kind === "trench" ? `must end clear of ${f.name}` : `would end on ${f.name}`);
    });
    if (action !== "hold" && !stays) {
      const near = others(state, u).filter(o => o.owner !== u.owner).find(o => U.footprints(o).some(z => fp.some(a => G.polyDistance(a, z) <= 1 + EPS)));
      if (near) end.add(`would end within 1″ of ${near.name}`);
    }
    // #60: a move may end out of Cohesion when the last models can't restore it (the unit then
    // gains a Flee token at the start of the Morale Phase). Turning in place may not break it (#24).
    if (u.order === "open" && !SYR_SETUP.cohesion(u)) {
      if (action === "hold") end.add("models would be out of 1″ Cohesion");
      else { r.notes.push("Out of 1″ Cohesion: allowed only if the last models can't restore it; the unit gains a Flee token at the start of the Morale Phase"); r.flags.outOfCohesion = true; }
    }
    const ip = window.SYR_CARDS && state.turn && SYR_CARDS.ipsusBlock(state, u);
    if (ip) end.add(`Ipsus: may not end within 6″ of ${ip.name} unless it charges it`);
    // Turning square bases in place can swing their corners into each other.
    if (u.order === "open") {
      const ms = u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
      outer: for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) if (G.polysOverlap(ms[i], ms[j])) { end.add("some of its models would overlap each other"); break outer; }
    }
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
      need(["standard", "run", "hold", "testudo"].includes(p.plan && p.plan.action), "Choose Standard Move, Run or Hold");
      if (p.plan.action === "testudo") {
        need(u.stats.custom && u.stats.custom["Testūdō"], `${u.name} doesn't have Testūdō`);
        need(!groundsUnder(s, u).has("Marsh"), "Testūdō cannot be used within a Marsh");
      }
      need(!reserveMove || p.plan.action === "standard", "A unit arriving from Reserve makes a Standard Move");
      need(u.tokens.action !== "flee", "A Fleeing unit cannot choose an action");
      need(!(u.rtdChild && p.plan.action === "hold"), "Stampede: it cannot Hold");
      need(!(p.plan.action === "run" && SYR_CARDS.synaspismos(s, u)), "Synaspismos: it cannot Run this round");
      if (p.plan.action === "hold" || p.plan.action === "testudo") { const ch = SYR_CARDS.cannotHold(s, u); need(!ch, ch); }
      // A Hold Action Token lasts until the unit's next activation.
      if (u.tokens.action === "hold" && !reserveMove) u.tokens.action = null;
      const r = simulate(s, u.id, p.plan);
      need(r.ok, `${u.name}: ${r.errors.join("; ")}`);
      const v = r.unit;
      u.order = v.order; u.x = v.x; u.y = v.y; u.facing = v.facing;
      u.models.forEach((m, i) => { m.x = v.models[i].x; m.y = v.models[i].y; m.facing = v.models[i].facing; });
      u.tokens.action = r.effects.tokens || (p.plan.action === "standard" ? null : p.plan.action === "testudo" ? "hold" : p.plan.action);
      if (p.plan.action === "testudo") u.testudo = true;   // shots at it: -2 Accuracy until its next activation
      u.tokens.break += r.effects.breakTokens;
      // Hits from terrain (Stony Plain, Līlia) are rolled now: wound, save, Damage. No Suppression.
      r.effects.hits.forEach(h => SYR_COMBAT.resolveHits(s, u, h.n, h.strength, h.why));
      // Moving or turning matters for Shooting (On the Move, Braced Shot, Unwieldy).
      const steps = p.plan.steps || [];
      const moved = steps.some(x => ["fwd", "side", "model", "group", "about", "open", "road"].includes(x.t) || (x.t === "special" && !/^turn/.test(x.move)));
      const turned = steps.some(x => x.t === "turn" || x.t === "face" || x.t === "about" || (x.t === "special" && /^turn/.test(x.move)));
      u.lastMove = { action: p.plan.action === "testudo" ? "hold" : p.plan.action, testudo: p.plan.action === "testudo" || undefined, spent: r.spent, modelSpent: u.order === "open" ? r.modelSpent : undefined, allowance: r.allowance, notes: r.notes, round: s.round, reserve: reserveMove || undefined, moved: moved || turned && u.order === "closed", turned };
      if (!reserveMove) u.activatedRound = s.round;
      if (p.plan.action === "run") SYR_CARDS.scorch(s, u, "Runs");
      SYR_SPECIAL.raidCheck(s, u);
      SYR_ROUNDS.afterActivation(s, u, reserveMove);
    }
  };

  // ---------- Keeping a drag within the rules ----------
  // The legal step closest to the one being dragged (`step`: fwd, model or group), or null if it
  // can't move that way at all. `pre` is the plan so far; `memo` is an object kept for one drag.
  // Same standard as the W key: nothing wrong along the path, and a legal place to end. Cohesion
  // doesn't bound it: the rest of an Open Order unit may still be about to follow.
  function fitStep(state, unitId, pre, step, memo) {
    memo = memo || {};
    return step.t === "fwd" ? fitForward(state, unitId, pre, step, memo) : fitModels(state, unitId, pre, step, memo);
  }
  function fitForward(state, unitId, pre, step, memo) {
    const sim = d => simulate(state, unitId, { action: pre.action, steps: pre.steps.concat([{ t: "fwd", d }]) });
    if (!memo.fwd) {
      const r0 = simulate(state, unitId, pre), known = new Set(r0.pathErrors), seen = new Map();
      const look = d => { const k = Math.round(d * 100); if (!seen.has(k)) { const r = sim(d); seen.set(k, { path: r.pathErrors.every(x => known.has(x)), end: !r.endIssues.length }); } return seen.get(k); };
      // How far the path itself is clear (a longer move only ever meets more).
      const most = Math.floor((r0.remaining || 0) * 100 + 1e-6) / 100, n = Math.floor(most * 20 + 1e-6);
      let lo = 0, hi = n;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (look(m / 20).path) lo = m; else hi = m - 1; }
      const ds = []; for (let k = 1; k <= lo; k++) ds.push(k / 20);
      if (lo === n && most > 0 && most - n / 20 > 1e-6 && look(most).path) ds.push(most);
      memo.fwd = { ds, look };
    }
    const { ds, look } = memo.fwd, near = ds.slice().sort((a, b) => Math.abs(a - step.d) - Math.abs(b - step.d));
    if (!near.length || step.d < 0.025) return null;
    // If nowhere ahead is a legal end, the path still bounds it (a turn may come after).
    const d = near.find(x => look(x).end), got = d != null ? d : near[0];
    return d != null && step.d < got / 2 ? null : { t: "fwd", d: got };   // (nearer to where it stands than to the first legal spot)
  }
  function fitModels(state, unitId, pre, step, memo) {
    const one = step.t === "model", mk = (dx, dy) => (one ? { t: "model", i: step.i, x: memo.at.x + dx, y: memo.at.y + dy } : { t: "group", dx, dy });
    const sim = (dx, dy) => simulate(state, unitId, { action: pre.action, steps: pre.steps.concat([mk(dx, dy)]) });
    const box = p => G.bounds(p), apart = (a, b, d) => a.x1 + d < b.x0 || b.x1 + d < a.x0 || a.y1 + d < b.y0 || b.y1 + d < a.y0;
    if (!memo.base) {
      const u = simulate(state, unitId, pre).unit; if (!u) return null;
      if (one) memo.at = { x: u.models[step.i].x, y: u.models[step.i].y };
      memo.base = sim(0, 0); memo.u = u;
      memo.movers = u.models.filter((m, i) => m.x != null && (!one || i === step.i));
      memo.mates = one ? u.models.filter((m, i) => m.x != null && i !== step.i).map(m => modelPoly(m, m)).map(p => ({ p, b: box(p) })) : [];
      memo.walls = others(state, u).flatMap(o => pathBody(o, u)).map(p => ({ p, b: box(p) }));
      memo.foes = others(state, u).filter(o => o.owner !== u.owner).flatMap(o => U.footprints(o)).map(p => ({ p, b: box(p) }));
      memo.bare = { board: state.board, terrain: state.terrain, unitOrder: [], units: {} };
      memo.solid = state.terrain.features.filter(f => !T.isGround(f) && f.cardId !== "lilia").map(f => T.corners(f));
      memo.left = (x, y) => { const r = sim(x * 1e-4, y * 1e-4); return r.allowance - (r.flags.leftTray ? r.spent : 0) - Math.max(...(one ? [r.modelSpent[step.i]] : r.modelSpent)) + 1e-4; };
    }
    const { u, movers } = memo;
    const want = one ? { x: step.x - memo.at.x, y: step.y - memo.at.y } : { x: step.dx, y: step.dy }, len = Math.hypot(want.x, want.y);
    if (len < 0.02) return null;
    // Quick check of one place to go: the path and the end, without the whole simulation.
    const clear = (dx, dy) => movers.every(m => {
      const a = modelPoly(m, m), b = a.map(q => ({ x: q.x + dx, y: q.y + dy })), sw = hull(a.concat(b)), sb = box(sw), eb = box(b);
      if (!onBoard(state, b) || memo.walls.some(o => !apart(sb, o.b, 0) && G.polysOverlap(sw, o.p))) return false;
      if (memo.mates.some(o => !apart(eb, o.b, 0) && G.polysOverlap(b, o.p)) || memo.foes.some(o => !apart(eb, o.b, 1.01) && G.polyDistance(b, o.p) <= 1.002)) return false;
      if (!state.terrain.features.length) return true;
      const r = { errors: new Set(), flags: {} }; checkSweep(memo.bare, u, sw, r, pre.action, !onBoard(state, a));
      return !r.errors.size && !memo.solid.some(z => G.polysOverlap(b, z));
    });
    const known = new Set(memo.base.errors);
    const legal = (dx, dy) => sim(dx, dy).errors.every(x => known.has(x));
    const dir = { x: want.x / len, y: want.y / len };
    const search = (ahead, aside) => {
      const t0 = Math.min(len, Math.max(0, ahead)), T = { x: dir.x * t0, y: dir.y * t0 };
      if (t0 > 0.02 && clear(T.x, T.y)) return T;
      const ok = p => Math.hypot(p.x, p.y) <= aside && clear(p.x, p.y), off = p => Math.hypot(p.x - want.x, p.y - want.y);
      for (let r = 0.05; r < t0; r += Math.max(0.05, r * 0.12)) {
        let best = null;
        for (let a = 0; a < 360; a += 10) { const p = { x: T.x + Math.cos(G.rad(a)) * r, y: T.y + Math.sin(G.rad(a)) * r }; if ((!best || off(p) < off(best)) && ok(p)) best = p; }
        if (!best) continue;
        // Close in on the pointer from there.
        let good = best, lo = 0, hi = 1;
        for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2, p = { x: best.x + (T.x - best.x) * m, y: best.y + (T.y - best.y) * m }; if (ok(p)) { lo = m; good = p; } else hi = m; }
        return good;
      }
      return null;
    };
    const ahead = memo.left(dir.x, dir.y) - 1e-6, aside = Math.min(ahead, memo.left(-dir.y, dir.x), memo.left(dir.y, -dir.x)) - 1e-6;
    let p = search(ahead, aside);
    if (p && !legal(p.x, p.y)) {
      // Terrain on the way cuts the allowance: look again with what is left of it.
      const cut = memo.base.allowance - sim(p.x, p.y).allowance;
      p = cut > EPS ? search(ahead - cut, aside - cut) : p;
      if (p && !legal(p.x, p.y)) {
        const far = Math.min(len, ahead); p = null;
        for (let t = far; t > 0.05; t -= 0.1) if (clear(dir.x * t, dir.y * t) && legal(dir.x * t, dir.y * t)) { p = { x: dir.x * t, y: dir.y * t }; break; }
      }
    }
    return p && Math.hypot(p.x, p.y) > 0.02 ? mk(p.x, p.y) : null;
  }

  // For charges: the same path and terrain checks as an ordinary move.
  function sweepProblems(state, u, poly, action, edgeOk, ignore) { const r = { errors: new Set(), flags: {} }; checkSweep(state, u, poly, r, action, edgeOk, ignore); return { errors: [...r.errors], flags: r.flags }; }

  return { roadUnder, pathBody, simulate, fitStep, moveValue, unwieldy, groundAt, family, turnPose, trayPoly, hasRule, cost, handlers, sweepProblems, terrainTouched, surefooted, hull, sweepForward, sweepTurn, hazards, applyHazards, groundsUnder, inDifficult, negatedIn };
})();
