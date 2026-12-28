// Unit special rules that hook into several phases (Milestone 7): the Feign Charge / Feign
// Retreat move away, Goading, the Skirmish Captain's fall back, Guard, the Army Musician,
// Suicidal, and the Army Morale an opponent gains when a character's unit is eliminated.
// Pure rules plus reducer handlers, like the other modules.
window.SYR_SPECIAL = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN, M = SYR_MOVE;
  const EPS = 1e-6, TOUCH = 0.02;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const clone = o => JSON.parse(JSON.stringify(o));
  const R = () => SYR_ROUNDS, CH = () => SYR_CHARGE;
  const onTable = s => s.unitOrder.map(id => s.units[id]).filter(u => u.status === "table");
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };
  const facingOf = v => G.norm(Math.atan2(v.x, -v.y) * 180 / Math.PI);
  // Turn every Open Order model to face `f`, unless turning in place would swing long bases into
  // each other (found by the 2000-point AI vs AI sweep): then they keep their facing.
  // Failing that, they all take the facing most of them already have (a Leader that turned to face
  // a charge target lines up again), and failing that they keep their own.
  // The turn must also clear every other unit: a model still touching an enemy could otherwise
  // swing its base into it (found by the 2000-point AI vs AI sweep).
  function faceAll(s, u, f) {
    const old = u.models.map(m => m.facing);
    const others = onTable(s).filter(o => o.id !== u.id).map(o => U.footprints(o)).flat();
    const clash = () => { const ps = u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing)); return ps.some((a, i) => ps.some((b, j) => j > i && G.polysOverlap(a, b)) || others.some(o => G.polysOverlap(a, o))); };
    const count = {}; old.forEach(x => { if (x != null) count[x] = (count[x] || 0) + 1; });
    const common = +Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    for (const g of [f, common]) { u.models.forEach(m => { if (m.x != null) m.facing = g; }); if (!clash()) return; }
    u.models.forEach((m, i) => { m.facing = old[i]; });
    // Last: only the models that still clash turn, one at a time, to the first facing that clears
    // everything (a Leader that turned toward its target can overlap its neighbours: AI vs AI).
    const polyOf = m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing);
    const bad = m => { const p = polyOf(m); return u.models.some(o => o !== m && o.x != null && G.polysOverlap(p, polyOf(o))) || others.some(o => G.polysOverlap(p, o)); };
    u.models.forEach(m => {
      if (m.x == null || !bad(m)) return;
      const keep = m.facing;
      for (const g of [f, common, f + 90, f - 90, common + 90, common - 90]) { m.facing = G.norm(g); if (!bad(m)) return; }
      m.facing = keep;
    });
  }
  const unitVec = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
  const fam = t => M.family(t);
  const hasChar = (u, c) => (u.stats.chars || []).includes(c);
  const fmt = v => (Math.round(v * 10) / 10).toString();

  // ---------- Moving in a straight line ----------
  // A copy of u moved t inches along v (the tray, or every model by the same vector).
  function shifted(u, v, t) {
    const nv = clone(u);
    if (nv.order === "closed") { nv.x += v.x * t; nv.y += v.y * t; }
    else { nv.models.forEach(m => { if (m.x != null) { m.x += v.x * t; m.y += v.y * t; } }); const c = U.centre(nv); nv.x = c.x; nv.y = c.y; }
    return nv;
  }
  // The furthest u can go along v, up to maxT, in 0.05" steps:
  //  - the path may not cross enemy units, terrain it can't cross, or the board edge;
  //    friendly units only if opts.throughFriends;
  //  - the end may not touch or overlap any unit, nor be within 1" of an enemy (inclusive).
  // opts.ignorePath: unit ids the path may touch (the unit it starts in contact with).
  // opts.edgeOk: the path may pass the board edge (a turn left it partly off, #57/#58); the end may not.
  function furthest(s, u, v, maxT, opts) {
    opts = opts || {};
    const start = U.footprints(u), ign = new Set(opts.ignorePath || []);
    const pathOk = t => {
      const nv = shifted(u, v, t), end = U.footprints(nv);
      const sweeps = start.map((p, i) => M.hull(p.concat(end[i])));
      for (const sw of sweeps) {
        if (!opts.edgeOk && !sw.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS)) return false;
        for (const o of onTable(s)) {
          if (o.id === u.id || ign.has(o.id)) continue;
          if (o.owner === u.owner && opts.throughFriends && !U.enginePolys(o).some(p => G.polysOverlap(sw, p))) continue;
          if (M.pathBody(o, u).some(p => G.polysOverlap(sw, p))) return false;
        }
        // Terrain: the same rules as a charge (no walls; impassable pieces block; the Fossa stops mounted units).
        // (Unit errors are ignored here: the check above already handled units.)
        if (M.sweepProblems(s, u, sw, opts.action || "charge").errors.some(e => !/^would move through /.test(e) || s.terrain.features.some(f => e === `would move through ${f.name}`))) return false;
      }
      return true;
    };
    const endOk = t => {
      const fp = U.footprints(shifted(u, v, t));
      if (opts.edgeOk && !fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS))) return false;
      for (const o of onTable(s)) {
        if (o.id === u.id) continue;
        const d = minDist(fp, U.footprints(o));
        if (d <= TOUCH) return false;
        if (o.owner !== u.owner && d <= 1 + EPS) return false;
      }
      return true;
    };
    for (let t = Math.floor(maxT * 20 + 1e-6) / 20; t > EPS; t = Math.round((t - 0.05) * 100) / 100) if (endOk(t) && pathOk(t)) return t;
    return 0;
  }
  function moveUnit(u, v, t) {
    const nv = shifted(u, v, t);
    u.x = nv.x; u.y = nv.y;
    if (u.order !== "closed") u.models.forEach((m, i) => { m.x = nv.models[i].x; m.y = nv.models[i].y; });
  }
  // Terrain hazards for a move just made (ruling: they apply to every kind of movement).
  function hazards(s, u, before, why, notes) {
    const h = M.applyHazards(s, u, before, U.footprints(u), why);
    if (h && notes) notes.push(`${u.name}: ${h.breakTokens ? `+${h.breakTokens} Break Token${h.breakTokens > 1 ? "s" : ""}` : ""}${h.hits.length ? `${h.breakTokens ? ", " : ""}${h.hits.map(x => `${x.n} hits at Strength ${x.strength} (${x.why})`).join(", ")}` : ""} for moving through terrain (${why})`);
  }

  // ---------- Feign Charge / Feign Retreat: moving away ----------
  // After contact: a Closed Order unit makes a free About Face (about the tray's centre) and goes
  // straight forward; an Open Order unit's models go directly away from the defender. Up to its
  // Move, as far as possible, stopping more than 1" from every enemy. Then a Run token.
  function feignAway(s, u, def, res) {
    const before = U.footprints(u), mv = M.moveValue(u) + (res.feign === "charge" && SYR_CARDS.custom(u, "Kāmboja Horses") ? 1 : 0);   // Kāmboja Horses (+1, #95)
    let v;
    if (u.order === "closed") { u.facing = G.norm(u.facing + 180); v = G.forward(u.facing); }
    else {
      v = unitVec(U.centre(def), U.centre(u));
      faceAll(s, u, facingOf(v));
    }
    const t = furthest(s, u, v, mv, { ignorePath: [def.id] });
    moveUnit(u, v, t);
    // Clear of the enemy, the models have room to face the way they ran (a Leader that turned to
    // face the target can't turn back while it still touches it: found by AI vs AI).
    if (u.order !== "closed") faceAll(s, u, facingOf(v));
    u.tokens.action = "run";
    res.away = { aboutFace: u.order === "closed", dist: t };
    res.notes.push(`${u.name} ${res.feign === "retreat" ? "pretends to flee" : "pulls back"}: ${u.order === "closed" ? "About Face, then " : ""}${fmt(t)}″ away${t < mv - 0.05 ? ` (could not go the full ${mv}″)` : ""}, Run token`);
    if (CH().touching(u, def)) res.notes.push(`${u.name} could not get clear: it stays in contact`);
    hazards(s, u, before, "Feign move away", res.notes);
  }

  // ---------- Goading ----------
  // The target takes a Fear test (Disciplined passes automatically). A unit Locked in Combat can't
  // be goaded. On a fail it is goaded; on a pass its player may choose to be goaded anyway.
  function goad(s, target, by, res) {
    const rec = { unit: target.id, by: by.id, round: s.round };
    if (target.status !== "table") return null;
    if (CH().locked(s, target)) { rec.immune = "Locked in Combat"; res.notes.push(`${target.name} is Locked in Combat and can't be goaded`); return rec; }
    if (CH().disciplined(target)) { rec.auto = "Disciplined: passes automatically"; rec.pass = true; }
    else { rec.test = SYR_PSYCH.fearTest(s, target); rec.pass = rec.test.pass; }
    if (!rec.pass) { goadMove(s, target, by, rec); res.notes.push(`${target.name} failed its Fear test and is goaded`); }
    else { rec.pending = true; res.notes.push(`${target.name} passed its Fear test: its player may choose to be goaded anyway`); }
    return rec;
  }
  // A goaded unit chases: a Closed Order unit turns toward the goader as far as it can (one
  // Alignment turn, at most 45°), then moves straight forward; an Open Order unit moves toward it.
  // Its full Move, stopping more than 1" from every enemy. Then a Charge token.
  function goadMove(s, u, by, rec) {
    const before = U.footprints(u), mv = M.moveValue(u);
    let v;
    if (u.order === "closed") {
      const want = facingOf(unitVec(u, U.centre(by)));
      let d = G.norm(want - u.facing); if (d > 180) d -= 360;
      const dir = d >= 0 ? "R" : "L";
      let turned = 0;
      for (let deg = Math.min(45, Math.round(Math.abs(d))); deg >= 1; deg--) {
        const sw = M.sweepTurn(u, u, dir, deg);
        const end = Object.assign(clone(u), M.turnPose(u, u, dir, deg));
        // #58: the turn may swing or even end past the board edge, but only as far as lets the
        // forced move end wholly on the board.
        const bad = sw.some(p => M.sweepProblems(s, u, p, "charge", true).errors.length) || onTable(s).some(o => o.id !== u.id && minDist(U.footprints(end), U.footprints(o)) <= EPS);
        if (bad) continue;
        const endOn = U.footprints(end).every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS));
        if (!endOn && !(furthest(s, end, G.forward(end.facing), mv, { edgeOk: true }) > 0)) continue;
        Object.assign(u, M.turnPose(u, u, dir, deg)); turned = dir === "R" ? deg : -deg; break;
      }
      rec.turned = turned;
      v = G.forward(u.facing);
    } else {
      v = unitVec(U.centre(u), U.centre(by));
      faceAll(s, u, facingOf(v));
    }
    const t = furthest(s, u, v, mv, { edgeOk: true });
    moveUnit(u, v, t);
    rec.moved = t; rec.goaded = true;
    u.tokens.action = "charge";
    // A unit that hasn't activated yet can't move or Run when it does.
    if (!u.tokens.orderUp && u.activatedRound !== s.round) u.goadedRound = s.round;
    const notes = [];
    hazards(s, u, before, "goaded", notes);
    rec.notes = notes;
  }

  // ---------- Skirmish Captain: falling back ----------
  // Before the charger measures, the defender may take a Fear test. On a pass it moves directly
  // away from the charging unit up to its Move (through friendly units, not ending on or touching
  // them, nor within 1" of an enemy), then gains a Run token.
  // #71: directly away from the charger's centre, as far as the defender chooses, up to its Move.
  function fallBack(s, u, att, dist) {
    const rec = { unit: u.id, by: att.id };
    rec.test = SYR_PSYCH.fearTest(s, u);
    if (!rec.test.pass) return rec;
    const before = U.footprints(u), v = unitVec(U.centre(att), U.centre(u));
    const want = dist == null ? M.moveValue(u) : Math.max(0, Math.min(M.moveValue(u), +dist));
    const t = furthest(s, u, v, want, { throughFriends: true, action: "run" });
    moveUnit(u, v, t);
    u.tokens.action = "run";
    rec.moved = t;
    rec.notes = [];
    hazards(s, u, before, "falling back", rec.notes);
    return rec;
  }
  // The first enemy unit in the charger's straight path (for a charge whose target fell back).
  function firstInPath(s, u, pl, exceptId) {
    let v, from;
    if (u.order === "closed") {
      const pose = pl.align ? M.turnPose(u, u, pl.align.dir, pl.align.deg) : { x: u.x, y: u.y, facing: u.facing };
      v = G.forward(pose.facing); from = [M.trayPoly(u, pose)];
    } else {
      const L = u.models[pl.leader != null ? pl.leader : 0], tgt = s.units[exceptId];
      v = unitVec(L, U.centre(tgt)); from = [G.rectCorners(L.x, L.y, L.w, L.d, L.facing)];
    }
    const reach = (pl.allowance || M.moveValue(u) * 2) + 0.05;
    const sweep = from.map(p => M.hull(p.concat(p.map(q => ({ x: q.x + v.x * reach, y: q.y + v.y * reach })))));
    const along = o => { const c = U.centre(o), c0 = U.centre(u); return (c.x - c0.x) * v.x + (c.y - c0.y) * v.y; };
    return onTable(s).filter(o => o.owner !== u.owner && o.id !== exceptId && U.footprints(o).some(p => sweep.some(sw => G.polysOverlap(sw, p)))).sort((a, b) => along(a) - along(b))[0] || null;
  }

  // ---------- Characters: Army Morale for the opponent when eliminated ----------
  const GIVES_MORALE = ["Lord", "Musician", "Standard Bearer", "Army Standard Bearer", "Army Musician", "Commander"];
  function characterLoss(s, u) {
    if (u.charMoraleGiven) return 0;
    const cs = (u.stats.chars || []).filter(c => GIVES_MORALE.includes(c));
    if (!cs.length) return 0;
    const opp = u.owner === "p1" ? "p2" : "p1", a = s.players[opp].army;
    // Each character counts, but never above the opponent's Starting Army Morale (#37).
    const gain = Math.max(0, Math.min(cs.length * (u.stats.training || 0), a.startMorale - a.morale));
    u.charMoraleGiven = gain || -1;
    if (!gain) return 0;
    s.players[opp].army.morale += gain;
    s.moraleLog.push({ player: opp, amount: gain, why: `${u.name} destroyed (${cs.join(", ")})`, round: s.round, phase: s.phase });
    return gain;
  }

  // ---------- Suicidal ----------
  // Not removed due to Damage until the end of the Combat Phase.
  const suicidal = u => u.stats.rules.includes("Suicidal");
  function removeDoomed(s) {
    onTable(s).filter(u => u.doomed).forEach(u => {
      u.status = "removed"; u.removedWhy = "Eradicated (Suicidal: removed at the end of the Combat Phase)";
      R().loseRestOfContribution(s, u, "Eradicated");
    });
  }

  // ---------- Stampede ----------
  // The first time the unit charges or is charged, at the end of that Combat Phase it splits apart:
  // each model becomes its own Open Order unit (Unit Types, Splitting a Unit). From then on each
  // must Charge the closest enemy it has a line of fire to at the start of its activation, or Run
  // toward it if it can't reach (no Army Morale lost for these failed charges). They can't Hold,
  // Flee or Rally, and pass Break tests automatically.
  // Stampede was called Run Them Down until ruling #40; the army data may still use the old name.
  const rtd = u => u.stats.rules.includes("Stampede") || u.stats.rules.includes("Run Them Down");
  function markRunThemDown(u) { if (rtd(u) && !u.rtdSplit && !u.rtdChild) u.rtdPending = true; }
  function splitRunThemDown(s) {
    const out = [];
    onTable(s).filter(u => u.rtdPending).forEach(u => {
      const n = u.alive != null ? u.alive : u.modelCount;
      u.rtdPending = false; u.rtdSplit = true;
      if (n <= 1) { u.rtdChild = true; if (u.order === "closed") toOpen(u); out.push({ parent: u.id, children: [u.id] }); return; }
      const poses = u.order === "closed" ? U.trayModelPoses(u).slice(0, n) : u.models.filter(m => m.x != null).slice(0, n).map(m => ({ x: m.x, y: m.y, facing: m.facing }));
      const h = u.stats.health, left = Math.max(0, h.hp - (u.damage || 0));
      const share = i => Math.floor(left / n) + (i < left % n ? 1 : 0);   // the remainder goes to the first ones
      const contribLeft = Math.max(0, (u.stats.contribution || 0) - (u.moraleLost || 0));
      const kids = [];
      for (let i = 0; i < n; i++) {
        const c = clone(u);
        // Named after the unit with a letter: "Raθā-Dāça 1a", "1b", … (a unit taken once counts as 1).
        c.id = `${u.id}-${i + 1}`; c.name = `${/ \d+$/.test(u.name) ? u.name : `${u.name} 1`}${"abcdefghijklmnopqrstuvwxyz"[i] || i + 1}`; c.baseName = u.baseName || u.name;
        c.modelCount = 1; c.alive = 1; c.order = "open"; c.ranks = null; c.files = null;
        c.stats.health = { hp: h.hp / u.modelCount, weakened: h.weakened / u.modelCount, half: h.half / u.modelCount, mass: h.mass / u.modelCount };
        c.damage = c.stats.health.hp - share(i);
        c.stats.unitStrength = (u.stats.unitStrength || 0) / u.modelCount;
        if (c.stats.unitStrengthOpen != null) c.stats.unitStrengthOpen = u.stats.unitStrengthOpen / u.modelCount;
        c.stats.contribution = Math.floor(contribLeft / n) + (i < contribLeft % n ? 1 : 0); c.moraleLost = 0;
        // Special Characters stay with the first chariot.
        if (i > 0) c.stats.chars = [];
        const p = poses[i] || { x: u.x, y: u.y, facing: u.facing };
        c.models = [{ i: 0, kind: "model", w: u.base.w, d: u.base.d, x: p.x, y: p.y, facing: p.facing }];
        c.x = p.x; c.y = p.y; c.facing = p.facing;
        c.tokens = Object.assign({}, u.tokens, { order: null, orderUp: true });
        c.rtdPending = false; c.rtdSplit = true; c.rtdChild = true;
        s.units[c.id] = c; s.unitOrder.splice(s.unitOrder.indexOf(u.id) + 1 + i, 0, c.id);
        kids.push(c.id);
      }
      u.status = "removed"; u.removedWhy = "Split apart (Stampede)"; u.splitInto = kids;
      // #75: the owner assigns the Health remainder and chooses which new unit each Special
      // Character goes with (the table's default: both go to the first ones).
      const chars = (u.stats.chars || []).slice(), rem = left % n;
      if (s.turn && (rem || chars.length)) {
        s.turn.windows = s.turn.windows || [];
        s.turn.windows.push({ player: u.owner, cards: [], ctx: { rtdAssign: u.id, kids, remainder: rem, base: Math.floor(left / n), chars }, round: s.round });
      }
      // Any wall link the parent had passes to nothing: the new units fight on by base contact.
      out.push({ parent: u.id, children: kids });
    });
    return out;
  }
  function toOpen(u) { const p = U.trayModelPoses(u)[0] || { x: u.x, y: u.y, facing: u.facing }; u.order = "open"; u.models = [{ i: 0, kind: "model", w: u.base.w, d: u.base.d, x: p.x, y: p.y, facing: p.facing }]; }
  // The closest enemy unit it has a line of fire to; an Elephant takes the closest unit, friend or foe.
  function rtdTarget(s, u) {
    const any = u.type === "Elephant";
    const cands = onTable(s).filter(o => o.id !== u.id && (any || o.owner !== u.owner)).map(o => ({ o, d: minDist(U.footprints(u), U.footprints(o)) })).sort((a, b) => a.d - b.d);
    for (const c of cands) { const l = SYR_SHOOT.lineOfFire(s, u, c.o, false); if (l && !l.blocked) return c.o; }
    return null;
  }
  // The forced activation: Charge the closest enemy in sight, or Run straight toward it.
  function rtdActivate(s, u) {
    const t = rtdTarget(s, u), rec = { unit: u.id, round: s.round };
    if (!t) { rec.none = true; return rec; }
    rec.target = t.id;
    const friend = t.owner === u.owner;
    const pl = CH().plan(s, u.id, t.id, { friendly: friend });
    if (pl.ok && friend) {
      // Trampling a friendly unit (#41): one-sided attacks, Break tokens as for a charge, no Melee,
      // then the Elephant is placed 1" away.
      const before = U.footprints(u);
      (pl.bumps || []).forEach(b => { const bu = s.units[b.unit]; if (b.pose) Object.assign(bu, b.pose); if (b.models) { bu.models.forEach((m, i) => Object.assign(m, b.models[i])); const c = U.centre(bu); bu.x = c.x; bu.y = c.y; } });
      let dir;
      if (u.order === "closed") { Object.assign(u, pl.pose); dir = G.forward(u.facing); }
      else { const lp = pl.leaderPose, m0 = u.models[lp.i]; dir = unitVec(m0, lp); Object.assign(m0, { x: lp.x, y: lp.y, facing: lp.facing }); const c = U.centre(u); u.x = c.x; u.y = c.y; }
      u.tokens.action = "charge"; u.chargeBroken = null;
      const notes = [];
      const US = CH().US, ratio = US(t) > 0 ? Math.floor(US(u) / US(t)) : 0, fr = t.stats.rules.includes("Frenzy");
      const brk = (n, why) => { t.tokens.break += n; notes.push(`${t.name}: +${n} Break Token${n > 1 ? "s" : ""} (${why})`); };
      if (!fr && ratio >= 2) brk(ratio - 1, `trampled by a unit ${ratio}× its Unit Strength`);
      if (!fr && CH().terrifies(u, t)) brk(1, `Terrify (${u.name})`);
      if (pl.arc === "left" || pl.arc === "right") brk(1, "Exposed Flank");
      if (pl.arc === "rear") brk(2, "Exposed rear");
      const tr = SYR_MELEE.trample(s, u, t);
      // Placed 1" away, straight back the way it came.
      const back = { x: -dir.x, y: -dir.y };
      moveUnit(u, back, 1);
      if (onTable(s).some(o => o.id !== u.id && minDist(U.footprints(u), U.footprints(o)) <= EPS)) { moveUnit(u, dir, 1); notes.push(`${u.name} has no room to be placed 1″ away`); }
      hazards(s, u, before, "Stampede", notes);
      s.combatLog = s.combatLog || [];
      s.combatLog.push({ kind: "trample", round: s.round, unit: u.id, target: t.id, strikes: tr.strikes, damage: tr.damage, result: tr.result, notes });
      s.chargeLog = s.chargeLog || [];
      s.chargeLog.push({ round: s.round, attacker: u.id, target: t.id, ok: true, trample: true, forced: "Stampede", notes: [`${u.name} tramples ${t.name}: ${tr.damage} Damage, no Melee`].concat(notes), morale: [], breakTokens: {} });
      u.lastMove = { action: "charge", round: s.round, moved: true, turned: false, charge: true };
      rec.trampled = true; rec.charged = true; rec.damage = tr.damage; return rec;
    }
    if (pl.ok) {
      const res = CH().apply(s, pl);
      s.chargeLog = s.chargeLog || [];
      s.chargeLog.push(Object.assign({ round: s.round, distance: pl.distance, allowance: pl.allowance, forced: "Stampede" }, res));
      u.lastMove = { action: "charge", round: s.round, moved: true, turned: false, charge: true };
      rec.charged = true; return rec;
    }
    // Can't reach: it Runs toward the target instead (up to twice its Move, or its Move through
    // Difficult ground), stopping more than 1" from every enemy.
    const before = U.footprints(u), mv = M.moveValue(u), v = unitVec(U.centre(u), U.centre(t));
    faceAll(s, u, facingOf(v));
    let t2 = furthest(s, u, v, 2 * mv, { action: "run" });
    const touched = M.terrainTouched(s, before.map(p => M.hull(p.concat(p.map(q => ({ x: q.x + v.x * t2, y: q.y + v.y * t2 }))))), u);
    const capped = [...touched].some(g => g === "Marsh" || ((g === "Stony Plain" || g === "Woodland") && !M.surefooted(u, g)));
    if (capped && t2 > mv) { t2 = furthest(s, u, v, mv, { action: "run" }); rec.capped = true; }
    moveUnit(u, v, t2);
    u.tokens.action = "run";
    u.lastMove = { action: "run", round: s.round, moved: t2 > 0, turned: true };
    rec.ran = t2; rec.notes = [];
    hazards(s, u, before, "Stampede", rec.notes);
    return rec;
  }

  // ---------- Guard ----------
  // A unit with Guard that would begin its activation with a Hold token may instead swap its Order
  // Token with a friendly unit within 12" that hasn't activated this round, and loses the Hold token.
  // 2v2: only with a unit of the same teammate until question 2 in 2V2-PLAN.md is answered.
  function guardTargets(s, u) {
    if (!u.stats.rules.includes("Guard") || u.tokens.action !== "hold") return [];
    return onTable(s).filter(o => o.owner === u.owner && o.mate === u.mate && o.id !== u.id && !o.tokens.orderUp && o.tokens.order != null && minDist(U.footprints(o), U.footprints(u)) <= 12 + EPS);
  }

  // ---------- Army Musician ----------
  // End of the Activation Phase: in Initiative order, each player with an Army Musician on the
  // table may turn all their Hold tokens into Charge tokens, or all Charge tokens into Hold tokens.
  // Chariots and Elephants are not affected.
  function musicianQueue(s) {
    const order = (s.turn.initiative && s.turn.initiative.order) || R().priorOrder(s);
    return order.filter(p => onTable(s).some(u => u.owner === p && hasChar(u, "Army Musician") && !SYR_CARDS.retinueOff(s, u)));
  }

  const handlers = {
    // The defender decides whether a goaded unit that passed its Fear test chases anyway.
    "unit/goad"(s, p) {
      const g = s.turn && s.turn.goad; need(g && g.unit === p.unit, "No goading to decide");
      const u = s.units[g.unit], by = s.units[g.by];
      const rec = (s.goadLog || []).slice().reverse().find(r => r.unit === g.unit && r.pending);
      if (p.accept) { goadMove(s, u, by, rec || {}); if (rec) rec.chose = true; }
      else if (rec) rec.chose = false;
      if (rec) rec.pending = false;
      s.turn.goad = null;
      R().afterActivation(s, s.units[g.after], false);
    },
    "unit/guardSwap"(s, p) {
      need(s.phase === "activation" && s.turn.activating === p.unit, "Only the unit whose Order Token was flipped can use Guard");
      const u = s.units[p.unit], o = s.units[p.with];
      need(guardTargets(s, u).some(x => x.id === p.with), "Guard: choose a friendly unit within 12″ that hasn't activated");
      const ord = s.turn.orders[u.owner];
      const a = ord.assign[u.id], b = ord.assign[o.id];
      ord.assign[u.id] = b; ord.assign[o.id] = a;
      u.tokens.order = b; o.tokens.order = a;
      u.tokens.orderUp = false; o.tokens.orderUp = true;
      u.tokens.action = null;
      s.turn.log.push({ player: u.owner, token: a, unit: u.id, skipped: `Guard: swapped Order Tokens with ${o.name} (Hold token removed)` });
      s.turn.activating = null;
      R().beginActivation(s, u.owner, o, a);
    },
    // Runners: bonus attacks (one per Chariot model) at Accuracy 5, Strength 5, unmodified.
    // #75: the owner's choice after a Stampede split (see splitRunThemDown).
    "unit/stampedeAssign"(s, p) {
      const w = SYR_CARDS.windowOpen(s); need(w && w.ctx.rtdAssign && w.player === p.player, "No Stampede split to decide");
      const x = w.ctx, extra = p.extra || [], ch = p.chars || {};
      need(extra.length === x.remainder && new Set(extra).size === extra.length && extra.every(id => x.kids.includes(id)), `Give the ${x.remainder} leftover Health to ${x.remainder} different new units`);
      need(x.chars.every(c => x.kids.includes(ch[c])), "Choose a new unit for each Special Character");
      x.kids.forEach(id => {
        const k = s.units[id]; if (!k) return;
        k.damage = k.stats.health.hp - (x.base + (extra.includes(id) ? 1 : 0));
        k.stats.chars = x.chars.filter(c => ch[c] === id);
      });
      s.turn.windows.shift();
    },
    "unit/runners"(s, p) {
      const cb = s.phase === "combat" && s.turn.combat; need(cb && (cb.runners || []).includes(p.unit), "No Runners attacks to make");
      const u = s.units[p.unit];
      if (p.target) {
        const t = s.units[p.target]; need(t && t.owner !== u.owner && t.status === "table" && minDist(U.footprints(u), U.footprints(t)) <= 6 + EPS, "Choose an enemy unit within 6″");
        const n = u.alive != null ? u.alive : u.modelCount;
        const r = SYR_COMBAT.attack(s, { kind: "melee", attacks: n, accuracy: 5, strength: 5, profileStrength: 5, target: t, noGain: true });
        r.result = SYR_COMBAT.applyDamage(s, t, r.damage, `Runners (${u.name})`);
        s.combatLog = s.combatLog || []; s.combatLog.push(Object.assign({ round: s.round, shooter: u.id, target: t.id, weapon: "Runners", runners: true }, r));
      }
      cb.runners = cb.runners.filter(id => id !== p.unit);
    },
    "musician/choose"(s, p) {
      const mu = s.phase === "combat" && s.turn.combat && s.turn.combat.musician;
      need(mu && mu.queue[0] === p.player, "No Army Musician decision to make");
      need(["none", "charge", "hold"].includes(p.choice), "Choose Charge, Hold or no change");
      const changed = [];
      if (p.choice !== "none") onTable(s).filter(u => u.owner === p.player && !["Chariot", "Elephant"].includes(fam(u.type))).forEach(u => {
        if (p.choice === "charge" && u.tokens.action === "hold") {
          // #85: skip a unit that could not have kept a Charge token: an enemy in contact with its flank
          // or rear, or in contact with an enemy that has a Charge token and greater Unit Strength (unless Frenzy).
          const foes = SYR_CHARGE.enemiesInContact(s, u);
          const flanked = u.order === "closed" && foes.some(o => ["left", "right", "rear"].includes(SYR_CHARGE.sideTouched(u, o)));
          const US = x => SYR_COMBAT.unitStrengthNow(x);
          const bigger = !u.stats.rules.includes("Frenzy") && foes.some(o => o.tokens.action === "charge" && US(o) > US(u));
          if (flanked || bigger) { (mu.skipped = mu.skipped || []).push(u.id); return; }
          u.tokens.action = "charge"; changed.push(u.id);
        }
        if (p.choice === "hold" && u.tokens.action === "charge") { u.tokens.action = "hold"; changed.push(u.id); }
      });
      mu.log.push({ player: p.player, choice: p.choice, units: changed });
      mu.queue.shift();
    }
  };

  // Raid the Baggage: a unit without a Flee token ends its move touching the enemy's board edge.
  function raidCheck(s, u) {
    if (!u || u.status !== "table" || u.tokens.action === "flee") return;
    const foe = u.owner === "p1" ? "p2" : "p1", y = s.players[foe].edge === "bottom" ? s.board.h : 0;
    if (U.footprints(u).some(p => p.some(q => Math.abs(q.y - y) <= 0.02))) SYR_CARDS.trigger(s, u.owner, ["raid-the-baggage"], { unit: u.id });
  }
  // ---------- Abandoned war engines (Unit Types: Warmachines) ----------
  // When all of a war engine's Engineers are destroyed or have a Flee token, the engine stays where
  // it is as a battlefield object: it blocks movement, gives Light Cover, and is a Flammable
  // Obstacle that only fire destroys. At least 2 Engineers of a unit without an engine of its own
  // that end their movement in base contact with it recover it (it joins their unit).
  // Run after every event; recovery only after a unit's activation (the end of its movement).
  // Leave a unit's war engine where it stands as an abandoned engine. Returns the new feature.
  // Also used by a Push (#100): the Engineers are Pushed and the engine stays behind, abandoned.
  function abandonEngine(s, u) {
    const eng = (u.models || []).find(m => m.kind === "engine" && m.x != null);
    if (!eng) return null;
    s.terrain.seq = (s.terrain.seq || 0) + 1;
    const f = { id: `engine-${s.terrain.seq}`, cardId: "abandoned-engine", name: `Abandoned war engine (${u.name})`, kind: "impass", owner: u.owner, fromUnit: u.id,
      x: eng.x, y: eng.y, facing: eng.facing || 0, w: eng.w, d: eng.d, obstacle: true, flammable: true, los: "light", cover: "light", abandoned: true };
    s.terrain.features.push(f);
    eng.x = null; eng.y = null; u.engineAbandoned = true;
    return f;
  }
  // Undo abandonEngine (a Push that couldn't move the Engineers at all).
  function restoreEngine(s, u, f) {
    const eng = u.models.find(m => m.kind === "engine");
    Object.assign(eng, { x: f.x, y: f.y, facing: f.facing });
    s.terrain.features = s.terrain.features.filter(x => x !== f);
    u.engineAbandoned = false;
  }
  function abandonCheck(s, evType) {
    const feats = s.terrain && s.terrain.features;
    if (!feats) return;
    s.unitOrder.map(id => s.units[id]).forEach(u => {
      if (!u.isWarmachine) return;
      const eng = (u.models || []).find(m => m.kind === "engine" && m.x != null);
      if (!eng) return;
      const engineers = u.models.filter(m => m.kind !== "engine" && m.x != null);
      if (!(u.status !== "table" || !engineers.length || u.tokens.action === "flee")) return;
      abandonEngine(s, u);
    });
    if (evType !== "unit/activate") return;
    feats.filter(f => f.abandoned).forEach(f => {
      const poly = T.corners(f);
      const taker = onTable(s).find(u => u.isWarmachine && u.tokens.action !== "flee" && !(u.models || []).some(m => m.kind === "engine" && m.x != null)
        && u.models.filter(m => m.kind !== "engine" && m.x != null && G.polyDistance(G.rectCorners(m.x, m.y, m.w, m.d, m.facing), poly) <= TOUCH).length >= 2);
      if (!taker) return;
      let eng = taker.models.find(m => m.kind === "engine");
      if (!eng) { eng = { i: -1, kind: "engine" }; taker.models.unshift(eng); }
      Object.assign(eng, { x: f.x, y: f.y, facing: f.facing, w: f.w, d: f.d });
      taker.engineAbandoned = false; taker.recovered = { round: s.round, from: f.fromUnit };
      s.terrain.features = s.terrain.features.filter(x => x !== f);
    });
  }

  return { abandonCheck, abandonEngine, restoreEngine, raidCheck, rtd, markRunThemDown, splitRunThemDown, rtdTarget, rtdActivate, handlers, feignAway, goad, goadMove, fallBack, firstInPath, characterLoss, suicidal, removeDoomed, guardTargets, musicianQueue, furthest, GIVES_MORALE };
})();
