import sys
p="variants/raid/table/js/aiplay.js"; t=open(p,encoding='utf-8').read(); assert '---------- RAID' not in t
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
code=r'''
  // ---------- RAID: Scouts and Ambushers (lab variant "raid") ----------
  // Kevin's way of playing them: a safe spot behind or beside a slow enemy, missiles from outside its
  // real Charge reach, a step away when it turns, and a flank or rear Charge only when it should win.
  // Everything is weighed in Army Morale (what a volley or a Charge should take, less what the enemy
  // should take back), because that is what these units lose or win the game by. Only units deployed
  // by Scout or Ambush use this; the rest of the army plays as before.
  const RK = Object.assign({ volley: 1, next: 0.5, fear: 1, shy: 0.8, walk: 0.5, open: 1, plain: 1 },
    typeof location !== "undefined" ? Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => /^rk_/.test(k)).map(([k, v]) => [k.slice(3), +v])) : {});
  const raider = u => ["scout", "ambush"].includes(u.deployedAs) && !u.isWarmachine && !u.rtdChild;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const contrib = u => Math.max(8, (u.stats.contribution || 40) - (u.moraleLost || 0));   // Army Morale it can still lose
  const reachP = (R, g) => clamp((1.12 * R - g) / (0.24 * R), 0, 1);                       // chance that something judged `g` away is within `R`
  // What a volley of `a` at `v` should cost v's side: Suppression, and Damage with the Break tests after it.
  // The line of fire is a player's own view; the distance is judged (g). k: { held, moved }.
  function volleyAM(s, a, v, g, k) {
    let best = 0, lof;
    SYR_SHOOT.usableWeapons(s, a).forEach(w => {
      const thrown = /Throwing Weapon/.test(w.ability || ""), P = clamp((1.1 * w.range - g) / (0.2 * w.range), 0, 1); if (!P) return;
      if (lof === undefined) { try { lof = SYR_SHOOT.lineOfFire(s, a, v, false); } catch (e) { lof = null; } }
      if (!lof || lof.blocked) return;
      const n = SYR_SHOOT.modelsWith(a, w.name, thrown ? 2 : null) * SYR_SHOOT.perModel(a, w) * (lof.cover === 3 ? 0.5 : 1);
      const acc = (+w.accuracy || 0) + (g <= w.range / 2 ? 1 : 0) - [0, 1, 2, 2][lof.cover || 0] + (k.held ? 1 : 0) - (k.moved && !thrown ? 1 : 0) + (a.tokens.accPen || 0) - (k.evade ? 1 : 0);
      const h = SYR_COMBAT.table(acc), d = SYR_COMBAT.table((+w.strength || 0) + (a.tokens.strPen || 0)), ar = (v.stats.armor && v.stats.armor.value) || 0, sv = SYR_COMBAT.saveNeed(ar);
      const hits = Math.max(0, n + h.gain) * clamp((7 - h.need - (arcFrom(v, a) === "front" && M.hasRule(v, "Phalanx") ? 1 : 0)) / 6, 0, 1);
      const pierce = v.order === "closed" ? +((/Piercing Shot \((\d+)\)/.exec(w.ability || "") || [])[1] || 0) : 0, sup = +((/Massive Suppression \((\d+)\)/.exec(w.ability || "") || [])[1] || 1) * (v.type === "Elephant" ? 2 : 1);
      const dmg = Math.max(0, hits * (1 + pierce) + d.gain) * (7 - d.need) / 6 * (sv ? (sv - 1) / 6 : 1);
      best = Math.max(best, P * (hits * sup + 1.4 * contrib(v) * Math.min(1, dmg / Math.max(1, v.stats.health.hp - (v.damage || 0)))));
    });
    return best;
  }
  const eyes = (s, u) => { const e = {}; foes(s, u.owner).forEach(o => { e[o.id] = guess(1); }); return e; };   // one judged distance per enemy, so spots compare fairly
  // What a Charge into `o` should bring: more from a flank and most from the rear (820 logged Charges:
  // 51 Army Morale from the rear, 41 from a flank, 28 from the front, for 8-10 lost).
  function chargeAM(s, u, o, arc) {
    if (o.isWarmachine) return 8;
    const lk = SYR_CHARGE.locked(s, o), odds = power(u) * 1.15 / power(o) * (o.tokens.action === "hold" ? 0.85 : 1), flee = o.tokens.action === "flee";
    if (!flee && odds < (arc === "front" ? 1.2 : lk ? 0.7 : 0.9)) return -5;
    return contrib(o) * (arc === "rear" ? 0.5 : arc === "front" ? 0.27 : 0.4) * Math.min(1.4, Math.sqrt(odds)) - (flee ? 0 : contrib(u) * 0.22 * Math.min(2, 1 / odds) * (lk ? 0.6 : 1));
  }
  // What the enemy should take from the unit standing at `v` before it acts again.
  function raidDanger(s, u, v, token, E, cheap, skip) {
    let keep = 1, shot = 0; const last = s.round >= 6;
    foes(s, u.owner).forEach(o => {
      if (o.id === skip || o.tokens.action === "flee" || last && o.activatedRound === s.round) return;
      const g = gap(v, o) * E[o.id], lk = SYR_CHARGE.locked(s, o), ratio = power(o) / power(u) * (token === "run" ? 1.25 : token === "hold" ? 0.85 : 1);
      if (!o.isWarmachine && !lk && ratio > 0.5) {
        const far = 2 * cmv(s, o) + 1, th = g <= far * 1.15 ? chargeThreat(s, o, v) : null;
        const p = th ? reachP(Math.max(1, th.reach - (o.order === "closed" ? 0.5 : 0)), g) * th.factor : 0;
        // Not now, but after one move: only enemies it can't simply walk away from.
        const soon = !p && !last && mv(o) >= mv(u) && g <= 3 * mv(o) ? 0.12 : 0;
        keep *= 1 - 0.8 * Math.max(p, soon) * Math.min(1, 0.55 * ratio);
      }
      const r = maxRange(o); if (r < 6 || lk) return;
      if (cheap) { if (g <= r) shot += SYR_SHOOT.inFiringArc(o, v) ? 7 : 2; return; }
      const near = g <= r * 1.1 ? g : g <= r + mv(o) && !o.isWarmachine ? r * 0.95 : null; if (near == null) return;
      shot += (SYR_SHOOT.inFiringArc(o, v) ? 1 : 0.4) * (near === g ? 1 : 0.6) * volleyAM(s, o, v, near, { held: near === g, moved: near !== g, evade: token === "run" && v.order === "open" });
    });
    return RK.fear * contrib(u) * (1 - keep) + RK.shy * Math.min(1.3 * contrib(u), shot);
  }
  // The worth of ending at `v`. `cheap`: no lines of fire (to sort many spots).
  function raidWorth(s, u, v, token, E, cheap) {
    const r = maxRange(u), en = foes(s, u.owner).filter(o => o.tokens.action !== "flee"); if (!en.length) return 0;
    const gs = en.map(o => gap(v, o) * E[o.id]);
    let shot = 0, charge = 0, dn = 99;
    en.forEach((o, i) => {
      const g = gs[i]; if (!o.isWarmachine || r >= 6) dn = Math.min(dn, g);
      if (r >= 6 && token !== "run" && g <= r * 1.1 && SYR_SHOOT.inFiringArc(v, o) && !SYR_SHOOT.meleeShotProblem(s, u, o))
        shot = Math.max(shot, cheap ? 9 * clamp((1.1 * r - g) / (0.2 * r), 0, 1) : volleyAM(s, v, o, g, { held: token === "hold", moved: token !== "hold" }));
      const far = 2 * cmv(s, u) - 1; if (g > 2 * far || o.isWarmachine) return;
      if (v.order === "closed" && g <= far && !chargeThreat(s, v, o)) return;
      charge = Math.max(charge, chargeAM(s, u, o, arcFrom(o, v)) * (g <= far ? 1 : 0.6 * (1 - (g - far) / far)));
    });
    const left = s.round >= 6 ? 0 : 1, want = r >= 6 ? 0.75 * r : 2 * cmv(s, u) - 2;
    const wait = r >= 6 ? 8 * clamp(1 - (dn - want) / (3 * mv(u)), 0, 1) : 0;
    const ground = 4 * terrainCost(s, u, v, false) * (["Cavalry", "Chariot", "Elephant"].includes(M.family(u.type)) ? 1 : 0.4);
    return RK.volley * shot + left * RK.next * Math.max(shot, charge, wait) - raidDanger(s, u, v, token, E, cheap) - ground - RK.walk * clamp(dn - want, 0, 20) * left;
  }
  // Every place an Open Order unit can walk to round friends and terrain (LIGHT's flood fill), sorted
  // by a quick look; the best are played through the table's own rules.
  function raidMoves(s, u, E, hasRun) {
    if (u.order !== "open" || !["Warrior", "Cavalry"].includes(M.family(u.type))) return [];
    const m = mv(u), F = lightField(s, u, (hasRun ? 2 : 1) * m), out = [], cand = [];
    F.cells.forEach(c => {
      if (c.len < 1 || c.len > m && ((c.dx + c.dy) % 2 || c.dx % 2)) return;
      const v = lightAt(u, c.dx, c.dy), action = c.len <= m + 0.01 ? "standard" : "run";
      if (foes(s, u.owner).some(o => gap(v, o) <= 1.02)) return;
      cand.push({ c, action, sc: raidWorth(s, u, v, action, E, true) });
    });
    cand.sort((a, b) => b.sc - a.sc);
    const top = cand.filter(x => x.action === "standard").slice(0, 14).concat(cand.filter(x => x.action === "run").slice(0, 6));
    top.forEach(x => { x.sc = raidWorth(s, u, lightAt(u, x.c.dx, x.c.dy), x.action, E, false); });
    top.sort((a, b) => b.sc - a.sc);
    const base = (q, dx, dy) => G.rectCorners(q.x + dx, q.y + dy, q.w, q.d, q.facing);
    for (const x of top) {
      if (out.length >= 5) break;
      const P = F.path(x.c.k), legs = []; let i = 0;
      const legOk = (a, b) => { const v = lightAt(u, a.x, a.y); return !u.models.some(q => q.x != null && M.sweepProblems(s, v, M.hull(base(q, a.x, a.y).concat(base(q, b.x, b.y))), "run", false, []).errors.length); };
      while (i < P.length - 1 && legs.length < 6) { let j = P.length - 1; while (j > i + 1 && !legOk(P[i], P[j])) j--; legs.push({ t: "group", dx: P[j].x - P[i].x, dy: P[j].y - P[i].y }); i = j; }
      let action = x.action, sim = M.simulate(s, u.id, { action, steps: legs });
      if (!sim.ok && action === "standard" && hasRun) continue;
      if (sim.ok) out.push({ action, steps: legs, d: legs.reduce((a, l) => a + Math.hypot(l.dx, l.dy), 0), v: sim.unit });
    }
    return out;
  }
  // Scores a Scout's or Ambusher's choices again in Army Morale, and adds the places it could walk to.
  function raidChoices(s, u, scored, hasRun) {
    const E = eyes(s, u), out = [], tag = x => { window.LASTP = "raid"; return x; };
    scored.forEach(x => {
      const p = x.ev.payload;
      if (x.ev.type === "unit/charge") {
        const o = s.units[p.target];
        if (p.feign) { x.sc = (u.order === "open" && u.stats.unitStrengthOpen != null ? u.stats.unitStrengthOpen : u.stats.unitStrength || 0) + 2 - 0.7 * raidDanger(s, u, u, "run", E, false); out.push(x); return; }
        const arc = o.order !== "closed" ? "front" : x.arc || arcFrom(o, u);
        // Where it ends up: beside the target, in reach of that enemy's friends.
        const a = U.centre(u), b = U.centre(o), L = Math.max(0.1, Math.hypot(b.x - a.x, b.y - a.y)), k = Math.max(0, gap(u, o)) / L;
        const v = u.order === "open" ? lightAt(u, (b.x - a.x) * k, (b.y - a.y) * k) : Object.assign({}, u, { x: u.x + (b.x - a.x) * k, y: u.y + (b.y - a.y) * k });
        x.sc = chargeAM(s, u, o, arc) - 0.5 * raidDanger(s, u, v, "charge", E, false, o.id); out.push(x); return;
      }
      const act = p.plan.action, r = act === "hold" ? { ok: true, unit: u } : M.simulate(s, u.id, { action: act, steps: p.plan.steps }); if (!r.ok) return;
      x.sc = raidWorth(s, u, r.unit, act, E, false); out.push(x);
    });
    raidMoves(s, u, E, hasRun).forEach(o => out.push({ sc: raidWorth(s, u, o.v, o.action, E, false), ev: go(u, o, "to a better raiding spot") }));
    return out.map(tag);
  }
  // A legal Scout or Ambush spot, scored the same way (two rounds of standing there).
  const raidSpot = (s, u, v, E, cheap) => raidWorth(s, u, v, "hold", E, cheap);

  // One unit's activation. Returns a list of choices, best first: the caller tries them in order
'''
rep("\n  // One unit's activation. Returns a list of choices, best first: the caller tries them in order\n",code)
rep("function lightField(s, u) {","function lightField(s, u, lim) {")
rep("if (d > 6 * mv(u) || d > 60) break;","if (d > (lim || 6 * mv(u)) || d > 60) break;")
# hook in activation
rep('    scored.sort((a, b) => b.sc - a.sc);\n    if (debug) debug.push({ rej: REJ, round','    if (raider(u)) { const rs = raidChoices(s, u, scored, hasRun); if (rs.length) { scored.length = 0; rs.forEach(x => scored.push(x)); } }   // RAID\n    scored.sort((a, b) => b.sc - a.sc);\n    if (debug) debug.push({ rej: REJ, round')
rep('scored.push({ sc, ev: { type: "unit/charge", payload: { unit: u.id, target: n.o.id, align: c.align }, say: `${u.name} Charges ${n.o.name}${flank','scored.push({ sc, arc: c.side || "front", ev: { type: "unit/charge", payload: { unit: u.id, target: n.o.id, align: c.align }, say: `${u.name} Charges ${n.o.name}${flank')
# fudge: "a close second" is 0.1 in old units
# placement
rep("    const score = v => {\n      let th = 0, risk = 0, opp = 0;","""    const E = eyes(s, u);   // RAID: spots are scored in Army Morale (raidSpot), a quick look first and the best 40 in full
    const score = v => {
      if (RK.plain && !u.isWarmachine) return { th: 0, v, sc: raidSpot(s, u, v, E, true) };
      let th = 0, risk = 0, opp = 0;""")
rep("    let best = pick();\n    if (!best) return null;\n","""    const full = () => { if (!RK.plain || u.isWarmachine) return; [...seen.values()].filter(c => c && c.v).sort((a, b) => b.sc - a.sc).slice(0, 40).forEach(c => { if (!c.full) { c.full = 1; c.sc2 = raidSpot(s, u, c.v, E, false); } }); seen.forEach(c => { if (c && c.v) c.sc = c.full ? c.sc2 : -999; }); };
    full();
    let best = pick();
    if (!best) return null;
""")
rep("at(Math.round(bx) + dx, Math.round(by) + dy);\n    best = pick();","{ const c = at(Math.round(bx) + dx, Math.round(by) + dy); if (c && c.v && !c.full) { c.full = 1; c.sc = raidSpot(s, u, c.v, E, false); } }\n    best = pick();")
# open order for Light Warriors that Scout or Ambush
rep("      for (const u of list) { const pose = deployPose(s, u, step);","""      // RAID: Light Warriors that Scout or Ambush go in Open Order: no wheeling, no flanks, Evasion.
      const raidOpen = RK.open && step !== "deploy" && list.find(u => u.order === "closed" && u.type === "Light Warrior" && u.canChooseOrder);
      if (raidOpen) return [{ type: "unit/setOrder", payload: { unit: raidOpen.id, order: "open" }, say: `${raidOpen.name} takes Open Order` }];
      for (const u of list) { const pose = deployPose(s, u, step);""")
t=t.replace("nm[u.id] = [u.name, u.owner, u.deployedAs, u.status];","nm[u.id] = [u.name, u.owner, u.deployedAs, u.status, maxRange(u)];")
open(p,'w',encoding='utf-8',newline='').write(t)
