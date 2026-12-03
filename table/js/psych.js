// Psychology (rulebook chapter 19): Break tests, Fleeing, Rallying and Fear tests.
// Pure rules plus reducer handlers. Every die comes from the seeded generator in the state.
//
// Morale Phase flow (rounds.js starts it): Open Order units out of Cohesion gain a Flee token,
// then the Update step, then "morale/break" (Breaking step), then "morale/flee" (Fleeing step).
// state.turn.morale: { step: "breaking" | "fleeing" | "done", cats, cohesion: [ids], tests: [], flees: [] }
window.SYR_PSYCH = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN, M = SYR_MOVE;
  const EPS = 1e-6, TOUCH = 0.02;
  // Ruling (2026-11-30): a fleeing unit may not end within 1" of an enemy (inclusive, as everywhere),
  // as well as not touching any other unit. false would only require it to end clear of other units.
  const FLEE_KEEP_1IN = true;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const R = () => SYR_ROUNDS, C = () => SYR_COMBAT;
  const units = s => s.unitOrder.map(id => s.units[id]);
  const onTable = (s, p) => units(s).filter(u => u.status === "table" && (!p || u.owner === p));
  const has = (u, r) => M.hasRule(u, r);
  const hasChar = (u, c) => (u.stats.chars || []).includes(c);
  const mercLevy = u => has(u, "Mercenary") || has(u, "Levy");
  const trainingNow = u => u.stats.training + (u.tokens.trnPen || 0) + SYR_CARDS.furorPen(u);
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };
  const distUnits = (a, b) => minDist(U.footprints(a), U.footprints(b));
  const massPanic = (s, p) => R().category(s, p).name === "Mass Panic";
  function d6(s) { const r = SYR_RNG.d6(s.rng, 1); s.rng.draws = r.draws; return r.dice[0]; }
  function loseQuarter(s, u, why) {
    const c = Math.ceil((u.stats.contribution || 0) * 0.25);
    u.moraleLost = (u.moraleLost || 0) + c;
    R().loseMorale(s, u.owner, c, `${u.name}: ${why}`);
    return c;
  }
  const sum = mods => mods.reduce((a, m) => a + m.v, 0);
  // A Taskmaster's unit suffers 1 Damage (no save) whenever it passes a Break or Rally test.
  function taskmaster(s, u, rec) {
    if (!hasChar(u, "Taskmaster") || u.status !== "table" || u.pardoned) return;   // Pardon
    rec.taskmaster = C().applyDamage(s, u, 1, "Taskmaster");
  }

  // ---------- Break tests ----------
  function breakMods(s, u) {
    const m = [];
    if (u.tokens.break > 1) m.push({ label: `${u.tokens.break - 1} more Break Token${u.tokens.break > 2 ? "s" : ""}`, v: -(u.tokens.break - 1) });
    if (SYR_CARDS.holding(s, u)) m.push({ label: "Hold", v: 1 });
    if (hasChar(u, "Rear Captain")) m.push({ label: "Rear Captain", v: 1 });
    const mon = s.terrain.features.find(f => f.cardId === "monument" && f.owner === u.owner && minDist(U.footprints(u), [T.corners(f)]) <= 6 + EPS);
    if (mon) m.push({ label: "Monument", v: 2 });
    if (laager(s, u)) m.push({ label: "Wagon Laager", v: 1 });
    SYR_CARDS.breakMods(s, u).forEach(x => m.push(x));
    return m;
  }
  // Wagon Laager: friendly units within 12" of the wagon fort gain +1 to Break and Fear tests.
  const laager = (s, u) => s.terrain.features.some(f => f.cardId === "wagon-laager" && f.owner === u.owner && !f.destroyed && minDist(U.footprints(u), [T.corners(f)]) <= 12 + EPS);
  // 1d6 + Training + modifiers, 7 or more; a 1 always fails.
  function breakTest(s, u) {
    const rec = { kind: "break", unit: u.id, round: s.round, tokens: u.tokens.break, training: trainingNow(u), mods: breakMods(s, u) };
    if (u.rtdChild) { rec.auto = "Stampede: passes automatically"; rec.pass = true; }
    else if (u.autoPassBreak && u.autoPassBreak >= s.round - 0 && !u.autoPassUsed) { rec.auto = "Thousand Gods of Hatti: passes its next Break test"; rec.pass = true; u.autoPassUsed = true; }
    else if (massPanic(s, u.owner) && mercLevy(u) && !SYR_CARDS.ndr(s, u) && !SYR_CARDS.tenThousand(u)) rec.auto = "Mass Panic: Mercenary and Levy units fail automatically";
    else { rec.die = d6(s); rec.total = rec.die + rec.training + sum(rec.mods); }
    rec.pass = rec.pass || (!rec.auto && rec.die !== 1 && rec.total >= 7);
    if (rec.pass) {
      // All the tokens go if it wasn't Locked in Combat at any point this round and took no Damage.
      const quiet = u.lockedRound !== s.round && !SYR_CHARGE.locked(s, u) && u.damagedRound !== s.round;
      rec.removed = quiet ? u.tokens.break : 1;
      u.tokens.break -= rec.removed;
      taskmaster(s, u, rec);
    } else {
      rec.removed = u.tokens.break;
      u.tokens.break = 0;
      u.tokens.action = "flee";
      rec.moraleLost = loseQuarter(s, u, "failed a Break Test");
      SYR_CARDS.onBreakFail(s, u);
    }
    return rec;
  }

  // ---------- Fear tests ----------
  // 1d6 + Training - every Break Token (+1 with a Hold token), 7 or more; a 1 always fails. What a
  // failure does is up to the effect that asked for the test.
  function fearTest(s, u) {
    const mods = [];
    if (u.tokens.break) mods.push({ label: `${u.tokens.break} Break Token${u.tokens.break > 1 ? "s" : ""}`, v: -u.tokens.break });
    if (SYR_CARDS.holding(s, u)) mods.push({ label: "Hold", v: 1 });
    if (laager(s, u)) mods.push({ label: "Wagon Laager", v: 1 });
    SYR_CARDS.fearMods(s, u).forEach(x => mods.push(x));
    const die = d6(s), total = die + trainingNow(u) + sum(mods);
    const auto = SYR_CARDS.fearAutoPass(s, u);   // Purification before Amun
    return { kind: "fear", unit: u.id, die, training: trainingNow(u), mods, total, pass: auto || (die !== 1 && total >= 7), auto: auto ? "Purification before Amun: passes automatically" : undefined };
  }

  // ---------- Rallying ----------
  const nobleNear = (s, u) => onTable(s, u.owner).some(o => has(o, "Noble") && distUnits(o, u) <= 24 + EPS);
  // Why `by` can't Rally `target` right now (null if it can).
  function rallyBlock(s, by, target) {
    if (!target || target.status !== "table" || target.tokens.action !== "flee") return "not Fleeing";
    if (target.owner !== by.owner) return "not friendly";
    const self = by.id === target.id;
    if (self && (target.healthCat === "half" || target.healthCat === "mass") && !SYR_CARDS.piye(s, target)) return "cannot Rally itself at Half Strength or worse";
    if (self && SYR_CARDS.bribed(s, by)) return "Bribed Mercenaries: it cannot Rally this round";
    if (SYR_CARDS.changping(s, target)) return "Changping: it cannot be Rallied";
    const ur = SYR_CARDS.ruleRallyBlock(s, by, target); if (ur) return ur;
    const anyone = SYR_CARDS.rallyAnyone(s, target);   // Rally to the Standard, Ndr
    if (!self) {
      if (by.tokens.action !== "hold") return "only a unit that Holds can Rally another unit";
      if (SYR_CHARGE.locked(s, by)) return "a unit Locked in Combat can't Rally";
      if (SYR_CARDS.bribed(s, by)) return "Bribed Mercenaries: it cannot Rally this round";
      if (distUnits(by, target) > SYR_CARDS.rallyRange(s, by, target) + EPS) return `more than ${SYR_CARDS.rallyRange(s, by, target)}″ away`;
      if (has(by, "Mercenary") && !has(target, "Mercenary")) return "Mercenaries can only Rally Mercenaries";
      if (!anyone && has(target, "Mercenary") && !(has(by, "Noble") || (has(by, "Mercenary") && by.stats.training > target.stats.training))) return "a Mercenary can only be Rallied by a Noble, or a Mercenary with higher Training";
    }
    if (massPanic(s, target.owner) && mercLevy(target) && !nobleNear(s, target)) return "Mass Panic: Mercenary and Levy units cannot be Rallied (no Noble within 24″)";
    return null;
  }
  const rallyTargets = (s, by) => onTable(s, by.owner).filter(t => t.id !== by.id && !rallyBlock(s, by, t));
  // 1d6 + the Rallying unit's Training - Break Tokens on the target, 7 or more; a 1 always fails (ruling).
  function rallyTest(s, by, target) {
    const self = by.id === target.id, mods = [];
    if (target.tokens.break) mods.push({ label: `${target.tokens.break} Break Token${target.tokens.break > 1 ? "s" : ""} on ${target.name}`, v: -target.tokens.break });
    if (!self && has(by, "Noble")) mods.push({ label: "Noble", v: 2 });
    if (self && hasChar(by, "Rear Captain")) mods.push({ label: "Rear Captain", v: 1 });
    SYR_CARDS.rallyMods(s, by, target).forEach(x => mods.push(x));
    const die = d6(s), total = die + trainingNow(by) + sum(mods);
    const rec = { kind: "rally", by: by.id, unit: target.id, self, round: s.round, die, training: trainingNow(by), mods, total, pass: die !== 1 && total >= 7 };
    if (rec.pass) { target.tokens.action = null; taskmaster(s, by, rec); }
    s.rallyLog = s.rallyLog || []; s.rallyLog.push(rec);
    return rec;
  }

  // ---------- Fleeing ----------
  // The unit moves up to twice its Move toward its Friendly board edge by the shortest legal route,
  // as far as it can. A Closed Order unit first makes a free About Face if that turns it toward its
  // edge (ruling, 2026-11-30). Open Order models keep their formation, and stray models rejoin it.
  const edgeDir = (s, u) => (s.players[u.owner].edge === "bottom" ? { x: 0, y: 1 } : { x: 0, y: -1 });
  const rot = (v, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), si = Math.sin(a); return { x: v.x * c - v.y * si, y: v.x * si + v.y * c }; };
  const facingOf = v => G.norm(Math.atan2(v.x, -v.y) * 180 / Math.PI);
  const movePoly = (p, o) => p.map(q => ({ x: q.x + o.x, y: q.y + o.y }));
  // Slightly smaller copy, so a unit that starts touching something can move away from it.
  const shrink = p => { const c = p.reduce((a, q) => ({ x: a.x + q.x / p.length, y: a.y + q.y / p.length }), { x: 0, y: 0 }); return p.map(q => ({ x: q.x + (c.x - q.x) * 0.004, y: q.y + (c.y - q.y) * 0.004 })); };

  // Does moving from polygons pa to pb (same order) cross anything a fleeing unit can't?
  function stepBlocked(s, u, pa, pb, edgeOk) {
    const sw = pa.map((p, i) => M.hull(shrink(p).concat(shrink(pb[i]))));
    const W = s.board.w, H = s.board.h;
    if (!edgeOk && sw.some(p => p.some(q => q.x < -EPS || q.y < -EPS || q.x > W + EPS || q.y > H + EPS))) return "edge";
    const fam = M.family(u.type);
    // A model that already overlaps an enemy (an old save) may still move out of it (where it stops must still be clear).
    for (const o of onTable(s)) if (o.id !== u.id && o.owner !== u.owner && M.pathBody(o, u).some(z => sw.some((p, i) => !G.polysOverlap(shrink(pa[i]), z) && G.polysOverlap(p, z)))) return "enemy";
    for (const o of onTable(s)) if (o.id !== u.id && U.enginePolys(o).some(z => sw.some(p => G.polysOverlap(p, z)))) return "war engine";   // never through a war engine
    for (const f of s.terrain.features) {
      if (T.isGround(f) || f.cardId === "lilia" || !sw.some(p => G.polysOverlap(p, T.corners(f)))) continue;
      if (f.kind === "trench" && !["Cavalry", "Chariot", "Elephant", "Warmachine"].includes(fam)) continue;
      return "terrain";
    }
    return null;
  }
  const touchesEdge = (s, u, polys) => { const y = s.players[u.owner].edge === "bottom" ? s.board.h : 0; return polys.some(p => p.some(q => Math.abs(q.y - y) <= TOUCH)); };
  // A legal place to stop (#15): never overlapping any unit, touching a friendly unit is fine, and
  // never within 1" of an enemy (inclusive).
  function endClear(s, u, polys, ignore) {
    // No Flee move may end on an Obstacle (a wall, impassable terrain) or on the Fossa (#84).
    if (s.terrain.features.some(f => !T.isGround(f) && f.cardId !== "lilia" && polys.some(p => G.polysOverlap(p, T.corners(f))))) return false;
    for (const o of onTable(s)) {
      if (o.id === u.id || (ignore && ignore.has(o.id))) continue;
      const fo = U.footprints(o);
      if (o.owner === u.owner) { if (polys.some(p => fo.some(q => G.polysOverlap(p, q)))) return false; continue; }
      const d = minDist(polys, fo);
      if (d <= TOUCH) return false;
      if (FLEE_KEEP_1IN && d <= 1 + EPS) return false;
    }
    return true;
  }
  // Best route for Open Order models (they slide, keeping their formation): one straight leg at
  // angle th from the edge direction, then straight on toward the edge. Returns the end offset with
  // the most progress toward the edge.
  function bestRoute(s, u, polys, D, okEnd, shape) {
    const e = edgeDir(s, u), STEP = 0.1;
    shape = shape || ((off) => polys.map(p => movePoly(p, off)));
    // Furthest legal distance along direction v from offset o, up to len (stops at the friendly edge).
    const along = (o, v, len, pts) => {
      let t = 0;
      while (t < len - EPS) {
        const n = Math.min(len, t + STEP), a = { x: o.x + v.x * t, y: o.y + v.y * t }, b = { x: o.x + v.x * n, y: o.y + v.y * n };
        if (stepBlocked(s, u, shape(a, v), shape(b, v))) break;
        t = n; pts.push({ off: b, dir: v, len: 0 });
        if (touchesEdge(s, u, shape(b, v))) return { t, edge: true };
      }
      return { t, edge: false };
    };
    let best = null;
    const consider = (path, th) => {
      // Walk back from the end of the path to the furthest point that is a legal place to stop.
      for (let i = path.length - 1; i >= 0; i--) {
        const pt = path[i], end = shape(pt.off, pt.dir);
        const edge = touchesEdge(s, u, end);
        if (!edge && !(endClear(s, u, end) && (!okEnd || okEnd(end)))) continue;
        const prog = pt.off.x * e.x + pt.off.y * e.y;
        const cand = { off: pt.off, travelled: pt.travelled, prog, edge, th, path: path.slice(0, i + 1) };
        if (!best || prog > best.prog + 1e-3 || (Math.abs(prog - best.prog) <= 1e-3 && (Math.abs(th) < Math.abs(best.th) || (th === best.th && cand.travelled < best.travelled)))) best = cand;
        return;
      }
    };
    const leg = (o, v, len, startTravel) => {
      const pts = [], r = along(o, v, len, pts);
      pts.forEach((p, i) => { p.travelled = startTravel + Math.min(len, (i + 1) * STEP); });
      return { pts, t: r.t, edge: r.edge };
    };
    const start = { off: { x: 0, y: 0 }, travelled: 0, dir: e };
    for (const th of [0, -15, 15, -30, 30, -45, 45, -60, 60, -75, 75, -90, 90]) {
      if (best && (best.edge || best.prog >= D - 1e-3)) break;      // can't do better than that
      const v = rot(e, th), first = leg(start.off, v, D, 0);
      if (th === 0) { consider([start].concat(first.pts), 0); continue; }
      // Turn back toward the edge after each half inch of the first leg.
      for (let k = 5; k <= first.pts.length; k += 5) {
        const p1 = first.pts[k - 1], rest = D - p1.travelled;
        if (best && p1.off.x * e.x + p1.off.y * e.y + rest <= best.prog + 1e-3) continue;   // can't beat the best so far
        const second = rest > EPS && !first.edge ? leg(p1.off, e, rest, p1.travelled) : { pts: [] };
        consider([start].concat(first.pts.slice(0, k), second.pts), th);
      }
    }
    return best;
  }
  // Closed Order flee route (ruling #14, corrected): a free About Face at the start if that turns
  // the unit toward its Friendly board edge, then only real moves: straight forward, and Turn
  // Template turns (at most 45° each, 1" + Unwieldy each, the normal turning rules) paid out of
  // the flee distance. A tray never slides sideways or turns for free. A part before a turn
  // rounds up to the inch; the last part is exact (#5). Tries one leg at an angle from the edge
  // direction, then a turn back toward the edge, and keeps the most progress toward the edge.
  function closedRoute(s, u, D) {
    const e = edgeDir(s, u), eF = facingOf(e), turnCost = 1 + M.unwieldy(u), STEP = 0.1;
    const chariot = M.family(u.type) === "Chariot", horses = ((u.crew || {}).horses || 0) >= 3;
    const gapSame = chariot ? (horses ? 2 : 1) : 0, gapOpp = chariot ? (horses ? 3 : 2) : 1;
    const tray = q => G.rectCorners(q.x, q.y, u.tray.w, u.tray.d, q.facing);
    const blocked = (a, b, edgeOk) => !!stepBlocked(s, u, [tray(a)], [tray(b)], edgeOk);
    const n180 = d => { d = G.norm(d); return d > 180 ? d - 360 : d; };
    const about = G.forward(u.facing).x * e.x + G.forward(u.facing).y * e.y < -EPS;
    const start = { x: u.x, y: u.y, facing: about ? G.norm(u.facing + 180) : u.facing, spent: 0, fwd: 0 };
    if (blocked(start, start)) return null;
    // Turn Template turns toward delta degrees. Returns the poses swept (only the last is a place to stop).
    const turnSeq = (from, delta, lastDir, since) => {
      const dir = delta > 0 ? "R" : "L", poses = [];
      let rem = Math.abs(delta), pose = from, cost = 0, n = 0;
      while (rem > 0.01) {
        if (lastDir && lastDir !== dir && since < gapOpp - EPS) return null;
        if (chariot && lastDir === dir && since < gapSame - EPS) return null;
        const deg = Math.min(45, rem);
        let prev = pose;
        for (let a = Math.min(5, deg); ; a = Math.min(deg, a + 5)) {
          const q = Object.assign(M.turnPose(u, pose, dir, a), { spent: from.spent + cost, fwd: from.fwd, mid: true });
          // Mid-turn the tray may swing past the board edge; it must end the turn on the board (#39).
          if (blocked(prev, q, true) || (a >= deg && blocked(q, q))) return null;
          poses.push(q); prev = q;
          if (a >= deg) break;
        }
        pose = Object.assign(M.turnPose(u, pose, dir, deg), { fwd: from.fwd });
        cost += turnCost; rem -= deg; lastDir = dir; since = 0; n++;
        pose.spent = from.spent + cost;
        poses[poses.length - 1] = Object.assign({}, pose);
      }
      return { pose, poses, cost, lastDir, n };
    };
    // Straight forward from `from`, up to len, in 0.1" steps. spent counts the forward part exactly.
    const forward = (from, len) => {
      const f = G.forward(from.facing), poses = [];
      let t = 0, prev = from, edge = false;
      while (t < len - EPS) {
        const nt = Math.min(len, t + STEP), at = d => ({ x: from.x + f.x * d, y: from.y + f.y * d, facing: from.facing, spent: from.spent + d, fwd: from.fwd + d }), q = at(nt);
        const why = stepBlocked(s, u, [tray(prev)], [tray(q)]);
        if (why) {
          // Stepping past the Friendly board edge: stop exactly touching it (it then runs off).
          const H = s.players[u.owner].edge === "bottom" ? s.board.h : 0, fy = f.y;
          if (why === "edge" && Math.abs(fy) > EPS) {
            const g = Math.min(...tray(prev).map(c => (H - c.y) / fy).filter(v => v >= -EPS));
            if (isFinite(g) && t + g <= nt + EPS && t + g <= len + EPS && !stepBlocked(s, u, [tray(prev)], [tray(at(t + g))])) { const qe = at(t + g); poses.push(qe); t += g; edge = touchesEdge(s, u, [tray(qe)]); }
          }
          break;
        }
        poses.push(q); prev = q; t = nt;
        if (touchesEdge(s, u, [tray(q)])) { edge = true; break; }
      }
      return { poses, t, edge };
    };
    let best = null;
    const prog = q => (q.x - start.x) * e.x + (q.y - start.y) * e.y;
    const consider = (path, turns, th) => {
      for (let i = path.length - 1; i >= 0; i--) {
        const q = path[i];
        if (q.mid) continue;
        const edge = touchesEdge(s, u, [tray(q)]);
        if (!edge && !endClear(s, u, [tray(q)])) continue;
        const c = { pose: q, path: path.slice(0, i + 1), prog: prog(q), edge, travelled: q.spent, moved: q.fwd, turns, th, aboutFace: about };
        if (!best || c.prog > best.prog + 1e-3 || (Math.abs(c.prog - best.prog) <= 1e-3 && (c.turns < best.turns || (c.turns === best.turns && c.travelled < best.travelled)))) best = c;
        return;
      }
    };
    for (const th of [0, -15, 15, -30, 30, -45, 45, -60, 60, -75, 75, -90, 90]) {
      if (best && (best.edge || best.prog >= D - 1e-3)) break;
      const h1 = G.norm(eF + th);
      const s1 = turnSeq(start, n180(h1 - start.facing), null, Infinity);
      if (!s1) continue;
      if (s1.cost > D + EPS) continue;
      const leg1 = forward(s1.pose, D - s1.cost);
      const head = [start].concat(s1.poses);
      consider(head.concat(leg1.poses), s1.n, th);
      if (Math.abs(n180(eF - h1)) < 0.01 || leg1.edge) continue;
      // Turn back toward the edge after each half inch of the first leg.
      for (let k = 5; k <= leg1.poses.length; k += 5) {
        const p1 = leg1.poses[k - 1], t1 = p1.fwd - s1.pose.fwd;
        const at = Object.assign({}, p1, { spent: s1.cost + Math.ceil(t1 - EPS) });   // the part before a turn rounds up
        const s2 = turnSeq(at, n180(eF - h1), s1.lastDir || null, s1.n ? t1 : Infinity);
        if (!s2) continue;
        const rest = D - s2.pose.spent;
        if (rest < -EPS) continue;
        if (best && prog(s2.pose) + Math.max(0, rest) <= best.prog + 1e-3) continue;
        const leg2 = forward(s2.pose, Math.max(0, rest));
        consider(head.concat(leg1.poses.slice(0, k), [at], s2.poses, leg2.poses), s1.n + s2.n, th);
      }
    }
    return best;
  }
  const traySweeps = (u, path) => path.slice(1).map((q, i) => M.hull(G.rectCorners(path[i].x, path[i].y, u.tray.w, u.tray.d, path[i].facing).concat(G.rectCorners(q.x, q.y, u.tray.w, u.tray.d, q.facing))));

  // Friendly units the fleeing unit moved through on its way (each gains a Break Token).
  function movedThrough(s, u, polys, path, shape) {
    const out = new Set();
    shape = shape || ((off) => polys.map(p => movePoly(p, off)));
    for (let i = 1; i < path.length; i++) {
      const A = shape(path[i - 1].off, path[i].dir || path[i - 1].dir), B = shape(path[i].off, path[i].dir);
      const sw = A.map((p, k) => M.hull(shrink(p).concat(shrink(B[k]))));
      onTable(s, u.owner).forEach(o => { if (o.id !== u.id && U.footprints(o).some(z => sw.some(p => G.polysOverlap(p, z)))) out.add(o.id); });
    }
    return [...out];
  }
  // Groups of models joined by 1" Cohesion; the biggest one is the body of the unit.
  function cohesionGroups(u) {
    const ms = u.models.map((m, i) => ({ i, p: G.rectCorners(m.x, m.y, m.w, m.d, m.facing) })).filter((_, i) => u.models[i].x != null);
    const seen = new Set(), groups = [];
    ms.forEach(a => {
      if (seen.has(a.i)) return;
      const g = [], q = [a]; seen.add(a.i);
      while (q.length) { const x = q.shift(); g.push(x.i); ms.forEach(b => { if (!seen.has(b.i) && G.polyDistance(x.p, b.p) <= 1 + EPS) { seen.add(b.i); q.push(b); } }); }
      groups.push(g);
    });
    return groups.sort((a, b) => b.length - a.length);
  }

  function flee(s, u) {
    const rec = { kind: "flee", unit: u.id, round: s.round, notes: [] };
    if (SYR_CARDS.netted(s, u)) { rec.held = true; rec.moraleLost = 0; rec.notes.push("Battle Net of Ningirsu: it stays Locked in Combat and keeps its Flee token"); rec.travelled = 0; return rec; }
    rec.moraleLost = loseQuarter(s, u, "Fleeing");
    SYR_CARDS.scorch(s, u, "Flees");
    const mv = M.moveValue(u);
    let D = 2 * mv;
    const before = U.footprints(u).map(p => p.slice());
    const plan = Dlim => {
      if (u.order === "closed") return { closed: true, route: closedRoute(s, u, Dlim) };
      // #70: the unit flees as one body, every model moving the same way; stray models are put
      // back into Cohesion afterwards (by the opponent, see placeStrays).
      const body = u.models.map((m, i) => i).filter(i => u.models[i].x != null);
      const polys = body.map(i => { const m = u.models[i]; return G.rectCorners(m.x, m.y, m.w, m.d, m.facing); });
      const route = bestRoute(s, u, polys, Dlim);
      return { polys, body, strays: [], route };
    };
    let pl = plan(D);
    // Difficult ground on the way limits the whole move to the Move value, as for a Run.
    if (pl.route && pl.route.travelled > mv + EPS) {
      const sw = pl.closed ? traySweeps(u, pl.route.path) : pl.route.path.slice(1).map((p, i) => pl.polys.map(q => M.hull(movePoly(q, pl.route.path[i].off).concat(movePoly(q, p.off))))).flat();
      const touched = SYR_CARDS.dropMarsh(s, u, M.terrainTouched(s, sw, u)), openWarrior = M.family(u.type) === "Warrior" && u.order === "open";
      const cap = [...touched].filter(g => g === "Marsh" || ((g === "Stony Plain" || g === "Woodland") && !openWarrior && !M.surefooted(u, g)));
      if (cap.length) { D = mv; rec.notes.push(`${cap.join(" and ")}: Flee limited to Move ${mv}″`); pl = plan(D); }
    }
    rec.distance = D;
    const r = pl.route;
    const destroy = why => {
      rec.destroyed = why; u.status = "removed"; u.removedWhy = `Destroyed while Fleeing (${why})`;
      R().loseRestOfContribution(s, u, "destroyed while Fleeing");
    };
    if (!r || ((r.moved != null ? r.moved : r.travelled) < 1 - EPS && !r.edge)) { destroy(!r ? "no clear place to stop" : "could not move 1″"); return rec; }
    // Friendly units it ran through gain a Break Token each.
    const through = pl.closed ? (() => { const sw = traySweeps(u, r.path).map(shrink); return onTable(s, u.owner).filter(o => o.id !== u.id && U.footprints(o).some(z => sw.some(p => G.polysOverlap(p, z)))).map(o => o.id); })() : movedThrough(s, u, pl.polys, r.path);
    (pl.strays || []).forEach(x => movedThrough(s, u, [G.rectCorners(u.models[x.i].x, u.models[x.i].y, u.models[x.i].w, u.models[x.i].d, u.models[x.i].facing)], x.route.path).forEach(id => { if (!through.includes(id)) through.push(id); }));
    through.forEach(id => { s.units[id].tokens.break += 1; });
    rec.through = through;
    // Move it.
    if (u.order === "closed") {
      rec.aboutFace = r.aboutFace; rec.turns = r.turns;
      u.x = r.pose.x; u.y = r.pose.y; u.facing = r.pose.facing;
    }
    else {
      pl.body.forEach(i => { u.models[i].x += r.off.x; u.models[i].y += r.off.y; });
      pl.strays.forEach(x => { u.models[x.i].x += x.route.off.x; u.models[x.i].y += x.route.off.y; });
      const c = U.centre(u); u.x = c.x; u.y = c.y;
    }
    rec.travelled = Math.round(r.travelled * 100) / 100;
    rec.to = { x: u.x, y: u.y, facing: u.facing };
    // Terrain hazards apply to every move (ruling, 2026-11-30).
    const hz = M.applyHazards(s, u, before, U.footprints(u), "Flee");
    if (hz) rec.notes.push(`${hz.breakTokens ? `+${hz.breakTokens} Break Token${hz.breakTokens > 1 ? "s" : ""}` : ""}${hz.hits.length ? ` ${hz.hits.map(h => `${h.n} hit${h.n > 1 ? "s" : ""} at S${h.strength}`).join(", ")}` : ""} from terrain`);
    // Touching its Friendly board edge: it runs off and is removed.
    if (u.status === "table" && touchesEdge(s, u, U.footprints(u))) {
      rec.ranOff = "reached its board edge"; u.status = "removed"; u.removedWhy = "Fled off the board";
      R().loseRestOfContribution(s, u, "fled off the board");
    }
    // #70: stray Open Order models go back into Cohesion. The table finds a spot for each; the
    // opponent may then move them (a placement window, as for Bumped models).
    if (u.status === "table" && u.order === "open" && cohesionGroups(u).length > 1) {
      const from = u.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
      const strays = placeStrays(s, u);
      if (!strays) {
        rec.ranOff = "no room to put its stray models back into Cohesion"; u.status = "removed"; u.removedWhy = "Ran off the board (no room to regain Cohesion while Fleeing)";
        R().loseRestOfContribution(s, u, "ran off the board");
      } else {
        rec.strays = strays;
        s.turn.windows = s.turn.windows || [];
        s.turn.windows.push({ player: R().other(u.owner), cards: [], ctx: { bumpPlace: u.id, stray: strays, from }, round: s.round });
      }
    }
    return rec;
  }

  // Put each stray model (outside the largest Cohesion group) on the nearest free spot within 1"
  // of the group: on the board, touching nothing, not within 1" of an enemy, off impassable terrain.
  // Returns the stray model indices, or null if one has nowhere to go.
  function placeStrays(s, u) {
    const groups = cohesionGroups(u), placed = groups[0].slice(), strays = groups.slice(1).flat();
    const poly = (m, x, y) => G.rectCorners(x, y, m.w, m.d, m.facing);
    for (const i of strays) {
      const m = u.models[i], start = { x: m.x, y: m.y };
      let best = null, bd = Infinity;
      placed.forEach(j => {
        const b = u.models[j], r = (Math.hypot(m.w, m.d) + Math.hypot(b.w, b.d)) / 2;
        for (const gap of [0.1, 0.5, 0.9]) for (let a = 0; a < 360; a += 15) {
          const x = b.x + Math.sin(a * Math.PI / 180) * (r / 1.42 + gap), y = b.y - Math.cos(a * Math.PI / 180) * (r / 1.42 + gap);
          const d = Math.hypot(x - start.x, y - start.y); if (d >= bd) continue;
          const p = poly(m, x, y);
          if (G.polyDistance(p, poly(b, b.x, b.y)) > 1 + EPS) continue;
          if (u.models.some((o, k) => k !== i && o.x != null && G.polysOverlap(p, poly(o, o.x, o.y)))) continue;
          const v = JSON.parse(JSON.stringify(u)); v.models = [Object.assign({}, m, { x, y })];
          if (!SYR_CHARGE.spotOk(s, v, [], null)) continue;
          best = { x, y }; bd = d;
        }
      });
      if (!best) return null;
      m.x = best.x; m.y = best.y; placed.push(i);
    }
    const c = U.centre(u); u.x = c.x; u.y = c.y;
    return strays;
  }

  // ---------- Morale Phase steps ----------
  // Start of the Morale Phase: Open Order units out of Cohesion gain a Flee token.
  function cohesionCheck(s) {
    const out = [];
    onTable(s).filter(u => u.order === "open" && !SYR_SETUP.cohesion(u) && u.tokens.action !== "flee").forEach(u => { u.tokens.action = "flee"; out.push(u.id); SYR_CARDS.onFlee(s, u); });
    return out;
  }
  // Players go in Initiative order; within a player, units in roster order.
  const byInitiative = s => { const ord = R().priorOrder(s); return ord.flatMap(p => onTable(s, p)); };

  // Units still waiting to make their Flee move this Fleeing step.
  const fleeingLeft = (s, p) => onTable(s, p).filter(u => u.tokens.action === "flee" && !((s.turn.morale && s.turn.morale.fled) || []).includes(u.id));

  const handlers = {
    "morale/break"(s) {
      need(s.phase === "morale" && s.turn.morale && s.turn.morale.step === "breaking", "Not the Breaking step");
      // A unit with a Flee token takes no Break test (#20); its Break tokens count against its Rally.
      const list = byInitiative(s).filter(u => u.tokens.break > 0 && u.tokens.action !== "flee");
      s.turn.morale.tests = list.map(u => (u.status === "table" ? breakTest(s, u) : null)).filter(Boolean);
      s.turn.morale.step = "fleeing";
    },
    // #69: the player with Initiative flees all their units first, in the order they choose, then
    // the other player. With `unit`: that unit flees now. Without: everyone left flees, Initiative
    // player first, each in roster order.
    "morale/flee"(s, p) {
      p = p || {};
      const m = s.turn.morale;
      need(s.phase === "morale" && m && m.step === "fleeing", "Not the Fleeing step");
      m.flees = m.flees || []; m.fled = m.fled || [];
      const ord = R().priorOrder(s), left = q => fleeingLeft(s, q);
      const go = u => { m.fled.push(u.id); const r = flee(s, u); if (r) m.flees.push(r); };
      if (p.unit) {
        const u = s.units[p.unit];
        need(u && u.status === "table" && u.tokens.action === "flee" && !m.fled.includes(u.id), "That unit isn't waiting to flee");
        const cur = ord.find(q => left(q).length);
        need(u.owner === cur, `${s.players[cur].name || cur} has the Initiative and flees all their units first`);
        go(u);
      } else ord.forEach(q => left(q).forEach(go));
      if (!ord.some(q => left(q).length)) m.step = "done";
    },
    // Instead of shooting, a unit that Held may try to Rally a Fleeing friendly unit within 12".
    "unit/rally"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.shooting === p.unit, "Only the unit in its Shooting Step can Rally");
      const by = s.units[p.unit], t = s.units[p.target];
      const md = by.shotMode && by.shotMode.round === s.round ? by.shotMode : null;
      need(t && (t.id !== by.id || (md && md.kind === "fleeing" && md.canRally)), "Choose a Fleeing friendly unit");
      const why = rallyBlock(s, by, t); need(!why, `${by.name} cannot Rally ${t ? t.name : "that"}: ${why}`);
      const rec = rallyTest(s, by, t);
      by.lastRally = { round: s.round, target: t.id, pass: rec.pass };
      s.turn.shooting = null; R().finishActivation(s, by);
    }
  };

  return { handlers, fleeingLeft, placeStrays, breakTest, breakMods, fearTest, rallyBlock, rallyTargets, rallyTest, flee, cohesionCheck, cohesionGroups, trainingNow, FLEE_KEEP_1IN, _test: { bestRoute, endClear } };
})();
