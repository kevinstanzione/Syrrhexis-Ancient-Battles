// The Game Round (rulebook chapters 11-13): Reserves, Orders, Initiative, Activation, Combat,
// Morale (Update, Breaking and Fleeing steps, with psych.js) and End of the Round, over 6 rounds. Pure rules plus reducer handlers.
//
// Phases after setup: ready -> [reserves] -> orders -> activation -> combat -> morale -> end
//   -> next round ... -> over.
// state.turn holds the bookkeeping for the current round:
//   initiative: { rolls: [{p1, p2}], bonus: {p1, p2}, order: [first, second] }
//   orders: { p1: { count, passes, assign: {unitId: n} | null, next: 1, passesUsed: 0 }, p2: ... }
//     2v2: count is the team's turns (its teammate with the most units), and mates: { a, b } holds
//     each player's { count, assign }; the team's assign is both together once both have placed.
//   pair (2v2): { player, token, queue: [unit ids], begun }: the units a team flipped this turn that
//     have still to activate, in an order the team chooses
//   active: player whose turn it is (reserves, activation)
//   activating: unit id flipped and not yet activated
//   reserves: { done: {p1, p2}, moving: unit id that arrived and still has its move }
window.SYR_ROUNDS = (function () {
  const RNG = SYR_RNG, U = SYR_UNITS, G = SYR_GEOM;
  const EPS = 1e-6;
  const LAST_ROUND = 6;
  const other = p => (p === "p1" ? "p2" : "p1");
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const units = s => s.unitOrder.map(id => s.units[id]);
  const onTable = (s, p) => units(s).filter(u => u.status === "table" && (!p || u.owner === p));
  const inReserve = (s, p) => units(s).filter(u => u.status === "reserve" && (!p || u.owner === p));

  // Initiative order for phases before Activation: the previous round's roll, or the First Player in round 1.
  const priorOrder = s => (s.lastInitiative ? s.lastInitiative.slice() : [s.firstPlayer, other(s.firstPlayer)]);

  // ---------- Army Morale ----------
  function category(s, p) {
    const a = s.players[p].army, pct = a.startMorale ? a.morale / a.startMorale : 0;
    if (pct <= 0) return { name: "Complete Rout", pct, trn: 0 };
    if (pct <= 0.25) return { name: "Mass Panic", pct, trn: -2 };
    if (pct <= 0.5) return { name: "Panic", pct, trn: -1 };
    if (pct <= 0.75) return { name: "Unease", pct, trn: -1, mercLevyOnly: true };
    return { name: "Holding Strong", pct, trn: 0 };
  }
  function loseMorale(s, p, amount, why) {
    if (!amount) return;
    s.players[p].army.morale -= amount;
    s.moraleLog.push({ player: p, amount: -amount, why, round: s.round, phase: s.phase });
  }
  // A unit leaving the battle costs whatever is left of its Contribution.
  function loseRestOfContribution(s, u, why) {
    const left = Math.max(0, (u.stats.contribution || 0) - (u.moraleLost || 0));
    u.moraleLost = (u.moraleLost || 0) + left;
    loseMorale(s, u.owner, left, `${u.name}: ${why}`);
    // Sworn Companions: leaving the battle while Fleeing costs its full Contribution again.
    if (u.stats.custom && u.stats.custom["Sworn Companions"] && u.tokens.action === "flee" && !u.swornPaid) { u.swornPaid = true; loseMorale(s, u.owner, u.stats.contribution || 0, `${u.name}: Sworn Companions`); }
    // Lord, Musician, Standard Bearer, Army Standard Bearer, Army Musician, Commander: the
    // opponent gains Army Morale equal to the unit's Training when it is eliminated.
    SYR_SPECIAL.characterLoss(s, u);
  }

  // Update step: categories, Training penalties, and the end of the game on a Complete Rout.
  function updateStep(s) {
    const res = {};
    ["p1", "p2"].forEach(p => {
      const c = category(s, p);
      res[p] = c;
      units(s).filter(u => u.owner === p).forEach(u => {
        const ml = u.stats.rules.includes("Mercenary") || u.stats.rules.includes("Levy");
        u.tokens.trnPen = c.mercLevyOnly ? (ml ? -1 : 0) : c.trn;
      });
    });
    s.turn.morale = Object.assign(s.turn.morale || {}, { cats: { p1: res.p1.name, p2: res.p2.name } });
    const routed = ["p1", "p2"].filter(p => res[p].name === "Complete Rout" || !onTable(s, p).length);
    if (routed.length) endGame(s, routed.length === 2 ? { draw: true, why: "Both armies were Completely Routed" } : { winner: other(routed[0]), why: `${s.players[routed[0]].name}'s army was Completely Routed` });
  }

  function endGame(s, result) {
    const pct = p => { const a = s.players[p].army; return a.startMorale ? a.morale / a.startMorale : 0; };
    s.phase = "over";
    s.result = Object.assign({ round: s.round, morale: { p1: pct("p1"), p2: pct("p2") } }, result);
  }

  // ---------- Initiative ----------
  // 1d6 plus: +1 each for an Army Standard Bearer, Army Musician and Commander on the table, and
  // +1 (once) if a unit with Tactician has a Hold Action Token. Ties roll again with the same bonuses.
  // 2v2: "adds every bonus that either teammate has", so each teammate's Retinue characters count
  // (2V2-PLAN.md question 1). Tactician and Leading from the Front don't stack.
  function initiativeBonus(s, p) {
    const list = onTable(s, p), b = [];
    ["Army Standard Bearer", "Army Musician", "Commander"].forEach(c => SYR_SETUP.mates(s).forEach(m => { if (list.some(u => (!m || u.mate === m) && u.stats.chars.includes(c))) b.push(m ? `${SYR_SETUP.whoName(s, p, m)}'s ${c}` : c); }));   // (still counts under The Eclipse)
    if (list.some(u => u.stats.rules.includes("Tactician") && u.tokens.action === "hold")) b.push("Tactician");
    // Leading from the Front: a unit with it, a Commander and a Charge token (doesn't stack).
    if (list.some(u => u.stats.custom && u.stats.custom["Leading from the Front"] && u.stats.chars.includes("Commander") && u.tokens.action === "charge")) b.push("Leading from the Front");
    return b;
  }
  function rollInitiative(s) {
    const bonus = { p1: initiativeBonus(s, "p1"), p2: initiativeBonus(s, "p2") }, rolls = [];
    // Command cards (Brq, Caturanga, All of Mankind) add to it; The Eclipse turns every bonus into a penalty.
    const cards = { p1: SYR_CARDS.initiativeCards(s, "p1"), p2: SYR_CARDS.initiativeCards(s, "p2") };
    cards.p1.forEach(x => bonus.p1.push(`${x.label} +${x.v}`)); cards.p2.forEach(x => bonus.p2.push(`${x.label} +${x.v}`));
    const sign = SYR_CARDS.eclipse(s) ? -1 : 1;
    const val = { p1: sign * (initiativeBonus(s, "p1").length + cards.p1.reduce((t, x) => t + x.v, 0)), p2: sign * (initiativeBonus(s, "p2").length + cards.p2.reduce((t, x) => t + x.v, 0)) };
    let a, b;
    do {
      const r = RNG.d6(s.rng, 2); s.rng.draws = r.draws;
      const dice = { p1: r.dice[0], p2: r.dice[1] }, notes = [];
      // Favorable Omens: reroll a 1; a second 1 ends the card.
      ["p1", "p2"].forEach(p => {
        if (dice[p] !== 1 || !SYR_CARDS.omens(s, p)) return;
        const rr = RNG.d6(s.rng, 1); s.rng.draws = rr.draws; dice[p] = rr.dice[0];
        notes.push(`${p}: Favorable Omens reroll → ${dice[p]}`);
        if (dice[p] === 1) SYR_CARDS.discard(s, "favorable-omens", p, "the reroll was also a 1");
      });
      a = dice.p1 + val.p1; b = dice.p2 + val.p2;
      rolls.push({ p1: dice.p1, p2: dice.p2, t1: a, t2: b, notes });
    } while (a === b);
    const first = a > b ? "p1" : "p2";
    s.turn.initiative = { rolls, bonus, val, order: [first, other(first)] };
    s.lastInitiative = [first, other(first)];
  }

  // ---------- Phase flow ----------
  function startRound(s) {
    s.round += 1;
    s.turn = { orders: null, active: null, activating: null, reserves: null, initiative: null, morale: null, log: [] };
    s.turn.eclipse = SYR_CARDS.eclipseRetinues(s);   // The Eclipse: Retinue Fear tests
    // Fidēlitās: Disciplined while the unit has its Commander.
    units(s).forEach(u => { if (u.stats.custom && u.stats.custom["Fidēlitās"]) { const has = u.stats.rules.includes("Disciplined"), cmd = u.stats.chars.includes("Commander"); if (cmd && !has) u.stats.rules.push("Disciplined"); if (!cmd && has && u.fidelitas) u.stats.rules = u.stats.rules.filter(r => r !== "Disciplined"); u.fidelitas = true; } });
    units(s).forEach(u => { u.tokens.order = null; u.tokens.orderUp = false; u.arrivedRound = u.arrivedRound || null; });
    if (s.round >= 2 && inReserve(s).length) {
      s.phase = "reserves";
      const ord = priorOrder(s);
      s.turn.reserves = { done: { p1: !inReserve(s, "p1").length, p2: !inReserve(s, "p2").length }, moving: null };
      s.turn.active = ord.find(p => !s.turn.reserves.done[p]) || null;
    } else startOrders(s);
  }

  function endReserves(s) {
    // Reserves not deployed by the Reserves Phase of the fourth round are destroyed.
    if (s.round >= 4) inReserve(s).forEach(u => { u.status = "removed"; u.removedWhy = "Did not arrive from Reserve by round 4"; loseRestOfContribution(s, u, "did not arrive from Reserve"); });
    startOrders(s);
  }

  function startOrders(s) {
    s.phase = "orders";
    // A team has as many turns as its teammate with the most units on the table.
    const own = (p, m) => onTable(s, p).filter(u => !m || u.mate === m).length;
    const turns = p => Math.max(...SYR_SETUP.mates(s).map(m => own(p, m)));
    const n = { p1: turns("p1"), p2: turns("p2") }, max = Math.max(n.p1, n.p2);
    s.turn.orders = {};
    ["p1", "p2"].forEach(p => { s.turn.orders[p] = { count: n[p], passes: max - n[p], assign: n[p] ? null : {}, next: 1, passesUsed: 0 }; });
    if (s.teams) ["p1", "p2"].forEach(p => { s.turn.orders[p].mates = {}; ["a", "b"].forEach(m => { const k = own(p, m); s.turn.orders[p].mates[m] = { count: k, assign: k ? null : {} }; }); });
    s.turn.reserves = null; s.turn.active = null;
    if (s.turn.orders.p1.assign && s.turn.orders.p2.assign) endOrders(s);
  }
  // The end of the Orders Phase: a pause for Change of Orders and Brq if a deck has them (#50).
  function endOrders(s) { if (!SYR_CARDS.endOfOrders(s)) startActivation(s); }

  function startActivation(s) {
    s.phase = "activation";
    // Mass Casualties: 2 more Break Tokens at the start of every Activation Phase.
    onTable(s).filter(u => u.healthCat === "mass").forEach(u => { u.tokens.break += 2; });
    rollInitiative(s);
    s.turn.active = s.turn.initiative.order[0];
    if (!hasTurn(s, s.turn.active)) s.turn.active = other(s.turn.active);
    if (!hasTurn(s, "p1") && !hasTurn(s, "p2")) startCombat(s);
  }

  const hasTurn = (s, p) => { const o = s.turn.orders[p]; return o.next <= o.count || o.passesUsed < o.passes; };
  function nextTurn(s, justActed) {
    // 2v2: the team's turn lasts until both units it flipped have activated.
    if (s.turn.pair) {
      const pr = s.turn.pair;
      pr.queue = pr.queue.filter(id => { const ok = s.units[id].status === "table"; if (!ok) s.turn.log.push({ player: pr.player, token: pr.token, unit: id, skipped: "no longer on the table" }); return ok; });
      if (pr.queue.length) { s.turn.active = pr.player; return; }
      s.turn.pair = null;
    }
    const o = other(justActed);
    if (hasTurn(s, o)) s.turn.active = o;
    else if (hasTurn(s, justActed)) s.turn.active = justActed;
    else startCombat(s);
  }

  function startCombat(s) {
    s.phase = "combat"; s.turn.active = null; s.turn.activating = null;
    // Every group of units in base contact is a Melee, resolved largest total Unit Strength first.
    s.turn.combat = { melees: SYR_MELEE.findMelees(s), pending: null, lastMove: null };
    // Army Musician: before Combat, each player with one may swap all Hold and Charge tokens.
    // Runners: units without a Run, Charge or Flee token and not Locked get bonus attacks (chosen target within 6").
    const rn = onTable(s).filter(u => u.stats.custom && u.stats.custom["Runners"] && !["run", "charge", "flee"].includes(u.tokens.action) && !SYR_CHARGE.locked(s, u) && onTable(s).some(o => o.owner !== u.owner && Math.min(...U.footprints(u).flatMap(a => U.footprints(o).map(b => G.polyDistance(a, b)))) <= 6 + EPS));
    if (rn.length) s.turn.combat.runners = rn.map(u => u.id);
    const mq = SYR_SPECIAL.musicianQueue(s);
    if (mq.length) s.turn.combat.musician = { queue: mq, log: [] };
    // Remember who fought this round: a Break test only removes 1 token from them.
    s.turn.combat.melees.forEach(m => m.units.forEach(id => { if (s.units[id]) s.units[id].lockedRound = s.round; }));
  }

  function startMorale(s) {
    // Suicidal units Eradicated earlier are removed at the end of the Combat Phase.
    SYR_SPECIAL.removeDoomed(s);
    // Furor: units that charged this round flip their token (-1 Training from now on).
    onTable(s).filter(u => u.furorCharged === s.round && SYR_CARDS.furorUp(u)).forEach(u => { u.furor = "down"; });
    // Stampede units that charged or were charged split into one-model units.
    const split = SYR_SPECIAL.splitRunThemDown(s);
    s.phase = "morale";
    // Open Order units out of Cohesion gain a Flee token at the start of the Morale Phase.
    s.turn.morale = { step: "breaking", cohesion: SYR_PSYCH.cohesionCheck(s), tests: [], flees: [], split };
    updateStep(s);
  }

  function endOfRound(s) {
    s.phase = "end";
    // Command card effects "until the end of the round" end now; Weather from last round ends.
    SYR_CARDS.endOfRound(s);
    units(s).forEach(u => {
      if (u.tokens.action === "run" || u.tokens.action === "charge") u.tokens.action = null;
      u.tokens.order = null; u.tokens.orderUp = false;
    });
    if (s.round >= LAST_ROUND) {
      // #66: each still-abandoned war engine costs its owner what is left of its unit's Contribution.
      (s.terrain.features || []).filter(f => f.abandoned && s.units[f.fromUnit]).forEach(f => { const u = s.units[f.fromUnit]; if ((u.stats.contribution || 0) > (u.moraleLost || 0)) loseRestOfContribution(s, u, "war engine still abandoned at the end of the game"); });
      const pct = p => { const a = s.players[p].army; return a.startMorale ? a.morale / a.startMorale : 0; };
      const a = pct("p1"), b = pct("p2");
      // #80: Complete Rout is checked again here, so Army Morale lost after the last Update step
      // (Break tests, Flee moves, the line above) can still rout an army.
      const routed = ["p1", "p2"].filter(p => pct(p) <= 0 || !onTable(s, p).length);
      if (routed.length) { endGame(s, routed.length === 2 ? { draw: true, why: `Both armies were Completely Routed at the end of round ${LAST_ROUND}` } : { winner: other(routed[0]), why: `${s.players[routed[0]].name}'s army was Completely Routed at the end of round ${LAST_ROUND}` }); return; }
      endGame(s, Math.abs(a - b) < 1e-9 ? { draw: true, why: `Equal Morale % after round ${LAST_ROUND}` } : { winner: a > b ? "p1" : "p2", why: `Higher Morale % after round ${LAST_ROUND}` });
    }
  }

  // ---------- Reserves: edge placement ----------
  // A Reserve unit arrives touching its Friendly board edge, or a Neutral edge within its own half.
  function arrivalProblems(s, u) {
    const out = SYR_SETUP.hardProblems(s, u).slice();
    const fp = U.footprints(u), pts = fp.flat(), b = s.board, bottom = s.players[u.owner].edge === "bottom";
    const touch = (axis, val) => pts.some(q => Math.abs(q[axis] - val) <= 0.02);
    const half = pts.every(q => (bottom ? q.y >= b.h / 2 - EPS : q.y <= b.h / 2 + EPS));
    const friendly = touch("y", bottom ? b.h : 0);
    const neutral = (touch("x", 0) || touch("x", b.w)) && half;
    if (!friendly && !neutral) { out.push("must touch your board edge, or a side edge within your half"); return out; }
    // A Closed Order unit stands with its rear edge on the edge it arrives from, facing in: along a
    // side edge (Kevin 2026-12-03, RULINGS #89) and along its own edge (#92). Its arrival Standard
    // Move may then turn as normal (a first turn may swing past the edge if the same move brings it
    // back on, #39).
    if (u.order === "closed") {
      const faces = f => Math.abs(G.norm(u.facing - f + 180) - 180) <= 0.5;
      const own = friendly && faces(bottom ? 0 : 180) && Math.abs(bottom ? b.h - (u.y + u.tray.d / 2) : u.y - u.tray.d / 2) <= 0.02;
      const left = neutral && touch("x", 0) && faces(90) && Math.abs(u.x - u.tray.d / 2) <= 0.02;
      const right = neutral && touch("x", b.w) && faces(270) && Math.abs(b.w - (u.x + u.tray.d / 2)) <= 0.02;
      if (!own && !left && !right) out.push(friendly ? "a Closed Order unit arriving along your board edge stands with its rear edge on that edge, facing in" : "a Closed Order unit arriving along a side edge stands with its rear edge on that edge, facing in");
    }
    // An Open Order unit (#93): at least one model touches the edge it arrives from, every model is
    // within 2" of that edge (any part), and every model is in base contact with another model of the
    // unit, all in one connected group.
    if (u.order === "open") {
      const ms = fp, dist = { own: q => (bottom ? b.h - q.y : q.y), left: q => q.x, right: q => b.w - q.x };
      const edges = [].concat(friendly ? ["own"] : [], neutral && touch("x", 0) ? ["left"] : [], neutral && touch("x", b.w) ? ["right"] : []);
      const near = e => { const d = p => Math.min(...p.map(dist[e])); return ms.some(p => d(p) <= 0.02) && ms.every(p => d(p) <= 2 + 0.02); };
      if (!edges.some(near)) out.push("an Open Order unit arriving from Reserve has a model touching the edge and every model within 2″ of it");
      if (ms.length > 1) {
        const seen = new Set([0]), todo = [0];
        while (todo.length) { const i = todo.pop(); ms.forEach((p, j) => { if (!seen.has(j) && G.polyDistance(ms[i], p) <= 0.05) { seen.add(j); todo.push(j); } }); }
        if (seen.size < ms.length) out.push("an Open Order unit arriving from Reserve has every model in base contact with another, in one group");
      }
    }
    return out;
  }
  // A compact block of an Open Order unit's models against an edge ("own", "left" or "right"), centred
  // at `along` (x along its own edge, y along a side edge), facing in, as #93 allows: rows parallel to
  // the edge, bases touching side by side, each row's front against the next row's rear, as many
  // rows as stay within 2" of the edge.
  function arrivalBlock(s, u, edge, along) {
    const b = s.board, bottom = s.players[u.owner].edge === "bottom", ms = u.models;
    const inw = edge === "own" ? { x: 0, y: bottom ? -1 : 1 } : edge === "left" ? { x: 1, y: 0 } : { x: -1, y: 0 };
    const alongV = edge === "own" ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const base = edge === "own" ? { x: along, y: bottom ? b.h : 0 } : { x: edge === "left" ? 0 : b.w, y: along };
    const facing = edge === "own" ? (bottom ? 0 : 180) : edge === "left" ? 90 : 270;
    const dMax = Math.max(...ms.map(m => m.d));
    const rows = Math.min(ms.length, Math.floor((2 - 0.01) / dMax) + 1), per = Math.ceil(ms.length / rows);
    const out = new Array(ms.length);
    let front = 0;
    for (let r = 0; r * per < ms.length; r++) {
      const idx = ms.map((m, i) => i).slice(r * per, (r + 1) * per);
      const dr = Math.max(...idx.map(i => ms[i].d)), wTot = idx.reduce((a, i) => a + ms[i].w, 0);
      front += dr;
      let lat = -wTot / 2;
      idx.forEach(i => {
        const m = ms[i], c = lat + m.w / 2, dep = front - m.d / 2;
        out[i] = { x: base.x + inw.x * dep + alongV.x * c, y: base.y + inw.y * dep + alongV.y * c, facing };
        lat += m.w;
      });
    }
    return out;
  }

  // A flipped unit's activation begins (also after a Guard swap).
  function beginActivation(s, player, u, token, opts) {
    if (!(opts && opts.windowDone)) u.testudo = false;   // Testūdō's -2 lasts until its next activation
    const id = u.id, big = ["Chariot", "Elephant"].includes(SYR_MOVE.family(u.type));
    // Response window at the start of the activation: Disengage (Locked in Combat), Flaming Ammunition.
    if (!(opts && opts.windowDone) && u.tokens.action !== "flee") {
      const cands = [];
      if (SYR_CHARGE.locked(s, u) && !SYR_CARDS.netted(s, u)) cands.push("disengage");
      if (SYR_SHOOT.rangedWeapons(u).some(w => /Direct Fire|Piercing Shot/.test(w.ability || ""))) cands.push("flaming-ammunition");
      if (cands.length && SYR_CARDS.trigger(s, player, cands, { unit: id, resume: { kind: "activation", player, unit: id, token } })) return;
    }
    // A Fleeing unit tries to Rally itself and takes no other action; if it fails it Flees in the
    // Fleeing Step. A Fleeing Chariot or Elephant that didn't Rally may still shoot (Stable Firing, -2).
    if (u.tokens.action === "flee") {
      const why = SYR_PSYCH.rallyBlock(s, u, u);
      u.activatedRound = s.round;
      // A Fleeing Chariot or Elephant chooses: try to Rally itself, or shoot (Stable Firing, -2).
      // Any Rally attempt, failed or not, means it can't shoot this activation (#35).
      if (big && SYR_SHOOT.canShoot(s, u)) {
        u.shotMode = { round: s.round, kind: "fleeing", canRally: !why };
        s.turn.log.push({ player, token, unit: id, skipped: why ? `Fleeing, cannot Rally itself (${why}); may shoot at -2 (Stable Firing)` : "Fleeing: may try to Rally itself, or shoot at -2 (Stable Firing)" });
        s.turn.shooting = id; return;
      }
      const rec = why ? null : SYR_PSYCH.rallyTest(s, u, u);
      s.turn.log.push({ player, token, unit: id, rally: rec, skipped: why ? `Fleeing, cannot Rally itself: ${why}` : rec.pass ? "Rallied itself (no other action)" : "Fleeing: failed to Rally itself" });
      nextTurn(s, player); return;
    }
    // A unit Locked in Combat takes no action. With a Hold token it may first throw Throwing
    // Weapons at the enemies it is Locked with (-3 Accuracy); the Hold token is then removed.
    if (SYR_CHARGE.locked(s, u)) {
      u.activatedRound = s.round;
      if (u.tokens.action === "hold") {
        u.shotMode = { round: s.round, kind: "locked" };
        if (SYR_SHOOT.canShoot(s, u)) { s.turn.log.push({ player, token, unit: id, skipped: "Locked in Combat: may throw its Throwing Weapons (Hold)" }); s.turn.shooting = id; return; }
        u.tokens.action = null;
      }
      s.turn.log.push({ player, token, unit: id, skipped: "Locked in Combat: no action" }); nextTurn(s, player); return;
    }
    // Stampede: it must Charge the closest enemy it can see, or Run toward it.
    if (u.rtdChild) {
      u.activatedRound = s.round;
      if (u.tokens.action === "hold") u.tokens.action = null;
      const rec = SYR_SPECIAL.rtdActivate(s, u);
      s.rtdLog = s.rtdLog || []; s.rtdLog.push(rec);
      if (!rec.none) {
        s.turn.log.push({ player, token, unit: id, skipped: rec.charged ? `Stampede: charged ${s.units[rec.target].name}` : `Stampede: can't reach ${s.units[rec.target].name}, Runs ${Math.round(rec.ran * 10) / 10}″ toward it` });
        afterActivation(s, u, false); return;
      }
      s.turn.log.push({ player, token, unit: id, skipped: "Stampede: no enemy in sight, so it activates as normal (but can't Hold)" });
    }
    // Goaded before it activated: it can't move or Run, and may only shoot weapons that suffer no
    // penalty for moving (Throwing Weapons), even with its Charge token.
    if (u.goadedRound === s.round) {
      u.activatedRound = s.round;
      u.lastMove = { action: "goaded", round: s.round, moved: true, turned: false };
      u.shotMode = { round: s.round, kind: "goaded" };
      s.turn.log.push({ player, token, unit: id, skipped: "Goaded this round: cannot move or Run" });
      if (SYR_SHOOT.canShoot(s, u)) { s.turn.shooting = id; return; }
      nextTurn(s, player); return;
    }
    s.turn.activating = id;
  }

  // ---------- Handlers ----------
  const handlers = {
    "round/start"(s) {
      need(s.phase === "ready" || s.phase === "end", "A new round starts after setup or after the End of the Round");
      startRound(s);
    },
    // Reserves Phase: bring a unit on (placed at the edge), then it makes a Standard Move.
    "reserve/arrive"(s, p) {
      need(s.phase === "reserves", "Not the Reserves Phase");
      need(s.turn.active === p.player, "Not your turn in the Reserves Phase");
      need(!s.turn.reserves.moving, "Finish the last arriving unit's move first");
      const u = s.units[p.unit]; need(u && u.owner === p.player && u.status === "reserve", "That unit is not in Reserve");
      if (u.order === "closed") Object.assign(u, { x: p.x, y: p.y, facing: G.norm(p.facing || 0) });
      else { need(Array.isArray(p.models) && p.models.length === u.models.length, "A pose for each model"); u.models.forEach((m, i) => Object.assign(m, { x: p.models[i].x, y: p.models[i].y, facing: G.norm(p.models[i].facing || 0) })); const c = U.centre(u); u.x = c.x; u.y = c.y; u.facing = G.norm(p.facing || 0); }
      u.status = "table";
      const bad = arrivalProblems(s, u); need(!bad.length, `${u.name}: ${bad.join("; ")}`);
      u.arrivedRound = s.round;
      s.turn.reserves.moving = u.id;
    },
    "reserve/done"(s, p) {
      need(s.phase === "reserves", "Not the Reserves Phase");
      need(s.turn.active === p.player, "Not your turn in the Reserves Phase");
      need(!s.turn.reserves.moving, "Finish the last arriving unit's move first");
      s.turn.reserves.done[p.player] = true;
      advanceReserves(s, p.player);
    },
    // Each player assigns all their Order Tokens at once, in secret (see the README for why).
    "orders/assign"(s, p) {
      need(s.phase === "orders", "Not the Orders Phase");
      const o = s.turn.orders[p.player]; need(o && !o.assign, "Order Tokens already placed");
      const mt = s.teams ? o.mates[p.mate] : null;   // 2v2: each teammate places tokens for their own units
      if (s.teams) need(mt && !mt.assign, mt ? "Order Tokens already placed" : "Choose which teammate places their Order Tokens");
      const ids = onTable(s, p.player).filter(u => !mt || u.mate === p.mate).map(u => u.id), a = p.assign || {};
      const nums = ids.map(id => a[id]);
      need(Object.keys(a).length === ids.length && ids.every(id => a[id] != null), "Every unit on the table needs one Order Token");
      need(new Set(nums).size === ids.length && nums.every(n => Number.isInteger(n) && n >= 1 && n <= ids.length), `Use each Order Token 1 to ${ids.length} once`);
      if (mt) { mt.assign = Object.assign({}, a); if (o.mates.a.assign && o.mates.b.assign) o.assign = Object.assign({}, o.mates.a.assign, o.mates.b.assign); }
      else o.assign = Object.assign({}, a);
      ids.forEach(id => { s.units[id].tokens.order = a[id]; s.units[id].tokens.orderUp = false; });
      if (s.turn.orders.p1.assign && s.turn.orders.p2.assign) endOrders(s);
    },
    // Flip your lowest face-down Order Token: that unit activates now.
    "activation/flip"(s, p) {
      need(s.phase === "activation", "Not the Activation Phase");
      need(s.turn.active === p.player, "Not your turn");
      need(!s.turn.activating && !s.turn.shooting && !s.turn.goad && !s.turn.concursatio, "Finish the activating unit first");
      need(!s.turn.pair, "Activate the unit your team has already flipped first");
      const o = s.turn.orders[p.player]; need(o.next <= o.count, "No Order Tokens left");
      if (s.teams) { flipPair(s, p.player, o); return; }
      const id = Object.keys(o.assign).find(k => o.assign[k] === o.next);
      const u = s.units[id];
      o.next++;
      if (u) { u.tokens.orderUp = true; }
      // A unit no longer on the table uses its token without acting.
      if (!u || u.status !== "table") { s.turn.log.push({ player: p.player, token: o.next - 1, skipped: "not on the table" }); nextTurn(s, p.player); return; }
      beginActivation(s, p.player, u, o.next - 1);
    },
    // 2v2: which of the team's two flipped units activates now (the other follows when it is done).
    "activation/begin"(s, p) {
      const pr = s.phase === "activation" && s.turn.pair;
      need(pr && pr.player === p.player, "No flipped unit to activate");
      need(!s.turn.activating && !s.turn.shooting && !s.turn.goad && !s.turn.concursatio, "Finish the activating unit first");
      need(pr.queue.includes(p.unit), "Choose one of the units your team flipped");
      pr.queue = pr.queue.filter(id => id !== p.unit); pr.begun = true;
      beginActivation(s, p.player, s.units[p.unit], pr.token);
    },
    "activation/pass"(s, p) {
      need(s.phase === "activation", "Not the Activation Phase");
      need(s.turn.active === p.player, "Not your turn");
      need(!s.turn.activating && !s.turn.shooting && !s.turn.goad, "Finish the activating unit first");
      need(!s.turn.pair, "Activate the unit your team has already flipped first");
      const o = s.turn.orders[p.player]; need(o.passesUsed < o.passes, "No Pass Tokens left");
      o.passesUsed++;
      nextTurn(s, p.player);
    },
    // Combat (nothing yet) -> Morale -> End of the Round.
    "round/advance"(s) {
      if (s.phase === "combat") {
        const cb = s.turn.combat;
        need(!cb || !cb.musician || !cb.musician.queue.length, "The Army Musician decision comes first");
        need(!cb || !(cb.runners || []).length, "The Runners' bonus attacks come first");
        need(!cb || (!cb.pending && !cb.recall && cb.melees.every(m => m.resolved)), "Resolve every Melee first");
        startMorale(s);
      }
      else if (s.phase === "morale") {
        need(s.turn.morale && s.turn.morale.step === "done", s.turn.morale && s.turn.morale.step === "breaking" ? "Take the Break tests first" : "Make the Flee moves first");
        endOfRound(s);
      }
      else need(false, "Nothing to advance from here");
    }
  };

  // 2v2: both teammates flip their lowest Order Token. With two units to activate the team chooses
  // which goes first (activation/begin); a unit alone activates at once.
  function flipPair(s, player, o) {
    const n = o.next++, up = [];
    SYR_SETUP.mates(s).forEach(m => {
      if (n > o.mates[m].count) return;   // this teammate has no Order Tokens left
      const id = Object.keys(o.assign).find(k => o.assign[k] === n && o.mates[m].assign[k] != null), u = s.units[id];
      if (u) u.tokens.orderUp = true;
      if (!u || u.status !== "table") s.turn.log.push({ player, token: n, unit: id, skipped: "not on the table" });
      else up.push(id);
    });
    if (up.length === 2) { s.turn.pair = { player, token: n, queue: up, begun: false }; return; }
    if (up.length) beginActivation(s, player, s.units[up[0]], n); else nextTurn(s, player);
  }

  function advanceReserves(s, justActed) {
    const r = s.turn.reserves;
    ["p1", "p2"].forEach(p => { if (!inReserve(s, p).length) r.done[p] = true; });
    if (r.done.p1 && r.done.p2) { endReserves(s); return; }
    const o = other(justActed);
    s.turn.active = !r.done[o] ? o : justActed;
  }

  // Called by the movement handler once a unit's activation (or a Reserve unit's move) is done.
  function afterActivation(s, u, wasReserve) {
    if (wasReserve) { s.turn.reserves.moving = null; advanceReserves(s, u.owner); return; }
    s.turn.activating = null;
    SYR_CARDS.sandstorm(s, u);
    // Shooting Step: a unit with a ranged weapon it can use may shoot (or hold its fire).
    if (u.status === "table" && (SYR_SHOOT.canShoot(s, u) || SYR_PSYCH.rallyTargets(s, u).length)) { s.turn.shooting = u.id; return; }
    nextTurn(s, u.owner);
  }
  function finishActivation(s, u) { s.turn.shooting = null; nextTurn(s, u.owner); }

  return { handlers, startActivation, beginActivation, category, initiativeBonus, onTable, inReserve, arrivalProblems, arrivalBlock, afterActivation, finishActivation, hasTurn, priorOrder, LAST_ROUND, other, loseMorale, loseRestOfContribution };
})();
