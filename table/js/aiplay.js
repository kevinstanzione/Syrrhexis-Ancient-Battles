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
  const maxRange = u => Math.max(0, ...SYR_SHOOT.rangedWeapons(u).map(w => w.range || 0));
  // "Ranged" means its shooting is its main job: a weapon reaching 12" or more.
  const isRanged = u => maxRange(u) >= 12;
  const canHold = (s, u) => !u.rtdChild && !SYR_CARDS.cannotHold(s, u);
  const deg = r => r * 180 / Math.PI;
  const norm180 = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
  function bearing(from, to) { return ((deg(Math.atan2(to.x - from.x, -(to.y - from.y))) % 360) + 360) % 360; }
  function nearest(s, u) {
    return foes(s, u.owner).map(o => ({ o, d: gap(u, o) })).sort((a, b) => a.d - b.d);
  }

  // ---------- Orders Phase ----------
  function orders(s, p) {
    const list = R().onTable(s, p).map(u => {
      const n = nearest(s, u)[0], g = n ? guess(n.d) : 99;
      const pr = g <= 2 * mv(u) ? 0 : isRanged(u) && g <= maxRange(u) ? 1 : 2;
      return { id: u.id, pr, g };
    }).sort((a, b) => a.pr - b.pr || a.g - b.g);
    const assign = {}; list.forEach((x, i) => { assign[x.id] = i + 1; });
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
      for (const pre of options) { const b = best(d => pre.concat([{ t: "fwd", d }])); if (b) return { action, steps: b.steps, d: b.d }; }
      return null;
    }
    const c = U.centre(u), dx = pt.x - c.x, dy = pt.y - c.y, l = Math.hypot(dx, dy) || 1;
    const face = [{ t: "face", i: -1, facing: Math.round(bearing(c, pt)) }];
    const b = best(d => face.concat([{ t: "group", dx: dx / l * d, dy: dy / l * d }]));
    return b ? { action, steps: b.steps, d: b.d } : null;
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
      const p = SYR_CHARGE.plan(s, u.id, t.id, { align });
      if (p.ok) return { align };
      if (!far && /too far/.test(p.fail || "")) far = { align };
    }
    return far;
  }
  const hold = (s, u) => ({ type: "unit/activate", payload: { unit: u.id, plan: { action: canHold(s, u) ? "hold" : "standard", steps: [] } }, say: `${u.name} ${canHold(s, u) ? "Holds" : "stays put"}` });
  const go = (u, pl, why) => ({ type: "unit/activate", payload: { unit: u.id, plan: { action: pl.action, steps: pl.steps } }, say: `${u.name} ${pl.action === "run" ? "Runs" : "moves"} ${pl.d.toFixed(1)}″ ${why}` });

  // One unit's activation. Returns a list of choices, best first: the caller tries them in order
  // until the reducer accepts one (a Charge it may not declare, a move that turns out blocked).
  function activation(s, u) {
    const out = [], near = nearest(s, u);
    if (!near.length) return [hold(s, u)];
    const ranged = isRanged(u), reach = 2 * mv(u), hasRun = !SYR_CARDS.synaspismos(s, u);
    // Charge: the target it thinks it reaches, preferring units close to breaking, then the closest.
    if (!u.isWarmachine) {
      near.map(n => Object.assign({ g: guess(n.d) }, n))
        .filter(n => n.g <= reach - 0.25 && (!ranged || n.o.tokens.action === "flee" || n.o.tokens.break >= 2 || n.g <= mv(u)))
        .sort((a, b) => (b.o.tokens.break || 0) - (a.o.tokens.break || 0) || a.g - b.g)
        .forEach(n => { const c = chargeLine(s, u, n.o); if (c && c.align && n.g > reach - 1.25 - M.unwieldy(u)) return;   // the Alignment turn costs 1" (+ Unwieldy)
          if (c) out.push({ type: "unit/charge", payload: { unit: u.id, target: n.o.id, align: c.align }, say: `${u.name} Charges ${n.o.name}${c.align ? ` (Alignment turn ${c.align.dir === "L" ? "left" : "right"} ${c.align.deg}°)` : ""}` }); });
    }
    const t = near[0].o, g = guess(near[0].d), tc = U.centre(t);
    if (ranged) {
      if (g <= maxRange(u) && canHold(s, u)) out.push(hold(s, u));
      else {
        // Close in: a Standard Move if that brings it into range (it can still shoot), else Run.
        const need = g - maxRange(u) * 0.9;
        if (need <= mv(u)) { const pl = moveToward(s, u, "standard", tc, need + 0.5); if (pl) out.push(go(u, pl, `toward ${t.name}`)); }
        if (hasRun) { const pl = moveToward(s, u, "run", tc, need + 0.5); if (pl) out.push(go(u, pl, `toward ${t.name}`)); }
      }
    } else {
      // Advance to Charge next activation, ending just outside 1".
      const want = g - 1.5;
      // Would a Run leave it inside a faster enemy's Charge reach, with a Run token (-1 Strength)?
      const caught = foes(s, u.owner).some(o => mv(o) > mv(u) && guess(gap(u, o)) - Math.min(want, 2 * mv(u)) <= 2 * mv(o));
      if (hasRun && !caught && want > mv(u)) { const pl = moveToward(s, u, "run", tc, want); if (pl) out.push(go(u, pl, `toward ${t.name}`)); }
      if (caught && canHold(s, u) && g <= 2 * mv(t) + 2 * mv(u)) out.push(hold(s, u));
      const pl = moveToward(s, u, "standard", tc, want); if (pl) out.push(go(u, pl, `toward ${t.name}`));
    }
    out.push(hold(s, u));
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
      const targets = foes(s, u.owner).map(o => ({ o, g: guess(gap(u, o)) })).sort((a, b) => (b.o.tokens.break >= 3) - (a.o.tokens.break >= 3) || a.g - b.g);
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
      const f = SYR_CHARGE.enemiesInContact(s, u)[0];
      if (f) out.push({ type: "melee/move", payload: { melee: m.id, kind: "push", unit: u.id, target: f.id, dist: 2, followUp: true }, say: `${u.name} Pushes ${f.name}` });
    });
    out.push({ type: "melee/move", payload: { melee: m.id, kind: "none" }, say: "makes no Combat Move" });
    return out;
  }

  // ---------- What happens next ----------
  // Returns a list of candidate events for `who` (best first), or null. `shared`: also take the
  // steps that belong to both players (starting a round, resolving Melees, Morale steps).
  function next(s, who, shared) {
    const mine = p => who === "both" || who === p;
    if (!s || s.phase === "over") return null;
    // Choices the table asks of a player (windows, goading, Runners...): see SYR_AI.decide.
    for (const p of ["p1", "p2"]) if (mine(p)) { const d = SYR_AI.decide(s, p); if (d) return [d]; }
    if (SYR_CARDS.windowOpen(s)) return null;
    const t = s.turn;
    if (s.phase === "ready" || s.phase === "end") return shared ? [{ type: "round/start", payload: {}, say: "starts the round" }] : null;
    if (s.phase === "reserves") {
      const p = t.reserves.active || t.active;
      if (t.reserves.moving) { const u = s.units[t.reserves.moving]; return mine(u.owner) ? [hold(s, u)] : null; }
      return p && mine(p) ? [{ type: "reserve/done", payload: { player: p }, say: "keeps its Reserves back" }] : null;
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
      if (m) return [{ type: "melee/resolve", payload: { melee: m.id, choices: {} }, say: "resolves a Melee" }];
      return [{ type: "round/advance", payload: {}, say: "goes on to the Morale Phase" }];
    }
    if (s.phase === "morale") {
      if (!shared) return null;
      const st = t.morale && t.morale.step;
      if (st === "breaking") return [{ type: "morale/break", payload: {}, say: "takes the Break tests" }];
      if (st === "fleeing") return [{ type: "morale/flee", payload: {}, say: "makes the Flee moves" }];
      return [{ type: "round/advance", payload: {}, say: "ends the round" }];
    }
    return null;
  }

  // ---------- AI vs AI, without the screen ----------
  // Plays one game on a fresh store: Quick battle (two small armies already deployed), the AI on
  // both sides. Returns what happened, every refused AI choice, and where it got stuck if it did.
  function playGame(gameSeed, opts) {
    opts = opts || {};
    seed(gameSeed * 7919 + 13);
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: gameSeed });
    (opts.setup || SYR_SAMPLES.quickBattle)(S);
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

  return { next, playGame, seed, setError: e => { ERROR = e; }, activation, shooting, orders, moveToward, guess: d => guess(d) };
})();
