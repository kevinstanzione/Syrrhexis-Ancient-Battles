// AI turn player (AI-MODE.md, build steps 1 and 3, first version).
//
// `next(s, who)` returns the next event the AI would send for `who` ("p1", "p2" or "both"),
// or null when it owes nothing. Every action goes through the real reducer, so the rules are
// the table's own: the AI only chooses. It judges distances by eye (guessed, see "No perfect
// ranging" in AI-MODE.md); the real distance decides what happens, so a misjudged Charge fails
// and a shot out of range is lost, as for a player.
//
// First version, deliberately simple:
//  - Order Tokens: units that can Charge or shoot now go first, nearest the enemy first.
//  - Melee units Charge the best target they think they can reach; otherwise they advance on the
//    nearest enemy (Run when far, a Standard Move when a faster enemy could catch them with a
//    Run token), and Hold when there is nothing better.
//  - Ranged units Hold and shoot when they think a target is in range, otherwise advance until it is.
//  - Shooting: Aim on a Hold if the unit has it, Volley when the target is beyond normal range.
//  - The winner of a Melee Pushes; a Fleeing unit that may Rally does.
window.SYR_AIPLAY = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, M = SYR_MOVE, R = () => SYR_ROUNDS;
  const EPS = 1e-6;

  // ---------- Randomness (the AI's own; the game's dice stay in the game state) ----------
  let rnd = Math.random;
  function seed(n) {
    let a = (n >>> 0) || 1;
    rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // A distance judged by eye: about ±10% (up to ±15%), re-rolled each time.
  let ERROR = 0.15;
  const guess = d => Math.max(0, d * (1 + (rnd() * 2 - 1) * ERROR));

  // ---------- Facts ----------
  const other = p => (p === "p1" ? "p2" : "p1");
  const foes = (s, p) => R().onTable(s, other(p));
  const gap = (a, b) => Math.min(...U.footprints(a).flatMap(x => U.footprints(b).map(y => G.polyDistance(x, y))));
  const mv = u => M.moveValue(u);
  const cmv = (s, u) => SYR_CHARGE.chargeMove(s, u);   // the Move a Charge doubles, bonuses included (#95, #96)
  const maxRange = u => Math.max(0, ...SYR_SHOOT.rangedWeapons(u).map(w => w.range || 0));
  // "Ranged" means its shooting is its main job: a weapon reaching 12" or more.
  // ...except Elephants, Chariots and (not Light or Skirmishing) Cavalry: they shoot on the
  // way in, but their job is the Charge. Counted as shooters, they Held and shot all game.
  // A chariot whose only long weapon is a bow or crossbow is a missile platform (Kevin): it has no spear, lance,
  // halberd or javelin (Length 5+) to Charge with, only its horses and a sidearm. The rest fight, shooting as they come.
  const missileChariot = u => M.family(u.type) === "Chariot" && maxRange(u) >= 12 && !Object.values(u.stats.weapons || {}).some(w => (SYR_SHOOT.parseLR(w.length).length || 0) >= 5);
  const isShock = u => !u.isWarmachine && !missileChariot(u) && ["Cavalry", "Chariot", "Elephant"].includes(M.family(u.type)) && !/Light|Skirmishing/.test(u.type);
  const isRanged = u => maxRange(u) >= 12 && !isShock(u);
  // An Open Order unit out of 1" Cohesion can't Hold: it must move (round robin 8: 8 refused Holds).
  const canHold = (s, u) => !u.rtdChild && !SYR_CARDS.cannotHold(s, u) && (u.order !== "open" || SYR_SETUP.cohesion(u));
  const deg = r => r * 180 / Math.PI;
  const norm180 = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
  function bearing(from, to) { return ((deg(Math.atan2(to.x - from.x, -(to.y - from.y))) % 360) + 360) % 360; }
  function nearest(s, u) {
    return foes(s, u.owner).map(o => ({ o, d: gap(u, o) })).sort((a, b) => a.d - b.d);
  }

  // ---------- Orders Phase ----------
  function orders(s, p) {
    // Units that can Charge go first (to strike before the enemy moves), nearest target first. The
    // rest go front to back, measured from its own board edge, so a unit in front clears the way
    // for the one behind it (moves may not pass through friends); skirmishers first on a tie.
    // (Sorting the rest by distance to the nearest enemy put units behind first whenever an enemy
    // Ambusher or Scout stood on a flank.)
    const bottom = s.players[p].edge === "bottom";
    const list = R().onTable(s, p).map(u => {
      const n = nearest(s, u)[0], g = n ? guess(n.d) : 99, c = U.centre(u);
      return { id: u.id, charge: g <= 2 * cmv(s, u) ? 0 : 1, g, front: bottom ? s.board.h - c.y : c.y, screen: role(u) === "screen" ? 0 : 1 };
    }).sort((a, b) => a.charge - b.charge || (a.charge === 0 ? a.g - b.g : 0) || (Math.abs(a.front - b.front) > 1 ? b.front - a.front : a.screen - b.screen));
    // Whoever stands in a unit's way ahead goes before it, whatever the order above says.
    const ordered = [], seen = new Set(), byId = {}; list.forEach(x => { byId[x.id] = x; });
    const put = x => {
      if (seen.has(x.id)) return; seen.add(x.id);
      { const u = s.units[x.id], way = wayAhead(s, u); if (way) list.forEach(y => { if (y.id !== x.id && !seen.has(y.id) && !SYR_CHARGE.locked(s, s.units[y.id]) && U.footprints(s.units[y.id]).some(q => G.polysOverlap(q, way))) put(byId[y.id]); }); }
      ordered.push(x);
    };
    list.forEach(put);
    const assign = {}; ordered.forEach((x, i) => { assign[x.id] = i + 1; });
    return { type: "orders/assign", payload: { player: p, assign }, say: "places its Order Tokens" };
  }

  // ---------- Movement ----------
  // The longest legal move (up to `want` inches) toward a point, as a plan; null if none.
  function moveToward(s, u, action, pt, want) {
    const allowance = (action === "run" ? 2 : 1) * mv(u);
    const target = Math.min(allowance, Math.max(0, want));
    const tryPlan = steps => { const r = M.simulate(s, u.id, { action, steps }); return r.ok ? r : null; };
    const best = (mk) => {
      if (target <= 0.05) return null;
      if (tryPlan(mk(target))) return { steps: mk(target), d: target };
      let lo = 0, hi = target, found = null;
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (tryPlan(mk(mid))) { lo = mid; found = mid; } else hi = mid; }
      return found && found > 0.25 ? { steps: mk(found), d: found } : null;
    };
    if (u.order === "closed") {
      const c = { x: u.x, y: u.y }, diff = norm180(bearing(c, pt) - u.facing);
      const turns = [];
      if (Math.abs(diff) > 135) turns.push({ t: "about" });
      else { let left = Math.abs(diff); const dir = diff > 0 ? "R" : "L"; while (left > 10) { const d = Math.min(45, left); turns.push({ t: "turn", dir, deg: Math.round(d) }); left -= d; } }
      const options = turns.length ? [turns, turns.slice(0, 1), []] : [[]];
      for (const pre of options) { const b = best(d => pre.concat([{ t: "fwd", d }])); if (b) return withRoad(s, u, pt, { action, steps: b.steps, d: b.d }); }
      return null;
    }
    const c = U.centre(u), dx = pt.x - c.x, dy = pt.y - c.y, l = Math.hypot(dx, dy) || 1;
    const face = [{ t: "face", i: -1, facing: Math.round(bearing(c, pt)) }];
    const b = best(d => face.concat([{ t: "group", dx: dx / l * d, dy: dy / l * d }]));
    return b ? withRoad(s, u, pt, { action, steps: b.steps, d: b.d }) : null;
  }
  // The Straight Road (#95): 2" more along the road at the end of a Standard Move or Run, when the
  // unit is on it and the extra move brings it closer to where it is going.
  function withRoad(s, u, pt, pl) {
    if (!["standard", "run"].includes(pl.action) || !M.roadUnder(s, u)) return pl;
    const r0 = M.simulate(s, u.id, { action: pl.action, steps: pl.steps }); if (!r0.ok) return pl;
    const road = M.roadUnder(s, u), ax = G.forward(road.facing), c0 = U.centre(r0.unit);
    const dir = (pt.x - c0.x) * ax.x + (pt.y - c0.y) * ax.y >= 0 ? 1 : -1;
    const steps = pl.steps.concat([u.order === "closed" ? { t: "road", d: 2 } : { t: "road", d: 2, dir }]);
    const r1 = M.simulate(s, u.id, { action: pl.action, steps }); if (!r1.ok) return pl;
    const c1 = U.centre(r1.unit), dist = c => Math.hypot(pt.x - c.x, pt.y - c.y);
    return dist(c1) < dist(c0) - 0.5 ? Object.assign({}, pl, { steps, d: pl.d + 2 }) : pl;
  }
  // Can a Charge on `t` work, setting distance aside? A player sees whether the path is blocked
  // (a unit that can't be Bumped) and whether the target is straight ahead, so the AI checks the
  // Charge's geometry: with no Alignment turn, then each turn it could make. Only the distance is
  // left to its guess: a plan that fails just for being too far is still declared.
  function chargeLine(s, u, t) {
    const aligns = [null];
    if (u.order === "closed") [15, 30, 45].forEach(d => { aligns.push({ dir: "L", deg: d }); aligns.push({ dir: "R", deg: d }); });
    let far = null;
    for (const align of aligns) {
      const p = SYR_CHARGE.plan(s, u.id, t.id, { align, ahead: true });
      if (p.ok) return { align, side: p.arc || p.side || null, allowance: p.allowance, bumps: p.bumps || [], distance: p.distance };
      if (!far && /too far/.test(p.fail || "")) far = { align, side: null, allowance: p.allowance, distance: p.distance };
    }
    return far;
  }
  const hold = (s, u) => ({ type: "unit/activate", payload: { unit: u.id, plan: { action: canHold(s, u) ? "hold" : "standard", steps: [] } }, say: `${u.name} ${canHold(s, u) ? "Holds" : "stays put"}` });
  const go = (u, pl, why) => ({ type: "unit/activate", payload: { unit: u.id, plan: { action: pl.action, steps: pl.steps } }, say: `${u.name} ${pl.action === "run" ? "Runs" : "moves"} ${pl.d.toFixed(1)}″ ${why}` });

  let debug = null;   // set to [] to collect each activation's scored options (for tuning)
  // ---------- Profiles and scoring (AI-MODE.md, "Behaviour by unit type" and "How a move is chosen") ----------
  const isLight = u => /^(Light|Skirmishing) Cavalry$/.test(u.type);
  // A unit's fighting power, roughly: Unit Strength x Training x armor, scaled by Health left.
  function power(u) {
    const h = u.stats.health || {}, hp = h.hp || 1, left = Math.max(0.1, (hp - (u.damage || 0)) / hp);
    const us = (u.order === "open" && u.stats.unitStrengthOpen != null ? u.stats.unitStrengthOpen : u.stats.unitStrength) || u.modelCount || 1;
    const arm = (u.stats.armor && u.stats.armor.value) || 0;
    return us * (u.stats.training || 5) * (1 + arm / 4) * left;
  }
  // ---------- Weapons against armor: preferred targets and melee weapons (Kevin, 2026-12-28) ----------
  const ARMK = 0.5;   // how much the weapons count against size, Training and armor
  // How well a unit's melee weapons suit an enemy: the chance that one attack does Damage to it, over
  // that of a plain weapon (Accuracy 5, Strength 5). A Mixed Unit's models count by what each carries.
  function dmgChance(w, o) {
    const C = SYR_COMBAT, a = w.ability || "", num = r => +((r.exec(a) || [])[1] || 0), arm = C.armorNow(o, { kind: "melee", strength: +w.strength || 0 }).value;
    const cl = num(/Cleaving Blade \((\d+)\)/), str = (+w.strength || 0) + (cl && (o.type === "Elephant" || arm < cl) ? 2 : 0) - (/-1 Strength against Armor 3 or Greater/.test(a) && arm >= 3 ? 1 : 0);
    const P = v => { const t = C.table(v); return (7 - t.need) / 6 * (1 + 0.1 * t.gain); };
    const sv = C.saveNeed(arm - (/against units with a Shield/i.test(a) && !o.stats.shield ? 0 : num(/Sunder \((\d+)\)/)) - (/Thrusting Blade/.test(a) ? 1 : 0));
    return P(+w.accuracy || 0) * P(str) * (sv ? (sv - 1) / 6 : 1);
  }
  const PLAIN = { accuracy: 5, strength: 5, ability: "" };
  // Everything it strikes with: the front rank, the ranks its Reach adds, and a Collision Hit for each
  // full rank not attacking, over the same unit with plain one-rank weapons. exposed: fighting an enemy
  // on its flank or rear, where a Closed Order unit has neither Reach nor Collision (#86).
  function edge(u, o, exposed) {
    const ws = SYR_MELEE.meleeWeapons(u).filter(w => !/can only (?:use|be used) on Charge/i.test(w.ability)); if (!ws.length) return 0.5;
    const n = u.alive != null ? u.alive : u.modelCount || 1, closed = u.order === "closed", f = closed ? Math.max(1, u.files || 1) : Math.min(6, n), full = closed ? Math.max(1, Math.floor(n / f)) : 1;
    const C = SYR_COMBAT, sv = C.saveNeed(C.armorNow(o, { kind: "melee", strength: 5 }).value), hit = closed && !exposed ? 0.5 * (sv ? (sv - 1) / 6 : 1) : 0;
    const total = (w, p) => { const r = closed && !exposed ? Math.min(full, 1 + (+((/Reach \((\d+)\)/.exec(w.ability || "") || [])[1] || 0))) : 1; return r * f * p + (full - r) * hit; };
    const pen = w => (/With Shield equipped: -1 Accuracy/i.test(w.ability || "") && u.stats.shield ? Object.assign({}, w, { accuracy: +w.accuracy - 1 }) : w);
    const kit = u.stats.kitWeapons || [], ms = (u.models || []).slice(0, closed ? f : 99).filter(m => m.kit), long = l => l.sort((a, b) => b.length - a.length)[0];
    let v = Math.max(0, ...ws.filter(w => !ms.length || !kit.includes(w.name)).map(w => total(w, dmgChance(pen(w), o))));
    if (ms.length) v = Math.max(v, f * ms.reduce((a, m) => { const w = long(ws.filter(x => m.kit.includes(x.name))) || long(ws.filter(x => !kit.includes(x.name))); return a + (w ? dmgChance(pen(w), o) : 0); }, 0) / ms.length + (full - 1) * hit);
    return v / Math.max(0.01, f * dmgChance(PLAIN, o) + (full - 1) * (closed ? 0.5 * (sv ? (sv - 1) / 6 : 1) : 0));
  }
  // Odds of `u` against `o` in melee: fighting power, and how each side's weapons suit the other's armor.
  const odds2 = (u, o, exposed) => power(u) / power(o) * Math.pow(Math.max(0.4, Math.min(2.5, edge(u, o) / Math.max(0.05, edge(o, u, exposed)))), ARMK);
  // Which weapon each of `who`'s units fights a Melee with, and which enemy it strikes: the most Damage
  // expected (for how much that enemy has left), a longer weapon (it strikes first) worth a little more,
  // and a Parrying Blade on Hold worth the Damage it should turn aside.
  function meleeChoices(s, m, who) {
    const X = SYR_MELEE, out = {};
    m.units.map(id => s.units[id]).filter(u => u && u.status === "table" && u.owner === who).forEach(u => {
      const en = SYR_CHARGE.enemiesInContact(s, u), ws = X.usable(s, u).filter(w => !w.problem); if (!en.length || !ws.length) return;
      const hit = (a, w, t) => {
        const ks = X.kitStrikes(s, a, w), all = X.usable(s, a).filter(x => !x.problem);
        const list = ks ? all.filter(x => ks.byWeapon[x.name]) : [w].concat(X.conjunctionWith(s, a, w.name), X.rankPartners(s, a, w.name));
        return list.reduce((sum, x) => { const n = (ks ? ks.byWeapon[x.name] : X.attackers(s, a, x)) * X.perModel(s, a, x);
          const acc = X.meleeAccMods(s, a, t).reduce((q, y) => q + y.v, 0) - (/With Shield equipped: -1 Accuracy/i.test(x.ability) && a.stats.shield ? 1 : 0), st = X.meleeStrMods(s, a, t).reduce((q, y) => q + y.v, 0);
          return sum + n * dmgChance({ accuracy: +x.accuracy + acc, strength: +x.strength + st, ability: x.ability }, t); }, 0);
      };
      // Army Morale its Melee Suppression should cost the enemy: 1 for each hit.
      const supp = (a, w, t) => {
        const ks = X.kitStrikes(s, a, w), all = X.usable(s, a).filter(x => !x.problem), am = X.meleeAccMods(s, a, t).reduce((q, y) => q + y.v, 0);
        return (ks ? all.filter(x => ks.byWeapon[x.name]) : [w]).reduce((sum, x) => { if (!/Melee Suppression/.test(x.ability || "")) return sum; const n = (ks ? ks.byWeapon[x.name] : X.attackers(s, a, x)) * X.perModel(s, a, x), h = SYR_COMBAT.table(+x.accuracy + am); return sum + Math.max(0, n + h.gain) * (7 - h.need) / 6; }, 0);
      };
      let best = null;
      en.forEach(t => {
        const dw = X.usable(s, t).filter(x => !x.problem).sort((a, b) => b.length - a.length)[0], back = dw ? hit(t, dw, u) : 0, left = Math.max(1, t.stats.health.hp - (t.damage || 0));
        ws.forEach(w => {
          const d = hit(u, w, t), first = dw ? (w.length > dw.length ? 1.12 : w.length < dw.length ? 0.9 : 1) : 1;
          const parry = /Parrying Blade/.test(w.ability || "") && u.tokens.action === "hold" ? 0.17 * back : 0;
          // In Army Morale: Damage as a share of what the enemy has left (the shooting estimate's rate), Suppression, and what a parry saves.
          const mineLeft = Math.max(1, u.stats.health.hp - (u.damage || 0));
          const sc = contrib(t) * Math.min(1, 1.4 * d * first / left) + supp(u, w, t) + contrib(u) * Math.min(1, 1.4 * parry / mineLeft) + (en[0] === t ? 0.05 : 0) + 0.001 * w.length;
          if (!best || sc > best.sc) best = { sc, weapon: w.name, target: t.id };
        });
      });
      if (best) out[u.id] = { weapon: best.weapon, target: best.target };
    });
    return out;
  }
  // Weights by role. aggr: how much it wants to close in and fight; caution: how much it fears
  // ending where a stronger enemy can Charge it; minOdds: power ratio it wants before Charging a front.
  const PROFILES = {
    line:    { aggr: 1.0, caution: 0.35, minOdds: 0.8, flank: 0.6 },
    mounted: { aggr: 0.8, caution: 0.7, minOdds: 1.2, flank: 1.2 },
    screen:  { aggr: 0.4, caution: 1.2, minOdds: 1.5, flank: 0.6 },
    shooter: { aggr: 0.2, caution: 1.0, minOdds: 2.0, flank: 0.4 },
    retinue: { aggr: 0.6, caution: 0.6, minOdds: 1.0, flank: 0.8 },
    // Light and Skirmishing Cavalry: harass from outside enemy reach, hunt flanks and fleeing
    // units, bait slower enemies with Feign Retreat; never a fair frontal fight.
    light:   { aggr: 0.45, caution: 1.5, minOdds: 1.6, flank: 1.4 },
  };
  function profile(s, u) {
    const r = role(u);
    const base = isLight(u) ? "light" : /Retinue/.test(u.baseName || u.name) && r === "line" ? "retinue" : r;
    const pf = Object.assign({}, PROFILES[base]);
    // Retinues commit later in the game; everyone gets bolder as the rounds run out.
    if (base === "retinue" && s.round >= 3) pf.aggr = 0.9;
    // (Balance runs, 2026-12-03: both sides stopped just outside each other's Charge reach and
    // waited, so main lines often never met. Bolder by the round, and bolder still when behind.)
    pf.aggr *= 1 + 0.15 * Math.max(0, s.round - 2);
    if (s.round >= 5) pf.minOdds *= 0.8;
    const pa = s.players[u.owner].army, pe = s.players[other(u.owner)].army;
    if (s.round >= 3 && pa.startMorale && pe.startMorale && pa.morale / pa.startMorale < pe.morale / pe.startMorale - 0.05) { pf.aggr *= 1.25; pf.caution *= 0.75; }
    // Low Training: more careful (Break tests are likelier to fail).
    if ((u.stats.training || 5) <= 4) pf.caution *= 1.3;
    // Ambushers lie low until the lines meet (balance runs: 70% were caught by round 3-4).
    if (ambushWait(s, u)) { pf.caution *= 1.6; pf.aggr *= 0.7; }
    return pf;
  }
  // An Ambusher waits until round 4 or the first melee: it only strikes a flank or rear, a unit
  // already Locked in combat, or a fleeing one, and otherwise keeps out of Charge reach.
  const ambushWait = (s, u) => u.deployedAs === "ambush" && s.round < 4 && !foes(s, u.owner).some(o => SYR_CHARGE.locked(s, o));
  // How much danger a unit at pose `v` (a moved copy) is in from enemy Charges before it acts
  // again: each enemy that it guesses could reach it, weighted by how much stronger that enemy is.
  // How an enemy unit `o` could Charge a unit standing at `v`, judged along the straight path a
  // player would picture: null if terrain blocks it (impassable terrain; the Fossa for mounted units),
  // otherwise its reach (difficult ground on the way caps a Charge at Move, the table's own rule for
  // who is affected) and how hard it lands (across a wall a Charge is broken).
  // A Closed Order unit makes at most one Alignment turn (45°) in a Charge and can't About Face,
  // so it can't Charge a unit standing well off to its side or behind it: null.
  function chargeThreat(s, o, v) {
    const a = U.centre(o), b = U.centre(v), L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L < 0.01) return { reach: 2 * cmv(s, o), factor: 1 };
    if (o.order === "closed" && o.tray) {
      const f = G.forward(o.facing), r = G.right(o.facing), dx = b.x - a.x, dy = b.y - a.y;
      const side = Math.max(0, Math.abs(dx * r.x + dy * r.y) - o.tray.w / 2 - 1), ahead = dx * f.x + dy * f.y + o.tray.d / 2;
      if (ahead <= 0 || Math.atan2(side, ahead) > 50 * Math.PI / 180) return null;
    }
    const width = o.order === "closed" ? o.tray.w : 1;
    const path = G.rectCorners((a.x + b.x) / 2, (a.y + b.y) / 2, width, L, G.norm(Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI));
    let factor = 1;
    for (const f of s.terrain.features) {
      if (SYR_TERRAIN.isGround(f) || f.cardId === "lilia" || !G.polysOverlap(path, SYR_TERRAIN.corners(f))) continue;
      if (f.kind === "wall") factor = Math.min(factor, 0.6);
      else if (f.kind === "trench") { if (["Cavalry", "Chariot", "Elephant"].includes(M.family(o.type))) return null; factor = Math.min(factor, 0.7); }
      else if (SYR_TERRAIN.isImpassable(f)) return null;
    }
    const capped = SYR_CHARGE.terrainCap(s, o, [path]).length > 0;
    return { reach: capped ? cmv(s, o) : 2 * cmv(s, o), factor };
  }
  function danger(s, u, v, token) {
    let d = 0;
    const mine = power(u) * (token === "run" ? 0.8 : token === "hold" ? 1.2 : 1);   // Run: -1 Strength; Hold: shields, +1 Break tests
    foes(s, u.owner).forEach(o => {
      if (o.tokens.action === "flee" || o.isWarmachine || SYR_CHARGE.locked(s, o)) return;
      const th = chargeThreat(s, o, v); if (!th) return;
      const g = guess(gap(v, o)), reach = th.reach - (o.order === "closed" ? 0.5 : 0);
      if (g > reach) return;
      d += th.factor * Math.min(3, Math.max(0, power(o) / mine * odds2(o, u) * power(u) / power(o) - 0.9));   // only enemies about as strong or stronger
    });
    return d + shotDanger(s, u, v);
  }
  // Shooting danger: enemy shooters that can see it and reach it, less for the Cover it stands in.
  function shotDanger(s, u, v) {
    let d = 0;
    foes(s, u.owner).forEach(o => {
      const r = maxRange(o); if (r < 8 || o.tokens.action === "flee" || SYR_CHARGE.locked(s, o)) return;
      if (guess(gap(v, o)) > r) return;
      let lof = null; try { lof = SYR_SHOOT.lineOfFire(s, o, v, false); } catch (e) { lof = null; }
      if (lof && lof.blocked) return;
      const cover = lof ? (lof.cover || 0) : 0;
      // A Closed Order shooter shoots into its front arc: to shoot outside it, it must turn first
      // (and shoots On the Move), so a unit off its side or behind it is in less danger.
      const arc = SYR_SHOOT.inFiringArc(o, v) ? 1 : 0.4;
      d += 0.3 * arc * Math.min(2, power(o) / Math.max(1, power(u))) * Math.max(0, 1 - 0.35 * cover);
    });
    return d;
  }
  // How much a Closed Order unit loses when it is caught in the flank or rear: a Phalanx (its rule
  // works only to the front) and long spears most, slow and Unwieldy units more (they can't turn
  // to face in time). Open Order units have no flanks: 0.
  function flankSens(o) {
    if (o.order !== "closed" || o.isWarmachine) return 0;
    const mounted = ["Cavalry", "Chariot", "Elephant"].includes(M.family(o.type));
    return (mounted ? 0.4 : 0.6) + (M.hasRule(o, "Phalanx") ? 0.5 : 0) + (M.hasRule(o, "Reach") ? 0.3 : 0) + (mv(o) <= 5 ? 0.2 : 0) + (M.unwieldy(o) > 0 ? 0.2 : 0);
  }
  // Which arc of the Closed Order enemy `o` a unit at `v` stands in (front for Open Order enemies).
  const arcFrom = (o, v) => o.order === "closed" && o.tray ? SYR_SHOOT.arcOf(o, U.centre(v)) : "front";
  // How well placed a unit at `v` is to fight next activation. Standing in an enemy's flank or rear
  // is worth more, by how much that enemy suffers there (flankSens) and how much this unit likes it.
  // Fighters (not shooters or skirmishers): which enemy is worth going for, and how long it takes.
  const fighter = u => !isRanged(u) && !isLight(u) && ["line", "mounted"].includes(role(u)) && !u.isWarmachine;
  // Worth of fighting `o`: odds, less for a heavy unit chasing skirmishers (they get away and pull it out of line).
  function worth(u, o) {
    if (o.isWarmachine && role(u) !== "mounted") return 0.3;
    const chase = u.order === "closed" && o.order === "open" && /Skirmishing|Light/.test(o.type) ? 0.45 : 1;
    return Math.min(2, odds2(u, o)) * chase * (1 + 0.15 * (o.tokens.break || 0));
  }
  // Activations until a unit standing as `v` could make contact with `o`: 1 = it can Charge now.
  // Counts the turns a Closed Order unit needs to line up (a Charge includes one of up to 45 degrees).
  function eta(s, u, v, o) {
    const g = gap(v, o), m = Math.max(2, mv(u)), reach = 2 * cmv(s, u) - 1;
    if (v.order !== "closed" || !v.tray) return 1 + Math.max(0, g - reach) / (2 * m);
    const a = U.centre(v), b = U.centre(o), f = G.forward(v.facing), r = G.right(v.facing), dx = b.x - a.x, dy = b.y - a.y;
    const side = Math.max(0, Math.abs(dx * r.x + dy * r.y) - v.tray.w / 2), ahead = dx * f.x + dy * f.y + v.tray.d / 2;
    const off = Math.abs(Math.atan2(side, ahead)) * 180 / Math.PI, tc = 1 + M.unwieldy(u);
    const turn = Math.min(Math.ceil(m / 2) + M.unwieldy(u), Math.max(0, off - 40) / 45 * tc), align = off > 8 ? tc : 0;
    return 1 + (turn > 0 ? 0.35 : 0) + (2 * turn + Math.max(0, g + align - reach)) / (2 * m);
  }
  function quarry(s, u) {
    let best = null, bs = -1;
    foes(s, u.owner).forEach(o => { if (o.tokens.action === "flee") return; const x = worth(u, o) * Math.pow(0.6, eta(s, u, u, o) - 1); if (x > bs) { bs = x; best = o; } });
    return best;
  }
  // Is a friend standing on the way from `v` to `o`?
  function wayBlocked(s, u, v, o) {
    const a = U.centre(v), b = U.centre(o), L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 1) return false;
    const w = v.order === "closed" && v.tray ? v.tray.w * 0.8 : 1.5;
    return friendsIn(s, u, G.rectCorners((a.x + b.x) / 2, (a.y + b.y) / 2, w, L, bearing(a, b))).length > 0;
  }
  // Manoeuvres for a Closed Order fighter: turn (or About Face), advance, turn again. Every
  // combination is placed by geometry and ranked by how soon it leads to a Charge; only the best
  // few are checked against the rules (M.simulate), so it finds a way round what is in front of it.
  function routes(s, u, pf) {
    const m = mv(u), tc = 1 + M.unwieldy(u), wheeled = M.family(u.type) === "Chariot", out = [];
    const T = (dir, n) => ({ t: "turn", dir, deg: n });
    const turnTo = (p, dir, deg) => {
      const c = G.rectCorners(p.x, p.y, u.tray.w, u.tray.d, p.facing), a = dir === "R" ? deg : -deg, z = G.rotateAbout({ x: p.x, y: p.y }, dir === "R" ? c[0] : c[1], a);
      return { x: z.x, y: z.y, facing: G.norm(p.facing + a) };
    };
    const one = [15, 30, 45].flatMap(d => [[T("L", d)], [T("R", d)]]), two = wheeled ? [] : [[T("L", 45), T("L", 45)], [T("R", 45), T("R", 45)]];
    const pre = [[]].concat(one, two, [[{ t: "about" }]]), post = [[]].concat(one, two);
    const put = (p, ts) => ts.reduce((q, t) => t.t === "about" ? { x: q.x, y: q.y, facing: G.norm(q.facing + 180) } : turnTo(q, t.dir, t.deg), p);
    [["standard", m], ["run", 2 * m]].forEach(([action, allow]) => {
      if (action === "run" && SYR_CARDS.synaspismos(s, u)) return;
      pre.forEach(a => {
        const about = a.length && a[0].t === "about", ca = about ? Math.ceil(m / 2) + M.unwieldy(u) : a.length * tc, p1 = put({ x: u.x, y: u.y, facing: u.facing }, a);
        (about ? [[]] : post).forEach(b => {
          if (action === "run" && a.length + b.length > 1) return;
          const left = allow - ca - b.length * tc; if (left < 0) return;
          (left < 0.5 ? [0] : [0, 0.35, 0.7, 1]).forEach(k => {
            const d = b.length ? Math.floor(left * k) : Math.round(left * k * 100) / 100;
            if (!d && b.length || !d && !a.length || !d && action === "run") return;
            const f = G.forward(p1.facing), p3 = put({ x: p1.x + f.x * d, y: p1.y + f.y * d, facing: p1.facing }, b);
            if (p3.x < 0 || p3.y < 0 || p3.x > s.board.w || p3.y > s.board.h) return;
            const v = Object.assign({}, u, p3);
            out.push({ action, d, steps: a.concat(d ? [{ t: "fwd", d }] : [], b), sc: prospects(s, u, v, pf, true) + 1.2 * pf.aggr * progress(s, u, v) - (action === "run" ? 0.05 : 0) });
          });
        });
      });
    });
    out.sort((x, y) => y.sc - x.sc);
    const good = [];
    for (let i = 0; i < out.length && i < 70 && good.length < 6; i++) { const r = M.simulate(s, u.id, { action: out[i].action, steps: out[i].steps }); if (r.ok) good.push(Object.assign(out[i], { v: r.unit })); }
    return good;
  }
  function prospects(s, u, v, pf, cheap) {
    if (fighter(u)) {
      let b = 0;
      foes(s, u.owner).forEach(o => {
        if (o.tokens.action === "flee") return;
        const arc = arcFrom(o, v), angle = arc === "rear" ? 0.5 : arc === "front" ? 0 : 0.35;
        const w = worth(u, o) * (1 + pf.flank * angle * flankSens(o)) * Math.pow(0.6, eta(s, u, v, o) - 1);
        if (w > b) b = Math.max(b, cheap || !wayBlocked(s, u, v, o) ? w : 0.55 * w);
      });
      return 0.8 * b * pf.aggr;
    }
    let best = 0;
    foes(s, u.owner).forEach(o => {
      if (o.isWarmachine && role(u) !== "mounted") return;
      const g = guess(gap(v, o)), odds = odds2(u, o);
      const can = g <= 2 * cmv(s, u) - 1;
      const arc = arcFrom(o, v), angle = arc === "rear" ? 0.5 : arc === "front" ? 0 : 0.35;
      const val = (can ? 1 : Math.max(0, 1 - (g - 2 * cmv(s, u)) / 24)) * Math.min(2, odds) * (1 + 0.15 * (o.tokens.break || 0)) * (1 + pf.flank * angle * flankSens(o));
      best = Math.max(best, val * (v.order === "closed" && v.tray && !chargeThreat(s, v, o) ? 0.4 : 1));
    });
    return best * pf.aggr;
  }
  // Shooting value from `v`: in range of something, plus the Accuracy it would shoot at.
  function shotValue(s, u, v, action) {
    if (!isRanged(u) && maxRange(u) < 6) return 0;
    const r = maxRange(u); if (!r) return 0;
    if (action === "run") return 0;
    // In range and with a line of fire: a target behind its own units is no target (balance runs,
    // 2026-12-03: crossbowmen Held all game behind their own line, valuing shots they couldn't take).
    const inRange = foes(s, u.owner).map(o => ({ o, g: guess(gap(v, o)) })).filter(x => x.g <= r).sort((a, b) => a.g - b.g).slice(0, 3)
      .some(x => { let lof = null; try { lof = SYR_SHOOT.lineOfFire(s, v, x.o, false); } catch (e) { return true; } return !(lof && lof.blocked); });
    if (!inRange) return 0;
    // Hold: +1 Accuracy (not under the noHoldShootBonus variant) and no On the Move; moving: -1 (On the Move).
    return (isRanged(u) ? 1.5 : 0.5) * (action === "hold" ? (SYR_STATE.variant(s, "noHoldShootBonus") ? 1.15 : 1.4) : 0.9);
  }
  // Progress: how much closer to the nearest enemy it ends (its own move, so measured exactly),
  // for a ranged unit only until it is in range.
  function progress(s, u, v) {
    if (fighter(u)) { const q = quarry(s, u); if (q) return Math.max(-1, Math.min(1, 1.5 * (eta(s, u, u, q) - eta(s, u, v, q)))); }
    const near = o => Math.min(...foes(s, u.owner).map(x => gap(o, x)));
    const g0 = near(u), g1 = near(v);
    const stop = isRanged(u) ? maxRange(u) * 0.85 : isLight(u) ? Math.max(maxRange(u) * 0.9, 4) : 1;
    return Math.max(-1, Math.min(1, (Math.max(g0, stop) - Math.max(g1, stop)) / (2 * mv(u))));
  }
  // A unit's lane: the strip (its own width) from where it stands toward its nearest enemy, as far
  // as it could Charge. null if there is no enemy.
  function lane(s, u, v) {
    const en = foes(s, u.owner); if (!en.length) return null;
    const o = en.map(e => ({ e, d: gap(v, e) })).sort((a, b) => a.d - b.d)[0];
    const a = U.centre(v), b = U.centre(o.e), L = Math.min(Math.hypot(b.x - a.x, b.y - a.y), 2 * cmv(s, u) + 2);
    if (L < 0.5) return null;
    const ang = Math.atan2(b.x - a.x, -(b.y - a.y)), w = v.order === "closed" && v.tray ? v.tray.w : 2;
    const half = L / 2 + (v.order === "closed" && v.tray ? v.tray.d / 2 : 1);
    const cx = a.x + Math.sin(ang) * half, cy = a.y - Math.cos(ang) * half;
    return G.rectCorners(cx, cy, w, L, G.norm(ang * 180 / Math.PI));
  }
  const friendsIn = (s, u, poly) => R().onTable(s, u.owner).filter(f => f.id !== u.id && U.footprints(f).some(q => G.polysOverlap(q, poly)));
  // Getting into the fight (balance runs, 2026-12-03: about 40% of units never shot or fought):
  // a unit with a friend standing in its lane can't Charge or shoot through it, so it pays to step
  // into a clear lane; and skirmishers and shooters shouldn't park in the lane of a fighting unit
  // behind them.
  function laneScore(s, u, pf, v) {
    const r = role(u);
    let sc = 0;
    if (r !== "screen") {
      const ln = lane(s, u, v);
      if (ln && friendsIn(s, u, ln).some(f => role(f) !== "screen" || r === "shooter")) sc -= 0.35 * Math.max(pf.aggr, isRanged(u) ? 0.6 : 0);
    }
    if (r === "screen" || r === "shooter") {
      const fp = U.footprints(v);
      const blocks = R().onTable(s, u.owner).filter(f => f.id !== u.id && ["line", "mounted"].includes(role(f)) && !SYR_CHARGE.locked(s, f) && gap(f, v) <= 2 * cmv(s, f)).some(f => {
        const ln = lane(s, f, f); return ln && fp.some(q => G.polysOverlap(q, ln));
      });
      if (blocks) sc -= 0.25;
    }
    // Standing in the way of fighting units costs more than the +1 for Holding to shoot is worth.
    if (makesWay(s, u)) sc -= Math.min(1.4, 0.8 * inWayOf(s, u, v).length);
    return sc;
  }
  // The ground a Closed Order unit needs to go straight ahead: its own width (and a little),
  // as far as a Run, or up to its nearest enemy. null for units that aren't going anywhere.
  function wayAhead(s, u) {
    if (u.order !== "closed" || !u.tray || u.isWarmachine || SYR_CHARGE.locked(s, u) || u.tokens.action === "flee") return null;
    const en = nearest(s, u)[0], L = Math.min(2 * mv(u), en ? en.d : 99); if (L < 0.5) return null;
    const c = U.centre(u), f = G.forward(u.facing), h = u.tray.d / 2 + L / 2 + 0.05;
    return G.rectCorners(c.x + f.x * h, c.y + f.y * h, u.tray.w + 0.3, L, u.facing);
  }
  // Fighting units (not shooters) that a unit standing at `v` keeps from going ahead.
  function inWayOf(s, u, v) {
    const fp = U.footprints(v);
    return R().onTable(s, u.owner).filter(f => f.id !== u.id && fighter(f) && gap(f, v) <= 2 * mv(f)).filter(f => { const w = wayAhead(s, f); return w && fp.some(q => G.polysOverlap(q, w)); });
  }
  // Units that shoot or screen are the ones that must make way.
  const makesWay = (s, u) => !u.isWarmachine && !fighter(u);
  // Crowding: ending close beside friends leaves no room to wheel or to get out later (moves may
  // not pass through friends). Balance runs, 2026-12-03: units drifted together toward the same
  // target until they couldn't move at all.
  function crowding(s, u, v) {
    if (u.order !== "closed" && role(u) !== "mounted") return 0;
    let c = 0;
    R().onTable(s, u.owner).forEach(f => {
      if (f.id === u.id || SYR_CHARGE.locked(s, f)) return;
      const d = gap(v, f);
      if (d < 1) c += 0.3; else if (d < 1.5) c += 0.1;
    });
    return Math.min(0.9, c);
  }
  function scoreParts(s, u, pf, v, token) {
    return { prospects: prospects(s, u, v, pf), progress: 1.2 * pf.aggr * progress(s, u, v), shot: shotValue(s, u, v, token), danger: -pf.caution * danger(s, u, v, token), lane: laneScore(s, u, pf, v), crowd: -crowding(s, u, v), terrain: -terrainCost(s, u, v, false) };
  }
  // What standing at `v` in difficult ground costs this unit, from what it really loses there
  // (rulebook, Terrain). Surefooted units pay nothing in their terrain.
  //  - Any Difficult Terrain (Sand included): no +1 Strength from a Charge token, no +1 Accuracy from Hold.
  //  - Stony Plain / Woodland / Marsh: the next move is capped at Move Value (not Open Order
  //    Warriors in a Stony Plain or Woodland), worth most to units that Charge; and each of its own
  //    abilities the terrain negates. No Volley in a Woodland.
  //  - Chariots, Elephants and war engines take hits and Break Tokens every move there: a heavy cost.
  //  - Woodland's Light Cover: in play it is already in shotDanger (the line of fire gives Cover);
  //    for deployment (`deploy`), before the enemy stands anywhere, units that shoot or skirmish
  //    count it as a small gain.
  const NEG_COST = { "Phalanx": 0.2, "Shieldwall": 0.2, "Pavise": 0.2, "Reach": 0.15, "Collision": 0.2, "Momentum": 0.15, "Feign Charge": 0.1, "Feign Retreat": 0.1 };
  function terrainCost(s, u, v, deploy) {
    const gs = [...M.groundsUnder(s, v)].filter(g => !M.surefooted(u, g));
    if (!gs.length) return window.SYR_CARDS && s.turn && SYR_CARDS.downpourChariot(s, v) ? 0.6 : 0;
    return groundCost(u, gs, deploy);
  }
  // The same for a list of ground types the unit isn't Surefooted in, wherever it stands.
  function groundCost(u, gs, deploy) {
    const fam = M.family(u.type), r = role(u), mounted = ["Cavalry", "Chariot", "Elephant"].includes(fam);
    const major = gs.filter(g => ["Stony Plain", "Woodland", "Marsh"].includes(g));
    if (major.length && (["Chariot", "Elephant"].includes(fam) || u.isWarmachine)) return 1.2;
    let c = 0.1;                                                         // Charge / Hold bonuses
    if (gs.includes("Caltrops") && mounted) c += 0.5;                     // hits on every move in
    if (!major.length) return c;
    const openFoot = u.order === "open" && fam === "Warrior";
    if (gs.includes("Marsh") || !openFoot) c += mounted ? 0.3 : r === "line" ? 0.2 : r === "screen" ? 0.1 : 0.05;   // Move-Value cap
    Object.entries(NEG_COST).forEach(([k, w]) => { if (M.hasRule(u, k)) c += w; });
    if (gs.includes("Marsh") && M.hasRule(u, "Evasion")) c += 0.2;
    if (gs.includes("Woodland")) {
      if (M.hasRule(u, "Volley")) c += 0.15;
      if (deploy && (r === "screen" || r === "shooter" || isRanged(u))) c -= 0.15;
    }
    return Math.max(0, c);
  }
  function scoreMove(s, u, pf, cand) {
    const v = cand.v, token = cand.action;
    const bog = terrainCost(s, u, v, false);
    // Defending a wall: touching a wall that stands between it and the nearest enemy (its Charges
    // stop at the wall and are broken). Worth most to line units and shooters, more when Holding.
    let wallSc = 0;
    if (["line", "shooter", "retinue"].includes(role(u)) || u.order === "closed") {
      const fp = U.footprints(v), en = foes(s, u.owner).map(o => ({ o, d: gap(v, o) })).sort((a, b) => a.d - b.d)[0];
      if (en) {
        const vc = U.centre(v), ec = U.centre(en.o);
        const w = s.terrain.features.find(f => f.kind === "wall" && fp.some(q => G.polyDistance(q, SYR_TERRAIN.corners(f)) <= 0.1) && ((f.x - vc.x) * (ec.x - vc.x) + (f.y - vc.y) * (ec.y - vc.y)) > 0);
        if (w) wallSc = token === "hold" ? 0.5 : 0.3;
      }
    }
    return prospects(s, u, v, pf) + 1.2 * pf.aggr * progress(s, u, v) + shotValue(s, u, v, token) - pf.caution * danger(s, u, v, token) - bog + wallSc + laneScore(s, u, pf, v) - crowding(s, u, v);
  }

  const LIGHT_ROUTE = 0.8;   // worth of covering the whole way (or a full Run of it) to a firing place
  // ---------- LIGHT: routes for Open Order skirmishers and shooters ----------
  // Moves may not pass through friends and moveToward only tries straight lines, so an Open Order
  // unit behind its own units, or in range with its line of fire blocked, had no move at all.
  // This looks for places it could shoot from, and the way there round units and impassable terrain.
  // Only Open Order units that shoot (range 6"+); fighters, war engines and trays are untouched.
  const lightRouter = u => u.order === "open" && !u.isWarmachine && ["Warrior", "Cavalry"].includes(M.family(u.type)) && maxRange(u) >= 6;
  // Flood fill on a 1" grid of where the whole formation could stand (it keeps its shape), from
  // where it is now. Returns { path(k), cells: [{ k, dx, dy, len }] }, nearest first.
  function lightField(s, u, lim) {
    const ms = u.models.filter(m => m.x != null);
    // Half the width of a base as it stands (a square turned 45 degrees takes up more room).
    const rad = Math.max(...ms.map(m => { const q = m.facing * Math.PI / 180; return Math.max(m.w, m.d) / 2 * (Math.abs(Math.cos(q)) + Math.abs(Math.sin(q))); })) + 0.05;
    const obs = [];
    R().onTable(s).forEach(o => { if (o.id !== u.id) M.pathBody(o, u).forEach(p => obs.push({ p, b: G.bounds(p), pad: rad + (o.owner === u.owner ? 0 : 1.05) })); });
    s.terrain.features.forEach(f => { if (SYR_TERRAIN.isGround(f) || f.cardId === "lilia" || (f.kind === "wall")) return; const p = SYR_TERRAIN.corners(f); obs.push({ p, b: G.bounds(p), pad: rad }); });
    const sq = (x, y, h) => [{ x: x - h, y: y - h }, { x: x + h, y: y - h }, { x: x + h, y: y + h }, { x: x - h, y: y + h }];
    const spot = new Map();   // one base at one place: shared by the formation's models where they land on the same spot
    const clear = (x, y) => {
      if (x < rad || y < rad || x > s.board.w - rad || y > s.board.h - rad) return false;
      const key = Math.round(x * 20) * 4096 + Math.round(y * 20); if (spot.has(key)) return spot.get(key);
      const ok = !obs.some(o => x > o.b.x0 - o.pad && x < o.b.x1 + o.pad && y > o.b.y0 - o.pad && y < o.b.y1 + o.pad && G.polysOverlap(sq(x, y, o.pad), o.p));
      spot.set(key, ok); return ok;
    };
    const N = 101, id = (i, j) => (i + 50) * N + j + 50, dist = new Map([[id(0, 0), 0]]), prev = new Map(), free = new Map([[id(0, 0), true]]);
    const isFree = (i, j) => { const k = id(i, j); if (!free.has(k)) free.set(k, ms.every(m => clear(m.x + i, m.y + j))); return free.get(k); };
    const open = [[0, 0, 0]], cells = [], done = new Set();
    while (open.length) {
      let b = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[b][0]) b = q;
      const [d, i, j] = open.splice(b, 1)[0], k = id(i, j); if (done.has(k)) continue; done.add(k);
      if (d > (lim || 6 * mv(u)) || d > 60) break;
      cells.push({ k, dx: i, dy: j, len: d });
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
        if (!a && !c || Math.abs(i + a) > 49 || Math.abs(j + c) > 49) continue;
        if (!isFree(i + a, j + c) || (a && c && !(isFree(i + a, j) && isFree(i, j + c)))) continue;
        const k2 = id(i + a, j + c), d2 = d + Math.hypot(a, c); if (d2 < (dist.has(k2) ? dist.get(k2) : 1e9) - 1e-9) { dist.set(k2, d2); prev.set(k2, k); open.push([d2, i + a, j + c]); }
      }
    }
    const at = k => ({ x: Math.floor(k / N) - 50, y: k % N - 50 });
    return { cells, path: k => { const out = [at(k)]; while (prev.has(k)) { k = prev.get(k); out.unshift(at(k)); } return out; } };
  }
  // The unit as a copy moved by (dx, dy).
  const lightAt = (u, dx, dy) => { const v = Object.assign({}, u, { x: u.x + dx, y: u.y + dy }); v.models = u.models.map(m => m.x == null ? m : Object.assign({}, m, { x: m.x + dx, y: m.y + dy })); return v; };
  // Candidate moves: { steps, action, d, gain, why }. gain: inches of the way to the firing place covered.
  function lightRoutes(s, u, hasRun) {
    const r = maxRange(u), en = foes(s, u.owner).filter(o => o.tokens.action !== "flee" && !SYR_SHOOT.meleeShotProblem(s, u, o)); if (!en.length) return [];
    const F = lightField(s, u), goals = [], c0 = U.centre(u);
    // Firing places, nearest first: an enemy at 0.5 to 0.85 of its range with a line of fire. Up to
    // three, well apart, so there is a choice of side. (Reach is judged by eye, as elsewhere.)
    let looks = 0;
    for (const c of F.cells) {
      if (c.len < 1 || looks > 60 || goals.length >= 3) { if (looks > 60 || goals.length >= 3) break; continue; }
      if (goals.some(g => Math.hypot(g.dx - c.dx, g.dy - c.dy) < 8)) continue;
      const cx = c0.x + c.dx, cy = c0.y + c.dy;
      if (!en.some(o => { const q = U.centre(o); return Math.hypot(q.x - cx, q.y - cy) < r + 8; })) continue;
      const v = lightAt(u, c.dx, c.dy), ds = en.map(o => ({ o, g: gap(v, o) }));
      const lo = Math.min(...ds.map(x => x.g)); if (lo < Math.min(3, r * 0.5)) continue;
      const inR = ds.filter(x => x.g <= r * 0.85).sort((a, b) => a.g - b.g).slice(0, 3); if (!inR.length) continue;
      looks++;
      const hit = inR.find(x => { let l = null; try { l = SYR_SHOOT.lineOfFire(s, v, x.o, false); } catch (e) { return false; } return l && !l.blocked; });
      if (hit) goals.push(Object.assign({ o: hit.o }, c));
    }
    const out = [];
    goals.forEach(gl => {
      // Straighten the grid path into as few legs as possible (each leg checked with the table's own rules).
      const P = F.path(gl.k), cost = d => Math.ceil(d - 1e-6);
      const base = (m, dx, dy) => G.rectCorners(m.x + dx, m.y + dy, m.w, m.d, m.facing);
      const legOk = (a, b) => { const v = lightAt(u, a.x, a.y); return !u.models.some(m => m.x != null && M.sweepProblems(s, v, M.hull(base(m, a.x, a.y).concat(base(m, b.x, b.y))), "run", false, []).errors.length); };
      const legs = []; let i = 0;
      while (i < P.length - 1 && legs.length < 6) { let j = P.length - 1; while (j > i + 1 && !legOk(P[i], P[j])) j--; legs.push({ dx: P[j].x - P[i].x, dy: P[j].y - P[i].y }); i = j; }
      const total = legs.reduce((a, l) => a + Math.hypot(l.dx, l.dy), 0);
      ["standard"].concat(hasRun ? ["run"] : []).forEach(action => {
        // As far along the way as the Move goes; a leg that isn't the last rounds up to the inch.
        for (let allow = (action === "run" ? 2 : 1) * mv(u); allow >= 1; allow -= allow > 4 ? 2 : 1) {
          const steps = []; let left = allow, d = 0;
          for (const l of legs) { const L = Math.hypot(l.dx, l.dy), t = Math.min(L, left); if (t < 0.3) break; steps.push({ t: "group", dx: l.dx * t / L, dy: l.dy * t / L }); d += t; left -= cost(t); if (t < L) break; }
          if (!steps.length) return;
          const sim = M.simulate(s, u.id, { action, steps });
          if (sim.ok) { out.push({ action, steps, d, gain: d, total, v: sim.unit, why: `round to a firing place on ${gl.o.name}` }); return; }
        }
      });
    });
    return out;
  }

  // ---------- RAID: Scouts and Ambushers ----------
  // Kevin's way of playing them: a safe spot behind or beside a slow enemy, missiles from outside its
  // real Charge reach, a step away when it turns, and a flank or rear Charge only when it should win.
  // Everything is weighed in Army Morale (what a volley or a Charge should take, less what the enemy
  // should take back), because that is what these units lose or win the game by. Only units deployed
  // by Scout or Ambush use this; the rest of the army plays as before.
  const RK = { volley: 1, next: 0.5, fear: 1, shy: 1, walk: 0.5, soon: 0.25 };
  const raider = u => ["scout", "ambush"].includes(u.deployedAs) && !u.isWarmachine && !u.rtdChild;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const contrib = u => Math.max(8, (u.stats.contribution || 40) - (u.moraleLost || 0));   // Army Morale it can still lose
  const reachP = (R, g) => clamp((1.12 * R - g) / (0.24 * R), 0, 1);                       // chance that something judged `g` away is within `R`
  // What a volley of `a` at `v` should cost v's side: Suppression, and Damage with the Break tests after it.
  // The line of fire is a player's own view; the distance is judged (g). k: { held, moved }.
  function volleyAM(s, a, v, g, k) {
    let best = 0, lof;
    SYR_SHOOT.usableWeapons(s, Object.assign({}, a, { tokens: Object.assign({}, a.tokens, { action: null }) })).forEach(w => {   // (its next activation: no Run token then)
      if (w.problem) return;
      const thrown = /Throwing Weapon/.test(w.ability || ""), P = clamp((1.1 * w.range - g) / (0.2 * w.range), 0, 1); if (!P) return;
      if (lof === undefined) { try { lof = SYR_SHOOT.lineOfFire(s, a, v, false); } catch (e) { lof = null; } }
      if (!lof || lof.blocked) return;
      const n = SYR_SHOOT.modelsWith(a, w.name, thrown ? 2 : null) * SYR_SHOOT.perModel(a, w) * (lof.cover === 3 ? 0.5 : 1);
      const acc = (+w.accuracy || 0) + (g <= w.range / 2 ? 1 : 0) - [0, 1, 2, 2][lof.cover || 0] + (k.held && !SYR_STATE.variant(s, "noHoldShootBonus") ? 1 : 0) - (k.moved && !thrown ? 1 : 0) + (a.tokens.accPen || 0) - (k.evade ? 1 : 0);
      const h = SYR_COMBAT.table(acc), d = SYR_COMBAT.table((+w.strength || 0) + (a.tokens.strPen || 0)), ar = (v.stats.armor && v.stats.armor.value) || 0, sv = SYR_COMBAT.saveNeed(ar);
      const hits = Math.max(0, n + h.gain) * clamp((7 - h.need - (arcFrom(v, a) === "front" && M.hasRule(v, "Phalanx") ? 1 : 0)) / 6, 0, 1);
      const pierce = v.order === "closed" ? +((/Piercing Shot \((\d+)\)/.exec(w.ability || "") || [])[1] || 0) : 0, sup = +((/Massive Suppression \((\d+)\)/.exec(w.ability || "") || [])[1] || 1) * (v.type === "Elephant" ? 2 : 1);
      const dmg = Math.max(0, hits * (1 + pierce) + d.gain) * (7 - d.need) / 6 * (sv ? (sv - 1) / 6 : 1);
      best = Math.max(best, P * (hits * sup + contrib(v) * Math.min(1, (raider(v) ? 1.8 : 1.4) * dmg / Math.max(1, v.stats.health.hp - (v.damage || 0)))));
    });
    return best;
  }
  const eyes = (s, u) => { const e = {}; foes(s, u.owner).forEach(o => { e[o.id] = guess(1); }); return e; };   // one judged distance per enemy, so spots compare fairly
  // What a Charge into `o` should bring: more from a flank and most from the rear (820 logged Charges:
  // 51 Army Morale from the rear, 41 from a flank, 28 from the front, for 8-10 lost).
  function chargeAM(s, u, o, arc) {
    if (o.isWarmachine) return 8;
    const lk = SYR_CHARGE.locked(s, o), odds = odds2(u, o, arc !== "front") * 1.15 * (o.tokens.action === "hold" ? 0.85 : 1), flee = o.tokens.action === "flee";
    if (!flee && odds < (arc === "front" ? 1.2 : lk ? 0.7 : 0.9)) return -5;
    return contrib(o) * (arc === "rear" ? 0.5 : arc === "front" ? 0.27 : 0.4) * Math.min(1.4, Math.sqrt(odds)) * clamp((odds - 0.6) / 0.8, 0.3, 1) - (flee ? 0 : contrib(u) * 0.22 * Math.min(2, 1 / odds) * (lk ? 0.6 : 1));
  }
  // What the enemy should take from the unit standing at `v` before it acts again.
  function raidDanger(s, u, v, token, E, cheap, skip) {
    let keep = 1, shot = 0; const last = s.round >= 6;
    foes(s, u.owner).forEach(o => {
      if (o.id === skip || o.tokens.action === "flee" || last && o.activatedRound === s.round) return;
      const g = gap(v, o) * E[o.id], lk = SYR_CHARGE.locked(s, o), ratio = odds2(o, u) * (token === "run" ? 1.25 : token === "hold" ? 0.85 : 1);
      if (!o.isWarmachine && !lk && ratio > 0.5) {
        const far = 2 * cmv(s, o) + 1, th = g <= far * 1.15 ? chargeThreat(s, o, v) : null;
        const p = th ? reachP(Math.max(1, th.reach - (o.order === "closed" ? 0.5 : 0)), g) * th.factor : 0;
        // Not now, but once it has turned or come closer: could the unit still walk out of its reach?
        // (Walking straight away stops at the board edge; then only sideways, which gains less.)
        let soon = 0;
        if (!p && !last && RK.soon) {
          const a = U.centre(o), b = U.centre(v), L = Math.max(0.1, Math.hypot(b.x - a.x, b.y - a.y)), ex = (b.x - a.x) / L, ey = (b.y - a.y) / L;
          const room = Math.min(ex > 0.01 ? (s.board.w - b.x) / ex : ex < -0.01 ? b.x / -ex : 99, ey > 0.01 ? (s.board.h - b.y) / ey : ey < -0.01 ? b.y / -ey : 99) - 1;
          if (g + Math.max(0.5 * mv(u), Math.min(mv(u), room)) <= 2 * cmv(s, o)) soon = RK.soon;
        }
        const bare = v.order === "closed" && arcFrom(v, o) !== "front" ? 1.5 : 1;   // caught in its own flank or rear
        keep *= 1 - 0.8 * Math.max(p, soon) * Math.min(1, 0.55 * ratio * bare);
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
    const dg = raidDanger(s, u, v, token, E, cheap);
    return RK.volley * shot + left * RK.next * Math.max(shot, charge, wait) - dg - ground - RK.walk * clamp(dn - want, 0, 20) * left;
  }
  // Every place an Open Order unit can walk to round friends and terrain (lightField's flood fill), sorted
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
    const E = eyes(s, u), out = [];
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
      const act = p.plan.action, r = M.simulate(s, u.id, { action: act, steps: p.plan.steps }); if (!r.ok) return;   // (a Hold too: models out of Cohesion by a hair were refused)
      x.sc = raidWorth(s, u, r.unit, act, E, false); out.push(x);
    });
    raidMoves(s, u, E, hasRun).forEach(o => out.push({ sc: raidWorth(s, u, o.v, o.action, E, false), ev: go(u, o, "to a better raiding spot") }));
    return out;
  }
  // A legal Scout or Ambush spot, scored the same way.
  const raidSpot = (s, u, v, E, cheap) => raidWorth(s, u, v, "hold", E, cheap);

  // One unit's activation. Returns a list of choices, best first: the caller tries them in order
  // until the reducer accepts one (a Charge it may not declare, a move that turns out blocked).
  function activation(s, u) {
    const near = nearest(s, u);
    if (!near.length) return [hold(s, u)];
    const pf = profile(s, u), reach = 2 * cmv(s, u), hasRun = !SYR_CARDS.synaspismos(s, u);
    const scored = [];
    // Charges: odds (power, the +1 Strength of a Charge), a flank or rear, a target close to breaking;
    // a failed Charge costs Army Morale, so it must think it reaches with a little to spare.
    if (!u.isWarmachine) {
      near.map(n => Object.assign({ g: guess(n.d) }, n)).filter(n => n.g <= reach - 0.25).forEach(n => {
        const c = chargeLine(s, u, n.o); if (!c) return;
        // Its real allowance (terrain it stands in can cap a Charge at its Move: a player sees that),
        // less the Alignment turn's 1" (+ Unwieldy), must cover its guess with a little to spare.
        const allow = c.allowance != null ? c.allowance : reach;
        if (c.distance != null && c.distance > n.d) n.g = guess(c.distance);
        if (n.g > allow - (c.align ? 1 + M.unwieldy(u) : 0) - 0.25) return;
        const flank = c.side && c.side !== "front", fleeing = n.o.tokens.action === "flee";
        const odds = odds2(u, n.o, flank) * 1.15 * (n.o.tokens.action === "hold" ? 0.85 : 1);
        const theyCan = 2 * cmv(s, n.o) >= n.d && !n.o.isWarmachine;   // it could Charge us next turn anyway
        if (!fleeing && !flank && odds < (theyCan ? Math.min(pf.minOdds, 0.85) : pf.minOdds)) return;
        // A flank or rear Charge must still win the Melee: the target loses Reach and Collision (#86),
        // but its models in contact strike back. Probe games (2026-12-05): below 0.9 odds, flank and
        // rear Charges won 7 Melees of 27; at 0.9 or more, 24 of 27 (Ambushers mostly lost them in round 1).
        if (!fleeing && flank && odds < (SYR_CHARGE.locked(s, n.o) ? 0.7 : 0.9)) return;
        if (ambushWait(s, u) && !fleeing && !flank && !SYR_CHARGE.locked(s, n.o)) return;   // an Ambusher strikes only an exposed target
        // Bumps: shoving its own unit out of line costs; brushing an enemy screen aside helps a little.
        const bumpSc = (c.bumps || []).reduce((a, bp) => { const b = s.units[bp.unit]; return a + (b && b.owner === u.owner ? -0.4 : 0.15); }, 0);
        const sc = bumpSc + 1.2 * pf.aggr * Math.min(2.5, odds) + (flank ? pf.flank : 0) + (theyCan ? 0.3 : 0) + 0.2 * (n.o.tokens.break || 0) + (fleeing ? 1 : 0) - 0.3 * Math.max(0, n.g - (reach - 2));
        scored.push({ sc, arc: c.side || "front", ev: { type: "unit/charge", payload: { unit: u.id, target: n.o.id, align: c.align, ahead: true, packed: true }, say: `${u.name} Charges ${n.o.name}${flank ? ` in the ${c.side}` : ""}${c.align ? ` (Alignment turn ${c.align.dir === "L" ? "left" : "right"} ${c.align.deg}°)` : ""}` } });
      });
      // Feign Charge and Feign Retreat (AI-MODE.md): on contact the enemy loses Army Morale equal to
      // this unit's Unit Strength and may take Break Tokens; then it pulls back up to its Move with a
      // Run token. Worth it when that Army Morale matters and nothing fast and strong can catch it
      // afterwards. A Feign Retreat may also goad the target out of line.
      [["Feign Retreat", "retreat"], ["Feign Charge", "charge"]].forEach(([rule, kind]) => {
        if (!M.hasRule(u, rule) || M.negatedIn(s, u, rule)) return;
        near.map(n => Object.assign({ g: guess(n.d) }, n)).filter(n => n.g <= mv(u) - 0.25 && n.o.tokens.action !== "flee" && !SYR_CHARGE.locked(s, n.o)).forEach(n => {
          const p = SYR_CHARGE.plan(s, u.id, n.o.id, { feign: kind, ahead: true });
          if (!p.ok && !/too far/.test(p.fail || "")) return;
          const us = (u.order === "open" && u.stats.unitStrengthOpen != null ? u.stats.unitStrengthOpen : u.stats.unitStrength) || 0;
          const frac = us / Math.max(1, s.players[n.o.owner].army.startMorale || 1);
          // Caught afterwards: enemies that could reach it where it ends (about its Move back from here).
          const safe = mv(u) + Math.max(0, n.d);
          let risk = 0;
          foes(s, u.owner).forEach(o => { if (o.isWarmachine || o.tokens.action === "flee") return; if (2 * cmv(s, o) >= safe + gap(u, o) - n.d) risk += Math.max(0, power(o) / (power(u) * 0.8) - 0.7); });
          const sc = 1.0 + 12 * frac + (kind === "retreat" && n.o.order === "closed" ? 0.3 : 0) - pf.caution * Math.min(2, risk);
          scored.push({ sc, ev: { type: "unit/charge", payload: { unit: u.id, target: n.o.id, feign: kind, ahead: true, packed: true }, say: `${u.name} makes a ${rule} on ${n.o.name}` } });
        });
      });
    }
    // Moves: toward the nearest enemy (Standard, Run, or half a Standard Move), or toward the best
    // charge target for mounted units; and Hold. Each is scored where it would end.
    const t = fighter(u) && quarry(s, u) || (role(u) === "mounted" ? near.slice().sort((a, b) => power(a.o) / (a.d + 6) - power(b.o) / (b.d + 6))[0] : near[0]).o;
    const tc = U.centre(t), g = guess(gap(u, t));
    const want = isRanged(u) ? g - maxRange(u) * 0.85 : g - 1.5;
    const tries = [["standard", want], ["standard", Math.min(want, mv(u) / 2)]];
    if (hasRun) tries.push(["run", want]);
    // Aim at the target, or 30° either side of it (round a friend in the way, or onto a flank).
    const c0 = U.centre(u), aims0 = [0, -30, 30].map(a => { const r = a * Math.PI / 180, dx = tc.x - c0.x, dy = tc.y - c0.y; return { x: c0.x + dx * Math.cos(r) - dy * Math.sin(r), y: c0.y + dx * Math.sin(r) + dy * Math.cos(r) }; });
    // Also: round to either flank of the target (mounted and light units), and straight back.
    const flankPts = (role(u) === "mounted" || isLight(u)) && t.order === "closed" ? [1, -1].map(sd => { const r = G.right(t.facing), half = t.tray.w / 2 + 4; return { x: tc.x + r.x * half * sd, y: tc.y + r.y * half * sd }; }) : [];
    // A fighting unit with a friend in its lane may also step well aside (60°) into a clear one.
    const ln0 = ["line", "mounted"].includes(role(u)) ? lane(s, u, u) : null;
    const aside = ln0 && friendsIn(s, u, ln0).some(f => role(f) !== "screen") ? [-60, 60].map(a => { const r = a * Math.PI / 180, dx = tc.x - c0.x, dy = tc.y - c0.y; return { x: c0.x + dx * Math.cos(r) - dy * Math.sin(r), y: c0.y + dx * Math.sin(r) + dy * Math.cos(r) }; }) : [];
    // A shooter or skirmisher in the way of a fighting unit: straight to either side, out of it.
    if (makesWay(s, u) && inWayOf(s, u, u).length) [-90, 90].forEach(a => {
      const fc = u.order === "closed" ? u.facing : bearing(c0, tc), d = G.forward(fc + a), one = mv(u);
      [one / 2, one].forEach(w => { const pl = moveToward(s, u, "standard", { x: c0.x + d.x * 30, y: c0.y + d.y * 30 }, w); if (!pl) return;
        const q = M.simulate(s, u.id, { action: pl.action, steps: pl.steps }); if (!q.ok) return;
        scored.push({ sc: scoreMove(s, u, pf, { v: q.unit, action: "standard" }), ev: go(u, pl, `${a < 0 ? "left" : "right"}, clearing the way`) }); });
    });
    // Advancing on the enemy army as a whole: straight ahead (no turn, so a Closed Order unit keeps
    // its whole Move), and toward the middle of the enemy's battle line. Without these a battle line
    // wheeled after the nearest enemy, often light cavalry out on a flank, and its turns ate the Move
    // (balance runs, 2026-12-03: line units made 1" moves and Held for whole games).
    const advance = [];
    if (!isRanged(u) || g > maxRange(u)) {
      const fw = G.forward(u.order === "closed" ? u.facing : bearing(c0, tc));
      advance.push({ x: c0.x + fw.x * 30, y: c0.y + fw.y * 30 });
      const body = foes(s, u.owner).filter(o => o.order === "closed" && !isLight(o));
      if (body.length) advance.push(body.reduce((a, o) => { const c = U.centre(o); return { x: a.x + c.x / body.length, y: a.y + c.y / body.length }; }, { x: 0, y: 0 }));
    }
    const aims = aims0.concat(flankPts, aside, advance);
    const labels = ["", ", bearing left", ", bearing right"].concat(flankPts.length ? [", round its right flank", ", round its left flank"] : [], aside.length ? [", stepping aside left", ", stepping aside right"] : [], advance.length ? [" (advancing straight ahead)", " (advancing on the enemy line)"] : []);
    const seen = new Set();
    // Back off from the nearest enemy (the threat), not from the target it was heading for.
    // (Aimed well beyond its Move: the mirror of the threat's centre was too close when the threat was
    // near, so a unit 1" from an enemy backed off 0.4". Probe games, 2026-12-05.)
    const thc = U.centre(near[0].o), awayD = Math.max(0.01, Math.hypot(c0.x - thc.x, c0.y - thc.y));
    const awayPt = { x: c0.x + (c0.x - thc.x) / awayD * 30, y: c0.y + (c0.y - thc.y) / awayD * 30 };
    // (Backing off only when it's in danger where it stands.)
    if (danger(s, u, u, u.tokens.action) > 0.2) ["standard"].concat(hasRun ? ["run"] : []).forEach(action => {
      const pl = moveToward(s, u, action, awayPt, action === "run" ? 2 * mv(u) : mv(u)); if (!pl) return;
      const r = M.simulate(s, u.id, { action: pl.action, steps: pl.steps }); if (!r.ok) return;
      scored.push({ sc: scoreMove(s, u, pf, { v: r.unit, action }), ev: go(u, pl, `back, away from ${near[0].o.name}`) });
    });
    tries.forEach(([action, w]) => aims.forEach((pt, k) => {
      const pl = moveToward(s, u, action, pt, w); if (!pl) return;
      const key = JSON.stringify(pl.steps).slice(0, 200); if (seen.has(key)) return; seen.add(key);
      const r = M.simulate(s, u.id, { action: pl.action, steps: pl.steps }); if (!r.ok) return;
      const lab = labels[k] || "", why = lab.startsWith(" (") ? lab.slice(2, -1) : `toward ${t.name}${lab}`;
      scored.push({ sc: scoreMove(s, u, pf, { v: r.unit, action }), ev: go(u, pl, why) });
    }));
    if (fighter(u) && u.order === "closed" && u.tray) routes(s, u, pf).forEach(o => {
      const key = JSON.stringify(o.steps).slice(0, 200); if (seen.has(key)) return; seen.add(key);
      scored.push({ sc: scoreMove(s, u, pf, { v: o.v, action: o.action }), ev: go(u, o, `manoeuvring (${o.steps.map(x => x.t === "fwd" ? x.d + "\u2033" : x.t === "about" ? "about face" : x.dir + x.deg).join(", ")})`) });
    });
    else if (u.order === "closed" && !u.isWarmachine) near.slice(0, 3).forEach(n => {
      const c = U.centre(n.o), diff = norm180(bearing(c0, c) - u.facing), ad = Math.abs(diff); if (ad < 10) return;
      const dir = diff > 0 ? "R" : "L", pres = [];
      if (ad > 100) { pres.push([{ t: "about" }]); const l = 180 - ad; if (l > 10) pres.push([{ t: "about" }, { t: "turn", dir: dir === "R" ? "L" : "R", deg: Math.round(Math.min(45, l)) }]); }
      if (ad <= 135) { const st = []; let left = ad; while (left > 5 && st.length < 3) { const d = Math.min(45, left); st.push({ t: "turn", dir, deg: Math.max(1, Math.round(d)) }); left -= d; pres.push(st.slice()); } }
      pres.forEach(pre => [0, Math.max(0, n.d - 1.5)].forEach(w => {
        let steps = pre, r = null, dd = 0;
        if (w <= 0) { if (!(r = M.simulate(s, u.id, { action: "standard", steps })).ok) return; }
        else {
          let lo = 0, hi = Math.min(w, mv(u)); r = null;
          for (let i = 0; i < 7; i++) { const mid = i ? (lo + hi) / 2 : hi, st = pre.concat([{ t: "fwd", d: Math.round(mid * 100) / 100 }]), q = M.simulate(s, u.id, { action: "standard", steps: st }); if (q.ok) { lo = mid; r = q; steps = st; dd = mid; if (!i) break; } else hi = mid; }
          if (!r || dd < 0.3) return;
        }
        const key = JSON.stringify(steps).slice(0, 200); if (seen.has(key)) return; seen.add(key);
        scored.push({ sc: scoreMove(s, u, pf, { v: r.unit, action: "standard" }), ev: go(u, { action: "standard", steps, d: dd }, `turning to face ${n.o.name}`) });
      }));
    });
    // Closed Order sidestep (#87, Standard Move, 2" of allowance per 1"): into a clear lane when a
    // friend blocks the way ahead, or across to bring the target straight ahead (lining up a Charge),
    // then forward with what is left. Scored like any move.
    sideOptions(s, u, t, ln0, g).forEach(o => {
      const key = JSON.stringify(o.steps).slice(0, 200); if (seen.has(key)) return; seen.add(key);
      const r = M.simulate(s, u.id, { action: "standard", steps: o.steps }); if (!r.ok) return;
      scored.push({ sc: scoreMove(s, u, pf, { v: r.unit, action: "standard" }), ev: go(u, { action: "standard", steps: o.steps, d: o.d }, o.why) });
    });
    // an Open Order shooter with nothing it can shoot from here looks for a way round to a
    // firing place. Its progress is the way covered, not the straight distance (going round a friend
    // brings it no closer), and only counts beyond what scoreMove already gave it.
    if (lightRouter(u) && !shotValue(s, u, u, "hold")) {
      const routes = lightRoutes(s, u, hasRun);
      routes.forEach(o => {
        const sc = scoreMove(s, u, pf, { v: o.v, action: o.action }), P = Math.min(1, o.gain / Math.min(2 * mv(u), Math.max(1, o.total)));
        scored.push({ sc: sc + LIGHT_ROUTE * P - 1.2 * pf.aggr * Math.max(0, progress(s, u, o.v)), ev: go(u, o, o.why) });
      });
    }
    if (canHold(s, u)) scored.push({ sc: scoreMove(s, u, pf, { v: u, action: "hold" }), ev: hold(s, u) });
    if (raider(u)) { const rs = raidChoices(s, u, scored, hasRun); if (rs.length) { scored.length = 0; rs.forEach(x => scored.push(x)); } }   // Scouts and Ambushers
    scored.sort((a, b) => b.sc - a.sc);
    if (debug) debug.push({ round: s.round, unit: u.name, type: u.type, near: +near[0].d.toFixed(1), nearName: near[0].o.name, opts: scored.map(x => `${x.sc.toFixed(2)} ${x.ev.say}`) });
    // A little variety: now and then take a close second.
    if (scored.length > 1 && scored[1].sc > scored[0].sc - 0.1 && rnd() < 0.25) scored.splice(0, 2, scored[1], scored[0]);
    const out = scored.map(x => x.ev);
    out.push(hold(s, u));
    // Fallbacks, for a unit that can't Hold and can't end where it stands (within 1" of an enemy
    // without being Locked, e.g. after a Push): back off, else Charge the nearest enemy whatever
    // the odds (found by the 2000-point AI vs AI sweep: the AI ran out of choices).
    const away = { x: 2 * c0.x - tc.x, y: 2 * c0.y - tc.y };
    ["standard", "run"].forEach(action => { if (action === "run" && !hasRun) return; const pl = moveToward(s, u, action, away, 3); if (pl) out.push(go(u, pl, `away from ${t.name}`)); });
    if (!u.isWarmachine) near.slice(0, 3).forEach(n => { const c = chargeLine(s, u, n.o); if (c) out.push({ type: "unit/charge", payload: { unit: u.id, target: n.o.id, align: c.align, ahead: true, packed: true }, say: `${u.name} Charges ${n.o.name} (no better choice)` }); });
    return out;
  }

  // Sidestep plans for a Closed Order foot or cavalry unit: [{ steps, d, why }].
  function sideOptions(s, u, t, ln0, g) {
    if (u.order !== "closed" || u.isWarmachine || ["Chariot", "Elephant", "Warmachine"].includes(M.family(u.type))) return [];
    const m = mv(u), out = [], c0 = U.centre(u), tc = U.centre(t), rt = G.right(u.facing), fw = G.forward(u.facing);
    const off = (tc.x - c0.x) * rt.x + (tc.y - c0.y) * rt.y, ahead = (tc.x - c0.x) * fw.x + (tc.y - c0.y) * fw.y;
    const ks = [];
    // A friend (not a screen that will clear off) in the lane ahead: 1" or 2" either way.
    if (ln0 && friendsIn(s, u, ln0).some(f => role(f) !== "screen")) [1, 2].forEach(k => ["L", "R"].forEach(dir => ks.push({ k, dir, why: `sidestepping ${dir === "L" ? "left" : "right"} into a clear lane` })));
    // The target ahead but off to one side: step across so it is straight ahead.
    const k = Math.min(Math.floor(m / 2 * 2) / 2, Math.round(Math.abs(off) * 2) / 2);
    if (ahead > 0 && Math.abs(off) > 0.75 && Math.abs(off) < Math.abs(ahead) && k >= 0.5) ks.push({ k, dir: off < 0 ? "L" : "R", why: `sidestepping ${off < 0 ? "left" : "right"} to line up on ${t.name}` });
    const want = isRanged(u) ? g - maxRange(u) * 0.85 : g - 1.5;
    ks.forEach(({ k, dir, why }) => {
      const side = { t: "side", dir, d: k };
      if (!M.simulate(s, u.id, { action: "standard", steps: [side] }).ok) return;
      out.push({ steps: [side], d: k, why });
      // Then forward with what is left (the sidestep, not the last part, rounds up).
      const rest = Math.min(want, m - 2 * Math.ceil(k - 1e-6));
      if (rest <= 0.25) return;
      const ok = d => M.simulate(s, u.id, { action: "standard", steps: [side, { t: "fwd", d }] }).ok;
      let d = rest;
      if (!ok(d)) { let lo = 0, hi = rest, f = 0; for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (ok(mid)) { lo = mid; f = mid; } else hi = mid; } d = f; }
      if (d > 0.25) out.push({ steps: [side, { t: "fwd", d: Math.round(d * 100) / 100 }], d: k + d, why: `${why}, then forward` });
    });
    return out;
  }

  // ---------- Shooting Step ----------
  function shooting(s, u) {
    const out = [];
    const md = u.shotMode && u.shotMode.round === s.round ? u.shotMode : null;
    if (md && md.kind === "fleeing" && md.canRally) out.push({ type: "unit/rally", payload: { unit: u.id, target: u.id }, say: `${u.name} tries to Rally itself` });
    if (SYR_SHOOT.canShoot(s, u)) {
      const ws = SYR_SHOOT.usableWeapons(s, u).filter(w => !w.problem).sort((a, b) => (b.range || 0) - (a.range || 0));
      const held = u.tokens.action === "hold";
      // Parthian Shot and Locked-in-Combat throws may only target one enemy, or those it touches.
      const only = md && md.kind === "parthian" ? [md.target] : md && md.kind === "locked" ? SYR_CHARGE.enemiesInContact(s, u).map(o => o.id) : null;
      const targets = foes(s, u.owner).filter(o => (!only || only.includes(o.id)) && (only || !SYR_SHOOT.meleeShotProblem(s, u, o))).map(o => ({ o, g: guess(gap(u, o)) })).sort((a, b) => (b.o.tokens.break >= 3) - (a.o.tokens.break >= 3) || a.g - b.g);
      // a Scout or Ambusher shoots the target it should hurt most, among those it can see and has in its arc.
      if (raider(u) && !only) {
        targets.forEach(x => { x.am = SYR_SHOOT.inFiringArc(u, x.o) ? volleyAM(s, u, x.o, x.g, { held, moved: !held }) * (x.o.tokens.break >= 2 ? 1.2 : 1) : 0; });
        const hot = targets.filter(x => x.am > 0).sort((a, b) => b.am - a.am); if (hot.length) targets.splice(0, targets.length, ...hot);
      }
      for (const tg of targets) {
        for (const w of ws) {
          const volley = held && M.hasRule(u, "Volley") && tg.g > w.range && tg.g <= w.range * 1.5;
          if (tg.g > w.range * (volley ? 1.5 : 1)) continue;
          const aim = held && !volley && M.hasRule(u, "Aim");
          out.push({ type: "unit/shoot", payload: { unit: u.id, target: tg.o.id, weapon: w.name, aim, volley }, say: `${u.name} shoots ${tg.o.name}${aim ? " (Aim)" : volley ? " (Volley)" : ""}` });
        }
        if (out.length > 3) break;
      }
    }
    SYR_PSYCH.rallyTargets(s, u).forEach(t => out.push({ type: "unit/rally", payload: { unit: u.id, target: t.id }, say: `${u.name} Rallies ${t.name}` }));
    out.push({ type: "unit/holdFire", payload: { unit: u.id }, say: `${u.name} holds its fire` });
    return out;
  }

  // ---------- Combat Phase ----------
  function combatMove(s, p) {
    const cb = s.turn.combat, m = cb.melees.find(x => x.id === cb.pending.melee), out = [];
    m.units.map(id => s.units[id]).filter(u => u && u.status === "table" && u.owner === p && u.order === "closed").forEach(u => {
      const f = SYR_CHARGE.enemiesInContact(s, u).find(o => !SYR_CHARGE.disciplined(o) && !U.enginePolys(o).length);   // Disciplined units and war engines can't be Pushed
      if (f) out.push({ type: "melee/move", payload: { melee: m.id, kind: "push", unit: u.id, target: f.id, dist: 2, followUp: true }, say: `${u.name} Pushes ${f.name}` });
    });
    out.push({ type: "melee/move", payload: { melee: m.id, kind: "none" }, say: "makes no Combat Move" });
    return out;
  }

  // ---------- Setup and deployment ----------
  // Rules of thumb (AI-MODE.md, Deployment): the battle line in the center, Cavalry, Chariots and
  // Elephants on the wings, skirmishers in front, shooters just behind the line.
  function role(u) {
    const fam = M.family(u.type);
    if (["Cavalry", "Chariot", "Elephant"].includes(fam) && !/Skirmishing/.test(u.type)) return "mounted";
    if (/Skirmishing/.test(u.type)) return "screen";
    if (u.isWarmachine || (isRanged(u) && u.order === "closed")) return "shooter";
    return "line";
  }
  // The whole army's deployment, planned at once so the battle line uses the width of the board:
  // one line with the strongest units in the middle, shooters at its ends (not behind it, where
  // their own line blocks their shots), mounted units outside them, skirmishers in front over the
  // gaps. Only units that don't fit in one line stand in a second line, behind the gaps.
  // Returns { unitId: { x, row } }: x is the unit's centre, row how far its front stands back from
  // the front of the deployment zone. (Found by the balance runs: the old unit-by-unit placement
  // bunched lines in the middle and started 41% of units behind a friend, many of which never fought.)
  const DEPLOY_OK = 0.25;   // terrainCost a unit accepts where it deploys (Sand yes, a Stony Plain no for a line unit)
  function deployPlan(s, p) {
    const W = s.board.w, all = Object.values(s.units).filter(u => u.owner === p && SYR_SETUP.modeOf(s, u) === "deploy");
    const D = {};
    all.forEach(u => {
      if (u.order === "closed") D[u.id] = { w: u.tray.w, d: u.tray.d };
      else { const b = G.bounds(U.layoutOpen(u, 0, 0, 0)); D[u.id] = { w: b.x1 - b.x0 + u.base.w, d: b.y1 - b.y0 + u.base.d }; }
    });
    const by = r => all.filter(u => role(u) === r).sort((a, b) => power(b) - power(a));
    const line = by("line"), shooters = by("shooter"), mounted = by("mounted"), screens = by("screen");
    // The line goes on the widest stretch of ground across the zone that its units are willing to
    // stand on (terrainCost: a Sand flat is fine, a Stony Plain caps a line's Charges), so the
    // line is laid out where they will really stand. Probed with a 1" tray along the line's depth,
    // as the strongest Closed Order line unit.
    let lo = 0, hi = W;
    const probeU = line.find(u => u.order === "closed") || all.find(u => u.order === "closed");
    if (probeU) {
      const z = SYR_SETUP.zone(s, p), bottom = s.players[p].edge === "bottom", y = (bottom ? z.y0 : z.y1) + (bottom ? 1 : -1) * 3;
      const clear = x => { const v = JSON.parse(JSON.stringify(probeU)); v.status = "table"; v.tray = { w: 1, d: 1 }; Object.assign(v, { x, y, facing: bottom ? 0 : 180 }); return terrainCost(s, probeU, v, true) <= DEPLOY_OK; };
      let run = null, best = null;
      for (let x = 0.5; x <= W - 0.5; x += 1) {
        if (clear(x)) { run = run ? [run[0], x] : [x, x]; if (!best || run[1] - run[0] > best[1] - best[0]) best = run.slice(); } else run = null;
      }
      if (best && best[1] - best[0] >= W * 0.4) { lo = Math.max(0, best[0] - 0.5); hi = Math.min(W, best[1] + 0.5); }
    }
    // At least 1.5" between units: moves may not pass through friends, so a unit packed tighter
    // can't wheel without its corners hitting its neighbours, and sits out the battle.
    const room = hi - lo - 1, mid = (lo + hi) / 2, minGap = 1.5, maxGap = 4;
    const out = {};
    // A Stony Plain or Woodland (or for long-range shooters, a Marsh) in the zone is the place for Open Order foot (and units Surefooted
    // there): it doesn't cap their Charges as it caps Closed Order troops', Woodland gives them
    // Light Cover, and it leaves the open ground to the battle line. Laid out from its inner edge,
    // so skirmishers in a wood don't shoot out through more than 6" of it.
    const maj = s.terrain.major;
    if (maj && maj.rect && ["Stony Plain", "Woodland", "Marsh"].includes(maj.type)) {
      const z = SYR_SETUP.zone(s, p), bottom = s.players[p].edge === "bottom", r = maj.rect;
      const fy = bottom ? z.y0 : z.y1, depthOk = bottom ? r.y0 <= fy + 0.5 && r.y1 >= fy + 3 : r.y1 >= fy - 0.5 && r.y0 <= fy - 3;
      const x0 = Math.max(0.5, r.x0), x1 = Math.min(W - 0.5, r.x1);
      if (depthOk && x1 - x0 >= 4) {
        // Long-range foot shooters too (Volley, or 18"+): they don't Charge, so the cap costs them
        // nothing, Woodland gives them Cover, and their range still reaches the fight (they only
        // lose the +1 Accuracy of Holding there).
        const longShot = u => role(u) === "shooter" && !u.isWarmachine && M.family(u.type) === "Warrior" && (M.hasRule(u, "Volley") || maxRange(u) >= 18);
        // A Marsh caps everyone's moves, so only shooters that stand and shoot go there (enemies
        // charging them are capped too), and not those whose Phalanx, Shieldwall or Pavise it negates.
        const marsh = maj.type === "Marsh", keepsRules = u => !["Phalanx", "Shieldwall", "Pavise"].some(k => M.hasRule(u, k));
        const fits = u => M.surefooted(u, maj.type) || (marsh ? longShot(u) && keepsRules(u) : (u.order === "open" && M.family(u.type) === "Warrior") || longShot(u));
        const fromInner = Math.abs(x1 - W / 2) < Math.abs(x0 - W / 2);   // the inner edge is the one nearer the middle
        let used = 0;
        for (const grp of [screens, shooters, line]) for (const u of grp.slice()) {
          if (!fits(u) || used + D[u.id].w > x1 - x0) continue;
          const cx = fromInner ? x1 - used - D[u.id].w / 2 : x0 + used + D[u.id].w / 2;
          out[u.id] = { x: cx, row: 0.2, terrain: true }; used += D[u.id].w + 1;
          grp.splice(grp.indexOf(u), 1);
        }
      }
    }
    const wid = us => us.reduce((a, u) => a + D[u.id].w, 0) + minGap * Math.max(0, us.length - 1);
    // Too wide for one line: the weakest line units step back first (at least two stay in front),
    // then the weakest shooters, then the weakest mounted units.
    const second = [];
    for (const grp of [line, shooters, mounted]) while (grp.length > (grp === line ? 2 : 0) && wid(line.concat(shooters, mounted)) > room) second.push(grp.pop());
    // Centre outward: line units alternate either side of the middle, then shooters, then mounted.
    // Flanks come from the Major Terrain (Kevin, 2026-12-03): the battle line spans nearly the whole
    // board, so Scouts, Ambushers and flanking foot come through the terrain on its side. The line
    // units that suffer most from a flank attack (flankSens: Phalanxes, pikes, slow units) take the
    // middle of the line, and the least sensitive its end on the terrain's side: each slot's exposure
    // is its distance from the middle of the line units, half as much again on the terrain's side.
    const row = [];
    [line, shooters, mounted].forEach(grp => grp.forEach(u => { if (row.length % 2) row.unshift(u); else row.push(u); }));
    const side = maj && maj.rect && maj.location === "Left" ? -1 : maj && maj.rect && maj.location === "Right" ? 1 : 0;
    const slots = row.map((u, i) => i).filter(i => line.includes(row[i]));
    if (slots.length > 1) {
      const c = slots.reduce((a, i) => a + i, 0) / slots.length;
      const exposure = i => Math.abs(i - c) * (side && Math.sign(i - c) === side ? 1.5 : 1) + (side && Math.sign(i - c) === side ? 0.01 : 0);
      const bySens = line.slice().sort((a, b) => flankSens(b) - flankSens(a) || power(b) - power(a));
      slots.slice().sort((a, b) => exposure(a) - exposure(b)).forEach((i, k) => { row[i] = bySens[k]; });
    }
    const sumW = row.reduce((a, u) => a + D[u.id].w, 0);
    const gap = row.length > 1 ? Math.max(minGap, Math.min(maxGap, (room - sumW) / (row.length - 1))) : 0;
    let x = mid - (sumW + gap * (row.length - 1)) / 2;
    const gaps = [];
    row.forEach((u, i) => { out[u.id] = { x: x + D[u.id].w / 2 }; x += D[u.id].w; if (i < row.length - 1) { gaps.push(x + gap / 2); x += gap; } });
    if (!gaps.length) gaps.push(mid - 6, mid + 6);
    const byCentre = gaps.slice().sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    // Rows: skirmishers at the very front, the line just behind them, the second line behind that.
    const screenD = Math.max(0, ...screens.map(u => D[u.id].d));
    // Room to move: 2.5" behind the skirmishers (so the line can advance before they clear off) and
    // 2" in front of the second line (so both can wheel).
    const lineRow = screens.length ? Math.min(5, screenD + 2.5) : 0.5;
    const frontD = Math.max(0, ...row.map(u => D[u.id].d));
    row.forEach(u => { out[u.id].row = lineRow; });
    second.forEach((u, i) => { out[u.id] = { x: byCentre[i % byCentre.length], row: Math.min(lineRow + frontD + 2, 12 - D[u.id].d - 0.2), second: true }; });
    screens.forEach((u, i) => {
      const xs = screens.length <= byCentre.length ? byCentre[i] : lo + (hi - lo) * (i + 1) / (screens.length + 1);
      out[u.id] = { x: xs, row: 0.2 };
    });
    return out;
  }
  // A legal deployment pose for `u`, searched from the spot the army's plan gives it, or null.
  function deployPose(s, u, mode) {
    if (mode === "scout" || mode === "ambush") return forwardPose(s, u, mode);
    const p = u.owner, z = SYR_SETUP.zone(s, p), bottom = s.players[p].edge === "bottom", f = bottom ? 0 : 180, W = s.board.w;
    const r = role(u), plan = deployPlan(s, p)[u.id] || { x: W / 2, row: 2.5 };
    const wantX = plan.x;
    // Its planned depth first, then near it, then anywhere in the zone.
    const pref = [plan.row, plan.row + 1, Math.max(0.2, plan.row - 1), plan.row + 2.5];
    const rows = pref.concat([0.2, 1.5, 3, 4.5, 6, 7.5, 9, 10.5].filter(x => !pref.includes(x)));
    const front = bottom ? z.y0 : z.y1, inward = bottom ? 1 : -1;
    const xs = []; for (let dx = 0; dx <= W; dx += 1) { xs.push(wantX + dx); if (dx) xs.push(wantX - dx); }
    // Near its planned spot first (up to 6" aside, its planned depth then the others), and only then
    // anywhere: sliding a whole row's width takes another unit's place in the line.
    const near = xs.filter(x => Math.abs(x - wantX) <= 6);
    const tries = [];
    // Units keep out of ground that costs them much (terrainCost) if there is room elsewhere,
    // unless the plan put them in the terrain on purpose.
    const bad = v => plan.terrain ? false : terrainCost(s, u, v, true) > DEPLOY_OK;
    for (const avoid of [true, false]) {
      for (const row of rows) for (const x of near) tries.push([avoid, row, x]);
      for (const row of rows) for (const x of xs) tries.push([avoid, row, x]);
    }
    for (const [avoid, row, x] of tries) {
      if (x < 1 || x > W - 1) continue;
      const v = JSON.parse(JSON.stringify(u)); v.status = "table";
      let pose;
      if (u.order === "closed") { const y = front + inward * (row + u.tray.d / 2); pose = { x, y, facing: f }; Object.assign(v, pose); }
      else {
        const lay = U.layoutOpen(u, x, 0, f), b = G.bounds(lay), h = b.y1 - b.y0 + u.base.d;
        const y = front + inward * (row + h / 2);
        pose = { x, y, facing: f, models: U.layoutOpen(u, x, y, f) };
        v.models.forEach((m, i) => Object.assign(m, pose.models[i])); const c = U.centre(v); v.x = c.x; v.y = c.y; v.facing = f;
      }
      if (avoid && bad(v)) continue;
      if (!SYR_SETUP.deployProblems(s, v, "deploy").length) return pose;
    }
    return null;
  }
  // ---------- Setup cards (AI-CARDS.md: the setup cards the AI plays) ----------
  // How many enemy units could Charge a unit standing at `v` next round: their Charge reach (2x Move,
  // capped at Move by difficult ground on the way, as chargeThreat judges it) covers the gap.
  // Balance runs (eighth playtest): Ambushers placed within 12" of the enemy were destroyed in 89%
  // of games and Scouts 3/4 of their range away in 64%, within reach of several enemies at once.
  function threats(s, u, v) {
    let n = 0;
    foes(s, u.owner).forEach(o => {
      if (o.isWarmachine || o.tokens.action === "flee") return;
      const th = chargeThreat(s, o, v); if (th && th.reach >= gap(v, o)) n++;
    });
    return n;
  }
  // Scouts and Ambushers (Kevin, 2026-12-03, from his own games): the best of the legal spots, scored by
  //  - safety: the enemy shooters that could shoot it (shotDanger), and the enemy units that could Charge it next round (chargeThreat: difficult ground on
  //    the way caps a Charge at Move, and a Closed Order unit can't Charge what is off its side or
  //    behind it), weighted by their strength; spots in reach of more than one are kept only if
  //    there is nothing else;
  //  - the angle: standing in a Closed Order enemy's flank or rear within reach of its next moves,
  //    by how much that enemy suffers there (flankSens: a Phalanx or pikes most);
  //  - shooting: about three-quarters of its range from the nearest enemy, for units that shoot;
  //  - ground: Major Terrain costs foot units little here (a Marsh too: it caps the enemies that
  //    would chase them as much as it caps them, and an infantry unit is still quicker than a
  //    phalanx), while Chariots, Elephants and cavalry pay the full terrainCost.
  function forwardPose(s, u, mode) {
    const p = u.owner, bottom = s.players[p].edge === "bottom", f = bottom ? 0 : 180, W = s.board.w, H = s.board.h;
    const en = foes(s, p);
    if (!en.length) return null;
    const ecs = en.map(o => U.centre(o));
    // Units deploy facing any direction (#91): a Scout or Ambusher faces the nearest enemy (to 15°),
    // so its target is ahead of it for a Charge and inside its firing arc to shoot.
    const faceAt = (x, y) => {
      const c = ecs.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      return G.norm(Math.round(bearing({ x, y }, c) / 15) * 15);
    };
    const ghost = (x, y, fc) => {
      const v = JSON.parse(JSON.stringify(u)); v.status = "table";
      let pose;
      if (u.order === "closed") { pose = { x, y, facing: fc }; Object.assign(v, pose); }
      else { pose = { x, y, facing: fc, models: U.layoutOpen(u, x, y, fc) }; v.models.forEach((m, i) => Object.assign(m, pose.models[i])); const cc = U.centre(v); v.x = cc.x; v.y = cc.y; v.facing = fc; }
      return { pose, v };
    };
    const poseAt = (x, y, fc) => {
      const t = ghost(x, y, fc == null ? faceAt(x, y) : fc);
      return SYR_SETUP.deployProblems(s, t.v, mode).length ? null : t;
    };
    // Teutoburg: the Ambusher must touch the card's Dense Brush (setup.js), which a grid almost never
    // hits exactly, so the game stalled in the Ambush step. Its spots are found around the brush
    // instead: every 10°, the unit slid in toward the brush until it just touches it.
    const tbBrush = mode === "ambush" && (u.grantFlags || []).includes("teutoburg") && s.terrain.features.find(f => f.owner === p && f.cardId === "teutoburg");
    const r = maxRange(u), pf = profile(s, u), foot = !["Cavalry", "Chariot", "Elephant"].includes(M.family(u.type)) && !u.isWarmachine;
    const E = eyes(s, u);   // spots are scored in Army Morale (raidSpot), a quick look first and the best 40 in full
    const score = v => {
      if (!u.isWarmachine) return { th: 0, v, sc: raidSpot(s, u, v, E, true) };
      let th = 0, risk = 0, opp = 0;
      const gs = en.map(o => gap(v, o)), dn = Math.min(...gs);
      en.forEach((o, i) => {
        if (o.isWarmachine || o.tokens.action === "flee") return;
        const t = chargeThreat(s, o, v);
        if (t && gs[i] <= t.reach) { th++; risk += t.factor * Math.min(2, Math.max(0.3, power(o) / power(u))); }
        else if (gs[i] <= 2 * cmv(s, o) + mv(o)) risk += 0.1;   // a move and a Charge away
        const arc = arcFrom(o, v);
        // Only a flank it could win a Charge into (the 0.9 odds activation() wants for one).
        if (arc !== "front" && gs[i] <= 3 * mv(u) + 2 && power(u) * 1.15 / power(o) >= 0.9) opp = Math.max(opp, (arc === "rear" ? 1 : 0.7) * flankSens(o) * Math.min(1.5, power(o) / power(u) + 0.5) * (gs[i] <= 2 * cmv(s, u) ? 1 : 0.6));
      });
      const shoot = r >= 6 ? Math.max(0, 1 - Math.abs(dn - 0.75 * r) / 8) * (isRanged(u) ? 1 : 0.6) : 0;
      const ground = terrainCost(s, u, v, true) * (foot ? 0.3 : 1);
      // Shooting danger too (ninth playtest: an Ambusher placed in front of archers was shot dead in
      // round 2): each enemy shooter in range with a line of fire, less for Cover (shotDanger).
      const shotRisk = 2 * shotDanger(s, u, v);
      return { th, sc: pf.flank * opp + shoot - ground - pf.caution * 0.6 * (risk + shotRisk) - 0.03 * Math.max(0, dn - (mode === "scout" ? 12 : 2)) };
    };
    // Every legal spot on a 2" grid, then the best one's neighbours on a 1" grid.
    const seen = new Map();
    const at = (x, y, fc) => {
      const k = x + "," + y + (fc == null ? "" : "," + fc); if (seen.has(k)) return seen.get(k);
      let out = null;
      if (x >= 0.5 && x <= W - 0.5 && y >= 0.5 && y <= H - 0.5) {
        const dc = Math.min(...ecs.map(c => Math.hypot(c.x - x, c.y - y)));
        // Centre distances bound the gaps: a Scout must be over 12" from every enemy, an Ambusher within 12" of one
        // (a Teutoburg Ambusher goes by the brush instead).
        if (!(mode === "scout" && dc < 12) && !(mode === "ambush" && dc > 22 && !tbBrush)) {
          const t = poseAt(x, y, fc);
          if (t) out = Object.assign({ pose: t.pose }, score(t.v));
        }
      }
      seen.set(k, out); return out;
    };
    const pick = () => { let best = null; seen.forEach(c => { if (c && (!best || (c.th <= 1) - (best.th <= 1) > 0 || ((c.th <= 1) === (best.th <= 1) && (c.th <= 1 ? c.sc > best.sc : c.th < best.th || (c.th === best.th && c.sc > best.sc))))) best = c; }); return best; };
    if (tbBrush) {
      const bc = SYR_TERRAIN.corners(tbBrush), cx = bc.reduce((a, q) => a + q.x, 0) / bc.length, cy = bc.reduce((a, q) => a + q.y, 0) / bc.length;
      const gapTo = v => Math.min(...U.footprints(v).map(fp => G.polyDistance(fp, bc)));
      for (let a = 0; a < 360; a += 10) {
        const dx = Math.sin(a * Math.PI / 180), dy = -Math.cos(a * Math.PI / 180), fc = faceAt(cx + dx * 8, cy + dy * 8);
        let lo = 0, hi = 30;
        if (gapTo(ghost(cx + dx * hi, cy + dy * hi, fc).v) <= 0.02) continue;
        for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (gapTo(ghost(cx + dx * m, cy + dy * m, fc).v) > 0.02) hi = m; else lo = m; }
        at(+(cx + dx * hi).toFixed(4), +(cy + dy * hi).toFixed(4), fc);
      }
      const best = pick();
      if (debug && best) debug.push({ unit: u.name, mode: "ambush (Teutoburg)", at: [+best.pose.x.toFixed(1), +best.pose.y.toFixed(1)], th: best.th, sc: +best.sc.toFixed(2) });
      return best ? best.pose : null;
    }
    for (let x = 1; x <= W - 1; x += 2) for (let y = 1; y <= H - 1; y += 2) at(x, y);
    const full = () => { if (u.isWarmachine) return; [...seen.values()].filter(c => c && c.v).sort((a, b) => b.sc - a.sc).slice(0, 40).forEach(c => { if (!c.full) { c.full = 1; c.sc2 = raidSpot(s, u, c.v, E, false); } }); seen.forEach(c => { if (c && c.v) c.sc = c.full ? c.sc2 : -999; }); };
    full();
    let best = pick();
    if (!best) return null;
    const bx = best.pose.x, by = best.pose.y;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const c = at(Math.round(bx) + dx, Math.round(by) + dy); if (c && c.v && !c.full) { c.full = 1; c.sc = raidSpot(s, u, c.v, E, false); } }
    best = pick();
    if (debug) debug.push({ unit: u.name, mode, at: [+best.pose.x.toFixed(1), +best.pose.y.toFixed(1)], th: best.th, sc: +best.sc.toFixed(2) });
    return best.pose;
  }
  // Where a terrain card's feature wants to go, then the nearest spot the table accepts.
  function featurePose(s, p, cid) {
    const T = SYR_TERRAIN.FEATURES[cid]; if (!T) return null;
    const z = SYR_SETUP.zone(s, p), bottom = s.players[p].edge === "bottom", W = s.board.w, H = s.board.h;
    const front = bottom ? z.y0 : z.y1, dy = bottom ? -1 : 1;   // dy: toward the enemy
    const k = s.terrain.features.filter(f => f.owner === p && f.cardId === cid).length;
    const spread = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 7;
    let want;
    if (T.place === "own") want = { x: W / 2 + spread, y: front - dy * (T.kind === "marker" ? 1 : 2) };
    else if (T.place === "within6") want = { x: W / 2 + spread, y: front + dy * 3 };
    else if (T.place === "trenchStart") want = { x: W / 2 + 8, y: front };
    else if (T.place === "road") want = { x: W / 2 - 10, y: H / 2 };
    else if (T.place === "anywhere") want = { x: W / 2, y: (front + H / 2) / 2 };
    else if (cid === "monument") want = { x: W / 2, y: front + dy * 4 };
    else if (T.ground === "Marsh" || T.ground === "Stony Plain") want = { x: W / 2, y: H / 2 + dy * 6 };   // slow the enemy, on its side of the field
    else want = { x: W / 2, y: H / 2 };
    const facings = T.rotate === false || T.facingEnemy || T.place === "road" ? [0] : [0, 90];
    const cands = [];
    for (let dx = -14; dx <= 14; dx += 0.5) for (let dyy = -14; dyy <= 14; dyy += 0.5) facings.forEach(fc => cands.push({ x: want.x + dx, y: want.y + dyy, facing: fc, d: Math.hypot(dx, dyy) + (fc ? 0.3 : 0) }));
    cands.sort((a, b) => a.d - b.d);
    // A Rolling Wagon stops at once in a Marsh, Stony Plain or Woodland: keep its first few inches clear.
    const asChariot = { type: "Chariot", owner: p, stats: { rules: [], custom: {} } };
    const laneBad = f => { if (cid !== "rolling-wagons") return false; const fw = G.forward(f.facing), lane = G.rectCorners(f.x + fw.x * (f.d / 2 + 2), f.y + fw.y * (f.d / 2 + 2), f.w, 4 + f.d, f.facing); return [...M.terrainTouched(s, [lane], asChariot)].some(g => ["Marsh", "Stony Plain", "Woodland"].includes(g)); };
    for (const pass of [true, false]) for (const c of cands) {
      const f = SYR_SETUP.makeFeature(s, p, cid, c, 9999);
      if (pass && laneBad(f)) continue;
      if (!SYR_SETUP.checkFeature(s, f).length) return { x: c.x, y: c.y, facing: c.facing };
    }
    return null;
  }
  // Setup cards the AI plays, and when: terrain cards on its terrain turn, deployment cards while
  // declaring, Spy always, Night March against more shooting. Not: Oblique Advance, The Serpent Array
  // (positional judgment) and Sappers (it lets enemy Obstacles stand).
  const SETUP_AI = {
    "spy": () => true,
    // (Before deployment nothing is on the table yet, so it counts every unit in each army.)
    "night-march": (s, p) => { const n = q => Object.values(s.units).filter(u => u.owner === q && isRanged(u)).length; return n(other(p)) > n(p); },
  };
  ["muriq-tidnim", "monument", "field-wall", "watchtower", "dense-brush", "rolling-wagons", "flaming-pigs", "crumbled-ruins", "flooded-field", "prepared-ground", "fossa", "lilia", "chinampas", "the-straight-road", "phocian-wall", "alpm", "magos-ambush", "hidden-ravine", "vanguard", "kadesh-ambush", "aruna-road", "teutoburg", "wagon-laager"].forEach(id => { SETUP_AI[id] = () => true; });
  // A setup card play for `p` now, or null.
  function setupCardPlay(s, p) {
    const c = s.players[p] && s.players[p].cards; if (!c || !c.hand) return null;
    for (const slot of c.hand) {
      const cid = c.deck[slot], ok = SETUP_AI[cid], def = SYR_SETUP.SETUP_CARDS[cid];
      if (!ok || !def || SYR_SETUP.cardPlayable(s, p, slot)) continue;
      if (!ok(s, p)) continue;
      let targets;
      if (def.grant) {
        // The grant goes to its fastest eligible units (Scouts and Ambushers want to get stuck in).
        const el = SYR_SETUP.grantTargets(s, p, def.grant).sort((a, b) => mv(b) - mv(a));
        if (!el.length) continue;
        targets = el.slice(0, def.grant.max).map(u => u.id);
      }
      if (def.feature && !featurePose(s, p, cid)) continue;
      const name = (SYR_SETUP.card(cid) || { name: cid }).name;
      return { type: "cards/play", payload: { player: p, slot, targets }, say: `plays ${name}` };
    }
    return null;
  }
  // Rolling Wagons: release them at the start of an Activation Phase when an enemy unit stands in
  // a wagon's lane, within 18" in front of it.
  function wagonRelease(s, p) {
    const t = s.turn;
    if (s.phase !== "activation" || !t || t.activating || s.players[p].wagonsReleased) return null;
    if (!["p1", "p2"].every(q => t.orders[q] && t.orders[q].next === 1 && !t.orders[q].passesUsed)) return null;
    const ws = s.terrain.features.filter(f => f.cardId === "rolling-wagons" && f.owner === p);
    if (!ws.length) return null;
    // A wagon's lane: its width, 18" straight ahead. It's worth releasing if an enemy unit is in the
    // lane and no friendly unit is in it nearer the wagon (a wagon that touches a friend is wasted).
    const hit = ws.some(w => {
      const fw = G.forward(w.facing), mid = { x: w.x + fw.x * (w.d / 2 + 9), y: w.y + fw.y * (w.d / 2 + 9) };
      const lane = G.rectCorners(mid.x, mid.y, w.w, 18, w.facing);
      const dist = o => { const c = U.centre(o); return (c.x - w.x) * fw.x + (c.y - w.y) * fw.y; };
      const inLane = o => U.footprints(o).some(q => G.polysOverlap(q, lane));
      const enemy = foes(s, p).filter(inLane).map(dist), friend = R().onTable(s, p).filter(inLane).map(dist);
      return enemy.length && (!friend.length || Math.min(...enemy) < Math.min(...friend));
    });
    return hit ? { type: "cards/releaseWagons", payload: { player: p }, say: "releases the Rolling Wagons" } : null;
  }
  // Flaming Pigs and Fire Oxen: set them alight at the start of an Activation Phase when an enemy
  // unit is within 11" of one of them (pigs: one it can see) and no friendly unit is nearer it.
  function beastRelease(s, p) {
    const t = s.turn;
    if (s.phase !== "activation" || !t || t.activating) return null;
    if (!["p1", "p2"].every(q => t.orders[q] && t.orders[q].next === 1 && !t.orders[q].passesUsed)) return null;
    for (const [cid, flag, nm] of [["flaming-pigs", "pigsReleased", "Flaming Pigs"], ["alpm", "oxenReleased", "Fire Oxen"]]) {
      if (s.players[p][flag]) continue;
      const bs = s.terrain.features.filter(f => f.cardId === cid && f.owner === p);
      const good = bs.some(f => { const bt = SYR_CARDS.beastTarget(s, f, p, cid === "flaming-pigs"), e = bt && bt.unit; if (!e) return false; const mp = [SYR_TERRAIN.corners(f)], de = Math.min(...U.footprints(e).map(z => G.polyDistance(z, mp[0]))); if (de > 11) return false; return !R().onTable(s, p).some(o => Math.min(...U.footprints(o).map(z => G.polyDistance(z, mp[0]))) < de); });
      if (good) return { type: "cards/releaseBeasts", payload: { player: p, card: cid }, say: `sets the ${nm} alight` };
    }
    return null;
  }

  // How much a Major Terrain of this type and location favours player p: what it costs the enemy's
  // army minus what it costs p's, each unit weighted by its share of its army's points. The first
  // four come from 819 AI vs AI games (91 pairings, each type at the side and in the centre, and no
  // terrain), the last two from Kevin (2026-12-29; the games neither show nor rule them out):
  //  - what the ground costs the unit where it stands (groundCost);
  //  - Chariots and Elephants 1 more in every type, Sand too: it takes room they need;
  //  - units that live by shooting 1 more in a Woodland, which blocks their long shots;
  //  - other Open Order foot 1 less at the side: they use it to come round the flank;
  //  - units Surefooted in this type pay nothing and count 0.3 as a gain: pick ground they like;
  //  - all of it counts a quarter more in the centre, where more units have to fight in it: a side
  //    the ground is bad for puts it at the side, a side it is good for puts it in the centre.
  function majorValue(s, p, type, location) {
    const cost = side => {
      const us = Object.values(s.units).filter(u => u.owner === side), pts = u => u.stats.points || 0;
      const total = us.reduce((a, u) => a + pts(u), 0) || 1;
      return us.reduce((a, u) => {
        const fam = M.family(u.type), wheels = ["Chariot", "Elephant"].includes(fam), ranged = isRanged(u);
        let c = M.surefooted(u, type) ? -0.3 : groundCost(u, [type], false);
        if (wheels) c += 1;
        else if (type === "Woodland" && ranged) c += 1;
        if (location !== "Center" && u.order === "open" && fam === "Warrior" && !ranged) c -= 1;
        return a + c * pts(u);
      }, 0) / total;
    };
    return (cost(other(p)) - cost(p)) * (location === "Center" ? 1.25 : 1);
  }
  // Player p's choice of the Major Terrain. The First Player (nothing chosen yet) picks whichever of
  // the type or the location leaves it best off after the opponent's best answer; the other player
  // picks the best of what is left. Choices about as good as the best (NEAR) are picked at random.
  function majorChoice(s, p) {
    const m = s.setup.major, NEAR = 0.03, near = os => { const top = Math.max(...os.map(o => o.v)), good = os.filter(o => o.v >= top - NEAR); return good[Math.floor(rnd() * good.length)]; };
    const types = m.type ? [m.type] : SYR_TERRAIN.MAJOR_TYPES, places = m.location ? [m.location] : SYR_TERRAIN.MAJOR_LOCATIONS;
    const val = (t, l) => majorValue(s, p, t, l);
    const byType = types.map(t => ({ what: "type", value: t, v: (m.location ? Math.max : Math.min)(...places.map(l => val(t, l))) }));
    const byPlace = places.map(l => ({ what: "location", value: l, v: (m.type ? Math.max : Math.min)(...types.map(t => val(t, l))) }));
    return near(m.type ? byPlace : m.location ? byType : byType.concat(byPlace));
  }

  // Setup steps for `mine` players; `shared` also covers steps that are both players'.
  function setup(s, mine, shared) {
    const st = s.setup, step = st.step, fp = s.firstPlayer, op = other(fp || "p1");
    if (step === "armies") return shared && s.players.p1.army && s.players.p2.army ? [{ type: "setup/begin", payload: {}, say: "begins setup" }] : null;
    if (step === "major") {
      const m = st.major;
      const p = m.decider ? other(m.decider) : fp;
      if (!mine(p)) return null;
      const c = majorChoice(s, p);
      return [{ type: "setup/major", payload: { player: p, what: c.what, value: c.value }, say: `chooses the Major Terrain ${c.what}` }];
    }
    if (step === "hands") {
      // Command card play comes later: pick the first cards (AI-MODE.md: AI lists get AI-friendly decks).
      for (const p of ["p1", "p2"]) if (mine(p) && !s.players[p].cards.hand) {
        // Cards its mercenaries need, then cards it knows how to play (AI-CARDS.md), then the rest in deck order.
        const deck = s.players[p].cards.deck, n = Math.min(3, deck.length), req = SYR_SETUP.requiredSlots(s, p);
        const order = deck.map((cid, i) => i).sort((a, b) => req.includes(b) - req.includes(a) || easyCard(deck[b]) - easyCard(deck[a]) || a - b);
        return [{ type: "cards/pickHand", payload: { player: p, hand: order.slice(0, n) }, say: "picks its hand" }];
      }
      return null;
    }
    // A feature waiting to be placed, or an enemy Obstacle it may answer with Sappers (it doesn't).
    if (st.pendingPlacement) {
      const pp = st.pendingPlacement; if (!mine(pp.player)) return null;
      const pose = featurePose(s, pp.player, pp.cardId);
      return pose ? [{ type: "terrain/place", payload: Object.assign({ player: pp.player }, pose), say: `places ${(SYR_TERRAIN.FEATURES[pp.cardId] || {}).name || pp.cardId}` }] : null;
    }
    if (st.pendingObstacle) { const q = other(st.pendingObstacle.player); return mine(q) ? [{ type: "cards/respond", payload: { player: q, slot: null }, say: "lets the Obstacle stand" }] : null; }
    if (step === "terrain") {
      const q = st.terrainTurn; if (!mine(q)) return null;
      const c = setupCardPlay(s, q);
      return (c ? [c] : []).concat([{ type: "terrain/pass", payload: { player: q }, say: "places no more terrain" }]);
    }
    if (step === "declare" || step === "after") {
      for (const p of ["p1", "p2"]) if (mine(p) && !st.ready[p]) {
        const out = [];
        if (step === "declare") {
          const c = setupCardPlay(s, p); if (c) out.push(c);
          // Scout, Ambush and Reserve declarations, one unit at a time, toward the army's plan.
          const plan = declarePlan(s, p), sayMode = { scout: "Scout", ambush: "Ambush", reserve: "wait in Reserve", deploy: "deploy normally" };
          const u = SYR_SETUP.unitsOf(s, p).find(x => x.status !== "table" && SYR_SETUP.modeOf(s, x) !== (plan[x.id] || "deploy"));
          if (u) out.push({ type: "deploy/declare", payload: { unit: u.id, mode: plan[u.id] || "deploy" }, say: `${u.name} will ${sayMode[plan[u.id] || "deploy"]}` });
        }
        out.push({ type: "setup/ready", payload: { player: p }, say: step === "declare" ? "is ready to deploy" : "is ready" });
        return out;
      }
      return null;
    }
    if (/First$/.test(step)) return mine(fp) ? [{ type: "deploy/chooseFirst", payload: { player: fp, first: op }, say: "lets the other player deploy first" }] : null;
    if (["deploy", "scout", "ambush"].includes(step)) {
      const p = st.turn; if (!p || !mine(p)) return null;
      if (st.pending) return [{ type: "deploy/confirm", payload: { player: p }, say: `confirms ${s.units[st.pending].name}` }, { type: "unit/unplace", payload: { unit: st.pending }, say: "takes the unit back" }];
      const order = { line: 0, mounted: 1, shooter: 2, screen: 3 };
      const list = SYR_SETUP.toPlace(s, p, step).slice().sort((a, b) => order[role(a)] - order[role(b)]);
      const out = [];
      // Light Warriors with a Skirmish Captain deploy in Open Order: switch first.
      const toOpen = list.find(u => u.order === "closed" && u.type === "Light Warrior" && u.canChooseOrder && (u.stats.chars || []).includes("Skirmish Captain"));
      if (toOpen) return [{ type: "unit/setOrder", payload: { unit: toOpen.id, order: "open" }, say: `${toOpen.name} takes Open Order (Skirmish Captain)` }];
      // Light Warriors that Scout or Ambush go in Open Order: no wheeling, no flanks, Evasion.
      const raidOpen = step !== "deploy" && list.find(u => u.order === "closed" && u.type === "Light Warrior" && u.canChooseOrder);
      if (raidOpen) return [{ type: "unit/setOrder", payload: { unit: raidOpen.id, order: "open" }, say: `${raidOpen.name} takes Open Order` }];
      for (const u of list) { const pose = deployPose(s, u, step); if (pose) { out.push({ type: "unit/place", payload: Object.assign({ unit: u.id }, pose), say: `deploys ${u.name}` }); break; } }
      // No good spot found for any of them: any legal one, or Reserve if there is none (#109).
      if (!out.length && step !== "deploy" && list.length) {
        const u = list[0], spot = SYR_SETUP.findSpot(s, u, step);
        out.push(spot ? { type: "unit/place", payload: Object.assign({ unit: u.id }, spot), say: `deploys ${u.name}` }
          : { type: "deploy/reserve", payload: { player: p, unit: u.id }, say: `${u.name} has no legal spot and goes into Reserve` });
      }
      // No good spot found for any of them: any legal one, or Reserve if there is none (#109).
      if (!out.length && step !== "deploy" && list.length) {
        const u = list[0], spot = SYR_SETUP.findSpot(s, u, step);
        out.push(spot ? { type: "unit/place", payload: Object.assign({ unit: u.id }, spot), say: `deploys ${u.name}` }
          : { type: "deploy/reserve", payload: { player: p, unit: u.id }, say: `${u.name} has no legal spot and goes into Reserve` });
      }
      if (step === "deploy" && st.byes[p] > 0) out.push({ type: "deploy/bye", payload: { player: p }, say: "takes a Bye" });
      return out.length ? out : null;
    }
    return null;
  }

  // ---------- Deployment declarations and Reserves ----------
  // The army's declarations: { unitId: "scout" | "ambush" | "reserve" } (the rest deploy normally),
  // within the shared 25% limit for Reserve, Scout and Ambush (#88).
  //  - Scouts Scout (their spot is chosen out of the Charge reach of more than one enemy unit).
  //  - Ambush puts a unit within 12" of an enemy (Ambush units were destroyed in 89% of games,
  //    eighth playtest, when the AI placed them in front of the enemy): foot Ambushers always (they
  //    go behind or beside the enemy line now), mounted ones only when at most one enemy unit could
  //    Charge 10" or more, or when a card's brush places them (Mago's, Teutoburg).
  //  - Reserves: fast flankers (light cavalry, or mounted units with Move 11+), then units that
  //    would stand in the second line anyway, shooters first (they do well from a side edge).
  //    Not war engines, nor units with the Commander, Army Musician or Standard Bearer.
  function declarePlan(s, p) {
    const all = SYR_SETUP.unitsOf(s, p).filter(u => u.status !== "table"), limit = SYR_SETUP.reserveCheck(s, p).limit;
    const plan = {}; let used = 0;
    const take = (u, mode) => { const c = u.stats.points || 0; if (used + c > limit) return false; plan[u.id] = mode; used += c; return true; };
    // Mounted Scouts wait in Reserve instead (round robins 4-6: Pródromoi, Explōrātōrēs and Hippeîs
    // scouting were removed in 77-92% of games; Reserve units in 20%). If the limit is full they deploy normally.
    const mountedU = u => ["Cavalry", "Chariot"].includes(M.family(u.type));
    // a foot Scout with no missile weapon deploys with the line instead (77% of them were destroyed
    // going forward alone, for 5 Army Morale caused per 100 points), unless a card made it a Scout.
    const stays = u => !mountedU(u) && maxRange(u) < 6 && !(u.grants || []).some(g => g.rule === "Scout");
    all.filter(u => u.stats.rules.includes("Scout") && !stays(u)).forEach(u => take(u, mountedU(u) && !(u.grants || []).some(g => g.rule === "Scout") ? "reserve" : "scout"));   // a card that grants Scout (Kadesh Ambush) is played to Scout
    const reachers = SYR_SETUP.unitsOf(s, other(p)).filter(o => !o.isWarmachine && 2 * mv(o) >= 10).length;
    // Foot Ambushers always (Kevin, 2026-12-03): behind or beside the enemy line, where a Closed Order
    // unit can't Charge them without turning first, they are safe (forwardPose weighs it).
    const footU = u => !["Cavalry", "Chariot", "Elephant"].includes(M.family(u.type)) && !u.isWarmachine;
    all.filter(u => !plan[u.id] && u.stats.rules.includes("Ambush")).forEach(u => { if ((u.grantFlags || []).length || footU(u) || reachers <= 1) take(u, "ambush"); });
    const s2 = Object.assign({}, s, { setup: Object.assign({}, s.setup, { declare: {} }) });
    const dp = deployPlan(s2, p);
    const keep = u => u.isWarmachine || (u.stats.chars || []).some(c => /Commander|Army Musician|Standard Bearer/.test(c));
    const fast = u => role(u) === "mounted" && (isLight(u) || mv(u) >= 11) || (role(u) === "screen" && M.family(u.type) === "Cavalry");
    all.filter(u => !plan[u.id] && !keep(u) && (fast(u) || (dp[u.id] && dp[u.id].second)))
      .sort((a, b) => (fast(b) - fast(a)) || ((role(b) === "shooter") - (role(a) === "shooter")) || power(a) - power(b))
      .forEach(u => take(u, "reserve"));
    // At least one unit (here: two, if it has them) deploys normally.
    const normal = all.filter(u => !plan[u.id]);
    if (normal.length < Math.min(2, all.length)) Object.keys(plan).filter(id => plan[id] === "reserve").slice(0, Math.min(2, all.length) - normal.length).forEach(id => { delete plan[id]; });
    return plan;
  }
  // Where a Reserve unit arrives: along its own board edge facing the enemy, or along a side edge
  // within its own half facing in (#89), at the spot that scores best (the move scorer: prospects,
  // progress, shots, danger). null if none is legal.
  function arrivalPose(s, u) {
    const p = u.owner, bottom = s.players[p].edge === "bottom", W = s.board.w, H = s.board.h, f = bottom ? 0 : 180, pf = profile(s, u);
    const posed = (x, y, facing) => {
      const v = JSON.parse(JSON.stringify(u)); v.status = "table";
      if (u.order === "closed") { Object.assign(v, { x, y, facing }); return { v, pose: { x, y, facing } }; }
      // A compact block against the edge (#93).
      const edge = facing === 90 ? "left" : facing === 270 ? "right" : "own";
      const models = R().arrivalBlock(s, u, edge, edge === "own" ? x : y);
      v.models.forEach((m, i) => Object.assign(m, models[i]));
      const c = U.centre(v); v.x = c.x; v.y = c.y; v.facing = facing;
      return { v, pose: { x: c.x, y: c.y, facing, models } };
    };
    const depth = u.order === "closed" ? u.tray.d : 2, wide = u.order === "closed" ? u.tray.w : 4;
    const cands = [];
    for (let x = 2; x <= W - 2; x += 2) cands.push(posed(x, bottom ? H - depth / 2 : depth / 2, f));
    for (let k = wide / 2 + 0.5; k <= H / 2 - wide / 2; k += 2) {
      const y = bottom ? H - k : k;
      cands.push(posed(u.order === "closed" ? u.tray.d / 2 : 1, y, 90), posed(u.order === "closed" ? W - u.tray.d / 2 : W - 1, y, 270));
    }
    let best = null;
    cands.forEach(c => {
      if (R().arrivalProblems(s, c.v).length) return;
      const sc = scoreMove(s, u, pf, { v: c.v, action: "standard" });
      if (!best || sc > best.sc) best = { sc, pose: c.pose };
    });
    return best && best.pose;
  }
  // Reserves Phase: bring units on in round 2 (fast flankers wait for round 3, when there is more
  // to flank), and everything left in round 3, so none is destroyed for missing round 4.
  function reserves(s, p) {
    const out = [], fastW = u => role(u) === "mounted" && (isLight(u) || mv(u) >= 11);
    R().inReserve(s, p).filter(u => s.round >= 3 || !fastW(u)).forEach(u => {
      const pose = arrivalPose(s, u);
      if (pose) out.push({ type: "reserve/arrive", payload: Object.assign({ player: p, unit: u.id }, pose), say: `${u.name} arrives from Reserve` });
    });
    out.push({ type: "reserve/done", payload: { player: p }, say: out.length ? "brings no more Reserves on" : "keeps its Reserves back" });
    return out;
  }
  // The arriving unit's Standard Move (no Run, Charge or Hold): the activation's best standard move.
  function arrivalMove(s, u) {
    const out = activation(s, u).filter(ev => ev.type === "unit/activate" && ev.payload.plan.action === "standard" && ev.payload.plan.steps.length);
    out.push({ type: "unit/activate", payload: { unit: u.id, plan: { action: "standard", steps: [] } }, say: `${u.name} stays where it arrived` });
    return out;
  }

  // ---------- Army lists for AI vs AI ----------
  // A list for `armyId` of at most `target` points, built from the army's own units with no builder
  // warnings: a battle line first, then shooters, skirmishers and mounted units, at most two of each.
  function armyList(armyId, target, size) {
    const army = SYR_UNITS.armyById(armyId);
    const shoots = u => Object.values(u.weapons || {}).some(w => SYR_SHOOT.parseLR(w.length).range >= 12);
    const kind = u => (/Skirmishing/.test(u.type) ? "screen" : ["Cavalry", "Chariot", "Elephant"].some(k => u.type.includes(k)) ? "mounted" : /Warmachine/.test(u.type) ? "engine" : shoots(u) ? "shooter" : "line");
    const cycle = ["line", "line", "shooter", "screen", "mounted", "line", "mounted", "shooter", "screen", "line"];
    const list = { name: `AI: ${army.name}`, armyId, size: size || target, commands: [], units: [] };
    const entry = u => (u.range ? { unitId: u.id, count: u.range[0], chars: {} } : { unitId: u.id, comp: 0, chars: {} });
    const used = {};
    const score = l => { try { const a = SYR_UNITS.buildArmy(l, "p1"); return { pts: a.points, warn: a.warnings.length }; } catch (e) { return null; } };
    let base = score(list) || { pts: 0, warn: 0 };
    // The core of the army first: its biggest Warrior unit that fits in about 45% of the points.
    const core = army.units.filter(u => u.type === "Warrior" && !/Retinue/.test(u.baseName || u.name))
      .map(u => { const l2 = Object.assign({}, list, { units: [entry(u)] }), sc = score(l2); return { u, sc }; })
      .filter(x => x.sc && !x.sc.warn && x.sc.pts <= target * 0.45).sort((a, b) => b.sc.pts - a.sc.pts)[0];
    if (core) { list.units = [entry(core.u)]; base = core.sc; used[core.u.id] = 1; }
    for (let pass = 0; pass < 3; pass++) for (const want of cycle) {
      const cands = army.units.filter(u => kind(u) === want && (used[u.id] || 0) < 2).sort((a, b) => (used[a.id] || 0) - (used[b.id] || 0) || (want === "line" ? (b.type === "Warrior") - (a.type === "Warrior") : 0) || a.points - b.points);
      for (const u of cands) {
        const l2 = Object.assign({}, list, { units: list.units.concat([entry(u)]) }), sc = score(l2);
        if (sc && sc.pts <= target && sc.warn <= base.warn) { list.units = l2.units; base = sc; used[u.id] = (used[u.id] || 0) + 1; break; }
      }
    }
    list.points = base.pts;
    list.commands = aiDeck(armyId, list);
    return list;
  }
  // A 6-card Command deck of cards the AI plays well (AI-CARDS.md): the army's own first, then
  // general ones. Cards that need a Special Character the list doesn't take are left out.
  function aiDeck(armyId, list) {
    const all = (window.NHB_DATA && NHB_DATA.commands) || [];
    const ok = c => easyCard(c.id) && !/Requires your/.test(c.text);
    const faction = all.filter(c => ok(c) && (c.armies || []).includes(armyId));
    const generic = ["war-hymn", "field-wall", "hold-the-line", "vanguard", "staggering-impact", "mass-volley", "dense-brush", "last-stand", "downpour"]
      .map(id => all.find(c => c.id === id)).filter(c => c && ok(c) && !(c.armies || []).length);
    return faction.concat(generic).map(c => c.id).filter((id, i, a) => a.indexOf(id) === i).slice(0, 6);
  }
  // Two lists as close in points as the armies allow: the bigger one is rebuilt to the smaller's total.
  function matchup(a, b, target) {
    let A = armyList(a, target), B = armyList(b, target);
    for (let i = 0; i < 3 && Math.abs(A.points - B.points) > target * 0.03; i++) { if (A.points > B.points) A = armyList(a, B.points, target); else B = armyList(b, A.points, target); }
    return [A, B];
  }

  // ---------- Command cards (AI-MODE.md, "Command cards"; the triage is in AI-CARDS.md) ----------
  // Only the cards marked easy have a rule here: when to play it, and on whom. The table checks
  // timing and eligible units (SYR_CARDS.playable / targets); the AI only decides yes or no.
  const own = (s, p) => R().onTable(s, p);
  const nearFoe = (s, u) => { const f = foes(s, u.owner); return f.length ? Math.min(...f.map(o => gap(u, o))) : 99; };
  const closeTo = (s, p, d, f) => own(s, p).some(u => (!f || f(u)) && (SYR_CHARGE.locked(s, u) || nearFoe(s, u) <= d));
  const hasShots = (s, p, f) => own(s, p).some(u => (!f || f(u)) && maxRange(u) && nearFoe(s, u) <= maxRange(u));
  const inMelee = (s, p, f) => own(s, p).some(u => (!f || f(u)) && SYR_CHARGE.locked(s, u));
  const pct = (s, p) => { const a = s.players[p].army; return a.startMorale ? a.morale / a.startMorale : 1; };
  const fam = (u, k) => M.family(u.type) === k;
  const byNear = (s, list) => list.slice().sort((a, b) => nearFoe(s, a) - nearFoe(s, b));
  const CARD_AI = {
    // Fighting buffs: play when contact is close (an own unit within 8" of an enemy, or Locked).
    "gods-steward":            { when: (s, p) => closeTo(s, p, 8) },
    "war-hymn":                { when: (s, p) => closeTo(s, p, 12, u => u.order === "closed") },
    "hold-the-line":           { when: (s, p) => closeTo(s, p, 8, u => u.order === "closed") },
    "melammu-of-assur":        { when: (s, p) => closeTo(s, p, 8) },
    "wall-of-shields":         { when: (s, p) => closeTo(s, p, 8, u => fam(u, "Warrior")) },
    "othismos":                { when: (s, p) => s.phase === "combat" && inMelee(s, p, u => M.hasRule(u, "Phalanx") && u.tokens.action === "charge") },
    "embolon":                 { when: (s, p) => closeTo(s, p, 12, u => u.order === "closed" && (fam(u, "Cavalry") || fam(u, "Chariot"))) },
    "trampling-the-nine-bows": { when: (s, p) => own(s, p).some(u => fam(u, "Chariot") && foes(s, p).some(o => (o.tokens.break || o.tokens.action === "flee") && gap(u, o) <= 2 * cmv(s, u))) },
    "blood-for-huitzilopochtli": { when: (s, p) => closeTo(s, p, 8, u => (u.stats.chars || []).includes("Shaman")) },
    "thousand-gods-of-hatti":  { when: (s, p) => own(s, p).some(u => /Mešedi Retinue/.test(u.baseName || u.name)) && closeTo(s, p, 8) },
    "chariots-of-the-storm-god": { when: (s, p) => closeTo(s, p, 12, u => fam(u, "Chariot")) },
    "lead-from-the-front":     { when: (s, p) => inMelee(s, p, u => (u.stats.chars || []).includes("Commander")) && pct(s, p) > 0.5 },
    "purification-before-amun": { when: (s, p) => closeTo(s, p, 12) },
    "running-stele":           { when: (s, p) => s.round <= 3 && !closeTo(s, p, 4) },
    "sound-the-advance":       { when: (s, p) => s.round <= 2 },
    "follow-the-eagle":        { when: (s, p) => closeTo(s, p, 14) },
    "crossing-the-orontes":    { when: (s, p) => own(s, p).some(u => M.groundsUnder(s, u).has("Marsh")) },
    "amun-my-father":          { when: (s, p) => closeTo(s, p, 12) },
    "sweeping-flood":          { when: (s, p) => own(s, p).some(u => /Mugerri Šarri Retinue/.test(u.baseName || u.name)) && closeTo(s, p, 20) },
    "groups-of-five":          { when: (s, p) => closeTo(s, p, 16) },
    "in-the-shade":            { when: (s, p) => own(s, p).some(u => M.hasRule(u, "Phalanx")) && foes(s, p).some(o => maxRange(o) >= 12) },
    // Shooting buffs: play when its shooters have targets in range.
    "shoot-in-ranks":          { when: (s, p) => hasShots(s, p, u => M.hasRule(u, "Volley")) },
    "blot-out-the-sun":        { when: (s, p) => hasShots(s, p) },
    "archers-of-assur":        { when: (s, p) => hasShots(s, p, u => M.hasRule(u, "Pavise")) },
    "ten-thousand-crossbows":  { when: (s, p) => hasShots(s, p) },
    "ta-seti":                 { when: (s, p) => hasShots(s, p, u => M.hasRule(u, "Aim")) },
    "mass-volley":             { when: (s, p) => hasShots(s, p), pick: (s, p, tg) => byNear(s, tg.units).slice(0, 1) },
    "impetus":                 { when: (s, p) => closeTo(s, p, 10) },
    "scythicon-poison":        { when: (s, p) => hasShots(s, p), pick: (s, p, tg) => byNear(s, tg.units).slice(0, tg.max) },
    "visa":                    { when: (s, p) => closeTo(s, p, 8), pick: (s, p, tg) => byNear(s, tg.units).slice(0, tg.max) },
    // Break Tokens off, Health back.
    "aristanders-eagle":       { when: (s, p) => own(s, p).reduce((a, u) => a + (u.tokens.break || 0), 0) >= 3 },
    "horses-of-piye":          { when: (s, p) => own(s, p).some(u => /Wrrywt|Ssmtyw/.test(u.baseName || u.name) && u.tokens.break) },
    "the-colors-must-not-fall": { when: (s, p, tg) => tg.units.some(u => u.tokens.break >= 2 || u.tokens.action === "flee"), pick: (s, p, tg) => tg.units.filter(u => u.tokens.break >= 2 || u.tokens.action === "flee") },
    "triplex-acies":           { when: (s, p, tg) => tg.units.some(u => (u.damage || 0) >= u.stats.health.hp / 3), pick: (s, p, tg) => tg.units.slice().sort((a, b) => (b.damage || 0) - (a.damage || 0)).slice(0, 1) },
    // The Combat Phase, when its units are fighting.
    "ranks-of-merit":          { when: (s, p) => inMelee(s, p) },
    "heads-for-rank":          { when: (s, p) => inMelee(s, p) },
    "changping":               { when: (s, p) => inMelee(s, p) },
    "the-crescent":            { when: (s, p) => inMelee(s, p) },
    // Against the enemy.
    "words-of-the-rab-shaqe":  { when: (s, p, tg) => tg.units.length > 0, pick: (s, p, tg) => tg.units.slice().sort((a, b) => (b.tokens.break || 0) - (a.tokens.break || 0) || power(b) - power(a)).slice(0, 1) },
    "death-whistle":           { when: (s, p) => foes(s, p).filter(o => o.tokens.action === "hold").length >= 2 },
    "bribed-mercenaries":      { when: (s, p, tg) => tg.units.some(o => nearFoe(s, o) <= 12), pick: (s, p, tg) => byNear(s, tg.units).slice(0, 1) },
    "last-stand":              { when: (s, p) => pct(s, p) < 0.4 && inMelee(s, p) },
    "flower-war":              { when: (s, p) => Object.values(s.units).filter(u => u.owner !== p && u.status === "removed").length >= 2 },
    "favorable-omens":         { when: () => true },
    "brq":                     { when: (s, p) => own(s, p).filter(u => u.tokens.action === "hold").length >= 2 },
    "all-of-mankind":          { when: (s, p) => own(s, p).some(u => M.hasRule(u, "Mercenary")) },
    "caturanga":               { when: () => true },
    // Weather: Downpour when the enemy relies on shooting more than it does.
    "downpour":                { when: (s, p) => foes(s, p).filter(o => isRanged(o)).length > own(s, p).filter(u => isRanged(u)).length },
    // Reactions: always worth it when the moment comes.
    "staggering-impact":       { react: true },
    "trumpeting-charge":       { react: true },
    "breaking-the-ranks":      { react: true },
    "golden-spearmen":         { react: true },
    "raid-the-baggage":        { react: true },
    "bow-of-the-kushite-king": { react: true, pick: (s, p, tg) => tg.units.slice(0, tg.max) },
  };
  const easyCard = cid => !!CARD_AI[cid] || !!(typeof SETUP_AI !== "undefined" && SETUP_AI[cid]);
  // A card event for `p` now, or null. `w`: an open window it may answer.
  function cardPlay(s, p, w) {
    const c = s.players[p] && s.players[p].cards; if (!c || !c.hand) return null;
    for (const slot of c.hand) {
      const cid = c.deck[slot], rule = CARD_AI[cid];
      if (!rule || (w && !w.cards.includes(cid)) || (!w && rule.react)) continue;
      if (SYR_CARDS.playable(s, p, slot)) continue;
      const tg = SYR_CARDS.targets(s, p, cid);
      if (rule.when && !rule.when(s, p, tg)) continue;
      let targets = [];
      if (tg.max || tg.enemy) {
        targets = (rule.pick ? rule.pick(s, p, tg) : byNear(s, tg.units).slice(0, tg.exact || tg.max || 1)).map(u => u.id);
        if (!targets.length || (tg.exact && targets.length !== tg.exact)) continue;
      }
      const name = (SYR_SETUP.card(cid) || { name: cid }).name;
      return { type: "cards/battle", payload: { player: p, slot, targets }, say: `plays ${name}` };
    }
    return null;
  }

  // ---------- What happens next ----------
  // Returns a list of candidate events for `who` (best first), or null. `shared`: also take the
  // steps that belong to both players (starting a round, resolving Melees, Morale steps).
  function nextAction(s, who, shared) {
    const mine = p => who === "both" || who === p;
    if (!s || s.phase === "over") return null;
    if (s.phase === "setup") return setup(s, mine, shared);
    // Choices the table asks of a player (windows, goading, Runners...): see SYR_AI.decide.
    for (const p of ["p1", "p2"]) if (mine(p)) { const d = SYR_AI.decide(s, p); if (d) return [d]; }
    if (SYR_CARDS.windowOpen(s)) return null;
    const t = s.turn;
    if (s.phase === "ready" || s.phase === "end") return shared ? [{ type: "round/start", payload: {}, say: "starts the round" }] : null;
    if (s.phase === "reserves") {
      const p = t.reserves.active || t.active;
      if (t.reserves.moving) { const u = s.units[t.reserves.moving]; return mine(u.owner) ? arrivalMove(s, u) : null; }
      return p && mine(p) ? reserves(s, p) : null;
    }
    if (s.phase === "orders") {
      for (const p of ["p1", "p2"]) if (mine(p) && t.orders[p] && !t.orders[p].assign) return [orders(s, p)];
      return null;
    }
    if (s.phase === "activation") {
      if (t.shooting) { const u = s.units[t.shooting]; return mine(u.owner) ? shooting(s, u) : null; }
      if (t.activating) { const u = s.units[t.activating]; return mine(u.owner) ? activation(s, u) : null; }
      if (t.goad || t.concursatio) return null;
      const p = t.active; if (!p || !mine(p)) return null;
      const o = t.orders[p];
      if (o.next <= o.count) return [{ type: "activation/flip", payload: { player: p }, say: "flips its next Order Token" }];
      return [{ type: "activation/pass", payload: { player: p }, say: "passes" }];
    }
    if (s.phase === "combat") {
      const cb = t.combat;
      if (cb.pending) return mine(cb.pending.winner) ? combatMove(s, cb.pending.winner) : null;
      if (!shared) return null;
      const m = cb.melees.find(x => !x.resolved);
      if (m) return [{ type: "melee/resolve", payload: { melee: m.id, choices: Object.assign({}, ...["p1", "p2"].filter(mine).map(q => meleeChoices(s, m, q))) }, say: "resolves a Melee" },
        { type: "melee/resolve", payload: { melee: m.id, choices: {} }, say: "resolves a Melee" }];
      return [{ type: "round/advance", payload: {}, say: "goes on to the Morale Phase" }];
    }
    if (s.phase === "morale") {
      const st = t.morale && t.morale.step;
      if (!shared && st !== "fleeing") return null;
      if (st === "breaking") return [{ type: "morale/break", payload: {}, say: "takes the Break tests" }];
      if (st === "fleeing") {
        // #69: the Initiative player's fleeing units first, then the other player's, one at a time.
        const cur = R().priorOrder(s).find(q => SYR_PSYCH.fleeingLeft(s, q).length);
        if (cur) { const u = SYR_PSYCH.fleeingLeft(s, cur)[0]; return mine(cur) ? [{ type: "morale/flee", payload: { unit: u.id }, say: `${u.name} flees` }] : null; }
        return shared ? [{ type: "morale/flee", payload: {}, say: "ends the Fleeing step" }] : null;
      }
      return [{ type: "round/advance", payload: {}, say: "ends the round" }];
    }
    return null;
  }

  // Before its own action at a quiet moment, the AI may play a Command card.
  function next(s, who, shared) {
    const base = nextAction(s, who, shared);
    if (!s || s.phase === "setup" || s.phase === "over" || SYR_CARDS.windowOpen(s) || !SYR_CARDS.quiet(s)) return base;
    for (const p of ["p1", "p2"]) {
      if (!(who === "both" || who === p)) continue;
      const c = wagonRelease(s, p) || beastRelease(s, p) || cardPlay(s, p, null);
      if (c) return [c].concat(base || []);
    }
    return base;
  }

  // ---------- AI vs AI, without the screen ----------
  // Plays one game on a fresh store: Quick battle (two small armies already deployed), the AI on
  // both sides. Returns what happened, every refused AI choice, and where it got stuck if it did.
  function playGame(gameSeed, opts) {
    opts = opts || {};
    seed(gameSeed * 7919 + 13);
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: gameSeed });
    if (opts.lists) opts.lists.forEach((l, i) => { const p = i ? "p2" : "p1"; S.dispatch("player/setArmy", { player: p, list: l, army: SYR_UNITS.buildArmy(l, p) }); });
    else (opts.setup || SYR_SAMPLES.quickBattle)(S);
    const refused = [], counts = {};
    let stuck = null;
    for (let i = 0; i < (opts.maxEvents || 4000); i++) {
      const s = S.state;
      if (s.phase === "over") break;
      const cands = next(s, "both", true);
      if (!cands || !cands.length) { stuck = { phase: s.phase, round: s.round, why: "the AI found nothing to do", turn: JSON.stringify(s.turn && { active: s.turn.active, activating: s.turn.activating, shooting: s.turn.shooting, window: SYR_CARDS.windowOpen(s) }).slice(0, 300) }; break; }
      let done = false;
      for (const c of cands) {
        const r = S.dispatch(c.type, c.payload);
        if (r.ok) { counts[c.type] = (counts[c.type] || 0) + 1; done = true; break; }
        refused.push({ round: s.round, phase: s.phase, type: c.type, say: c.say, error: r.error, bug: !r.rule });
      }
      if (!done) { stuck = { phase: s.phase, round: s.round, why: "every choice was refused", last: refused.slice(-3) }; break; }
    }
    const s = S.state, pl = p => ({ morale: s.players[p].army.morale, start: s.players[p].army.startMorale, units: R().onTable(s, p).length });
    return { seed: gameSeed, over: s.phase === "over", result: s.result || null, round: s.round, events: S.events.length, p1: pl("p1"), p2: pl("p2"), stuck, refused, counts, errors: S.errors.slice(), store: S };
  }

  return { meleeChoices, edge, activation, moveToward, ambushWait, next, cardPlay, CARD_AI, easyCard, playGame, armyList, matchup, deployPose, deployPlan, declarePlan, arrivalPose, threats, sideOptions, flankSens, forwardPose, chargeThreat, shotDanger, scoreParts, terrainCost, majorValue, majorChoice, power, profile, danger, debug: on => { debug = on ? [] : null; return debug; }, debugLog: () => debug, seed, setError: e => { ERROR = e; }, activation, shooting, orders, moveToward, guess: d => guess(d) };
})();
