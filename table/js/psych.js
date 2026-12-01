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
  const trainingNow = u => u.stats.training + (u.tokens.trnPen || 0);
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
    if (!hasChar(u, "Taskmaster") || u.status !== "table") return;
    rec.taskmaster = C().applyDamage(s, u, 1, "Taskmaster");
  }

  // ---------- Break tests ----------
  function breakMods(s, u) {
    const m = [];
    if (u.tokens.break > 1) m.push({ label: `${u.tokens.break - 1} more Break Token${u.tokens.break > 2 ? "s" : ""}`, v: -(u.tokens.break - 1) });
    if (u.tokens.action === "hold") m.push({ label: "Hold", v: 1 });
    if (hasChar(u, "Rear Captain")) m.push({ label: "Rear Captain", v: 1 });
    const mon = s.terrain.features.find(f => f.cardId === "monument" && f.owner === u.owner && minDist(U.footprints(u), [T.corners(f)]) <= 6 + EPS);
    if (mon) m.push({ label: "Monument", v: 2 });
    if (laager(s, u)) m.push({ label: "Wagon Laager", v: 1 });
    return m;
  }
  // Wagon Laager: friendly units within 12" of the wagon fort gain +1 to Break and Fear tests.
  const laager = (s, u) => s.terrain.features.some(f => f.cardId === "wagon-laager" && f.owner === u.owner && !f.destroyed && minDist(U.footprints(u), [T.corners(f)]) <= 12 + EPS);
  // 1d6 + Training + modifiers, 7 or more; a 1 always fails.
  function breakTest(s, u) {
    const rec = { kind: "break", unit: u.id, round: s.round, tokens: u.tokens.break, training: trainingNow(u), mods: breakMods(s, u) };
    if (massPanic(s, u.owner) && mercLevy(u)) rec.auto = "Mass Panic: Mercenary and Levy units fail automatically";
    else { rec.die = d6(s); rec.total = rec.die + rec.training + sum(rec.mods); }
    rec.pass = !rec.auto && rec.die !== 1 && rec.total >= 7;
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
    }
    return rec;
  }

  // ---------- Fear tests ----------
  // 1d6 + Training - every Break Token (+1 with a Hold token), 7 or more; a 1 always fails. What a
  // failure does is up to the effect that asked for the test.
  function fearTest(s, u) {
    const mods = [];
    if (u.tokens.break) mods.push({ label: `${u.tokens.break} Break Token${u.tokens.break > 1 ? "s" : ""}`, v: -u.tokens.break });
    if (u.tokens.action === "hold") mods.push({ label: "Hold", v: 1 });
    if (laager(s, u)) mods.push({ label: "Wagon Laager", v: 1 });
    const die = d6(s), total = die + trainingNow(u) + sum(mods);
    return { kind: "fear", unit: u.id, die, training: trainingNow(u), mods, total, pass: die !== 1 && total >= 7 };
  }

  // ---------- Rallying ----------
  const nobleNear = (s, u) => onTable(s, u.owner).some(o => has(o, "Noble") && distUnits(o, u) <= 24 + EPS);
  // Why `by` can't Rally `target` right now (null if it can).
  function rallyBlock(s, by, target) {
    if (!target || target.status !== "table" || target.tokens.action !== "flee") return "not Fleeing";
    if (target.owner !== by.owner) return "not friendly";
    const self = by.id === target.id;
    if (self && (target.healthCat === "half" || target.healthCat === "mass")) return "cannot Rally itself at Half Strength or worse";
    if (!self) {
      if (by.tokens.action !== "hold") return "only a unit that Holds can Rally another unit";
      if (SYR_CHARGE.locked(s, by)) return "a unit Locked in Combat can't Rally";
      if (distUnits(by, target) > 12 + EPS) return "more than 12″ away";
      if (has(by, "Mercenary") && !has(target, "Mercenary")) return "Mercenaries can only Rally Mercenaries";
      if (has(target, "Mercenary") && !(has(by, "Noble") || (has(by, "Mercenary") && by.stats.training > target.stats.training))) return "a Mercenary can only be Rallied by a Noble, or a Mercenary with higher Training";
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
  const movePoly = (p, o) => p.map(q => ({ x: q.x + o.x, y: q.y + o.y }));
  // Slightly smaller copy, so a unit that starts touching something can move away from it.
  const shrink = p => { const c = p.reduce((a, q) => ({ x: a.x + q.x / p.length, y: a.y + q.y / p.length }), { x: 0, y: 0 }); return p.map(q => ({ x: q.x + (c.x - q.x) * 0.004, y: q.y + (c.y - q.y) * 0.004 })); };

  // Does moving polys from offset a to offset b cross anything a fleeing unit can't?
  function stepBlocked(s, u, polys, a, b) {
    const sw = polys.map(p => M.hull(movePoly(shrink(p), a).concat(movePoly(shrink(p), b))));
    const W = s.board.w, H = s.board.h;
    if (sw.some(p => p.some(q => q.x < -EPS || q.y < -EPS || q.x > W + EPS || q.y > H + EPS))) return "edge";
    const fam = M.family(u.type);
    for (const o of onTable(s)) if (o.id !== u.id && o.owner !== u.owner && U.footprints(o).some(z => sw.some(p => G.polysOverlap(p, z)))) return "enemy";
    for (const f of s.terrain.features) {
      if (T.isGround(f) || f.cardId === "lilia" || !sw.some(p => G.polysOverlap(p, T.corners(f)))) continue;
      if (f.kind === "trench" && !["Cavalry", "Chariot", "Elephant", "Warmachine"].includes(fam)) continue;
      return "terrain";
    }
    return null;
  }
  const touchesEdge = (s, u, polys) => { const y = s.players[u.owner].edge === "bottom" ? s.board.h : 0; return polys.some(p => p.some(q => Math.abs(q.y - y) <= TOUCH)); };
  // A legal place to stop: not touching or overlapping any other unit (and, if ruled, 1" from enemies).
  function endClear(s, u, polys, ignore) {
    for (const o of onTable(s)) {
      if (o.id === u.id || (ignore && ignore.has(o.id))) continue;
      const d = minDist(polys, U.footprints(o));
      if (d <= TOUCH) return false;
      if (FLEE_KEEP_1IN && o.owner !== u.owner && d <= 1 + EPS) return false;
    }
    return true;
  }
  // Best route for a rigid set of polygons: one straight leg at angle th from the edge direction,
  // then straight on toward the edge. Returns the end offset with the most progress toward the edge.
  function bestRoute(s, u, polys, D, okEnd) {
    const e = edgeDir(s, u), STEP = 0.1;
    // Furthest legal distance along direction v from offset o, up to len (stops at the friendly edge).
    const along = (o, v, len, pts) => {
      let t = 0;
      while (t < len - EPS) {
        const n = Math.min(len, t + STEP), a = { x: o.x + v.x * t, y: o.y + v.y * t }, b = { x: o.x + v.x * n, y: o.y + v.y * n };
        if (stepBlocked(s, u, polys, a, b)) break;
        t = n; pts.push({ off: b, len: 0 });
        if (touchesEdge(s, u, polys.map(p => movePoly(p, b)))) return { t, edge: true };
      }
      return { t, edge: false };
    };
    let best = null;
    const consider = (path, th) => {
      // Walk back from the end of the path to the furthest point that is a legal place to stop.
      for (let i = path.length - 1; i >= 0; i--) {
        const pt = path[i], end = polys.map(p => movePoly(p, pt.off));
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
    const start = { off: { x: 0, y: 0 }, travelled: 0 };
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
  // Friendly units the fleeing unit moved through on its way (each gains a Break Token).
  function movedThrough(s, u, polys, path) {
    const out = new Set();
    for (let i = 1; i < path.length; i++) {
      const sw = polys.map(p => M.hull(movePoly(shrink(p), path[i - 1].off).concat(movePoly(shrink(p), path[i].off))));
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
    rec.moraleLost = loseQuarter(s, u, "Fleeing");
    const mv = M.moveValue(u);
    let D = 2 * mv;
    const before = U.footprints(u).map(p => p.slice());
    const plan = Dlim => {
      if (u.order === "closed") {
        const f = G.forward(u.facing), e = edgeDir(s, u);
        const facing = f.x * e.x + f.y * e.y < -EPS ? G.norm(u.facing + 180) : u.facing;
        const polys = [G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, facing)];
        return { polys, facing, about: facing !== u.facing, route: bestRoute(s, u, polys, Dlim) };
      }
      const groups = cohesionGroups(u), body = groups[0];
      const polys = body.map(i => { const m = u.models[i]; return G.rectCorners(m.x, m.y, m.w, m.d, m.facing); });
      const route = bestRoute(s, u, polys, Dlim);
      const strays = [];
      if (route && groups.length > 1) {
        const bodyEnd = polys.map(p => movePoly(p, route.off));
        // Each stray model flees too, and must end within 1" of the body (or of a stray that already rejoined).
        const placed = bodyEnd.slice();
        groups.slice(1).flat().forEach(i => {
          const m = u.models[i], p0 = [G.rectCorners(m.x, m.y, m.w, m.d, m.facing)];
          const ok = end => placed.some(q => G.polyDistance(end[0], q) <= 1 + EPS) && !placed.some(q => G.polysOverlap(end[0], q));
          const r = bestRoute(s, u, p0, Dlim, ok);
          strays.push({ i, route: r });
          if (r) placed.push(movePoly(p0[0], r.off));
        });
      }
      return { polys, body, strays, route };
    };
    let pl = plan(D);
    // Difficult ground on the way limits the whole move to the Move value, as for a Run.
    if (pl.route && pl.route.travelled > mv + EPS) {
      const sw = pl.route.path.slice(1).map((p, i) => pl.polys.map(q => M.hull(movePoly(q, pl.route.path[i].off).concat(movePoly(q, p.off))))).flat();
      const touched = M.terrainTouched(s, sw, u), openWarrior = M.family(u.type) === "Warrior" && u.order === "open";
      const cap = [...touched].filter(g => g === "Marsh" || ((g === "Stony Plain" || g === "Woodland") && !openWarrior && !M.surefooted(u, g)));
      if (cap.length) { D = mv; rec.notes.push(`${cap.join(" and ")}: Flee limited to Move ${mv}″`); pl = plan(D); }
    }
    rec.distance = D;
    const r = pl.route;
    const destroy = why => {
      rec.destroyed = why; u.status = "removed"; u.removedWhy = `Destroyed while Fleeing (${why})`;
      R().loseRestOfContribution(s, u, "destroyed while Fleeing");
    };
    if (!r || (r.travelled < 1 - EPS && !r.edge)) { destroy(!r ? "no clear place to stop" : "could not move 1″"); return rec; }
    if (u.order === "open" && pl.strays.some(x => !x.route)) {
      rec.ranOff = "could not regain Cohesion"; u.status = "removed"; u.removedWhy = "Ran off the board (could not regain Cohesion while Fleeing)";
      R().loseRestOfContribution(s, u, "ran off the board"); return rec;
    }
    // Friendly units it ran through gain a Break Token each.
    const through = movedThrough(s, u, pl.polys, r.path);
    (pl.strays || []).forEach(x => movedThrough(s, u, [G.rectCorners(u.models[x.i].x, u.models[x.i].y, u.models[x.i].w, u.models[x.i].d, u.models[x.i].facing)], x.route.path).forEach(id => { if (!through.includes(id)) through.push(id); }));
    through.forEach(id => { s.units[id].tokens.break += 1; });
    rec.through = through;
    // Move it.
    if (u.order === "closed") { u.facing = pl.facing; u.x += r.off.x; u.y += r.off.y; rec.aboutFace = pl.about; }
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
    return rec;
  }

  // ---------- Morale Phase steps ----------
  // Start of the Morale Phase: Open Order units out of Cohesion gain a Flee token.
  function cohesionCheck(s) {
    const out = [];
    onTable(s).filter(u => u.order === "open" && !SYR_SETUP.cohesion(u) && u.tokens.action !== "flee").forEach(u => { u.tokens.action = "flee"; out.push(u.id); });
    return out;
  }
  // Players go in Initiative order; within a player, units in roster order.
  const byInitiative = s => { const ord = R().priorOrder(s); return ord.flatMap(p => onTable(s, p)); };

  const handlers = {
    "morale/break"(s) {
      need(s.phase === "morale" && s.turn.morale && s.turn.morale.step === "breaking", "Not the Breaking step");
      const list = byInitiative(s).filter(u => u.tokens.break > 0);
      s.turn.morale.tests = list.map(u => (u.status === "table" ? breakTest(s, u) : null)).filter(Boolean);
      s.turn.morale.step = "fleeing";
    },
    "morale/flee"(s) {
      need(s.phase === "morale" && s.turn.morale && s.turn.morale.step === "fleeing", "Not the Fleeing step");
      const list = byInitiative(s).filter(u => u.tokens.action === "flee");
      s.turn.morale.flees = list.map(u => (u.status === "table" ? flee(s, u) : null)).filter(Boolean);
      s.turn.morale.step = "done";
    },
    // Instead of shooting, a unit that Held may try to Rally a Fleeing friendly unit within 12".
    "unit/rally"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.shooting === p.unit, "Only the unit in its Shooting Step can Rally");
      const by = s.units[p.unit], t = s.units[p.target];
      need(t && t.id !== by.id, "Choose a Fleeing friendly unit");
      const why = rallyBlock(s, by, t); need(!why, `${by.name} cannot Rally ${t ? t.name : "that"}: ${why}`);
      const rec = rallyTest(s, by, t);
      by.lastRally = { round: s.round, target: t.id, pass: rec.pass };
      s.turn.shooting = null; R().finishActivation(s, by);
    }
  };

  return { handlers, breakTest, breakMods, fearTest, rallyBlock, rallyTargets, rallyTest, flee, cohesionCheck, cohesionGroups, trainingNow, FLEE_KEEP_1IN, _test: { bestRoute, endClear } };
})();
