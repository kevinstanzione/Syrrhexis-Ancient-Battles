// Charges (rulebook chapter 15, Charge): the five steps, Bump, Charge Fails, Terrify, Exposed
// Flanks and Pile In. `plan` works out a whole charge from the declaration (target, optional
// Alignment turn) without changing anything; the reducer applies the result. No dice are
// involved, so a charge replays exactly.
window.SYR_CHARGE = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN, M = SYR_MOVE, C = SYR_COMBAT;
  const EPS = 1e-6, TOUCH = 0.02;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const fam = t => M.family(t);
  const clone = o => JSON.parse(JSON.stringify(o));
  const fmt = v => (Math.round(v * 10) / 10).toString();

  // ---------- Contact ----------
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };
  const touching = (a, b) => minDist(U.footprints(a), U.footprints(b)) <= TOUCH;
  const onTable = s => s.unitOrder.map(id => s.units[id]).filter(u => u.status === "table");
  // Defending a Wall: a charge across a wall leaves the two units in base contact and Locked in
  // Combat across it, for as long as both still touch the wall.
  const touchesFeature = (u, f) => U.footprints(u).some(p => G.polyDistance(p, T.corners(f)) <= TOUCH);
  function wallLinked(s, a, b) {
    return (s.wallLinks || []).some(l => ((l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id)) && (() => { const f = s.terrain.features.find(x => x.id === l.wall); return f && touchesFeature(a, f) && touchesFeature(b, f); })());
  }
  const enemiesInContact = (s, u) => onTable(s).filter(o => o.owner !== u.owner && (touching(u, o) || wallLinked(s, u, o)));
  const locked = (s, u) => enemiesInContact(s, u).length > 0;

  // Model bases (Closed Order: the models left, front ranks first).
  function bases(u) {
    if (u.order === "open") return u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    const alive = u.alive != null ? u.alive : u.modelCount;
    return U.trayModelPoses(u).slice(0, alive).map(p => G.rectCorners(p.x, p.y, u.base.w, u.base.d, u.facing));
  }
  // Tray sides: front, right, rear, left (each a segment).
  // Disciplined: can't be Bumped or Pushed, and passes the Fear Test against goading. An Open Order
  // unit only has it while every model is within 1" Cohesion of at least 3 other models of its unit.
  function disciplined(u) {
    if (!u.stats.rules.includes("Disciplined")) return false;
    if (u.order !== "open") return true;
    const ps = u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    return ps.length >= 4 && ps.every((p, i) => ps.filter((q, j) => j !== i && G.polyDistance(p, q) <= 1 + EPS).length >= 3);
  }
  function sides(u) {
    const c = G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, u.facing);
    return { front: [c[0], c[1]], right: [c[1], c[2]], rear: [c[2], c[3]], left: [c[3], c[0]] };
  }
  // Which side of Closed Order unit u another unit touches (closest side within touching distance).
  // The side with the longest stretch in contact wins: a wide enemy flush against a flank also
  // touches the corners of the front and rear, which must not count as those sides.
  function sideTouched(u, o) {
    if (u.order !== "closed") return null;
    const sd = sides(u), fp = U.footprints(o), N = 24;
    let best = null, bestN = 0;
    Object.entries(sd).forEach(([k, seg]) => {
      let n = 0;
      for (let i = 0; i <= N; i++) {
        const q = { x: seg[0].x + (seg[1].x - seg[0].x) * i / N, y: seg[0].y + (seg[1].y - seg[0].y) * i / N };
        if (fp.some(p => G.pointInPoly(q, p) || p.some((a, j) => G.segPointDist(q, a, p[(j + 1) % p.length]) <= TOUCH))) n++;
      }
      if (n > bestN) { bestN = n; best = k; }
    });
    return bestN ? best : null;
  }

  // ---------- Unit Strength, Terrify ----------
  const US = u => C.unitStrengthNow(u);
  function terrifies(att, def) {
    const r = att.stats.rules.find(x => /^Terrify /.test(x)); if (!r) return false;
    const what = r.slice(8).trim(), f = fam(def.type);
    if (what === "All") return true;
    if (/^Non-/.test(what)) return f !== fam(what.slice(4).replace(/s$/, ""));
    return f === fam(what.replace(/s$/, ""));
  }

  // ---------- Geometry helpers ----------
  const trayAt = (u, p) => G.rectCorners(p.x, p.y, u.tray.w, u.tray.d, p.facing);
  const shift = (p, v, t) => ({ x: p.x + v.x * t, y: p.y + v.y * t, facing: p.facing });
  // First t >= 0 at which moving poly-producing fn(t) touches polys B, or null if it never does.
  function firstContact(fn, B, tMax) {
    const g = t => minDist([fn(t)], B);
    let lo = 0, hi = tMax;
    for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (g(a) < g(b)) hi = b; else lo = a; }
    const tm = (lo + hi) / 2;
    if (g(0) <= TOUCH) return 0;
    if (g(tm) > TOUCH + 1e-3) return null;
    let a = 0, b = tm;
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (g(m) <= 0.005) b = m; else a = m; }
    return b;
  }
  function closestOnSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0));
    return { x: a.x + dx * t, y: a.y + dy * t };
  }
  const facingOf = v => G.norm(Math.atan2(v.x, -v.y) * 180 / Math.PI);

  // Terrain that limits the whole Charge to Move (same exemptions as moving).
  function terrainCap(s, u, polys) {
    const touched = SYR_CARDS.dropMarsh(s, u, M.terrainTouched(s, polys, u)), openW = fam(u.type) === "Warrior" && u.order === "open", cap = [];
    touched.forEach(g => { if ((g === "Stony Plain" || g === "Woodland") && !openW && !M.surefooted(u, g)) cap.push(g); if (g === "Marsh") cap.push(g); });
    return cap;
  }

  // Spearhead: +1 Move (#96; was +2 for Cavalry, Chariots, Elephants) for a unit that starts its activation
  // within 12" of a friendly unit with Spearhead and a Charge Action Token.
  function spearhead(s, u, peek) {
    const sp = onTable(s).find(o => o.owner === u.owner && o.id !== u.id && o.stats.rules.includes("Spearhead") && o.tokens.action === "charge" && minDist(U.footprints(o), U.footprints(u)) <= SYR_CARDS.spearheadRange(s, o) + EPS);
    if (sp && !peek && SYR_CARDS.spearheadRange(s, sp) > 12) u.sweepRound = s.round;   // Sweeping Flood: +1 Strength on the Charge
    return sp ? 1 : 0;   // #96: +1 Move for every unit (no +2 for mounted units); doubled on the Charge (#95)
  }

  // The Move Value a Charge by u would double, bonuses included (Command cards, Horse Runners, Spearhead;
  // #95, #96), for estimates such as the AI's charge reach. Changes nothing.
  function chargeMove(s, u) {
    if (!s.turn) return M.moveValue(u);
    return M.moveValue(u) + SYR_CARDS.moveBonus(s, u, "charge").bonus + spearhead(s, u, true);
  }

  // ---------- Step 1: the charged side ----------
  function chooseArc(s, u, target, wanted, pose) {
    const v = pose ? Object.assign(clone(u), pose) : u;
    const count = { front: 0, rear: 0, left: 0, right: 0 };
    bases(v).forEach(b => { const arcs = new Set(b.map(q => SYR_SHOOT.arcOf(target, q))); if (arcs.size === 1) count[[...arcs][0]]++; });
    const max = Math.max(...Object.values(count));
    let tied = Object.keys(count).filter(k => count[k] === max);
    // No model wholly in any arc (every one on a line, say a lone chariot on a corner diagonal): all
    // four tie at 0, but the choice is only between the arcs its models actually stand in.
    if (max === 0) { const touched = new Set(bases(v).flatMap(b => b.map(q => SYR_SHOOT.arcOf(target, q)))); tied = ["front", "rear", "left", "right"].filter(k => touched.has(k)); }
    const arc = tied.includes(wanted) ? wanted : ["rear", "left", "right", "front"].find(k => tied.includes(k));
    return { arc, count, tied };
  }

  // ---------- The whole charge ----------
  // opts: { align: { dir, deg } | null, arc, focus (model index), leader (model index), ahead }
  // ahead: with no Focus chosen, a Closed Order unit takes the model it touches first going straight ahead.
  // Without it the Focus is the nearest model, which may stand just outside its path: kept only so that
  // games saved before v0.11.139 replay the same.
  function plan(s, attackerId, targetId, opts) {
    opts = opts || {};
    const u = s.units[attackerId], target = s.units[targetId];
    const r = { ok: false, fail: null, notes: [], bumps: [], attacker: attackerId, target: targetId };
    if (!u || u.status !== "table") { r.fail = "The charging unit is not on the table"; return r; }
    if (!target || target.status !== "table" || (target.owner === u.owner && !opts.friendly)) { r.fail = "Choose an enemy unit to Charge"; return r; }
    if (u.arrivedRound === s.round) { r.fail = "A unit cannot Charge in the round it arrives from Reserve"; return r; }
    if (locked(s, u)) { r.fail = "A unit Locked in Combat cannot Charge"; return r; }
    if (u.noChargeRound === s.round) { r.fail = "It may not Charge this round (Disengage or Druidic Curse)"; r.refuse = true; return r; }
    if (u.isWarmachine) { r.fail = "Warmachines cannot Charge"; return r; }
    const mb = SYR_CARDS.moveBonus(s, u, "charge");
    const mv = M.moveValue(u) + mb.bonus;
    mb.notes.forEach(n => r.notes.push(n));
    if (SYR_CARDS.bribed(s, u)) { r.fail = "Bribed Mercenaries: it cannot move this round"; r.refuse = true; return r; }
    if (SYR_CARDS.synaspismos(s, u)) { r.fail = "Synaspismos: it cannot Charge this round"; r.refuse = true; return r; }
    const lim = SYR_CARDS.rangeLimit(s);
    if (lim && minDist(U.footprints(u), U.footprints(target)) > lim + EPS) { r.fail = `Weather: no Charge against a unit more than ${lim}″ away`; r.refuse = true; return r; }
    // Feign Charge / Feign Retreat: declared before measuring; only its Move as allowance, so it
    // must be within its Move of the defender (otherwise it fails like any other Charge).
    if (opts.feign) {
      const rule = opts.feign === "retreat" ? "Feign Retreat" : "Feign Charge";
      if (!M.hasRule(u, rule)) { r.fail = `${u.name} doesn't have ${rule}`; r.refuse = true; return r; }
      if (M.negatedIn(s, u, rule)) { r.fail = `${rule} is negated in the terrain ${u.name} is in`; r.refuse = true; return r; }
      r.feign = opts.feign;
    }
    // #95: Spearhead is a Move modifier, so it is part of the Move Value the Charge doubles (and the terrain limit).
    const sp = opts.feign ? 0 : spearhead(s, u), mvC = mv + sp;
    // Kāmboja Horses: +1 Move on a Feign Charge, its move away included (#95).
    const kam = opts.feign === "charge" && SYR_CARDS.custom(u, "Kāmboja Horses") ? 1 : 0;
    let allowance = opts.feign ? mv + kam : mvC * 2;
    if (sp) r.notes.push(`Spearhead: +${sp} Move`);
    if (kam) r.notes.push("Kāmboja Horses +1 Move");
    if (opts.feign) r.notes.push(`${opts.feign === "retreat" ? "Feign Retreat" : "Feign Charge"}: allowance is its Move (${mv + kam}″)`);
    r.move = mvC;
    // The Straight Road (#95): a Charge with half the unit on the road at its start and at its end may reach 2" farther; never doubled.
    r.road = !opts.feign && M.roadUnder(s, u) ? 2 : 0;
    if (opts.ignoreWall) r.ignoreWall = opts.ignoreWall;
    if (opts.bumpSide) r.bumpPref = opts.bumpSide;   // the player's choice of which way a unit in the path is Bumped
    const out = u.order === "closed" ? planClosed(s, u, target, opts, r, allowance, mvC) : planOpen(s, u, target, opts, r, allowance, mvC);
    // A wall in the way: the charge may still be declared if it could reach the enemy were the wall
    // not there; then the enemy defends the wall (Terrain, Defending a Wall).
    if (!out.ok && out.wallHit && !opts.ignoreWall && !opts.feign) {
      const through = plan(s, attackerId, targetId, Object.assign({}, opts, { ignoreWall: out.wallHit.id }));
      if (through.ok) return wallDefence(s, u, target, through, out.wallHit, out);
    }
    return out;
  }

  // Defending a Wall: the charger stops when it touches the wall; the defender (unless it already
  // touches the wall) is drawn up to it: a Closed Order unit straight forward, each Open Order model
  // straight toward the wall, up to its Move. If it can't reach the wall, the Charge fails.
  function wallDefence(s, u, target, r, wall, failed) {
    const W = [T.corners(wall)];
    r.wall = { id: wall.id, name: wall.name };
    r.notes.push(`${target.name} is behind ${wall.name}: the charge stops at the wall and ${target.name} defends it`);
    // The charger stops at the wall.
    let endPoly, sweep, dirV;
    if (u.order === "closed") {
      const p0 = r.align ? M.turnPose(u, u, r.align.dir, r.align.deg) : { x: u.x, y: u.y, facing: u.facing }, f = G.forward(p0.facing);
      const tw = firstContact(t => trayAt(u, shift(p0, f, t)), W, r.distance + 0.1);
      if (tw == null) return failed;
      r.spent = r.spent - (r.distance || 0) + tw; r.pose = shift(p0, f, tw); r.distance = tw;
      endPoly = trayAt(u, r.pose); sweep = M.sweepForward(u, p0, tw); dirV = f;
    } else {
      const lp = r.leaderPose, L = u.models[lp.i], v = { x: lp.x - L.x, y: lp.y - L.y }, len = Math.hypot(v.x, v.y) || 1, uv = { x: v.x / len, y: v.y / len };
      const tw = firstContact(t => G.rectCorners(L.x + uv.x * t, L.y + uv.y * t, L.w, L.d, lp.facing), W, len + 0.1);
      if (tw == null) return failed;
      r.leaderPose = Object.assign({}, lp, { x: L.x + uv.x * tw, y: L.y + uv.y * tw }); r.distance = tw;
      const at = t => G.rectCorners(L.x + uv.x * t, L.y + uv.y * t, L.w, L.d, lp.facing);
      endPoly = at(tw); sweep = M.hull(at(0).concat(endPoly)); dirV = uv;
    }
    // The Bump was planned for contact with the enemy: plan it again for the stop at the wall
    // (AI vs AI, 2026-12-29: a charger stopped on top of the friend it had Bumped).
    const bumps = r.bumps; r.bumps = [];
    for (const old of bumps) {
      const b = s.units[old.unit];
      if (!M.pathBody(b, u).some(p => G.polysOverlap(p, sweep))) { r.notes = r.notes.filter(n => n !== `${b.name} is Bumped aside`); continue; }   // beyond the wall: not in the way
      const nb = b.order === "closed" ? bumpClosed(s, u, b, sweep, endPoly, r.bumpPref) : bumpOpen(s, u, b, endPoly, dirV, r.bumpPref);
      if (!nb) { failed.fail = `${b.name} has no room to be Bumped aside`; return failed; }
      r.bumps.push(nb);
    }
    // The defender is drawn up to the wall.
    const mvT = M.moveValue(target);
    if (target.order === "closed") {
      if (minDist(U.footprints(target), W) <= TOUCH) r.defPose = null;
      else {
        const p = { x: target.x, y: target.y, facing: target.facing }, f = G.forward(p.facing);
        const t = firstContact(x => trayAt(target, shift(p, f, x)), W, mvT);
        const ok = t != null && !M.sweepProblems(s, target, M.sweepForward(target, p, t), "charge").errors.some(e => !e.includes(wall.name));
        if (!ok) { failed.fail = `${target.name} cannot reach ${wall.name} to defend it`; return failed; }
        r.defPose = shift(p, f, t);
      }
    } else {
      // Every model moves the same way, square-on to the wall (not each to its own nearest point,
      // which drew them all onto one spot: found by AI vs AI), nearest the wall first, stopping at
      // the wall or before it would touch a model of its own unit that has already moved.
      let reached = 0;
      const wc = W[0].reduce((a, q) => ({ x: a.x + q.x / 4, y: a.y + q.y / 4 }), { x: 0, y: 0 });
      const e0 = { x: W[0][1].x - W[0][0].x, y: W[0][1].y - W[0][0].y }, e1 = { x: W[0][2].x - W[0][1].x, y: W[0][2].y - W[0][1].y };
      const long = Math.hypot(e0.x, e0.y) >= Math.hypot(e1.x, e1.y) ? e0 : e1, ll = Math.hypot(long.x, long.y) || 1;
      let v = { x: -long.y / ll, y: long.x / ll };
      const tc = U.centre(target); if ((wc.x - tc.x) * v.x + (wc.y - tc.y) * v.y < 0) v = { x: -v.x, y: -v.y };
      const out = target.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
      const placed = [];
      const order = target.models.map((m, i) => ({ m, i })).filter(o => o.m.x != null).sort((a, b) => minDist([G.rectCorners(a.m.x, a.m.y, a.m.w, a.m.d, a.m.facing)], W) - minDist([G.rectCorners(b.m.x, b.m.y, b.m.w, b.m.d, b.m.facing)], W));
      order.forEach(({ m, i }) => {
        const poly = x => G.rectCorners(m.x + v.x * x, m.y + v.y * x, m.w, m.d, m.facing);
        if (G.polyDistance(poly(0), W[0]) <= TOUCH) { reached++; placed.push(poly(0)); return; }
        // Never past the wall's line (a model beyond the end of the wall), nor into another unit.
        const cap = Math.min(mvT, (wc.x - m.x) * v.x + (wc.y - m.y) * v.y - Math.max(m.w, m.d) / 2);
        const others = onTable(s).filter(o => o.id !== target.id).map(o => U.footprints(o)).flat();
        let go = 0, touched = false;
        for (let x = 0.05; x <= cap + 1e-9; x = Math.round((x + 0.05) * 100) / 100) {
          const pp = poly(x);
          if (placed.some(q => G.polysOverlap(q, pp)) || others.some(q => G.polyDistance(q, pp) <= TOUCH)) break;
          if (G.polysOverlap(pp, W[0])) { touched = true; break; }
          if (onImpassable(s, pp)) break;
          go = x;
          if (G.polyDistance(pp, W[0]) <= TOUCH) { touched = true; break; }
        }
        if (touched) reached++;
        out[i] = { x: m.x + v.x * go, y: m.y + v.y * go, facing: m.facing };
        placed.push(poly(go));
      });
      r.defModels = out;
      if (!reached) { failed.fail = `${target.name} cannot reach ${wall.name} to defend it`; return failed; }
    }
    r.broken = "Wall";
    return r;
  }

  function planClosed(s, u, target, opts, r, allowance, mv) {
    let pose = { x: u.x, y: u.y, facing: u.facing }, spent = 0;
    const sweeps = [];
    // Step 2: one Alignment turn (1" plus Unwieldy).
    if (opts.align && opts.align.deg > 0) {
      // Rhombus: it may make two turns (up to 90°, the first free).
      const rhombus = SYR_CARDS.custom(u, "Rhombus");
      const deg = Math.min(rhombus ? 90 : 45, opts.align.deg), dir = opts.align.dir === "L" ? "L" : "R";
      if (deg > 45) { M.sweepTurn(u, pose, dir, 45).forEach(p => { sweeps.push(p); }); M.sweepTurn(u, M.turnPose(u, pose, dir, 45), dir, deg - 45).forEach(p => { sweeps.push(p); }); }
      else M.sweepTurn(u, pose, dir, deg).forEach(p => { sweeps.push(p); });
      // The turn may swing past the board edge, even finish partly off it, if the Charge ends wholly on it (#39).
      const prob = sweeps.map(p => M.sweepProblems(s, u, p, "charge", true, [target.id]).errors).flat();
      if (prob.length) { r.fail = `Alignment turn: ${prob[0]}`; return r; }
      pose = deg > 45 ? M.turnPose(u, M.turnPose(u, pose, dir, 45), dir, deg - 45) : M.turnPose(u, pose, dir, deg);
      // The target is left out of the sweep check above (a unit may turn while touching it), but
      // the turn may not end on top of it (found by the 2000-point AI vs AI sweep).
      if (U.footprints(target).some(p => G.polysOverlap(p, trayAt(u, pose)))) { r.fail = `Alignment turn: would end on top of ${target.name}`; return r; }
      const freeAlign = rhombus || (SYR_CARDS.custom(u, "Right Wheel") && dir === "R");   // Rhombus, Right Wheel
      spent += (freeAlign ? 0 : 1 + M.unwieldy(u)) + (deg > 45 ? 1 + M.unwieldy(u) : 0);
      if (deg > 45) r.notes.push("Rhombus: two Alignment turns, the first free");
      r.align = { dir, deg };
      r.startOff = !trayAt(u, pose).every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS);
    }
    const f = G.forward(pose.facing);
    // Step 1: where to.
    let dest, destPolys, ahead;
    if (target.order === "closed") {
      const a = chooseArc(s, u, target, opts.arc, pose);
      r.arc = a.arc; r.arcCount = a.count; r.arcTied = a.tied;
      dest = sides(target)[a.arc]; destPolys = [dest];
    } else {
      const ms = target.models.map((m, i) => ({ i, p: G.rectCorners(m.x, m.y, m.w, m.d, m.facing) })).filter(o => target.models[o.i].x != null);
      const front = trayAt(u, pose).slice(0, 2);
      // Model by model: how far straight ahead until the tray touches it.
      if (opts.ahead) ahead = ms.map(o => ({ o, t: firstContact(t => trayAt(u, shift(pose, f, t)), [o.p], 80) })).filter(x => x.t != null).sort((a, b) => a.t - b.t)[0] || null;
      const focus = opts.focus == null && ahead ? ahead.o : opts.focus != null && ms.some(o => o.i === opts.focus) ? ms.find(o => o.i === opts.focus) : ms.slice().sort((a, b) => G.polyDistance(a.p, front) - G.polyDistance(b.p, front))[0];
      r.focus = focus.i; dest = focus.p; destPolys = [focus.p];
    }
    // Step 3: straight ahead into contact with the target.
    const tHit = ahead !== undefined ? ahead && ahead.t : firstContact(t => trayAt(u, shift(pose, f, t)), U.footprints(target), 80);
    if (tHit == null) { r.fail = `moving straight ahead would not reach ${target.name}`; return failClosed(s, u, target, r, pose, spent, allowance, mv, sweeps); }
    const endPose = shift(pose, f, tHit), endTray = trayAt(u, endPose);
    if (minDist([endTray], destPolys) > 0.05) { r.fail = target.order === "closed" ? `going straight ahead reaches another side, not the ${r.arc}` : "going straight ahead hits another model first"; return failClosed(s, u, target, r, pose, spent, allowance, mv, sweeps); }
    const sweep = M.sweepForward(u, pose, tHit);
    sweeps.push(sweep);
    const cap = terrainCap(s, u, sweeps);
    if (cap.length && allowance > mv) { allowance = mv; r.notes.push(`${cap.join(" and ")}: Charge limited to Move ${mv}″`); }
    const road = r.road && M.roadUnder(s, u, endPose) === M.roadUnder(s, u) ? r.road : 0;   // the Straight Road, last (#95)
    r.distance = tHit; r.allowance = allowance + road; // the move after an Alignment turn is the last part: never rounded
    r.spent = spent + tHit;
    if (r.spent > allowance + road + EPS) { r.fail = `too far: ${fmt(tHit)}″ away, ${fmt(allowance + road - spent)}″ left to Charge`; return failClosed(s, u, target, r, pose, spent, allowance + road, mv, sweeps); }
    // Step 4: the path.
    const pathErr = pathCheck(s, u, target, sweep, endTray, r, f);
    if (pathErr) { r.fail = pathErr; return failClosed(s, u, target, r, pose, spent, allowance + road, mv, sweeps); }
    // #84: crossing the Fossa (ending on it counts) halves the Move Allowance, as for any move.
    if (r.broken === "Fossa") { allowance /= 2; r.allowance = allowance + road; if (r.spent > allowance + road + EPS) { r.fail = `too far: crossing the Fossa halves the Move Allowance (${fmt(r.spent)}″ needed, ${fmt(allowance + road)}″)`; return failClosed(s, u, target, r, pose, spent, allowance + road, mv, sweeps); } }
    if (road && r.spent > allowance + EPS) r.notes.push("The Straight Road: up to 2″ farther");
    // Step 5: move.
    r.ok = true; r.pose = endPose; r.sweeps = sweeps;
    return r;
  }

  function planOpen(s, u, target, opts, r, allowance, mv) {
    const ms = u.models.map((m, i) => ({ i, m })).filter(o => o.m.x != null);
    let destPolys;
    if (target.order === "closed") {
      const a = chooseArc(s, u, target, opts.arc);
      r.arc = a.arc; r.arcCount = a.count; r.arcTied = a.tied;
      destPolys = [sides(target)[a.arc]];
    } else {
      const tms = target.models.map((m, i) => ({ i, p: G.rectCorners(m.x, m.y, m.w, m.d, m.facing) })).filter(o => target.models[o.i].x != null);
      const c = U.centre(u);
      const focus = opts.focus != null && tms.some(o => o.i === opts.focus) ? tms.find(o => o.i === opts.focus) : tms.slice().sort((a, b) => G.polyDistance(a.p, [c, c]) - G.polyDistance(b.p, [c, c]))[0];
      r.focus = focus.i; destPolys = [focus.p];
    }
    const dP = destPolys[0];
    // The Leader stops at the first model of the target it touches, which may be a neighbour of the
    // one it aims at; it never ends on top of one (found by AI vs AI, 2026-12-02).
    const hitPolys = target.order === "closed" ? destPolys : target.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    // Step 2: the Leader (the model closest to the Destination, unless chosen).
    const pick = opts.leader != null && ms.some(o => o.i === opts.leader) ? ms.find(o => o.i === opts.leader)
      : ms.slice().sort((a, b) => G.polyDistance(G.rectCorners(a.m.x, a.m.y, a.m.w, a.m.d, a.m.facing), dP) - G.polyDistance(G.rectCorners(b.m.x, b.m.y, b.m.w, b.m.d, b.m.facing), dP))[0];
    const L = pick.m; r.leader = pick.i;
    // Step 3: straight line from the Leader to the Destination.
    const aim = dP.length === 2 ? closestOnSeg(L, dP[0], dP[1]) : (() => { const c = { x: dP.reduce((a, q) => a + q.x, 0) / dP.length, y: dP.reduce((a, q) => a + q.y, 0) / dP.length }; return c; })();
    const dx = aim.x - L.x, dy = aim.y - L.y, len = Math.hypot(dx, dy) || 1, v = { x: dx / len, y: dy / len };
    const face = facingOf(v);
    const base = t => G.rectCorners(L.x + v.x * t, L.y + v.y * t, L.w, L.d, face);
    const tHit = firstContact(base, hitPolys, 80);
    if (tHit == null) { r.fail = `the Leader cannot reach ${target.name} in a straight line`; return failOpen(s, u, target, r, allowance, mv); }
    const sweep = M.hull(base(0).concat(base(tHit)));
    const cap = terrainCap(s, u, [sweep]);
    if (cap.length && allowance > mv) { allowance = mv; r.notes.push(`${cap.join(" and ")}: Charge limited to Move ${mv}″`); }
    // The Straight Road (#95): half the models on it at the start, and the Leader still on it at the Destination.
    const road = r.road && M.roadUnder(s, u, null, [{ x: L.x + v.x * tHit, y: L.y + v.y * tHit }]) === M.roadUnder(s, u) ? r.road : 0;
    r.distance = tHit; r.allowance = allowance + road; r.spent = tHit;   // a straight line: no rounding
    if (r.spent > allowance + road + EPS) { r.fail = `too far: ${fmt(tHit)}″ away, ${fmt(allowance + road)}″ to Charge`; return failOpen(s, u, target, r, allowance + road, mv); }
    const pathErr = pathCheck(s, u, target, sweep, base(tHit), r, v);
    if (pathErr) { r.fail = pathErr; return failOpen(s, u, target, r, allowance + road, mv); }
    if (r.broken === "Fossa") { allowance /= 2; r.allowance = allowance + road; if (r.spent > allowance + road + EPS) { r.fail = `too far: crossing the Fossa halves the Move Allowance (${fmt(r.spent)}″ needed, ${fmt(allowance + road)}″)`; return failOpen(s, u, target, r, allowance + road, mv); } }   // #84
    if (road && r.spent > allowance + EPS) r.notes.push("The Straight Road: up to 2″ farther");
    r.ok = true;
    r.leaderPose = { i: pick.i, x: L.x + v.x * tHit, y: L.y + v.y * tHit, facing: face };
    r.sweeps = [sweep];
    return r;
  }

  // Step 4: units and terrain in the path. Exactly one unit may be Bumped aside.
  function pathCheck(s, u, target, sweep, endPoly, r, dirV) {
    // Terrain: anything impassable, or a wall (charges can't cross walls), stops the Charge.
    const terr = s.terrain.features.filter(f => !T.isGround(f) && f.cardId !== "lilia" && G.polysOverlap(sweep, T.corners(f)));
    const wall = terr.find(f => f.kind === "wall" && f.id !== r.ignoreWall), blocker = terr.find(f => f.kind !== "trench" && f.kind !== "wall");
    if (blocker) return `${blocker.name} is in the way`;
    if (wall) { r.wallHit = wall; return `${wall.name} is in the way`; }
    if (terr.some(f => f.kind === "trench")) { if (["Cavalry", "Chariot", "Elephant"].includes(fam(u.type))) return "cannot cross the Fossa"; r.broken = "Fossa"; r.notes.push("Crossing the Fossa: the Charge is broken (no +1 Strength, no Collision)"); }
    const onB = poly => poly.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS);
    // After an Alignment turn that ended partly off the board, the Charge only has to end wholly on it (#39).
    if (!onB(sweep) && !(r.startOff && onB(endPoly))) return "would leave the board";
    // A war engine can't be passed through or Bumped (only its Engineers can).
    const eng = onTable(s).find(o => o.id !== u.id && o.id !== target.id && U.enginePolys(o).some(p => G.polysOverlap(p, sweep)));
    if (eng) return `cannot pass through ${eng.name}'s war engine`;
    const inPath = onTable(s).filter(o => o.id !== u.id && o.id !== target.id && M.pathBody(o, u).some(p => G.polysOverlap(p, sweep)));
    if (!inPath.length) return null;
    if (inPath.length > 1) return `more than one unit in the way (${inPath.map(o => o.name).join(", ")})`;
    const b = inPath[0], friendly = b.owner === u.owner;
    if (disciplined(b)) return `${b.name} is Disciplined and cannot be Bumped`;
    if (b.isWarmachine) return `${b.name} is a Warmachine and cannot be Bumped`;   // #100
    if (locked(s, b)) return `${b.name} is Locked in Combat and cannot be Bumped`;
    let can;
    const usU = US(u) * SYR_CARDS.usMult(s, u);   // Embolon: double for Bumping
    if (u.order === "closed") can = friendly ? (b.order === "open" ? true : `cannot pass through ${b.name}`) : (b.order === "closed" ? usU >= 2 * US(b) : usU >= US(b));
    else can = b.order === "closed" ? `cannot pass through ${b.name}` : US(u) >= 2 * US(b);
    if (can !== true) return typeof can === "string" ? can : `${b.name} is too big to Bump (Unit Strength ${US(u)} vs ${US(b)})`;
    const bump = b.order === "closed" ? bumpClosed(s, u, b, sweep, endPoly, r.bumpPref) : bumpOpen(s, u, b, endPoly, dirV, r.bumpPref);
    if (bump && r.bumpPref && bump.dir !== r.bumpPref) r.notes.push(`${b.name} can't be Bumped ${r.bumpPref}: Bumped ${bump.dir} instead`);
    if (!bump) return `${b.name} has no room to be Bumped aside`;
    r.bumps.push(bump);
    r.notes.push(`${b.name} is Bumped aside`);
    return null;
  }

  // Free spot for a unit: on the board, overlapping nothing, not touching `avoid`, and not within 1" of its enemies.
  function spotOk(s, v, ignoreIds, avoidPoly, moverOwner) {
    const fp = U.footprints(v);
    if (!fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS))) return false;
    if (avoidPoly && fp.some(p => G.polyDistance(p, avoidPoly) <= TOUCH)) return false;
    for (const o of onTable(s)) {
      if (o.id === v.id || ignoreIds.includes(o.id)) continue;
      const d = minDist(fp, U.footprints(o));
      if (d <= EPS) return false;
      if (o.owner !== v.owner && d <= 1 + EPS) return false;
    }
    if (s.terrain.features.some(f => !T.isGround(f) && f.cardId !== "lilia" && fp.some(p => G.polysOverlap(p, T.corners(f))))) return false;
    return true;
  }

  // A Bumped Closed Order unit moves directly sideways the least it can to clear the path
  // (either side), or else directly backwards, at most its Move.
  function bumpClosed(s, att, b, sweep, endPoly, pref) {
    const mv = M.moveValue(b), dirs = [["right", G.right(b.facing)], ["left", { x: -G.right(b.facing).x, y: -G.right(b.facing).y }], ["back", { x: -G.forward(b.facing).x, y: -G.forward(b.facing).y }]];
    // The least distance in one direction that clears the path; null if it can't within Move.
    const tryDir = (name, v) => {
      for (let t = 0.05; t <= mv + EPS; t = Math.round((t + 0.05) * 100) / 100) {
        const nv = Object.assign(clone(b), { x: b.x + v.x * t, y: b.y + v.y * t });
        if (U.footprints(nv).some(p => G.polysOverlap(p, sweep))) continue;
        // The first clear spot may still touch the charger's end spot: keep sliding (up to its Move).
        if (spotOk(s, nv, [att.id], endPoly)) return { unit: b.id, dir: name, dist: t, pose: { x: nv.x, y: nv.y, facing: b.facing } };
      }
      return null;
    };
    // The player's choice if it works; otherwise sideways first (the shorter of the two), then directly backwards.
    const want = pref && dirs.find(x => x[0] === pref);
    if (want) { const got = tryDir(want[0], want[1]); if (got) return got; }
    const side = [tryDir(dirs[0][0], dirs[0][1]), tryDir(dirs[1][0], dirs[1][1])].filter(Boolean).sort((a, c) => a.dist - c.dist)[0];
    return side || tryDir(dirs[2][0], dirs[2][1]);
  }

  // A Bumped Open Order unit only clears the spot where the attacker ends: models in the way
  // step aside (all to one side), at most their Move, keeping Cohesion.
  function bumpOpen(s, att, b, endPoly, dirV, pref) {
    const mv = M.moveValue(b), perp = { x: -dirV.y, y: dirV.x };
    for (const sign of pref === "right" ? [-1, 1] : [1, -1]) {
      const nv = clone(b); let ok = true;
      // Models already furthest to that side move first, so the ones behind them have room.
      const side = m => (m.x * perp.x + m.y * perp.y) * sign;
      nv.models.filter(m => m.x != null).sort((a, c) => side(c) - side(a)).forEach(m => {
        if (!ok) return;
        const poly = () => G.rectCorners(m.x, m.y, m.w, m.d, m.facing);
        if (G.polyDistance(poly(), endPoly) > TOUCH) return;
        if (m.kind === "engine") { ok = false; return; }   // the war engine stays: if it's in the way, no Bump
        // Step aside until clear of the attacker's end spot and of the unit's own models.
        const hitsOwn = () => nv.models.some(o => o !== m && o.x != null && G.polysOverlap(G.rectCorners(o.x, o.y, o.w, o.d, o.facing), poly()));
        let t = 0;
        while ((G.polyDistance(poly(), endPoly) <= TOUCH || hitsOwn()) && t <= mv) { m.x += perp.x * sign * 0.05; m.y += perp.y * sign * 0.05; t += 0.05; }
        if (t > mv + EPS) ok = false;
      });
      if (!ok) continue;
      const c = U.centre(nv); nv.x = c.x; nv.y = c.y;
      if (!SYR_SETUP.cohesion(nv) || !spotOk(s, nv, [att.id], endPoly)) continue;
      return { unit: b.id, dir: sign > 0 ? "left" : "right", models: nv.models.map(m => ({ x: m.x, y: m.y, facing: m.facing })) };
    }
    return null;
  }

  // Charge Fails: a Closed Order unit goes straight ahead as far as it can without coming
  // within 1" of an enemy or overlapping anything; an Open Order unit moves toward the target.
  function failClosed(s, u, target, r, pose, spent, allowance, mv, sweeps) {
    const f = G.forward(pose.facing), maxT = Math.max(0, allowance - spent);
    const ok = t => {
      const sw = M.sweepForward(u, pose, t);
      if (M.sweepProblems(s, u, sw, "charge", r.startOff).errors.length) return false;
      const v = Object.assign(clone(u), shift(pose, f, t));
      return spotOk(s, v, [], null);
    };
    let best = 0;
    for (let t = Math.floor(maxT * 20 + 1e-6) / 20; t > 0; t = Math.round((t - 0.05) * 100) / 100) if (ok(t)) { best = t; break; }
    if (!r.startOff && !ok(0)) best = 0;   // (a turn that left it partly off the board: moving back on is the point)
    // An Alignment turn that left it partly off the board and can't get back on: the handler
    // undoes the turn (#57).
    r.failPose = shift(pose, f, best); r.failDistance = best; r.ok = false;
    return r;
  }
  function failOpen(s, u, target, r, allowance, mv) {
    const c = U.centre(u), tc = U.centre(target), dx = tc.x - c.x, dy = tc.y - c.y, len = Math.hypot(dx, dy) || 1, v = { x: dx / len, y: dy / len };
    const maxT = Math.max(0, allowance);
    let best = 0;
    for (let t = maxT; t > 0; t = Math.round((t - 0.05) * 100) / 100) {
      const nv = clone(u); nv.models.forEach(m => { if (m.x != null) { m.x += v.x * t; m.y += v.y * t; } });
      const ce = U.centre(nv); nv.x = ce.x; nv.y = ce.y;
      const swOk = u.models.every((m, i) => m.x == null || !M.sweepProblems(s, u, M.hull(G.rectCorners(m.x, m.y, m.w, m.d, m.facing).concat(G.rectCorners(nv.models[i].x, nv.models[i].y, m.w, m.d, m.facing))), "charge").errors.length);
      if (swOk && spotOk(s, nv, [], null)) { best = t; r.failModels = nv.models.map(m => ({ x: m.x, y: m.y, facing: m.facing })); break; }
    }
    r.failDistance = best; r.ok = false;
    return r;
  }

  // ---------- Pile In ----------
  // Closed against Closed (rulebook Pile In and Appendix I): line the attacker up with the
  // Destination side, in order, each movement going only as far as it can without touching any
  // other enemy unit (or overlapping anything):
  //   1. rotate the attacker until its front is flush with the Destination side;
  //   2. if flush, slide it along the side until centred;
  //   3. if still not flush, and the defender touches no other enemy, rotate the defender flush;
  //   4. if flush but not centred, and the defender touches no other enemy, slide the defender
  //      until its Destination side is centred on the attacker's front.
  // Returns { att: pose, def: pose | null, steps: [...] } for the reducer and the log.
  function pileClosedClosed(s, att, def, side) {
    const A = clone(att), D = clone(def), out = { steps: [] };
    const normal = v => { const f = G.forward(v.facing), r = G.right(v.facing); return { front: f, rear: { x: -f.x, y: -f.y }, right: r, left: { x: -r.x, y: -r.y } }[side]; };
    const seg = () => sides(D)[side];
    const angleOff = () => { const n = normal(D), want = facingOf({ x: -n.x, y: -n.y }); let d = G.norm(want - A.facing); if (d > 180) d -= 360; return d; };
    const flush = () => Math.abs(angleOff()) < 0.25;
    // A mover's spot is fine if it is on the board, overlaps nothing, touches no enemy other
    // than its opponent here, and sits clear of impassable terrain.
    const fine = (mover, opp) => {
      const fp = U.footprints(mover);
      if (!fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS))) return false;
      if (fp.some(a => U.footprints(opp).some(b => G.polysOverlap(a, b)))) return false;
      for (const o of onTable(s)) {
        if (o.id === mover.id || o.id === opp.id) continue;
        const d = minDist(fp, U.footprints(o));
        if (d <= EPS || (o.owner !== mover.owner && d <= TOUCH)) return false;
      }
      // #53: alignment never carries a unit into a terrain feature it isn't already in.
      return !s.terrain.features.some(f => (T.isGround(f) ? !startIn[mover.id].has(f.id) : f.cardId !== "lilia") && fp.some(p => G.polysOverlap(p, T.corners(f))));
    };
    const inFeatures = v => new Set(s.terrain.features.filter(f => U.footprints(v).some(p => G.polysOverlap(p, T.corners(f)))).map(f => f.id));
    const startIn = { [att.id]: inFeatures(att), [def.id]: inFeatures(def) };
    // The point where the two trays touch (the pivot for turning).
    const contactPoint = () => {
      let best = null, bd = Infinity;
      const pa = U.footprints(A)[0], pd = U.footprints(D)[0];
      pa.forEach(q => { const d = G.polyDistance([q, q], pd); if (d < bd) { bd = d; best = q; } });
      pd.forEach(q => { const d = G.polyDistance([q, q], pa); if (d < bd) { bd = d; best = q; } });
      return best;
    };
    // Close any hairline gap after a turn, moving the mover straight toward its opponent.
    // It stops if a step would take it further away or onto anything else (it never moves away).
    const settle = (mover, opp, dir) => {
      for (let k = 0; k < 40; k++) {
        const d = minDist(U.footprints(mover), U.footprints(opp)); if (d <= 0.004) return;
        const prev = { x: mover.x, y: mover.y }, a = Math.min(0.05, d - 0.002);
        mover.x += dir.x * a; mover.y += dir.y * a;
        if (minDist(U.footprints(mover), U.footprints(opp)) >= d || !fine(mover, opp)) { Object.assign(mover, prev); return; }
      }
    };
    // Turn `mover` about `pivot` by up to `deg`, one degree at a time, stopping before trouble.
    const turnUpTo = (mover, opp, deg) => {
      const pivot = contactPoint(), step = Math.sign(deg) * Math.min(1, Math.abs(deg));
      let done = 0;
      while (Math.abs(done) < Math.abs(deg) - 1e-9) {
        const a = Math.abs(deg - done) < Math.abs(step) ? deg - done : step;
        const prev = { x: mover.x, y: mover.y, facing: mover.facing };
        const c = G.rotateAbout({ x: mover.x, y: mover.y }, pivot, a);
        mover.x = c.x; mover.y = c.y; mover.facing = G.norm(mover.facing + a);
        if (!fine(mover, opp)) { Object.assign(mover, prev); break; }
        done += a;
      }
      return done;
    };
    // Slide `mover` along the side by up to `dist` (signed), in small steps, staying in contact.
    const slideUpTo = (mover, opp, dir, dist) => {
      let done = 0; const st = 0.05 * Math.sign(dist);
      while (Math.abs(done) < Math.abs(dist) - 1e-9) {
        const a = Math.abs(dist - done) < Math.abs(st) ? dist - done : st;
        mover.x += dir.x * a; mover.y += dir.y * a;
        if (!fine(mover, opp) || minDist(U.footprints(mover), U.footprints(opp)) > 0.05) { mover.x -= dir.x * a; mover.y -= dir.y * a; break; }
        done += a;
      }
      return done;
    };
    const sideDir = () => { const sg = seg(), dx = sg[1].x - sg[0].x, dy = sg[1].y - sg[0].y, l = Math.hypot(dx, dy); return { x: dx / l, y: dy / l }; };
    // How far the attacker's front middle is from the Destination side's middle, along the side.
    const offCentre = () => { const sg = seg(), mid = { x: (sg[0].x + sg[1].x) / 2, y: (sg[0].y + sg[1].y) / 2 }, c = G.rectCorners(A.x, A.y, A.tray.w, A.tray.d, A.facing), fm = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 }, v = sideDir(); return (mid.x - fm.x) * v.x + (mid.y - fm.y) * v.y; };
    const defFree = () => !onTable(s).some(o => o.id !== att.id && o.id !== def.id && o.owner !== def.owner && minDist(U.footprints(D), U.footprints(o)) <= TOUCH);

    // Step 1: rotate the attacker flush.
    const want1 = angleOff();
    if (Math.abs(want1) >= 0.25) { const did = turnUpTo(A, D, want1); out.steps.push({ step: 1, turned: did, wanted: want1 }); }
    if (flush()) { const n = normal(D); settle(A, D, { x: -n.x, y: -n.y }); }
    // Step 2: slide the attacker to the middle.
    if (flush()) { const o = offCentre(); if (Math.abs(o) > 0.02) { const did = slideUpTo(A, D, sideDir(), o); out.steps.push({ step: 2, slid: did, wanted: o }); } }
    // Step 3: the defender rotates flush instead.
    if (!flush() && defFree()) { const want3 = -angleOff(); const did = turnUpTo(D, A, want3); out.steps.push({ step: 3, turned: did, wanted: want3 }); if (flush()) { const f = G.forward(A.facing); settle(D, A, { x: -f.x, y: -f.y }); } }   // toward the attacker, which faces it
    // Step 4: the defender slides to centre itself.
    if (flush() && Math.abs(offCentre()) > 0.02 && defFree()) { const o = offCentre(); const did = slideUpTo(D, A, sideDir(), -o); out.steps.push({ step: 4, slid: did, wanted: -o }); }
    out.att = { x: A.x, y: A.y, facing: A.facing };
    out.def = (D.x !== def.x || D.y !== def.y || D.facing !== def.facing) ? { x: D.x, y: D.y, facing: D.facing } : null;
    out.flush = flush(); out.offCentre = offCentre();
    return out;
  }

  // Impassable obstacles (Dense Brush, a Wagon Laager, an abandoned war engine): no model piles in onto one.
  const onImpassable = (s, poly) => s.terrain.features.some(f => T.isImpassable(f) && G.polysOverlap(poly, T.corners(f)));

  // Open Order models pile in onto one side (a segment): a row of bases touching it, starting
  // where they are closest, each moving at most twice its Move.
  // origins: { modelIndex: pose } for models that already moved before the Pile In (the Leader).
  function pileOntoSegment(s, mover, seg, maxMove, avoidIds, origins) {
    const nv = clone(mover);
    const along = { x: seg[1].x - seg[0].x, y: seg[1].y - seg[0].y }, al = Math.hypot(along.x, along.y), av = { x: along.x / al, y: along.y / al };
    // Outward normal: away from the unit that owns the segment (the side opposite the mover).
    let n = { x: -av.y, y: av.x };
    const mc = U.centre(mover), mid = { x: (seg[0].x + seg[1].x) / 2, y: (seg[0].y + seg[1].y) / 2 };
    if ((mc.x - mid.x) * n.x + (mc.y - mid.y) * n.y < 0) n = { x: -n.x, y: -n.y };
    const face = facingOf({ x: -n.x, y: -n.y });
    const w = nv.models[0] ? nv.models[0].w : 0.8, d = nv.models[0] ? nv.models[0].d : 0.8;
    const nSlots = Math.max(1, Math.floor((al + 1e-6) / (w + 0.02)));
    const slots = [];
    for (let k = 0; k < nSlots; k++) { const o = (k - (nSlots - 1) / 2) * (w + 0.02); slots.push({ x: mid.x + av.x * o + n.x * (d / 2 + 0.003), y: mid.y + av.y * o + n.y * (d / 2 + 0.003), used: false }); }
    const order = nv.models.map((m, i) => ({ m, i })).filter(o => o.m.x != null).sort((a, b) => G.segPointDist(a.m, seg[0], seg[1]) - G.segPointDist(b.m, seg[0], seg[1]));
    // Every other unit, the one being piled onto included: models touch it but never overlap it.
    const others = onTable(s).filter(o => o.id !== mover.id);
    // The unit whose side this is (the one being piled onto): models may touch it, but no other enemy
    // unit ("Models may never move into contact with any other enemy unit").
    const segOwner = others.filter(o => o.owner !== mover.owner).sort((a, b) => minDist(U.footprints(a), [[mid, mid]]) - minDist(U.footprints(b), [[mid, mid]]))[0];
    // Where every model of the unit stands now (moved ones at their new spot): a model may not end
    // on any of them, including those still waiting to move (found by AI vs AI, 2026-12-02).
    const cur = nv.models.map(m => (m.x != null ? G.rectCorners(m.x, m.y, m.w, m.d, m.facing) : null));
    let moving = -1;
    const free = (x, y, m) => {
      const poly = G.rectCorners(x, y, m.w, m.d, m.facing === undefined ? face : (m.facing === null ? face : m.facing));
      if (cur.some((p, k) => k !== moving && p && G.polysOverlap(p, poly))) return false;
      if (onImpassable(s, poly)) return false;
      if (others.some(o => U.footprints(o).some(z => G.polysOverlap(z, poly)))) return false;
      if (others.some(o => o.owner !== mover.owner && o !== segOwner && U.footprints(o).some(z => G.polyDistance(z, poly) <= TOUCH))) return false;
      return true;
    };
    const done = [];
    order.forEach(({ m, i }) => {
      moving = i;
      const from = { x: m.x, y: m.y, facing: m.facing }, origin = (origins && origins[i]) || from;
      const cands = slots.filter(sl => !sl.used).map(sl => ({ sl, dist: Math.hypot(sl.x - m.x, sl.y - m.y) })).sort((a, b) => a.dist - b.dist);
      // A contact spot must keep the unit in Cohesion: within 1" of a model that has already piled in.
      const keeps = (x, y) => { const poly = G.rectCorners(x, y, m.w, m.d, face); return !done.length || done.some(o => G.polyDistance(o.poly, poly) <= 1 - 0.01); };
      const c = cands.find(c2 => c2.dist <= maxMove + EPS && free(c2.sl.x, c2.sl.y, Object.assign({}, m, { facing: face })) && keeps(c2.sl.x, c2.sl.y));
      if (c) { c.sl.used = true; m.x = c.sl.x; m.y = c.sl.y; m.facing = face; }
      else {
        // Can't reach a spot in contact: as close as it can while keeping Cohesion.
        const tgt = cands[0] ? cands[0].sl : { x: mid.x, y: mid.y };
        Object.assign(m, trail(m, from, tgt, done, maxMove, (x, y, f) => free(x, y, Object.assign({}, m, { facing: f }))));
      }
      cur[i] = G.rectCorners(m.x, m.y, m.w, m.d, m.facing);
      done.push({ from: origin, to: { x: m.x, y: m.y }, poly: cur[i], w: m.w, d: m.d });
    });
    const c = U.centre(nv); nv.x = c.x; nv.y = c.y;
    return nv.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
  }

  // Pile In onto one side of a Closed Order unit, bringing as many models as possible into contact
  // ("so that as many models as possible end in base contact with the enemy unit"): the spots run
  // along the whole side, the end ones overhanging its corners, and a model still waiting to move
  // doesn't block a spot. The rest close up behind. Falls back on pileOntoSegment, which games saved
  // before v0.11.139 still use, if it can't find a better legal placement.
  function pilePacked(s, mover, seg, maxMove, origins) {
    const old = pileOntoSegment(s, mover, seg, maxMove, [], origins);
    const first = mover.models.find(m => m.x != null); if (!first) return old;
    const w = first.w, d = first.d, step = w + 0.02, al = Math.hypot(seg[1].x - seg[0].x, seg[1].y - seg[0].y);
    const av = { x: (seg[1].x - seg[0].x) / al, y: (seg[1].y - seg[0].y) / al }, mid = { x: (seg[0].x + seg[1].x) / 2, y: (seg[0].y + seg[1].y) / 2 };
    let n = { x: -av.y, y: av.x };
    const mc = U.centre(mover); if ((mc.x - mid.x) * n.x + (mc.y - mid.y) * n.y < 0) n = { x: -n.x, y: -n.y };
    const face = facingOf({ x: -n.x, y: -n.y });
    const others = onTable(s).filter(o => o.id !== mover.id).map(o => ({ o, fp: U.footprints(o) }));
    const owner = others.filter(x => x.o.owner !== mover.owner).sort((a, b) => minDist(a.fp, [[mid, mid]]) - minDist(b.fp, [[mid, mid]]))[0];
    const clear = poly => poly.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS) && !onImpassable(s, poly)
      && !others.some(x => x.fp.some(z => G.polysOverlap(z, poly) || (x.o.owner !== mover.owner && x !== owner && G.polyDistance(z, poly) <= TOUCH)));
    const spot = (along, rank) => { const k = d / 2 + 0.003 + rank * (d + 0.02), x = mid.x + av.x * along + n.x * k, y = mid.y + av.y * along + n.y * k; return { x, y, along, rank, poly: G.rectCorners(x, y, w, d, face) }; };
    const from = mover.models.map(m => (m.x == null ? null : { x: m.x, y: m.y, facing: m.facing }));
    const ids = from.map((m, i) => i).filter(i => from[i]);
    const far = (i, sp) => Math.hypot(sp.x - from[i].x, sp.y - from[i].y);

    // The most models that can each reach a spot of their own, nearest spots first.
    const match = row => {
      const by = row.map(() => -1);
      const give = (i, seen) => {
        const opts = row.map((sp, k) => ({ k, t: far(i, sp) })).filter(o => o.t <= maxMove + EPS).sort((a, b) => a.t - b.t);
        for (const { k } of opts) { if (seen.has(k)) continue; seen.add(k); if (by[k] < 0 || give(by[k], seen)) { by[k] = i; return true; } }
        return false;
      };
      ids.slice().sort((a, b) => G.segPointDist(from[a], seg[0], seg[1]) - G.segPointDist(from[b], seg[0], seg[1])).forEach(i => give(i, new Set()));
      return by;
    };
    // Lines of spots: centred on the side, then shifted either way in case something takes up part of it.
    const reach = al / 2 + w / 2 - 0.05, most = Math.floor(2 * reach / step + 1e-6) + 1;
    let best = null;
    for (const num of [most, most - 1]) for (const shiftBy of [0, 0.25, -0.25, 0.5, -0.5]) {
      if (num < 1) continue;
      const line = [];
      for (let k = 0; k < num; k++) { const o = (k - (num - 1) / 2 + shiftBy) * step; if (Math.abs(o) <= reach + EPS) line.push(spot(o, 0)); }
      const ok = line.filter(sp => clear(sp.poly));
      // Runs of spots close enough together to stay in Cohesion.
      const runs = []; ok.forEach(sp => { const l = runs[runs.length - 1]; if (l && sp.along - l[l.length - 1].along - w <= 0.99) l.push(sp); else runs.push([sp]); });
      runs.forEach(run => {
        const len = Math.min(run.length, ids.length);
        for (let a = 0; a + len <= run.length; a++) {
          const row = run.slice(a, a + len), by = match(row), got = [];
          let part = [];
          row.forEach((sp, k) => { if (by[k] < 0) return; const p = part[part.length - 1]; if (p && sp.along - p.sp.along - w > 0.99) { got.push(part); part = []; } part.push({ i: by[k], sp }); });
          got.push(part);
          const g = got.sort((x, y) => y.length - x.length)[0], cost = g.reduce((t, x) => t + far(x.i, x.sp), 0);
          if (g.length && (!best || g.length > best.g.length || (g.length === best.g.length && cost < best.cost - 1e-6))) best = { g, cost };
        }
      });
    }
    const polysOf = ms => ms.map((m, i) => (m.x == null ? null : G.rectCorners(m.x, m.y, mover.models[i].w, mover.models[i].d, m.facing)));
    const contact = ms => polysOf(ms).filter(p => p && owner && owner.fp.some(z => G.polyDistance(z, p) <= TOUCH)).length;
    if (!best || best.g.length <= contact(old)) return old;

    const out = mover.models.map(m => ({ x: m.x, y: m.y, facing: m.facing })), cur = from.map(() => null), done = [];
    const put = (i, x, y, f) => { out[i] = { x, y, facing: f }; cur[i] = G.rectCorners(x, y, w, d, f); done.push({ from: (origins && origins[i]) || from[i], to: { x, y }, poly: cur[i], w, d }); };
    best.g.forEach(({ i, sp }) => put(i, sp.x, sp.y, face));
    const isFree = poly => !cur.some(p => p && G.polysOverlap(p, poly)) && clear(poly);
    // The rest: the closest row behind they can reach, in line with the models in contact.
    const mean = best.g.reduce((t, x) => t + x.sp.along, 0) / best.g.length, a0 = best.g[0].sp.along, wide = Math.ceil(ids.length / 2) + best.g.length;
    ids.filter(i => !cur[i]).sort((a, b) => G.segPointDist(from[a], seg[0], seg[1]) - G.segPointDist(from[b], seg[0], seg[1])).forEach(i => {
      let c = null;
      for (let rank = 1; rank <= ids.length && !c; rank++) {
        const row = []; for (let k = -wide; k <= wide; k++) { const sp = spot(a0 + k * step, rank); if (Math.abs(sp.along - mean) <= best.g.length * step / 2 + EPS) row.push(sp); }
        c = row.filter(sp => far(i, sp) <= maxMove + EPS && isFree(sp.poly) && done.some(o => G.polyDistance(o.poly, sp.poly) <= 0.99)).sort((a, b) => far(i, a) - far(i, b))[0];
      }
      if (c) { put(i, c.x, c.y, face); return; }
      const t = trail(mover.models[i], from[i], { x: mid.x, y: mid.y }, done, maxMove, (x, y, f) => isFree(G.rectCorners(x, y, w, d, f)));
      put(i, t.x, t.y, t.facing);
    });
    // Only if every model ends somewhere legal.
    const ps = ids.map(i => cur[i]), test = clone(mover); test.models.forEach((m, i) => Object.assign(m, out[i]));
    if (ps.some((p, a) => !clear(p) || ps.some((q, b) => b > a && G.polysOverlap(p, q))) || ids.some(i => far(i, out[i]) > maxMove + 1e-3) || !SYR_SETUP.cohesion(test) || contact(out) <= contact(old)) return old;
    return out;
  }

  // Open Order models piling in against Open Order models: each goes to touch the nearest enemy model.
  function pileOpenOpen(s, mover, foe, maxMove, onlyUncontacted, origins) {
    const nv = clone(mover), foeBases = foe.models.filter(m => m.x != null);
    const others = onTable(s).filter(o => o.id !== mover.id && o.id !== foe.id);
    const placed = nv.models.map(m => (m.x != null ? G.rectCorners(m.x, m.y, m.w, m.d, m.facing) : null));
    const foePolys = foeBases.map(f => G.rectCorners(f.x, f.y, f.w, f.d, f.facing));
    // A spot is usable if it overlaps nothing and keeps the model within 1" of another model of
    // its unit, so piling in doesn't scatter the unit out of Cohesion.
    const clear = (idx, poly) => !onImpassable(s, poly) && !placed.some((p, k) => k !== idx && p && G.polysOverlap(p, poly)) && !foePolys.some(f => G.polysOverlap(f, poly)) && !others.some(o => U.footprints(o).some(z => G.polysOverlap(z, poly) || (o.owner !== mover.owner && G.polyDistance(z, poly) <= TOUCH)))
      && (placed.filter(Boolean).length <= 1 || placed.some((p, k) => k !== idx && p && G.polyDistance(p, poly) <= 1 - 0.01));
    // Closest models first, so the front of the unit fills the contact spots.
    const order = nv.models.map((m, idx) => ({ m, idx, d: m.x == null ? Infinity : Math.min(...foeBases.map(f => Math.hypot(f.x - m.x, f.y - m.y))) })).filter(o => o.m.x != null).sort((a, b) => a.d - b.d);
    const done = [];
    const isFree = idx => (x, y, f) => { const poly = G.rectCorners(x, y, nv.models[idx].w, nv.models[idx].d, f); return !onImpassable(s, poly) && !placed.some((p, k) => k !== idx && p && G.polysOverlap(p, poly)) && !foePolys.some(q => G.polysOverlap(q, poly)) && !others.some(o => U.footprints(o).some(z => G.polysOverlap(z, poly) || (o.owner !== mover.owner && G.polyDistance(z, poly) <= TOUCH))); };
    order.forEach(({ m, idx }) => {
      const myPoly = placed[idx], from = { x: m.x, y: m.y, facing: m.facing }, origin = (origins && origins[idx]) || from;
      const record = () => done.push({ from: origin, to: { x: m.x, y: m.y }, poly: placed[idx], w: m.w, d: m.d });
      if (foePolys.some(f => G.polyDistance(myPoly, f) <= TOUCH)) { record(); return; }          // already in contact
      const near = foeBases.slice().sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)).slice(0, 4);
      // Try a spot touching one of the nearest enemy models, within reach.
      for (const tgt of near) {
        const base = Math.atan2(m.y - tgt.y, m.x - tgt.x), gap = (tgt.w + m.w) / 2 + 0.003;
        for (const da of [0, 20, -20, 40, -40, 60, -60, 90, -90, 120, -120, 150, -150, 180]) {
          const a = base + da * Math.PI / 180, x = tgt.x + Math.cos(a) * gap, y = tgt.y + Math.sin(a) * gap;
          if (Math.hypot(x - m.x, y - m.y) > maxMove + EPS) continue;
          const face = facingOf({ x: tgt.x - x, y: tgt.y - y }), poly = G.rectCorners(x, y, m.w, m.d, face);
          if (!clear(idx, poly)) continue;
          m.x = x; m.y = y; m.facing = face; placed[idx] = poly; record(); return;
        }
      }
      // No spot in contact: as close as it can toward the nearest enemy model, keeping Cohesion.
      const tgt = near[0];
      if (tgt) { Object.assign(m, trail(m, from, tgt, done, maxMove, isFree(idx))); placed[idx] = G.rectCorners(m.x, m.y, m.w, m.d, m.facing); }
      record();
    });
    return nv.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
  }

  // A model that can't reach base contact while piling in: it moves as close as it can toward
  // `tgt` while ending within 1" of a model that has already moved (keeping Cohesion). If no
  // such spot exists, it repeats the move its nearest neighbour in the old formation made, which
  // keeps their spacing. Either way it moves no more than `maxMove`. `isFree(x, y, facing)` says
  // whether a spot overlaps nothing.
  function trail(m, from, tgt, done, maxMove, isFree) {
    const dx = tgt.x - from.x, dy = tgt.y - from.y, len = Math.hypot(dx, dy) || 1, face = facingOf({ x: dx, y: dy });
    const near1 = (x, y, f) => { const poly = G.rectCorners(x, y, m.w, m.d, f); return !done.length || done.some(o => G.polyDistance(o.poly, poly) <= 1 - 0.01); };
    for (let t = Math.min(maxMove, len); t > 0.04; t = Math.round((t - 0.05) * 100) / 100) {
      const x = from.x + dx / len * t, y = from.y + dy / len * t;
      if (isFree(x, y, face) && near1(x, y, face)) return { x, y, facing: face };
    }
    // Follow the nearest neighbour's move (scaled down if something is in the way).
    if (done.length) {
      const fromPoly = G.rectCorners(from.x, from.y, m.w, m.d, from.facing);
      const nb = done.slice().sort((a, b) => G.polyDistance(G.rectCorners(a.from.x, a.from.y, a.w, a.d, a.from.facing), fromPoly) - G.polyDistance(G.rectCorners(b.from.x, b.from.y, b.w, b.d, b.from.facing), fromPoly))[0];
      const vx = nb.to.x - nb.from.x, vy = nb.to.y - nb.from.y, vl = Math.hypot(vx, vy);
      const k0 = vl > maxMove ? maxMove / vl : 1;
      for (let k = k0; k > 0.02; k = Math.round((k - 0.05) * 100) / 100) {
        const x = from.x + vx * k, y = from.y + vy * k;
        if (isFree(x, y, from.facing)) return { x, y, facing: from.facing };
      }
    }
    return { x: from.x, y: from.y, facing: from.facing };
  }

  // ---------- Apply a charge (reducer) ----------
  function apply(s, pl) {
    const u = s.units[pl.attacker], t = s.units[pl.target];
    const res = { attacker: u.id, target: t.id, ok: pl.ok, fail: pl.fail || null, notes: pl.notes.slice(), breakTokens: {}, morale: [], undoneTurn: pl.undoneTurn || null };
    const fpU = U.footprints(u), fpT = U.footprints(t);
    // Terrain hazards apply to every move: the charge, a Bump, and each side's Pile In.
    const hazard = (unit, before, why) => { const h = M.applyHazards(s, unit, before, U.footprints(unit), why); if (h) res.notes.push(`${unit.name}: ${h.breakTokens ? `+${h.breakTokens} Break Token${h.breakTokens > 1 ? "s" : ""}` : ""}${h.hits.length ? `${h.breakTokens ? ", " : ""}${h.hits.map(x => `${x.n} hits at Strength ${x.strength} (${x.why})`).join(", ")}` : ""} for moving through terrain (${why})`); };
    if (!pl.ok) {
      if (pl.failPose) Object.assign(u, pl.failPose);
      if (pl.failModels) { u.models.forEach((m, i) => Object.assign(m, pl.failModels[i])); const c = U.centre(u); u.x = c.x; u.y = c.y; }
      u.tokens.action = "run";
      if (SYR_CARDS.furorUp(u) && !pl.feign) u.furorCharged = s.round;
      hazard(u, fpU, "failed Charge");
      // A charge whose target fell back (Skirmish Captain) costs no Army Morale.
      const loss = pl.noMoraleLoss || SYR_CARDS.eagleNoLoss(s, u) ? 0 : US(u);
      if (loss) { SYR_ROUNDS.loseMorale(s, u.owner, loss, `${u.name}: failed Charge`); res.morale.push({ player: u.owner, amount: loss, why: "failed Charge" }); }
      else res.notes.push("No Army Morale lost: the target fell back");
      res.moved = pl.failDistance || 0;
      return res;
    }
    // Bumps first, then the attacker moves into contact.
    (pl.bumps || []).forEach(b => {
      const bu = s.units[b.unit], fpB = U.footprints(bu);
      if (b.pose) Object.assign(bu, b.pose);
      if (b.models) {
        const from = bu.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
        bu.models.forEach((m, i) => Object.assign(m, b.models[i])); const c = U.centre(bu); bu.x = c.x; bu.y = c.y;
        // Its controlling player places the Bumped models (the table's placement stands if they keep it).
        if (s.turn) { s.turn.windows = s.turn.windows || []; s.turn.windows.push({ player: bu.owner, cards: [], ctx: { bumpPlace: bu.id, from, charger: u.id }, round: s.round }); }
      }
      if (terrifies(u, bu) && !bu.stats.rules.includes("Frenzy")) addBreak(bu, 1, `Terrify (${u.name})`, res);
      hazard(bu, fpB, "Bumped");
    });
    if (u.order === "closed") Object.assign(u, pl.pose);
    const origins = {};
    if (u.order !== "closed") { const lp = pl.leaderPose, m0 = u.models[lp.i]; origins[lp.i] = { x: m0.x, y: m0.y, facing: m0.facing }; Object.assign(m0, { x: lp.x, y: lp.y, facing: lp.facing }); const c = U.centre(u); u.x = c.x; u.y = c.y; }
    // Feign Charge / Feign Retreat: Army Morale and the size and Terrify Break Tokens, then away.
    if (pl.feign) {
      res.feign = pl.feign;
      const loss = US(u);
      SYR_ROUNDS.loseMorale(s, t.owner, loss, `${pl.feign === "retreat" ? "Feign Retreat" : "Feign Charge"} by ${u.name}`);
      res.morale.push({ player: t.owner, amount: loss, why: pl.feign === "retreat" ? "Feign Retreat" : "Feign Charge" });
      const fr = t.stats.rules.includes("Frenzy"), ratio = US(t) > 0 ? Math.floor(US(u) / US(t)) : 0;
      if (!fr && ratio >= 2) addBreak(t, ratio - 1, `charged by a unit ${ratio}× its Unit Strength`, res);
      if (!fr && terrifies(u, t)) addBreak(t, 1, `Terrify (${u.name})`, res);
      // Phalanx: the Break Token for charging its front applies to Feign Charges and Retreats too.
      const side0 = t.order === "closed" ? pl.arc : null;
      if (t.stats.rules.includes("Phalanx") && side0 === "front" && phalanxActive(s, t) && longest(u) <= longest(t)) addBreak(u, 1, `charged a Phalanx (${t.name}) from the front`, res);
      res.notes.push("No Pile In, no flank Break Tokens; the defender keeps its Action Token");
      // Open Order: with no Pile In the rest of the unit would be left behind its Leader, so they
      // move with it, by the Leader's vector (as for a failed Open Order Charge), if they have room.
      if (u.order !== "closed") {
        const lp = pl.leaderPose, o0 = origins[lp.i], v = { x: lp.x - o0.x, y: lp.y - o0.y };
        // As far along the Leader's vector as they have room: on the board, clear of other units and
        // of the Leader itself (which turned to face its target: found by AI vs AI).
        const lPoly = G.rectCorners(u.models[lp.i].x, u.models[lp.i].y, u.models[lp.i].w, u.models[lp.i].d, u.models[lp.i].facing);
        for (let k = 1; k > 0.001; k = Math.round((k - 0.05) * 100) / 100) {
          const nv = clone(u);
          nv.models.forEach((m, i) => { if (i !== lp.i && m.x != null) { m.x += v.x * k; m.y += v.y * k; } });
          const fp = U.footprints(nv), rest = nv.models.filter((m, i) => i !== lp.i && m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
          const clear = fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS))
            && onTable(s).every(o => o.id === u.id || !U.footprints(o).some(p => fp.some(q => G.polysOverlap(p, q))))
            && !rest.some(q => G.polysOverlap(q, lPoly));
          if (clear) { u.models.forEach((m, i) => Object.assign(m, nv.models[i])); const c = U.centre(u); u.x = c.x; u.y = c.y; res.notes.push(k === 1 ? "The rest of the unit moves with its Leader (no Pile In)" : "The rest of the unit moves after its Leader as far as it has room (no Pile In)"); break; }
        }
      }
      hazard(u, fpU, "Feign Charge");
      SYR_SPECIAL.feignAway(s, u, t, res);
      res.side = side0;
      return res;
    }
    if (pl.wall) {
      if (pl.defPose) Object.assign(t, pl.defPose);
      if (pl.defModels) { t.models.forEach((m, i) => Object.assign(m, pl.defModels[i])); const c = U.centre(t); t.x = c.x; t.y = c.y; }
      s.wallLinks = (s.wallLinks || []).filter(l => !((l.a === u.id && l.b === t.id) || (l.a === t.id && l.b === u.id)));
      s.wallLinks.push({ a: u.id, b: t.id, wall: pl.wall.id, round: s.round });
      res.wall = pl.wall.name;
    }
    // Furor: a charging unit keeps its bonus this round and flips the token after Combat; a unit
    // charged while its token is face-up loses it.
    if (SYR_CARDS.furorUp(u)) u.furorCharged = s.round;
    if (SYR_CARDS.furorUp(t)) { t.furor = "gone"; res.notes.push(`${t.name} loses its Furor token (charged)`); }
    // Stampede: the first time it charges or is charged, it splits at the end of the Combat Phase.
    SYR_SPECIAL.markRunThemDown(u); SYR_SPECIAL.markRunThemDown(t);
    u.tokens.action = "charge";
    if (pl.broken) u.chargeBroken = { round: s.round, why: pl.broken }; else u.chargeBroken = null;

    // Charge Results: Terrify by size and by rule, Exposed Flanks, the defender's own Charge token.
    const frenzy = t.stats.rules.includes("Frenzy");
    const ratio = US(t) > 0 ? Math.floor(US(u) / US(t)) : 0;
    const calm = SYR_CARDS.noTerrify(s, t);   // Purification before Amun
    const ratioE = US(t) > 0 ? Math.floor(US(u) * SYR_CARDS.usMult(s, u) / US(t)) : 0;   // Embolon doubles it
    if (ratioE !== ratio) res.notes.push(`Embolon: counts double Unit Strength (${ratioE}×)`);
    if (!frenzy && !calm && ratioE >= 2) addBreak(t, ratioE - 1, `charged by a unit ${ratioE}× its Unit Strength`, res);
    if (!frenzy && !calm && (terrifies(u, t) || SYR_CARDS.terrifyAll(s, u))) addBreak(t, 1, `Terrify (${u.name})`, res);
    // Hammer and Anvil: into an enemy already Locked with a friend, it counts as a flank charge.
    const hammered = pl.hammer;
    if (hammered) { t.flankedRound = s.round; res.notes.push("Hammer and Anvil: counts as a charge to the flank"); }
    const side = hammered ? "left" : t.order === "closed" ? pl.arc : null;
    if (side === "left" || side === "right") addBreak(t, 1, "Exposed Flank", res);
    if (side === "rear") addBreak(t, 2, "Exposed rear", res);
    // Backstabbers: a target without a Hold token, in Open Order or charged in the flank or rear.
    if (SYR_CARDS.custom(u, "Backstabbers") && t.tokens.action !== "hold" && (t.order === "open" || ["left", "right", "rear"].includes(side))) addBreak(t, 1, "Backstabbers", res);
    if (t.tokens.action === "charge" && (side && side !== "front" || (US(u) > US(t) && !frenzy))) { t.tokens.action = null; res.notes.push(`${t.name} loses its Charge Action Token`); }
    // Phalanx: charging one in its front arc gives the attacker a Break Token, unless its melee weapon is longer.
    if (t.stats.rules.includes("Phalanx") && side === "front" && phalanxActive(s, t) && longest(u) <= longest(t)) addBreak(u, 1, `charged a Phalanx (${t.name}) from the front`, res);
    // Houndmaster: the defending player loses Army Morale equal to the unit's base Training.
    if (u.stats.chars.includes("Houndmaster")) { const hm = u.stats.training * (SYR_CARDS.custom(u, "Dogs of War") ? 2 : 1); SYR_ROUNDS.loseMorale(s, t.owner, hm, `Houndmaster (${u.name})`); res.morale.push({ player: t.owner, amount: hm, why: SYR_CARDS.custom(u, "Dogs of War") ? "Houndmaster, doubled (Dogs of War)" : "Houndmaster" }); }

    // Across a wall there is no Pile In: the units fight across it (the wall breaks the Charge).
    if (pl.wall) {
      res.notes.push(`Locked in Combat across ${pl.wall.name}: no +1 Strength for the Charge, no Collision, no on-Charge weapons`);
      hazard(u, fpU, "Charge"); hazard(t, fpT, "defending the wall");
      res.side = side; res.arcCount = pl.arcCount;
      return res;
    }
    // Pile In.
    const maxPile = v => M.moveValue(v) * 2;
    if (u.order === "closed" && t.order === "closed") {
      // Hazards for the Charge move only: alignment never deals terrain hazards (#53).
      hazard(u, fpU, "Charge");
      const p = pileClosedClosed(s, u, t, side);
      Object.assign(u, p.att);
      if (p.def) Object.assign(t, p.def);
      res.pileIn = { steps: p.steps, flush: p.flush, offCentre: Math.round(p.offCentre * 100) / 100 };
      if (!p.flush) res.notes.push("Pile In: the units could not get flush (something is in the way)");
      else if (Math.abs(p.offCentre) > 0.05) res.notes.push("Pile In: flush but not centred (something is in the way)");
    } else if (u.order === "open" && t.order === "closed") {
      const ms = pl.packed ? pilePacked(s, u, sides(t)[side], maxPile(u), origins) : pileOntoSegment(s, u, sides(t)[side], maxPile(u), [t.id], origins);
      u.models.forEach((m, i) => Object.assign(m, ms[i])); const c = U.centre(u); u.x = c.x; u.y = c.y;
    } else if (u.order === "closed" && t.order === "open") {
      const ms = pl.packed ? pilePacked(s, t, sides(u).front, maxPile(t)) : pileOntoSegment(s, t, sides(u).front, maxPile(t), [u.id]);
      t.models.forEach((m, i) => Object.assign(m, ms[i])); const c = U.centre(t); t.x = c.x; t.y = c.y;
    } else {
      let ms = pileOpenOpen(s, u, t, maxPile(u), false, origins);
      u.models.forEach((m, i) => Object.assign(m, ms[i])); let c = U.centre(u); u.x = c.x; u.y = c.y;
      ms = pileOpenOpen(s, t, u, maxPile(t), true);
      t.models.forEach((m, i) => Object.assign(m, ms[i])); c = U.centre(t); t.x = c.x; t.y = c.y;
    }
    if (!(u.order === "closed" && t.order === "closed")) { hazard(u, fpU, "Charge and Pile In"); hazard(t, fpT, "Pile In"); }
    res.side = side; res.arcCount = pl.arcCount;
    return res;
  }
  function addBreak(u, n, why, res) { u.tokens.break += n; res.breakTokens[u.id] = (res.breakTokens[u.id] || 0) + n; res.notes.push(`${u.name}: +${n} Break Token${n > 1 ? "s" : ""} (${why})`); }

  // Longest melee weapon Length a unit has.
  function longest(u) {
    let L = 0;
    Object.values(u.stats.weapons || {}).forEach(w => { const p = SYR_SHOOT.parseLR(w.length); if (p.length != null) L = Math.max(L, p.length); });
    return L;
  }
  function phalanxActive(s, u) {
    return u.stats.rules.includes("Phalanx") && u.healthCat !== "half" && u.healthCat !== "mass" && (u.alive != null ? u.alive : u.modelCount) >= 6
      && !M.negatedIn(s, u, "Phalanx");
  }

  // ---------- Handler ----------
  // Why a hand placement of Bumped Open Order models isn't allowed (null if it is): each model
  // within its Move of where it stood, the unit in Cohesion, on the board, overlapping nothing,
  // not touching the charger, and more than 1" from other enemy units.
  function bumpPlaceProblem(s, unitId, models) {
    const w = (s.turn && s.turn.windows || [])[0], ctx = w && w.ctx;
    if (!ctx || ctx.bumpPlace !== unitId) return "No Bumped models to place";
    const u = s.units[unitId], mv = M.moveValue(u);
    if (!Array.isArray(models) || models.length !== u.models.length) return "Give a spot for every model";
    const nv = clone(u);
    // #70: after a Flee, only the stray models are placed (anywhere back in Cohesion).
    const stray = ctx.stray || null;
    for (let i = 0; i < models.length; i++) {
      const f = stray ? u.models[i] : ctx.from[i], m = models[i];
      if (f.x == null) continue;
      if (!m || !isFinite(m.x) || !isFinite(m.y)) return `Model ${i + 1} has no spot`;
      if (stray && !stray.includes(i) && (Math.abs(m.x - f.x) > EPS || Math.abs(m.y - f.y) > EPS)) return `Only the stray models are placed; model ${i + 1} stays where it fled to`;
      if (!stray && Math.hypot(m.x - f.x, m.y - f.y) > mv + EPS) return `Model ${i + 1} would move more than its Move (${mv}″)`;
      Object.assign(nv.models[i], { x: m.x, y: m.y, facing: m.facing != null ? m.facing : f.facing });
    }
    const ps = nv.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    if (ps.some((a, i) => ps.some((b, j) => j > i && G.polysOverlap(a, b)))) return "Two models overlap";
    if (!SYR_SETUP.cohesion(nv)) return "The unit would be out of Cohesion";
    const ch = s.units[ctx.charger];
    if (ch && minDist(ps, U.footprints(ch)) <= TOUCH) return `Models may not touch ${ch.name}`;
    if (!spotOk(s, nv, ch ? [ch.id] : [], null)) return "A model would be off the board, on another unit or impassable terrain, or within 1″ of an enemy";
    return null;
  }

  const handlers = {
    // The controlling player places their Bumped Open Order models.
    "unit/bumpPlace"(s, p) {
      const w = SYR_CARDS.windowOpen(s); need(w && w.ctx.bumpPlace === p.unit && w.player === p.player, "No Bumped models to place");
      const why = bumpPlaceProblem(s, p.unit, p.models); need(!why, why);
      const u = s.units[p.unit];
      u.models.forEach((m, i) => { if (m.x != null) Object.assign(m, { x: p.models[i].x, y: p.models[i].y, facing: p.models[i].facing != null ? p.models[i].facing : m.facing }); });
      const c = U.centre(u); u.x = c.x; u.y = c.y;
      s.turn.windows.shift();
    },
    "unit/charge"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.activating === p.unit, "Only the unit whose Order Token was flipped can Charge");
      const u = s.units[p.unit];
      need(u.tokens.action !== "flee", "A Fleeing unit cannot Charge");
      const target = s.units[p.target];
      need(target && target.status === "table" && target.owner !== u.owner, "Choose an enemy unit to Charge");
      const opts = { align: p.align, arc: p.arc, focus: p.focus, leader: p.leader, feign: p.feign || null, bumpSide: p.bumpSide || null, ahead: !!p.ahead };
      // Check the declaration itself before anything happens (feign rules, Reserve, Locked...).
      const pre = plan(s, p.unit, p.target, opts);
      need(!pre.refuse && (pre.ok || pre.failPose || pre.failModels || pre.failDistance != null), pre.fail || "Cannot Charge");
      // Defender choices, asked of the defender in a response window before anything happens:
      // a Skirmish Captain's fall back, and which way the defender's Closed Order unit is Bumped
      // (Movement, Bump: "its controlling player chooses left or right").
      const ask = (player, ctx2) => { s.turn.windows = s.turn.windows || []; s.turn.windows.push({ player, cards: [], ctx: Object.assign(ctx2, { resume: { kind: "charge", payload: p, fresh: true } }), round: s.round }); };
      if (p.fallBack == null && (target.stats.chars || []).includes("Skirmish Captain") && !locked(s, target)) { ask(target.owner, { fallBackAsk: target.id, by: u.id }); return; }
      const theirBump = (pre.bumps || []).map(b => s.units[b.unit]).find(b => b && b.order === "closed" && b.owner !== u.owner);
      if (theirBump && !p.bumpAnswered) { ask(theirBump.owner, { bumpAsk: theirBump.id, by: u.id }); return; }
      // Trumpeting Charge: when an Elephant declares a Charge, before it moves (response window).
      if (!p.afterWindow && u.type === "Elephant" && SYR_CARDS.trigger(s, u.owner, ["trumpeting-charge"], { target: target.id, resume: { kind: "charge", payload: p } })) return;
      // Iacite Pīla: it may first make a Shooting attack against the unit it charges, at -2 Accuracy.
      const jts = SYR_CARDS.custom(u, "Javelins then Steel");
      if (p.pila && (SYR_CARDS.custom(u, "Iacite Pīla") || jts)) {
        const w = SYR_SHOOT.rangedWeapons(u).find(x => (jts ? /Iacul/i : /P[īi]lum/i).test(x.name)) || SYR_SHOOT.rangedWeapons(u)[0];
        u.shotMode = { round: s.round, kind: "pila", target: target.id, jts };
        const sp = w && SYR_SHOOT.plan(s, u, target, w.name, {});
        if (sp && sp.ok) {
          const r0 = C.attack(s, { kind: "shoot", attacks: sp.attacks, accuracy: sp.accuracy, strength: sp.strength, profileStrength: +w.strength, hitDieMod: sp.hitDieMod, sunder: sp.sunder, saveMods: sp.saveMods, extraHitsPerHit: sp.piercing, suppressionPerHit: sp.suppressionPerHit, target, noGain: sp.noGain });
          if (r0.suppression) SYR_ROUNDS.loseMorale(s, target.owner, r0.suppression, `Suppression on ${target.name}`);
          r0.result = C.applyDamage(s, target, r0.damage, `Iacite Pīla (${u.name})`);
          s.combatLog = s.combatLog || []; s.combatLog.push(Object.assign({ round: s.round, shooter: u.id, target: target.id, weapon: w.name, pila: true, plan: { mods: sp.mods, strMods: sp.strMods, accuracy: sp.accuracy, strength: sp.strength, attacks: sp.attacks } }, r0));
        } else { s.combatLog = s.combatLog || []; s.combatLog.push({ round: s.round, shooter: u.id, target: target.id, weapon: w ? w.name : "Pīlum", pila: true, failed: sp ? sp.fail : "no Pīlum" }); }
        u.shotMode = null;
      }
      if (u.tokens.action === "hold") u.tokens.action = null;
      // Skirmish Captain: before measuring, the defender may take a Fear test and fall back.
      let fb = null;
      if (p.fallBack && (target.stats.chars || []).includes("Skirmish Captain") && !locked(s, target)) fb = SYR_SPECIAL.fallBack(s, target, u, p.fallDist);
      let pl = fb && fb.moved != null ? plan(s, p.unit, p.target, opts) : pre;
      if (fb && fb.moved != null && !pl.ok) {
        // It can no longer reach: it may charge the first enemy unit in its straight path instead
        // (the table always does if that Charge would succeed); otherwise no Army Morale is lost.
        const alt = p.redirect === false ? null : SYR_SPECIAL.firstInPath(s, u, pl, target.id);   // the charging player may decline
        const pl2 = alt ? plan(s, p.unit, alt.id, Object.assign({}, opts, { arc: null, focus: null, leader: null })) : null;
        if (pl2 && pl2.ok) { pl = pl2; pl.notes.unshift(`${target.name} fell back: charging ${alt.name}, the first enemy in its path, instead`); }
        else pl.noMoraleLoss = true;
      }
      need(pl.ok || pl.failPose || pl.failModels || pl.failDistance != null, pl.fail || "Cannot Charge");
      // #57: turns that left the tray partly off the board are kept only if the unit ends wholly on
      // the board after Pile In; otherwise they are undone and the Charge goes straight ahead from
      // the original facing (it nearly always fails).
      pl.packed = !!p.packed;   // (games saved before v0.11.139 keep the old Pile In)
      if (pl.startOff && pl.align) {
        const trial = clone(s), tu = trial.units[u.id];
        apply(trial, clone(pl));
        const onB = U.footprints(tu).every(q => q.every(c => c.x >= -EPS && c.y >= -EPS && c.x <= s.board.w + EPS && c.y <= s.board.h + EPS));
        if (tu.status === "table" && !onB) {
          const pl0 = plan(s, p.unit, pl.target, Object.assign({}, opts, { align: null, arc: null }));
          need(pl0.ok || pl0.failPose || pl0.failModels || pl0.failDistance != null, pl0.fail || "Cannot Charge");
          pl0.notes.unshift(`The turn would have left ${u.name} partly off the board: undone, so the Charge goes straight ahead from its original facing (#57)`);
          pl0.undoneTurn = pl.align; pl0.packed = pl.packed; if (pl.noMoraleLoss) pl0.noMoraleLoss = true;
          pl = pl0;
        }
      }
      const tgt0 = s.units[pl.target], hadHold = tgt0.tokens.action === "hold";
      if (SYR_CARDS.custom(u, "Hammer of Cannae")) u.cannae = { round: s.round, ids: onTable(s).filter(o => o.owner !== u.owner && locked(s, o)).map(o => o.id) };
      pl.hammer = SYR_CARDS.hammer(s, u, tgt0);
      SYR_CARDS.scorch(s, u, "Charges");
      const res = apply(s, pl);
      if (fb) res.fallBack = fb;
      // Response windows on contact: Staggering Impact, Elephants of the Hydaspes; and Raid the Baggage.
      if (res.ok && !pl.feign) {
        if (hadHold && US(u) >= US(tgt0)) SYR_CARDS.trigger(s, u.owner, ["staggering-impact"], { target: tgt0.id });
        if (u.type === "Elephant" && tgt0.order === "closed") SYR_CARDS.trigger(s, u.owner, ["breaking-the-ranks"], { target: tgt0.id });
      }
      SYR_SPECIAL.raidCheck(s, u);
      if (res.ok) SYR_CARDS.onCharged(s, u, tgt0);
      s.chargeLog = s.chargeLog || [];
      const logRec = Object.assign({ round: s.round, align: pl.align || null, distance: pl.distance, allowance: pl.allowance, feign: pl.feign || null }, res);
      s.chargeLog.push(logRec);
      u.lastMove = { action: "charge", round: s.round, moved: true, turned: !!pl.align, charge: res.ok };
      u.activatedRound = s.round;
      // Feign Retreat: the defender may be goaded; Parthian Shot lets the unit shoot it at -2.
      const tgt = s.units[pl.target];
      if (res.ok && pl.feign === "retreat") {
        if (M.hasRule(u, "Parthian Shot")) u.shotMode = { round: s.round, kind: "parthian", target: tgt.id };
        const g = SYR_SPECIAL.goad(s, tgt, u, res);
        if (g) { s.goadLog = s.goadLog || []; s.goadLog.push(g); logRec.goadIdx = s.goadLog.length - 1; }
        if (g && g.pending) { s.turn.goad = { unit: tgt.id, by: u.id, after: u.id }; return; }
      }
      SYR_ROUNDS.afterActivation(s, u, false);
    }
  };

  // #62: after a Pull, the Pulled Closed Order unit follows "as if it had charged": an Alignment
  // turn (up to 45°) toward the puller, a straight move into its front, then Pile In. Turns that
  // would leave it partly off the board are undone (#57). No Charge token. Returns the poses, or
  // null if it can't reach the puller's front (then it doesn't move).
  function pullFollow(s, u, t) {
    const want = G.norm(u.facing + 180);
    let dlt = G.norm(want - t.facing); if (dlt > 180) dlt -= 360;
    const tries = Math.abs(dlt) > 0.5 ? [{ dir: dlt > 0 ? "R" : "L", deg: Math.min(45, Math.round(Math.abs(dlt))) }, null] : [null];
    const onB = v => U.footprints(v).every(p => p.every(c => c.x >= -EPS && c.y >= -EPS && c.x <= s.board.w + EPS && c.y <= s.board.h + EPS));
    for (const align of tries) {
      const pl = plan(s, t.id, u.id, { align, arc: "front" });
      if (!pl.ok || pl.arc !== "front" || (pl.bumps && pl.bumps.length)) continue;
      const tv = Object.assign(clone(t), pl.pose);
      const pi = pileClosedClosed(s, tv, u, "front");
      const tEnd = Object.assign(clone(t), pi.att);
      if (!onB(tEnd)) continue;
      return { att: pi.att, def: pi.def, align: pl.align || null };
    }
    return null;
  }
  return { chargeMove, plan, apply, handlers, bumpPlaceProblem, spotOk, disciplined, terrainCap, pullFollow, touching, wallLinked, enemiesInContact, locked, sides, sideTouched, US, longest, phalanxActive, bases, terrifies, chooseArc, pileOntoSegment, pilePacked,
    _test: { pileOpenOpen, trail, pileClosedClosed, bumpClosed, spotOk } };   // internals, for tests.html
})();
