// Battle Command cards (rulebook chapter 14, Commands): playing cards from the secret hand during
// the battle, at the timing each card states (or, if it states none, at the start or end of any
// Phase except the End of the Round, or between two unit activations), Ongoing and Weather cards,
// and the effects of the cards the table automates. Cards it doesn't automate yet can still be
// played: their text is shown and logged, and the players resolve them. Setup-time cards (terrain,
// deployment) are in setup.js.
window.SYR_CARDS = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, M = SYR_MOVE;
  const EPS = 1e-6;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const R = () => SYR_ROUNDS;
  const card = id => SYR_SETUP.card(id) || null;
  const onTable = (s, p) => s.unitOrder.map(id => s.units[id]).filter(u => u.status === "table" && (!p || u.owner === p));
  const other = p => (p === "p1" ? "p2" : "p1");
  const fam = t => M.family(t);
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };
  const unitVec = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
  // Flaming Pigs and Fire Oxen: the closest enemy unit to a marker, and the nearest point of it (where
  // it runs to). With `sight` (#83, the pigs): only one it can see, looking all round from its centre;
  // only terrain that blocks lines of fire blocks the line (units don't).
  const nearestPoint = (c, t) => {
    let best = null;
    U.footprints(t).forEach(poly => poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / L2)), q = { x: a.x + dx * k, y: a.y + dy * k };
      const d = Math.hypot(q.x - c.x, q.y - c.y); if (!best || d < best.d) best = { x: q.x, y: q.y, d };
    }));
    return best;
  };
  function beastTarget(s, f, player, sight) {
    const mc = { x: f.x, y: f.y };
    const clear = q => {
      const L = Math.hypot(q.x - mc.x, q.y - mc.y); if (L < 0.01) return true;
      const line = G.rectCorners((q.x + mc.x) / 2, (q.y + mc.y) / 2, 0.02, L, G.norm(Math.atan2(q.x - mc.x, -(q.y - mc.y)) * 180 / Math.PI));
      return !s.terrain.features.some(o => o !== f && (o.los === "blocks" || o.burning) && G.polysOverlap(SYR_TERRAIN.corners(o), line));
    };
    const list = onTable(s, other(player)).map(t => ({ t, q: nearestPoint(mc, t) })).filter(x => x.q).sort((a, b) => a.q.d - b.q.d);
    const hit = list.find(x => !sight || clear(x.q));
    return hit ? { unit: hit.t, at: { x: hit.q.x, y: hit.q.y } } : null;
  }
  const dist = (a, b) => minDist(U.footprints(a), U.footprints(b));
  const hasChar = (u, c) => (u.stats.chars || []).includes(c);

  // ---------- What each card needs (the automated ones) ----------
  // grant: { rule, pick: max units to choose (omit = every eligible unit), ok(u) }.
  const WARRIORS = ["Warrior", "Light Warrior", "Skirmishing Warrior"];
  const DEFS = {
    "gods-steward": { grant: { rule: "Frenzy", ok: u => !u.stats.rules.includes("Mercenary") } },
    "feigned-flight": { grant: { rule: "Feign Retreat", pick: 2, ok: u => ["Light Cavalry", "Skirmishing Cavalry"].includes(u.type) } },
    "bodyguard": { grant: { rule: "Guard", pick: 1, ok: u => WARRIORS.includes(u.type) && u.stats.training >= 7 && !/Retinue/i.test(u.baseName || u.name) } },
    "mass-volley": { grant: { rule: "Volley", pick: 1, ok: u => !u.isWarmachine && SYR_SHOOT.rangedWeapons(u).length > 0 } },
    "hold-the-line": { grant: { rule: "Disciplined", ok: u => u.order === "closed" } },
    "local-guides": { grant: { rule: "Surefooted", pick: 2, ok: u => WARRIORS.includes(u.type) } },
    "last-stand": { grant: { rule: "Suicidal", ok: () => true } },
    "wall-of-shields": { grant: { rule: "Shieldwall", ok: u => u.type === "Warrior" || (u.type === "Light Warrior" && u.order === "closed") } },
    "words-of-the-rab-shaqe": { pickEnemy: 1, okEnemy: (s, p, t) => onTable(s, p).some(c => hasChar(c, "Commander") && dist(c, t) <= 12 + EPS) },
    "aristanders-eagle": { effect: "eagle" },
    "the-colors-must-not-fall": { pick: 99, ok: u => hasChar(u, "Standard Bearer") || hasChar(u, "Army Standard Bearer"), effect: "colors" },
    "chariots-of-the-storm-god": { effect: "accuracy", mod: { label: "Chariots of the Storm-God", v: 1, ok: u => fam(u.type) === "Chariot" } },
    // Round effects: recorded when played and read by the rules through the hooks below.
    // pair: "Choose 2 friendly units within 3" of each other that use a X weapon".
    "war-hymn": { round: true },
    "bribed-mercenaries": { round: true, pickEnemy: 1, okEnemy: (s, p, t) => t.stats.rules.includes("Mercenary") },
    "rally-to-the-standard": { round: true },
    "lead-from-the-front": { round: true },
    "hammer-and-anvil": { round: true },
    "change-of-orders": { pick: 2, exact: 2, ok: (u, s, p) => u.tokens.order != null && !u.tokens.orderUp && onTable(s, p).some(c => hasChar(c, "Commander") && dist(c, u) <= 12 * cmdRange(s) + EPS) },
    "mark-the-officers": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Direct Fire/) },
    "cut-them-down": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Cleaving Blade/) },
    "close-the-distance": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Thrusting Blade/) },
    "set-the-spears": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Reach \(/) },
    "storm-of-javelins": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Throwing Weapon/) },
    "bruising-stones": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Wide Attack/) },
    "shoot-in-ranks": { round: true },
    "trampling-the-nine-bows": { round: true },
    "archers-of-assur": { round: true },
    "ta-seti": { round: true },
    "blot-out-the-sun": { round: true },
    "running-stele": { round: true },
    "purification-before-amun": { round: true },
    "melammu-of-assur": { round: true },
    "ten-thousand-crossbows": { round: true },
    "ndr": { round: true },
    "ranks-of-merit": { round: true },
    "heads-for-rank": { round: true },
    "the-crescent": {},
    "single-combat": { mixed: true },
    "fire-brands": { pick: 1, ok: (u, s) => SYR_CHARGE.locked(s, u) || featuresTouching(s, u).length > 0 },
    "embolon": { round: true },
    "blood-for-huitzilopochtli": { effect: "blood" },
    "barditus": { effect: "barditus" },
    "druidic-curse": { mixed: true },
    "battle-net-of-ningirsu": { round: true },
    "ipsus": { ongoing: true, pick: 1, ok: u => u.type === "Elephant" },
    "horses-of-piye": { round: true },
    "scythicon-poison": { round: true, pick: 2, ok: u => /Sak|Scythian/i.test(u.baseName || u.name) },
    "sweeping-flood": { round: true },
    "synaspismos": { round: true },
    "triplex-acies": { pick: 1, ok: u => u.order === "closed" },
    "othismos": { round: true },
    "crossing-the-orontes": { round: true },
    "visa": { round: true, pick: 2, ok: u => /[ĀA]ṭavika|Atavika/i.test(u.baseName || u.name) },
    "amun-my-father": { round: true },
    "thousand-gods-of-hatti": { effect: "hatti" },
    "fulcum": { effect: "fulcum" },
    "shields-of-lagash": { ongoing: true },
    "caltrops": { pick: 1, ok: (u, s) => u.order === "closed" && u.tokens.action === "hold" && !SYR_CHARGE.locked(s, u) },
    "sound-the-recall": { round: true },
    "riposte": { round: true, pick: 2, pair: true, ok: u => weaponWith(u, /Parrying Blade/) },
    "changping": { round: true },
    "trumpets-of-the-divisions": { round: true },
    "bow-of-the-kushite-king": { pick: 2, ok: (u, s) => { const w = windowOpen(s), t = w && s.units[w.ctx.target]; return !!t && /P[ḏd]tyw/i.test(u.baseName || u.name) && !SYR_CHARGE.locked(s, u) && dist(u, t) <= 12 + EPS; } },
    "impetus": { round: true },
    "brq": { round: true }, "all-of-mankind": { round: true }, "caturanga": { round: true },
    "favorable-omens": { ongoing: true },
    "death-whistle": {},
    "kutayuddha": {},
    "flower-war": {},
    // Ongoing (stay in play until discarded): read through the hooks too.
    "follow-the-eagle": { ongoing: true },
    "sound-the-advance": { ongoing: true },
    "din-of-battle": { ongoing: true },
    "groups-of-five": { ongoing: true },
    "in-the-shade": { ongoing: true },
    // Weather (the next round).
    "downpour": { weather: true }, "sandstorm": { weather: true }, "scorching-heat": { weather: true }, "trasimene-fog": { weather: true }, "the-eclipse": { weather: true },
  };
  function weaponWith(u, re) { return Object.values(u.stats.weapons || {}).some(w => re.test(w.ability || "")); }
  const def = id => DEFS[id] || null;

  // ---------- Response windows (hot-seat answer to reactive cards, RULINGS P) ----------
  // A card that answers something ("Play when...", "Play after...") gets a window at that moment if
  // the deciding player's DECK still has an unplayed copy. Decks are shown before the game, so the
  // pause reveals nothing about the hand; the player passes the device, then plays it or declines.
  const REACTIVE = {
    "trumpeting-charge": "a friendly Elephant declares a Charge",
    "staggering-impact": "a friendly Charge makes contact with an enemy that had a Hold token",
    "breaking-the-ranks": "a friendly Elephant's Charge makes contact with a Closed Order unit",
    "bow-of-the-kushite-king": "an enemy shot at a friendly unit",
    "golden-spearmen": "a Mešedi unit entered Half Strength",
    "raid-the-baggage": "a friendly unit ended its move touching the enemy's board edge",
    "flaming-ammunition": "a friendly unit with a Direct Fire or Piercing Shot weapon activates",
    "disengage": "a friendly unit Locked in Combat starts its activation",
  };
  function inDeck(s, p, cid) { const c = s.players[p] && s.players[p].cards; return !!c && c.deck.some((id, i) => id === cid && !c.played.some(x => x.slot === i)); }
  function trigger(s, player, cids, ctx) {
    if (!s.turn) return false;
    const list = cids.filter(cid => inDeck(s, player, cid));
    if (!list.length) return false;
    s.turn.windows = s.turn.windows || [];
    s.turn.windows.push({ player, cards: list, ctx: ctx || {}, round: s.round });
    return true;
  }
  const windowOpen = s => (s.turn && s.turn.windows && s.turn.windows.length ? s.turn.windows[0] : null);
  function closeWindow(s) {
    const w = s.turn.windows.shift();
    const r = w.ctx.resume;
    if (r && r.kind === "activation") R().beginActivation(s, r.player, s.units[r.unit], r.token, { windowDone: true });
    // (A defender's choice resumes the Charge as if just declared, so later windows still open.)
    if (r && r.kind === "charge") SYR_CHARGE.handlers["unit/charge"](s, Object.assign({}, r.payload, r.fresh ? {} : { afterWindow: true }));
    if (r && r.kind === "startActivation") R().startActivation(s);
  }
  const fear = (s, u) => SYR_PSYCH.fearTest(s, u);

  // ---------- Timing ----------
  // From the card's own words. Returns { kind, phase?, text }.
  function timingOf(c) {
    const t = (c && c.text) || "";
    if (/^Your army may include/i.test(t)) return { kind: "list" };
    if (/^Weather\./.test(t)) return { kind: "weather" };
    let m;
    if ((m = /Play at the start of the (Activation|Combat|Orders|Morale) Phase/i.exec(t))) return { kind: "phaseStart", phase: m[1].toLowerCase() };
    if (/Play during the Combat Phase, before any Melee is resolved/i.test(t)) return { kind: "phaseStart", phase: "combat" };
    if (/Play at the start of a round/i.test(t)) return { kind: "roundStart" };
    if (/Play at the start of the game/i.test(t)) return { kind: "gameStart" };
    if (/Play at the end of the Orders Phase/i.test(t)) return { kind: "ordersEnd" };
    if (/Play before the Initiative roll/i.test(t)) return { kind: "ordersEnd" };
    if (/Play during the Activation Phase/i.test(t)) return { kind: "during", phase: "activation" };
    if (/Play during the Reserves Phase|Play in the Reserves Phase/i.test(t)) return { kind: "during", phase: "reserves" };
    if (/(^|\. )Play (when|after|on) /i.test(t)) return { kind: "reactive" };
    return { kind: "general" };
  }
  // Is the game between two unit activations, or at the start or end of a phase (nothing half done)?
  function quiet(s) {
    const t = s.turn || {};
    if (t.activating || t.shooting || t.goad) return false;
    if (t.pair && !t.pair.begun) return false;   // 2v2: both tokens flipped, neither unit has activated yet
    if (s.phase === "reserves" && t.reserves && t.reserves.moving) return false;
    if (s.phase === "combat" && t.combat && t.combat.pending) return false;
    return true;
  }
  // The start of a round: its first phase (Reserves, or Orders), before anything has happened in it.
  const noneOrdered = s => ["p1", "p2"].every(p => { const o = s.turn.orders[p]; return (!o.assign || !o.count) && (!o.mates || ["a", "b"].every(m => !o.mates[m].assign || !o.mates[m].count)); });
  const roundStart = s => !onTable(s).some(u => u.arrivedRound === s.round)
    && ((s.phase === "reserves" && !s.turn.reserves.moving) || (s.phase === "orders" && noneOrdered(s)));
  function phaseStart(s, ph) {
    const t = s.turn || {};
    if (s.phase !== ph) return false;
    if (ph === "activation") return ["p1", "p2"].every(p => t.orders[p].next === 1 && !t.orders[p].passesUsed) && !t.activating;
    if (ph === "combat") return t.combat && !t.combat.melees.some(m => m.resolved) && !t.combat.pending;
    if (ph === "orders") return noneOrdered(s);
    if (ph === "morale") return t.morale && t.morale.step === "breaking" && !(t.morale.tests || []).length;
    return false;
  }
  // "Requires your Army Standard Bearer's unit to be on the battlefield and not Fleeing".
  function requirement(s, p, c) {
    const m = /Requires your (Army Standard Bearer|Army Musician|Commander)'s unit to be on the battlefield and not Fleeing/i.exec(c.text || "");
    if (!m) return null;
    return onTable(s, p).some(u => hasChar(u, m[1]) && u.tokens.action !== "flee" && !retinueOff(s, u)) ? null : `Needs your ${m[1]}'s unit on the battlefield and not Fleeing`;
  }

  // Why a card in the player's hand can't be played right now (null if it can).
  function playable(s, player, slot) {
    const pl = s.players[player], c = pl.cards, cid = c.deck[slot], k = card(cid);
    if (!c.hand || !c.hand.includes(slot)) return "Not in your hand";
    if (c.played.some(x => x.slot === slot)) return "Already played";
    if (!k) return "Unknown card";
    if (SYR_SETUP.SETUP_CARDS[cid]) return "A setup card (terrain or deployment)";
    if (["setup", "ready", "over"].includes(s.phase)) return "Played during the battle";
    const tm = timingOf(k);
    if (tm.kind === "list") return "Nothing to play: it already did its work when the army was built";
    const w = windowOpen(s);
    if (w) {
      if (w.player !== player) return "Waiting for the other player to respond";
      if (!w.cards.includes(cid)) return "Not an answer to this moment";
      if (/Cannot be played during Downpour/i.test(k.text) && s.weather && s.weather.cardId === "downpour" && s.weather.round === s.round) return "Cannot be played during Downpour";
      return null;
    }
    if (REACTIVE[cid]) return `Played when ${REACTIVE[cid]}: the table offers it then`;
    const req = requirement(s, player, k); if (req) return req;
    if (/Cannot be played during Downpour/i.test(k.text) && s.weather && s.weather.cardId === "downpour" && s.weather.round === s.round) return "Cannot be played during Downpour";
    if (tm.kind === "weather") {
      if (s.phase !== "end") return "Weather: played during the End of the Round Phase";
      if (!s.turn.initiative || s.turn.initiative.order[0] !== player) return "Weather: only in a round in which you had the Initiative";
      if (s.round >= R().LAST_ROUND) return "Weather: there is no next round";
      return null;
    }
    if (s.phase === "end") return "Not during the End of the Round (except Weather)";
    if (tm.kind === "reactive") return null;   // the players judge the moment
    if (!quiet(s)) return "Finish the current activation, Melee or move first";
    if (tm.kind === "phaseStart" && !phaseStart(s, tm.phase)) return `Played at the start of the ${tm.phase[0].toUpperCase() + tm.phase.slice(1)} Phase`;
    if (tm.kind === "roundStart" && !roundStart(s)) return "Played at the start of a round";
    if (tm.kind === "gameStart" && !(s.round === 1 && roundStart(s))) return "Played at the start of the game";
    if (tm.kind === "ordersEnd" && !(s.phase === "orders" && s.turn.orders[player].assign)) return "Played at the end of the Orders Phase (after placing your Order Tokens)";
    if (tm.kind === "during" && s.phase !== tm.phase) return `Played during the ${tm.phase[0].toUpperCase() + tm.phase.slice(1)} Phase`;
    return null;
  }

  // Units a card may target.
  function targets(s, player, cid) {
    const d = def(cid); if (!d) return { units: [], max: 0 };
    if (d.grant) return { units: onTable(s, player).filter(u => d.grant.ok(u)), max: d.grant.pick || 0, all: !d.grant.pick };
    if (d.pickEnemy) return { units: onTable(s, other(player)).filter(t => d.okEnemy(s, player, t)), max: d.pickEnemy, enemy: true };
    if (d.pick) return { units: onTable(s, player).filter(u => d.ok(u, s, player)), max: d.pick, exact: d.exact || (d.pair ? 2 : 0) };
    if (cid === "single-combat") return { units: onTable(s).filter(u => (u.stats.chars || []).length && SYR_CHARGE.locked(s, u)), max: 2, exact: 2, mixed: true };
    if (cid === "druidic-curse") return { units: onTable(s).filter(u => (u.owner === player && SYR_SETUP.people(u) === "Celtic") || u.owner !== player), max: 99, mixed: true };
    return { units: [], max: 0 };
  }

  // ---------- Effects that last the round ----------
  // Rules granted "until the end of the round" are added to the unit and taken off again at the End
  // of the Round (only the copies the card added).
  // Burning (Fire Brands, Flaming Ammunition): a Flammable Obstacle burns, impassable and blocking
  // every line of fire until the end of the next round, then is removed. A wagon from Rolling
  // Wagons (the table never releases them) is simply removed.
  const burnable = f => !!(f.flammable && (f.obstacle || f.impassable) && !f.burning);
  function burn(s, f) {
    if (f.cardId === "rolling-wagons" || f.abandoned) { s.terrain.features = s.terrain.features.filter(x => x !== f); return `${f.name} is removed (burnt)`; }   // an unreleased wagon or abandoned war engine
    f.burning = { round: s.round, los: f.los }; f.los = "blocks";
    return `${f.name} burns: impassable and blocking all lines of fire until the end of the next round, then removed`;
  }
  const featuresTouching = (s, u) => s.terrain.features.filter(f => burnable(f) && U.footprints(u).some(p => G.polyDistance(p, SYR_TERRAIN.corners(f)) <= 0.02));
  function endOfRound(s) {
    // Obstacles that burned last round are gone now.
    s.terrain.features = s.terrain.features.filter(f => !(f.burning && f.burning.round < s.round));
    endOfRoundDiscards(s);
    lagash(s);
    (s.roundWeapons || []).filter(g => g.round <= s.round).forEach(g => { const u = s.units[g.unit]; if (u) delete u.stats.weapons[g.key]; });
    s.roundWeapons = (s.roundWeapons || []).filter(g => g.round > s.round);
    (s.roundGrants || []).filter(g => g.round <= s.round).forEach(g => {
      const u = s.units[g.unit]; if (!u) return;
      const i = u.stats.rules.lastIndexOf(g.rule); if (i >= 0) u.stats.rules.splice(i, 1);
    });
    s.roundGrants = (s.roundGrants || []).filter(g => g.round > s.round);
    s.roundEffects = (s.roundEffects || []).filter(e => e.round > s.round);
    if (s.weather && s.weather.round <= s.round) s.weather = null;   // Weather lasts through the round after it was played
  }
  // Extra Accuracy from round effects (both Shooting and Melee).
  function accuracyMods(s, u) {
    return (s.roundEffects || []).filter(e => e.round === s.round && e.owner === u.owner && e.mod && DEFS[e.cardId] && DEFS[e.cardId].mod.ok(u)).map(e => ({ label: DEFS[e.cardId].mod.label, v: DEFS[e.cardId].mod.v }));
  }

  const handlers = {
    "cards/battle"(s, p) {
      const why = playable(s, p.player, p.slot); need(!why, why);
      const c = s.players[p.player].cards, cid = c.deck[p.slot], k = card(cid), d = def(cid), tm = timingOf(k);
      const rec = { slot: p.slot, cardId: cid, round: s.round, phase: s.phase, battle: true, notes: [] };
      const answering = !!windowOpen(s);   // played in answer to an open window (closed afterwards)
      const tg = targets(s, p.player, cid), chosen = p.targets || [];
      if (d && (tg.max || tg.enemy)) {
        need(chosen.length >= 1 && chosen.length <= (tg.max || 1) && chosen.every(id => tg.units.some(u => u.id === id)), tg.units.length ? `Choose up to ${tg.max} eligible unit${tg.max > 1 ? "s" : ""}` : "No eligible unit");
        if (tg.exact) need(chosen.length === tg.exact, `Choose ${tg.exact} units`);
        if (d.pair) need(dist(s.units[chosen[0]], s.units[chosen[1]]) <= 3 + EPS, "The two units must be within 3″ of each other");
      }
      // The effect.
      if (d && d.grant) {
        const list = tg.all ? tg.units : chosen.map(id => s.units[id]);
        s.roundGrants = s.roundGrants || [];
        list.forEach(u => { u.stats.rules.push(d.grant.rule); s.roundGrants.push({ unit: u.id, rule: d.grant.rule, card: cid, round: s.round }); });
        rec.targets = list.map(u => u.id);
        rec.notes.push(list.length ? `${list.map(u => u.name).join(", ")} gain${list.length === 1 ? "s" : ""} ${d.grant.rule} until the end of the round` : "No unit is eligible");
      } else if (cid === "words-of-the-rab-shaqe") {
        const t = s.units[chosen[0]]; t.tokens.break += 3; rec.targets = [t.id]; rec.notes.push(`${t.name} gains 3 Break Tokens`);
      } else if (cid === "aristanders-eagle") {
        const cmds = onTable(s, p.player).filter(u => hasChar(u, "Commander"));
        const list = onTable(s, p.player).filter(u => u.tokens.break > 0 && cmds.some(c2 => dist(c2, u) <= 18 + EPS));
        list.forEach(u => { u.tokens.break -= 1; });
        rec.targets = list.map(u => u.id); rec.notes.push(list.length ? `${list.map(u => u.name).join(", ")} remove${list.length === 1 ? "s" : ""} 1 Break Token` : "No unit within 18″ of a Commander has a Break Token");
      } else if (cid === "the-colors-must-not-fall") {
        chosen.forEach(id => {
          const u = s.units[id]; u.tokens.break = 0; if (u.tokens.action === "flee") u.tokens.action = null;
          const res = SYR_COMBAT.applyDamage(s, u, 1, "The Colors Must Not Fall");
          rec.notes.push(`${u.name} removes its Break and Flee Tokens and suffers 1 Damage${res && res.entered && res.entered.length ? ` (${res.entered.join(", ")})` : ""}`);
        });
        rec.targets = chosen.slice();
      } else if (d && d.round) {
        s.roundEffects = s.roundEffects || [];
        s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, targets: chosen.slice() });
        rec.targets = chosen.slice();
        if (cid === "bribed-mercenaries") { const a = s.players[p.player].army, loss = Math.ceil(a.startMorale * 0.1); R().loseMorale(s, p.player, loss, "Bribed Mercenaries"); rec.notes.push(`${s.units[chosen[0]].name} can't move, shoot or Rally and makes no melee attacks this round; you lose ${loss} Army Morale`); }
        else rec.notes.push("In effect until the end of the round");
      } else if (cid === "single-combat") {
        const a = s.units[chosen.find(id => s.units[id].owner === p.player)], b = s.units[chosen.find(id => s.units[id].owner !== p.player)];
        need(a && b && SYR_CHARGE.enemiesInContact(s, a).some(o => o.id === b.id), "Choose one of your units with a Special Character and an enemy unit with one that it is Locked in Combat with");
        rec.targets = [a.id, b.id];
        // The opponent accepts or refuses (not a secret: a choice on the shared screen).
        s.turn.windows = s.turn.windows || [];
        s.turn.windows.unshift({ player: b.owner, cards: [], ctx: { challenge: { a: a.id, b: b.id, by: p.player } }, round: s.round });
        rec.notes.push(`${a.name} challenges ${b.name}: ${s.players[b.owner].name || b.owner} accepts or refuses`);
      } else if (cid === "fire-brands") {
        const u = s.units[chosen[0]], foes = SYR_CHARGE.enemiesInContact(s, u).filter(o => ["Chariot", "Warmachine"].includes(fam(o.type)));
        s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, targets: [u.id] });
        foes.forEach(t => {
          const n = SYR_MELEE.modelsInContact(s, u, t);
          const shield = (t.stats.armor.parts || []).filter(pp => /Shield/i.test(pp.name)).reduce((a2, pp) => a2 + (pp.v || 0), 0);
          const r = SYR_COMBAT.attack(s, { kind: "hit", givenHits: n, strength: 6, profileStrength: 6, target: t, saveMods: shield });
          r.result = SYR_COMBAT.applyDamage(s, t, r.damage, "Fire Brands");
          t.tokens.break += 2;
          rec.notes.push(`${t.name}: ${n} Hit${n === 1 ? "" : "s"} at Strength 6 (no Shield armor), ${r.damage} Damage, +2 Break Tokens`);
        });
        rec.targets = [u.id];
        // #64: one Flammable Obstacle the unit touches, picked by the player.
        const touching = featuresTouching(s, u), pick = touching.find(f => f.id === p.feature) || (touching.length === 1 ? touching[0] : null);
        need(!touching.length || pick || foes.length, "Choose which Flammable Obstacle to burn");
        const burnt = pick ? [burn(s, pick)] : [];
        burnt.forEach(n => rec.notes.push(n));
        rec.notes.push(foes.length ? `${u.name} makes no other melee attacks this Combat Phase` : burnt.length ? "" : `${u.name} is not in base contact with an enemy Chariot or Warmachine or a Flammable Obstacle`);
      } else if (cid === "blood-for-huitzilopochtli") {
        const shamans = onTable(s, p.player).filter(u => hasChar(u, "Shaman"));
        const list = onTable(s, p.player).filter(u => shamans.some(sh => dist(sh, u) <= 8 + EPS));
        s.roundGrants = s.roundGrants || [];
        list.forEach(u => { u.stats.rules.push("Frenzy"); s.roundGrants.push({ unit: u.id, rule: "Frenzy", card: cid, round: s.round }); });
        s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, targets: shamans.map(u => u.id) });
        rec.notes.push(`${list.map(u => u.name).join(", ") || "No unit"} gain${list.length === 1 ? "s" : ""} Frenzy; units with a Shaman +1 Strength in melee`);
      } else if (cid === "barditus") {
        need(onTable(s, p.player).some(u => SYR_SETUP.people(u) === "Germanic" && (hasChar(u, "Musician") || hasChar(u, "Army Musician"))), "Needs a Germanic unit with a Musician or Army Musician on the battlefield");
        const r = SYR_RNG.d6(s.rng, 1); s.rng.draws = r.draws;
        s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, roll: r.dice[0] });
        rec.notes.push(`Rolled ${r.dice[0]}: ${r.dice[0] >= 4 ? "+1 Strength on melee attacks made on a Charge this round" : "-1 to Break tests this round"}`);
      } else if (cid === "druidic-curse") {
        const celt = s.units[chosen[0]];
        need(celt && celt.owner === p.player && SYR_SETUP.people(celt) === "Celtic", "Pick a friendly Celtic unit first");
        const foes = chosen.slice(1).map(id => s.units[id]);
        need(foes.every(t => t.owner !== p.player && dist(celt, t) <= 12 + EPS), "Then pick enemy units within 12″ of it, in order");
        for (const t of foes) {
          const f = SYR_PSYCH.fearTest(s, t); f.total -= 2; f.pass = f.auto ? true : (f.die !== 1 && f.total >= 7);
          rec.notes.push(`${t.name} Fear test at -2: ${f.die} + ${f.training} ... = ${f.total}: ${f.pass ? "passed" : "failed, cannot Charge this round; the card ends"}`);
          if (!f.pass) { t.noChargeRound = s.round; break; }
        }
        rec.targets = chosen.slice();
      } else if (cid === "triplex-acies") {
        // Recover a third of its starting Health and remove 2 Break Tokens; moving up the Health table
        // swaps the penalties and regains 25% of its Contribution per category. Removed models stay gone.
        const u = s.units[chosen[0]], h = u.stats.health, CATS = SYR_COMBAT.CATS, from = CATS.indexOf(u.healthCat);
        const heal = Math.min(u.damage || 0, Math.floor(h.hp / 3));
        u.damage = (u.damage || 0) - heal; u.tokens.break = Math.max(0, u.tokens.break - 2);
        const to = Math.min(from, CATS.indexOf(SYR_COMBAT.categoryFor(u, h.hp - u.damage)));
        rec.targets = [u.id]; rec.notes.push(`${u.name} recovers ${heal} Health and removes 2 Break Tokens`);
        if (to < from) {
          const PEN = { full: [0, 0], weakened: [-1, -1], half: [-1, -1], mass: [-2, -2] };
          u.healthCat = CATS[to]; [u.tokens.accPen, u.tokens.strPen] = PEN[u.healthCat];
          const back = (from - to) * Math.ceil((u.stats.contribution || 0) * 0.25), a = s.players[p.player].army;
          u.moraleLost = Math.max(0, (u.moraleLost || 0) - back); a.morale += back;
          s.moraleLog.push({ player: p.player, amount: back, why: `Triplex Acies (${u.name})`, round: s.round, phase: s.phase });
          rec.notes.push(`It moves up to ${u.healthCat === "full" ? "full Health" : u.healthCat} and regains ${back} Army Morale`);
        }
      } else if (cid === "thousand-gods-of-hatti") {
        // Units within 18" of a Mešedi Retinue (not the Retinue itself), by name.
        const rets = onTable(s, p.player).filter(u => /Me[sš]edi Retinue/i.test(u.baseName || u.name));
        const near = onTable(s, p.player).filter(u => !rets.some(r2 => r2.id === u.id) && rets.some(r2 => dist(r2, u) <= 18 + EPS));
        const A = near.filter(u => /Gi[sš]\.Ban Arzawa|[SŠ]ukur\.Tur Ka[sš]ka|An[sš]e\.Kur\.Ra Mittanni/i.test(u.baseName || u.name));
        const B = near.filter(u => /Kara[sš] [HḪ]atti|Gi[sš]\.Ban [HḪ]atti|[SŠ]ukur\.Tur [HḪ]atti|An[sš]e\.Kur\.Ra [HḪ]atti|^Me[sš]edi$/i.test(u.baseName || u.name));
        const L = near.filter(u => u.stats.rules.includes("Levy"));
        s.roundGrants = s.roundGrants || [];
        A.forEach(u => { u.stats.rules.push("Aim"); s.roundGrants.push({ unit: u.id, rule: "Aim", card: cid, round: s.round }); });
        B.forEach(u => { u.stats.rules.push("Frenzy"); s.roundGrants.push({ unit: u.id, rule: "Frenzy", card: cid, round: s.round }); });
        L.forEach(u => { u.autoPassBreak = s.round; });
        s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, move: A.map(u => u.id), str: B.map(u => u.id) });
        rec.notes.push(`+1 Move and Aim: ${A.map(u => u.name).join(", ") || "none"}; +1 Strength in melee and Frenzy: ${B.map(u => u.name).join(", ") || "none"}; Levy units pass their next Break test: ${L.map(u => u.name).join(", ") || "none"}`);
      } else if (cid === "fulcum") {
        // Units with Testūdō: Phalanx, and their Pīlum in Melee (Length 6, -1 Strength, no Sunder).
        const list = onTable(s, p.player).filter(u => u.stats.custom && u.stats.custom["Testūdō"]);
        s.roundGrants = s.roundGrants || []; s.roundWeapons = s.roundWeapons || [];
        list.forEach(u => {
          u.stats.rules.push("Phalanx"); s.roundGrants.push({ unit: u.id, rule: "Phalanx", card: cid, round: s.round });
          const pil = Object.entries(u.stats.weapons || {}).find(([n]) => /P[īi]lum/i.test(n));
          if (pil) { const [n, w] = pil, key = `${n} (Testūdō)`; u.stats.weapons[key] = { length: "6", accuracy: w.accuracy, strength: String((+w.strength || 0) - 1), ability: (w.ability || "").replace(/,?\s*Sunder \(\d+\)/i, "").replace(/Throwing Weapon,?\s*/i, "") }; s.roundWeapons.push({ unit: u.id, key, round: s.round }); }
        });
        rec.notes.push(list.length ? `${list.map(u => u.name).join(", ")}: Phalanx, and the Pīlum in Melee` : "No unit has Testūdō");
      } else if (cid === "caltrops") {
        // A strip 1" deep along the unit's front edge, as wide as its tray; it stays for the rest of the game.
        const u = s.units[chosen[0]], f = G.forward(u.facing), off = u.tray.d / 2 + 0.5;
        s.terrain.seq = (s.terrain.seq || 0) + 1;
        s.terrain.features.push({ id: `caltrops-${s.terrain.seq}`, cardId: "caltrops", name: "Caltrops", kind: "ground", ground: "Caltrops", owner: p.player, x: u.x + f.x * off, y: u.y + f.y * off, w: u.tray.w, d: 1, facing: u.facing });
        rec.targets = [u.id]; rec.notes.push(`A strip of caltrops along ${u.name}'s front: Difficult Terrain; Cavalry, Chariots and Elephants moving into it lose their Charge Strength bonus and take Strength 4 hits`);
      } else if (cid === "change-of-orders") {
        const [a, b] = chosen.map(id => s.units[id]), o = s.turn.orders[p.player];
        need(a.mate === b.mate, SYR_SETUP.OWN_TOKENS);
        const ta = o.assign[a.id], tb = o.assign[b.id];
        o.assign[a.id] = tb; o.assign[b.id] = ta; a.tokens.order = tb; b.tokens.order = ta;
        rec.targets = chosen.slice(); rec.notes.push(`${a.name} and ${b.name} swap Order Tokens`);
      } else if (cid === "the-crescent") {
        onTable(s, other(p.player)).forEach(t => {
          const faces = new Set(SYR_CHARGE.enemiesInContact(s, t).map(o => t.order === "closed" ? SYR_CHARGE.sideTouched(t, o) : o.id).filter(Boolean));
          if (faces.size >= 2) { if (t.tokens.action === "hold") t.tokens.action = null; t.tokens.break += 1; rec.notes.push(`${t.name}: Locked on ${faces.size} faces, loses its Hold token and gains a Break Token`); }
        });
        if (!rec.notes.length) rec.notes.push("No enemy unit is Locked in Combat on two or more faces");
      } else if (cid === "death-whistle") {
        const src = onTable(s, p.player).filter(u => hasChar(u, "Shaman") || hasChar(u, "Army Musician"));
        onTable(s, other(p.player)).filter(t => src.some(u => dist(u, t) <= 24 + EPS)).forEach(t => {
          const f = SYR_PSYCH.fearTest(s, t); f.total -= 1; f.mods.push({ label: "Death Whistle", v: -1 }); f.pass = f.die !== 1 && f.total >= 7 && !fearAutoPass(s, t);
          if (fearAutoPass(s, t)) f.pass = true;
          if (!f.pass && t.tokens.action === "hold") t.tokens.action = null;
          rec.notes.push(`${t.name} Fear test ${f.die} + ${f.training}${f.mods.map(m => ` ${m.v > 0 ? "+" : "-"} ${Math.abs(m.v)} ${m.label}`).join("")} = ${f.total}: ${f.pass ? "passed" : "failed, loses its Hold token"}`);
        });
        if (!rec.notes.length) rec.notes.push("No enemy unit within 24″ of a Shaman or Army Musician");
      } else if (cid === "kutayuddha") {
        const oc = s.players[other(p.player)].cards, left = (oc.hand || []).filter(i => !oc.played.some(x => x.slot === i));
        if (left.length) { const r = SYR_RNG.d6(s.rng, 1); s.rng.draws = r.draws; const i = left.length > 3 ? left[Math.floor(SYR_RNG.at(s.rng.seed, s.rng.draws++) * left.length)] : left[(r.dice[0] - 1) % left.length]; rec.revealed = [i]; rec.notes.push("The opponent reveals 1 unplayed card from their hand: see your hand screen"); }
        else rec.notes.push("The opponent has no unplayed cards in hand");
      } else if (cid === "flower-war") {
        const foe = other(p.player), a = s.players[p.player].army;
        const models = s.unitOrder.map(id => s.units[id]).filter(u => u.owner === foe && u.status === "removed" && !u.splitInto).reduce((n, u) => n + (u.modelCount || 0), 0);
        const gain = Math.max(0, Math.min(2 * models, Math.floor(a.startMorale * 0.25), a.startMorale - a.morale));
        a.morale += gain; s.moraleLog.push({ player: p.player, amount: gain, why: "Flower War", round: s.round, phase: s.phase });
        rec.notes.push(`${models} enemy models destroyed so far: regain ${gain} Army Morale`);
      } else if (d && d.ongoing) {
        rec.notes.push("Ongoing: stays in play until discarded");
      } else if (d && d.weather) {
        rec.notes.push("Its effects apply next round");
      } else if (d && d.effect === "accuracy") {
        s.roundEffects = s.roundEffects || [];
        s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, mod: true });
        rec.notes.push(`${d.mod.label}: +${d.mod.v} Accuracy until the end of the round`);
      } else if (REACTIVE[cid]) {
        const w = windowOpen(s), x = w.ctx;
        if (cid === "trumpeting-charge") {
          const t = s.units[x.target];
          [t].concat(onTable(s, t.owner).filter(o => o.id !== t.id && dist(o, t) <= 6 + EPS)).forEach(o => {
            const f = fear(s, o);
            rec.notes.push(`${o.name} Fear test ${f.die} + ${f.training}${f.mods.map(m => ` ${m.v > 0 ? "+" : "-"} ${Math.abs(m.v)} ${m.label}`).join("")} = ${f.total}: ${f.pass ? "passed" : "failed, +1 Break Token and loses its Hold token"}`);
            if (!f.pass) { o.tokens.break += 1; if (o.tokens.action === "hold") o.tokens.action = null; }
          });
        } else if (cid === "staggering-impact") {
          const t = s.units[x.target], f = fear(s, t);
          rec.notes.push(`${t.name} Fear test ${f.die} + ${f.training}${f.mods.map(m => ` ${m.v > 0 ? "+" : "-"} ${Math.abs(m.v)} ${m.label}`).join("")} = ${f.total}: ${f.pass ? "passed" : "failed, loses its Hold token"}`);
          if (!f.pass && t.tokens.action === "hold") t.tokens.action = null;
        } else if (cid === "breaking-the-ranks") {
          const t = s.units[x.target]; t.negatedBy = { round: s.round, list: ["Phalanx", "Shieldwall", "Pavise", "Reach", "Collision"] };
          rec.notes.push(`${t.name} loses Phalanx, Shieldwall and Pavise, its weapons lose Reach, and it makes no Collision Hits until the end of the round`);
        } else if (cid === "golden-spearmen") {
          const u = s.units[x.unit], un = x.undo;
          if (un) { u.models = un.models; u.alive = un.alive; u.tokens.break = Math.max(0, u.tokens.break - un.breakTokens); }
          rec.notes.push(`${u.name} removes no models and gains no Break Tokens for entering Half Strength (it keeps the penalties)`);
        } else if (cid === "raid-the-baggage") {
          const foe = other(p.player), a = s.players[foe].army, loss = Math.ceil(a.startMorale * 0.1);
          R().loseMorale(s, foe, loss, "Raid the Baggage");
          rec.notes.push(`${s.players[foe].name || foe} loses ${loss} Army Morale`);
        } else if (cid === "disengage") {
          const u = s.units[x.unit], moved = disengage(s, u);
          u.noChargeRound = s.round;
          rec.notes.push(`${u.name} moves back ${Math.round(moved * 10) / 10}″ and is no longer Locked in Combat; it may not Charge this round`);
        } else if (cid === "bow-of-the-kushite-king") {
          // Up to 2 Pḏtyw units within 12" of the friendly unit that was shot, not Locked in Combat,
          // with a line of fire to the attacker, each shoot it at -2 Accuracy; their tokens don't change.
          const att = s.units[x.attacker], tgt = s.units[x.target];
          const bows = chosen.map(id => s.units[id]);   // the player picks them
          let n = 0;
          for (const o of bows) {
            if (n >= 2 || att.status !== "table") break;
            o.shotMode = { round: s.round, kind: "bow", target: att.id };
            const w = SYR_SHOOT.rangedWeapons(o)[0];
            const pl = w && SYR_SHOOT.plan(s, o, att, w.name, {});
            if (!pl || !pl.ok) { rec.notes.push(`${o.name} can't shoot ${att.name}${pl ? `: ${pl.fail}` : ""}`); o.shotMode = null; continue; }
            const r = SYR_COMBAT.attack(s, { kind: "shoot", attacks: pl.attacks, accuracy: pl.accuracy, strength: pl.strength, profileStrength: +w.strength, hitDieMod: pl.hitDieMod, sunder: pl.sunder, saveMods: pl.saveMods, extraHitsPerHit: pl.piercing, suppressionPerHit: pl.suppressionPerHit, target: att, noGain: pl.noGain });
            if (r.suppression) R().loseMorale(s, att.owner, r.suppression, `Suppression on ${att.name}`);
            r.result = SYR_COMBAT.applyDamage(s, att, r.damage, `shot by ${o.name}`);
            s.combatLog = s.combatLog || []; s.combatLog.push(Object.assign({ round: s.round, shooter: o.id, target: att.id, weapon: w.name, plan: { mods: pl.mods, strMods: pl.strMods, accuracy: pl.accuracy, strength: pl.strength, attacks: pl.attacks }, bow: true }, r));
            rec.notes.push(`${o.name} shoots ${att.name} at -2 Accuracy: ${r.hits} hits, ${r.damage} Damage`);
            o.shotMode = null; n++;
          }
          if (!n && !rec.notes.length) rec.notes.push("No Pḏtyw unit within 12″ can shoot back");
        } else if (cid === "flaming-ammunition") {
          s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, targets: [x.unit] });
          rec.notes.push(`${s.units[x.unit].name}'s Direct Fire and Piercing Shot weapons lose those rules this round; each damaging Hit adds a Break Token, and mounted targets take a Fear test ; it may also shoot a Flammable Obstacle in range and line of fire to burn it`);
        } else rec.manual = true;
        rec.answer = REACTIVE[cid];
      } else rec.manual = true;   // the table doesn't automate this card: the players resolve its text
      if (tm.kind === "weather") { s.weather = { cardId: cid, owner: p.player, round: s.round + 1 }; rec.notes.push("Weather for the next round"); }
      if (cid === "horses-of-piye") onTable(s, p.player).filter(u => /Wrrywt|Ssmtyw/i.test(u.baseName || u.name)).forEach(u => { if (u.tokens.break > 0) u.tokens.break -= 1; rec.notes.push(`${u.name} removes 1 Break Token and may Rally itself even at Half Strength or Mass Casualties this round`); });
      if (/^Ongoing\./.test(k.text) || (d && d.ongoing)) { s.ongoing = s.ongoing || []; s.ongoing.push({ cardId: cid, owner: p.player, round: s.round, targets: chosen.slice() }); }
      c.played.push(rec);
      s.cardLog = s.cardLog || []; s.cardLog.push(Object.assign({ player: p.player }, rec));
      if (answering) closeWindow(s);
    },
    // Inspiring: give up the Hold token for +1 Accuracy (one unit, or all within 12" with Amun My Father).
    "unit/inspire"(s, p) {
      need(s.phase === "combat", "Inspiring is used in the Combat Phase");
      const u = s.units[p.unit]; need(u && inspireTargets(s, u).length, "It needs Inspiring and a Hold token, and a friendly unit within 12″");
      const all = amun(s, u.owner);
      need(all || inspireTargets(s, u).some(o => o.id === p.target), "Choose a friendly unit within 12″");
      u.tokens.action = null;
      s.inspired = (s.inspired || []).filter(i => i.round === s.round);
      s.inspired.push({ round: s.round, owner: u.owner, by: u.id, target: all ? null : p.target, all });
    },
    // Mallet and Chisel: remove the whole unit instead of it gaining Stampede and Suicidal.
    "unit/mallet"(s, p) {
      const w = windowOpen(s); need(w && w.ctx.mallet && w.player === p.player, "No decision to make");
      const u = s.units[w.ctx.mallet];
      if (p.remove) {
        u.stats.rules = u.stats.rules.filter(r => r !== "Stampede" && r !== "Suicidal"); u.doomed = null;
        u.status = "removed"; u.removedWhy = "Mallet and Chisel: the mahouts drove in the chisels";
        R().loseRestOfContribution(s, u, "destroyed (Mallet and Chisel)");
      }
      s.turn.windows.shift();
    },
    // Rolling Wagons: once per game, at the start of any Activation Phase, release them. Each wagon
    // moves directly forward up to 18" until it touches a unit or impassable terrain. An enemy unit
    // takes a Fear Test and a Break Token, then 2 attacks at Accuracy 9, Strength 7 (Accuracy 5 if
    // it passed). The wagon is then removed; one that touches a friendly unit or impassable terrain,
    // or travels 18", is removed without effect.
    // Flaming Pigs and Fire Oxen: once per game each, at the start of any Activation Phase, set
    // them alight. A pig runs up to 12" toward the closest enemy unit it has a line of fire to; an
    // ox runs up to 12" straight in the direction its player chooses (p.dirs: { featureId: facing },
    // by default toward the closest enemy unit). Each stops when it touches a unit or impassable
    // terrain. An enemy unit it touches takes a Fear Test: pigs give 1 Break Token on a fail
    // (Elephants fail automatically and gain 2); oxen on a fail take away its Hold token, give a
    // Break Token, and it can't declare a Charge this round. A Flammable Obstacle it touches burns.
    // Then it is removed; touching a friendly unit, or running the full 12", does nothing.
    "cards/releaseBeasts"(s, p) {
      need(s.phase === "activation" && s.turn && !s.turn.activating && ["p1", "p2"].every(q => s.turn.orders[q].next === 1 && !s.turn.orders[q].passesUsed), "Set them alight at the start of an Activation Phase");
      need(p.card === "flaming-pigs" || p.card === "alpm", "Choose Flaming Pigs or Fire Oxen");
      const pl = s.players[p.player], flag = p.card === "alpm" ? "oxenReleased" : "pigsReleased";
      const beasts = s.terrain.features.filter(f => f.cardId === p.card && f.owner === p.player);
      need(beasts.length, "None on the battlefield");
      need(!pl[flag], "Set alight once per game");
      pl[flag] = s.round;
      const notes = [], rec = { kind: p.card, player: p.player, round: s.round, beasts: [] };
      beasts.forEach(f => {
        const c0 = { x: f.x, y: f.y };
        let v;
        if (p.card === "alpm" && p.dirs && p.dirs[f.id] != null) v = G.forward(+p.dirs[f.id]);
        else { const t = beastTarget(s, f, p.player, p.card === "flaming-pigs"); if (t) v = unitVec(c0, p.card === "flaming-pigs" ? t.at : U.centre(t.unit)); }   // #83: a pig runs at the nearest point
        const b = { beast: f.id, moved: 0 };
        if (!v) { b.noEffect = "no enemy in sight"; rec.beasts.push(b); notes.push(`a ${f.name} sees no enemy: removed without effect`); return; }
        const base = SYR_TERRAIN.corners(f);
        let hit = null;
        for (let t = 0.05; t <= 12 + 1e-9; t = Math.round((t + 0.05) * 100) / 100) {
          const poly = base.map(q => ({ x: q.x + v.x * t, y: q.y + v.y * t }));
          if (!poly.every(q => q.x >= -1e-6 && q.y >= -1e-6 && q.x <= s.board.w + 1e-6 && q.y <= s.board.h + 1e-6)) { hit = { edge: true }; break; }
          const u = onTable(s).find(o => U.footprints(o).some(z => G.polyDistance(z, poly) <= 0.02));
          if (u) { hit = { unit: u.id }; b.moved = t; break; }
          const o = s.terrain.features.find(o2 => o2 !== f && o2.cardId !== p.card && !SYR_TERRAIN.isGround(o2) && (SYR_TERRAIN.isImpassable(o2) || burnable(o2)) && G.polyDistance(SYR_TERRAIN.corners(o2), poly) <= 0.02);
          if (o) { hit = { feature: o }; b.moved = t; break; }
          b.moved = t;
        }
        const tu = hit && hit.unit && s.units[hit.unit];
        if (tu && tu.owner !== p.player) {
          b.target = tu.id;
          if (p.card === "flaming-pigs" && M.family(tu.type) === "Elephant") { tu.tokens.break += 2; b.auto = true; notes.push(`a pig reaches ${tu.name}: Elephants fail automatically, +2 Break Tokens`); }
          else {
            const fear = SYR_PSYCH.fearTest(s, tu); b.fear = fear;
            if (!fear.pass) {
              tu.tokens.break += 1;
              if (p.card === "alpm") { if (tu.tokens.action === "hold") tu.tokens.action = null; tu.noChargeRound = s.round; }
            }
            notes.push(`a ${p.card === "alpm" ? "fire ox" : "flaming pig"} reaches ${tu.name}: Fear Test ${fear.pass ? "passed" : `failed, +1 Break Token${p.card === "alpm" ? ", loses its Hold token and can't Charge this round" : ""}`}`);
          }
        } else if (hit && hit.feature && burnable(hit.feature)) { b.burnt = hit.feature.id; notes.push(burn(s, hit.feature)); }
        else { b.noEffect = tu ? `touched ${tu.name} (friendly)` : hit && hit.feature ? `touched ${hit.feature.name}` : "ran 12″ or reached the board edge"; notes.push(`a ${p.card === "alpm" ? "fire ox" : "flaming pig"} ${b.noEffect}`); }
        rec.beasts.push(b);
      });
      s.terrain.features = s.terrain.features.filter(f => !(f.cardId === p.card && f.owner === p.player));
      s.cardLog = s.cardLog || []; s.cardLog.push({ cardId: p.card, player: p.player, round: s.round, notes });
      s.beastLog = (s.beastLog || []).concat([rec]);
    },
    "cards/releaseWagons"(s, p) {
      need(s.phase === "activation" && s.turn && !s.turn.activating && ["p1", "p2"].every(q => s.turn.orders[q].next === 1 && !s.turn.orders[q].passesUsed), "Release the wagons at the start of an Activation Phase");
      const wagons = s.terrain.features.filter(f => f.cardId === "rolling-wagons" && f.owner === p.player);
      need(wagons.length, "No wagons to release");
      need(!(s.players[p.player].wagonsReleased), "The wagons are released once per game");
      s.players[p.player].wagonsReleased = s.round;
      const rec = { kind: "wagons", player: p.player, round: s.round, wagons: [] };
      wagons.forEach(f => {
        const v = G.forward(f.facing || 0), base = SYR_TERRAIN.corners(f);
        // #67: a wagon stops where a Chariot couldn't go or would be hurt: walls, the Fossa, impassable
        // terrain, Līlia, and Marsh, Stony Plain, Woodland or Caltrops ground (Sand doesn't stop it).
        const others = () => s.terrain.features.filter(o => o !== f && o.cardId !== "rolling-wagons" && !SYR_TERRAIN.isGround(o) && !(o.kind === "marker" && o.cardId !== "lilia"));   // the wagons roll together
        const asChariot = { type: "Chariot", owner: p.player, stats: { rules: [], custom: {} } };
        const badGround = poly => [...M.terrainTouched(s, [poly], asChariot)].find(g => ["Marsh", "Stony Plain", "Woodland", "Caltrops"].includes(g));
        let hit = null, moved = 0;
        for (let t = 0.05; t <= 18 + 1e-9; t = Math.round((t + 0.05) * 100) / 100) {
          const poly = base.map(q => ({ x: q.x + v.x * t, y: q.y + v.y * t }));
          if (!poly.every(q => q.x >= -1e-6 && q.y >= -1e-6 && q.x <= s.board.w + 1e-6 && q.y <= s.board.h + 1e-6)) { hit = { edge: true }; break; }
          const u = onTable(s).find(o => U.footprints(o).some(z => G.polyDistance(z, poly) <= 0.02));
          if (u) { hit = { unit: u.id }; moved = t; break; }
          const o = others().find(o2 => G.polysOverlap(SYR_TERRAIN.corners(o2), poly) || G.polyDistance(SYR_TERRAIN.corners(o2), poly) <= 0.02);
          if (o) { hit = { terrain: o.name }; break; }
          const g = badGround(poly);
          if (g) { hit = { terrain: g }; break; }
          moved = t;
        }
        const w = { wagon: f.id, moved };
        const t = hit && hit.unit && s.units[hit.unit];
        if (t && t.owner !== p.player) {
          const fear = SYR_PSYCH.fearTest(s, t);
          t.tokens.break += 1;
          const r = SYR_COMBAT.attack(s, { kind: "melee", attacks: 2, accuracy: fear.pass ? 5 : 9, strength: 7, profileStrength: 7, target: t });
          r.result = SYR_COMBAT.applyDamage(s, t, r.damage, "Rolling Wagons");
          Object.assign(w, { target: t.id, fear, attack: r });
        } else w.noEffect = t ? `touched ${t.name} (friendly)` : hit && hit.terrain ? `touched ${hit.terrain}` : "travelled 18″ or reached the board edge";
        rec.wagons.push(w);
      });
      s.terrain.features = s.terrain.features.filter(f => !(f.cardId === "rolling-wagons" && f.owner === p.player));
      s.cardLog = s.cardLog || []; s.cardLog.push({ cardId: "rolling-wagons", player: p.player, round: s.round, notes: rec.wagons.map(x => x.target ? `a wagon hits ${s.units[x.target].name}: Fear Test ${x.fear.pass ? "passed" : "failed"}, +1 Break Token, ${x.attack.hits} hits, ${x.attack.damage} Damage` : `a wagon ${x.noEffect}`) });
      s.wagonLog = (s.wagonLog || []).concat([rec]);
    },
    "unit/fidelitas"(s, p) {
      const u = s.units[p.unit];
      need(u && u.status === "table" && custom(u, "Fidēlitās") && hasChar(u, "Commander") && !u.fidelitasUsed, "Fidēlitās: needs the unit with its Commander, once per game");
      const c = s.players[u.owner].cards, i = c.played.findIndex(x => x.slot === p.slot);
      need(i >= 0, "Choose a Command card you have played");
      need(!["setup", "ready", "over", "end"].includes(s.phase) && quiet(s), "Between activations, or at the start or end of a Phase");
      u.fidelitasUsed = true;
      c.played.splice(i, 1);
      s.ongoing = (s.ongoing || []).filter(o => !(o.owner === u.owner && o.cardId === c.deck[p.slot]));
      SYR_COMBAT.applyDamage(s, u, 1, "Fidēlitās (no save)");
      u.stats.chars = u.stats.chars.filter(x => x !== "Commander");
      u.stats.rules = u.stats.rules.filter(r => r !== "Disciplined");
      const loss = 3 * u.stats.training;   // the Army Morale the Commander added
      R().loseMorale(s, u.owner, loss, `Fidēlitās: ${u.name}'s Commander leaves`);
      (s.cardLog = s.cardLog || []).push({ player: u.owner, cardId: c.deck[p.slot], round: s.round, notes: [`Fidēlitās: ${u.name} suffers 1 Damage and gives up its Commander (-${loss} Army Morale) to recover ${(card(c.deck[p.slot]) || {}).name || "a card"}`] });
    },
    // Half Strength: the owner picks which Open Order models are removed.
    "unit/halfModels"(s, p) {
      const w = windowOpen(s); need(w && w.ctx.halfPick === p.unit && w.player === p.player, "No models to choose");
      const u = s.units[p.unit], before = w.ctx.before, rm = p.remove || [];
      if (w.ctx.closed) {   // Closed Order: the rear ranks went; choose who goes from the rank that only partly goes
        need(rm.length === w.ctx.n && new Set(rm).size === rm.length && rm.every(i => w.ctx.choices.includes(i)), `Choose exactly ${w.ctx.n} of the models in that rank`);
        u.models = before.filter((m, i) => !rm.includes(i) && !w.ctx.forced.includes(i));
        s.turn.windows.shift();
        return;
      }
      const pieces = before.map((m, i) => ({ m, i })).filter(o => o.m.kind !== "engine");
      need(rm.length === w.ctx.n && new Set(rm).size === rm.length && rm.every(i => pieces.some(o => o.i === i)), `Choose exactly ${w.ctx.n} models to remove`);
      u.models = before.filter((m, i) => !rm.includes(i));
      s.turn.windows.shift();
    },
    // Single Combat: the challenged player accepts or refuses.
    "cards/challenge"(s, p) {
      const w = windowOpen(s); need(w && w.ctx.challenge && w.player === p.player, "No challenge to answer");
      const c = w.ctx.challenge, a = s.units[c.a], b = s.units[c.b], rec = { cardId: "single-combat", round: s.round, notes: [], player: c.by };
      if (p.accept) {
        const r = SYR_RNG.d6(s.rng, 2); s.rng.draws = r.draws;
        const ta = r.dice[0] + a.stats.training, tb = r.dice[1] + b.stats.training;
        rec.notes.push(`Accepted: ${a.name} ${r.dice[0]} + ${a.stats.training} = ${ta}, ${b.name} ${r.dice[1]} + ${b.stats.training} = ${tb}`);
        if (ta !== tb) {
          const win = ta > tb ? a : b, lose = ta > tb ? b : a;
          s.roundEffects = s.roundEffects || []; s.roundEffects.push({ cardId: "single-combat", owner: win.owner, round: s.round, targets: [win.id] });
          lose.tokens.break += 1;
          rec.notes.push(`${win.name} gains +1 Accuracy in this Combat; ${lose.name} gains a Break Token`);
        } else rec.notes.push("A tie: nothing happens");
      } else {
        const loss = 2 * b.stats.training; R().loseMorale(s, b.owner, loss, "Single Combat refused");
        rec.notes.push(`Refused: ${s.players[b.owner].name || b.owner} loses ${loss} Army Morale`);
      }
      s.cardLog = s.cardLog || []; s.cardLog.push(rec);
      closeWindow(s);
    },
    // The player passes on the window (whether or not they hold the card).
    // Defender choices during a Charge (see unit/charge): answered by the defender.
    "unit/fallBackChoice"(s, p) {
      const w = windowOpen(s); need(w && w.ctx.fallBackAsk && w.player === p.player, "No fall back to decide");
      need(p.dist == null || (isFinite(+p.dist) && +p.dist > 0), "Choose how far it falls back");
      w.ctx.resume.payload = Object.assign({}, w.ctx.resume.payload, { fallBack: !!p.fall, fallDist: p.fall && p.dist != null ? +p.dist : null });
      closeWindow(s);
    },
    "unit/bumpSideChoice"(s, p) {
      const w = windowOpen(s); need(w && w.ctx.bumpAsk && w.player === p.player, "No Bump to decide");
      need(p.side == null || ["left", "right", "back"].includes(p.side), "Choose left, right or back");
      w.ctx.resume.payload = Object.assign({}, w.ctx.resume.payload, { bumpSide: p.side || null, bumpAnswered: true });
      closeWindow(s);
    },
    "window/pass"(s, p) {
      const w = windowOpen(s); need(w && w.player === p.player, "No response to make");
      closeWindow(s);
    },
    // An Ongoing card's own condition ended it (the players say so).
    "cards/discard"(s, p) {
      const i = (s.ongoing || []).findIndex(o => o.cardId === p.cardId && o.owner === p.player);
      need(i >= 0, "That card is not in play");
      s.ongoing.splice(i, 1);
    }
  };

  // Disengage: straight back up to 2" (Open Order: each model directly away from the enemies it
  // touches), not into base contact with any enemy, ending clear of everything.
  function disengage(s, u) {
    const foes = SYR_CHARGE.enemiesInContact(s, u);
    const clearAt = nv => { const fp = U.footprints(nv); return onTable(s).every(o => o.id === u.id || (o.owner === u.owner ? !U.footprints(o).some(p => fp.some(q => G.polysOverlap(p, q))) : minDist(fp, U.footprints(o)) > 0.02)) && fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS)); };
    const shift = t => {
      const nv = JSON.parse(JSON.stringify(u));
      if (nv.order === "closed") { const b = G.forward(nv.facing); nv.x -= b.x * t; nv.y -= b.y * t; }
      else nv.models.forEach(m => { if (m.x == null) return; const f = foes.slice().sort((a, b) => minDist([G.rectCorners(m.x, m.y, m.w, m.d, m.facing)], U.footprints(a)) - minDist([G.rectCorners(m.x, m.y, m.w, m.d, m.facing)], U.footprints(b)))[0]; const c = f ? U.centre(f) : { x: m.x, y: m.y - 1 }; const dx = m.x - c.x, dy = m.y - c.y, l = Math.hypot(dx, dy) || 1; m.x += dx / l * t; m.y += dy / l * t; });
      if (nv.order !== "closed") { const c = U.centre(nv); nv.x = c.x; nv.y = c.y; }
      return nv;
    };
    for (let t = 2; t > 0.04; t = Math.round((t - 0.05) * 100) / 100) { const nv = shift(t); if (clearAt(nv)) { const before = U.footprints(u); Object.assign(u, { x: nv.x, y: nv.y }); u.models = nv.models; M.applyHazards(s, u, before, U.footprints(u), "Disengage"); return t; } }
    return 0;
  }
  // ---------- Initiative ----------
  // Card bonuses to a player's Initiative roll this round: [{ label, v }].
  function initiativeCards(s, p) {
    const out = [];
    if (eff(s, "brq", p)) out.push({ label: "Brq", v: Math.min(3, onTable(s, p).filter(u => u.tokens.action === "hold").length) });
    if (eff(s, "all-of-mankind", p)) out.push({ label: "All of Mankind", v: onTable(s, p).filter(u => u.stats.rules.includes("Mercenary")).length });
    if (eff(s, "caturanga", p)) {
      const has = types => onTable(s, p).some(u => types.includes(u.type));
      if (has(WARRIORS) && has(["Cavalry", "Light Cavalry", "Skirmishing Cavalry"]) && has(["Chariot"]) && has(["Elephant"])) out.push({ label: "Caturanga", v: 2 });
    }
    return out.filter(x => x.v > 0);
  }
  const omens = (s, p) => ong(s, "favorable-omens", p);
  // The Eclipse: at the start of the round, every Retinue unit takes a Fear test; one that fails
  // can't use its Retinue Special Characters' abilities this round (their Initiative penalty stays).
  function eclipseRetinues(s) {
    if (!wx(s, "the-eclipse")) return [];
    ["p1", "p2"].forEach(p => discard(s, "favorable-omens", p, "The Eclipse"));
    return s.unitOrder.map(id => s.units[id]).filter(u => u.status === "table" && /Retinue/i.test(u.baseName || u.name)).map(u => {
      const f = SYR_PSYCH.fearTest(s, u);
      if (!f.pass) u.retinueOff = s.round;
      return { unit: u.id, test: f };
    });
  }
  const retinueOff = (s, u) => u.retinueOff === s.round;
  // #50: before the Initiative roll, a pause for Change of Orders and Brq, offered like a response
  // window to each player whose deck (public) still has one unplayed. Returns true if it paused.
  function endOfOrders(s) {
    const ord = R().priorOrder(s);
    const ws = ord.filter(p => ["change-of-orders", "brq"].some(c => inDeck(s, p, c)));
    if (!ws.length) return false;
    ws.forEach((p, i) => trigger(s, p, ["change-of-orders", "brq"], { endOfOrders: true, resume: i === ws.length - 1 ? { kind: "startActivation" } : null }));
    return true;
  }

  // ---------- Unit rules written as text (custom rules on the profile) ----------
  const custom = (u, k) => !!(u && u.stats.custom && u.stats.custom[k]);
  function ruleBreakMods(s, u) {
    const out = [];
    if (/[ṢS][āa]b [ŠS]arri|Itu.ay[ūu]/i.test(u.baseName || u.name) && onTable(s, u.owner).some(o => o.id !== u.id && custom(o, "Enforcers") && dist(o, u) <= 6 + EPS)) out.push({ label: "Enforcers", v: 1 });
    if (custom(u, "Guild Bonds") && onTable(s, u.owner).some(o => o.id !== u.id && custom(o, "Guild Bonds") && dist(o, u) <= 6 + EPS)) out.push({ label: "Guild Bonds", v: 1 });
    if (custom(u, "Sons of Mars")) out.push({ label: "Sons of Mars", v: 1 });
    return out;
  }
  // Rally restrictions from unit rules, and Elephants' Anxious (only other Elephants Rally Elephants; #101: they can't Rally themselves, except with Hastyadhyakṣa).
  function ruleRallyBlock(s, by, t) {
    const self = by.id === t.id, rg = u => hasChar(u, "Ranger Captain") || hasChar(u, "Tribal Leader");
    if (custom(t, "Fickle") && !rg(by)) return self ? "Fickle: it can't Rally itself without a Ranger Captain or Tribal Leader" : "Fickle: only a unit with a Ranger Captain or Tribal Leader can Rally it";
    if (!self && custom(t, "Sons of Mars") && by.stats.rules.includes("Noble")) return "Sons of Mars: Noble units can't Rally it";
    if (self && t.type === "Elephant" && !custom(t, "Hastyadhyakṣa")) return "Anxious: an Elephant unit can't Rally itself";
    if (!self && t.type === "Elephant" && by.type !== "Elephant" && !custom(by, "Hastyadhyakṣa")) return "Anxious: only Elephant units can Rally Elephants";
    return null;
  }
  // Furor: a face-up token gives +1 Strength in melee; after the unit Charges it flips at the end of
  // that Combat Phase (-1 Training for the rest of the battle); being charged while face-up removes it.
  const furorUp = u => custom(u, "Furor") && u.furor !== "down" && u.furor !== "gone";
  const furorPen = u => (custom(u, "Furor") && u.furor === "down" ? -1 : 0);
  const germanicCav = (s, p) => onTable(s, p).filter(o => ["Cavalry", "Light Cavalry", "Skirmishing Cavalry"].includes(o.type) && SYR_SETUP.people(o) === "Germanic");
  // Hastyadhyakṣa with a Commander Rallies Elephants within 18".
  const rallyRange = (s, by, t) => (t.type === "Elephant" && custom(by, "Hastyadhyakṣa") && hasChar(by, "Commander") ? 18 : 12);
  const tenThousand = u => custom(u, "The Ten Thousand");
  // Panoplía: only the Lónchē on Hold, only the Xíphos on Charge, only the Akóntion otherwise.
  function panoplia(u, w) {
    if (!custom(u, "Panoplía")) return null;
    const want = u.tokens.action === "hold" ? /L[óo]nch/i : u.tokens.action === "charge" ? /X[íi]phos/i : /Ak[óo]ntion/i;
    return want.test(w.name) ? null : `Panoplía: ${u.tokens.action === "hold" ? "only the Lónchē on Hold" : u.tokens.action === "charge" ? "only the Xíphos on Charge" : "only the Akóntion without a Hold or Charge token"}`;
  }
  const cannotHold = (s, u) => custom(u, "Naked Fury") ? "Naked Fury: it cannot take the Hold action" : (custom(u, "Crimisus") && M.inDifficult(s, u) ? "Crimisus: it cannot Hold in Difficult Terrain" : null);
  const crimisus = (s, u) => custom(u, "Crimisus") && M.inDifficult(s, u);
  // Melee and shooting modifiers from unit rules.
  function ruleMeleeMods(s, u, t, w) {
    const out = { acc: [], str: [] };
    if (custom(u, "Chariot Runners") && SYR_CHARGE.enemiesInContact(s, t).some(o => o.owner === u.owner && o.id !== u.id && fam(o.type) === "Chariot")) out.acc.push({ label: "Chariot Runners", v: 1 });
    if (custom(u, "Hammer of Cannae") && u.tokens.action === "charge" && u.cannae && u.cannae.round === s.round && u.cannae.ids.includes(t.id)) out.str.push({ label: "Hammer of Cannae", v: 1 });
    if (SYR_CHARGE.enemiesInContact(s, u).some(o => custom(o, "Dogs of War") && holding(s, o))) out.acc.push({ label: "Dogs of War", v: -1 });
    if (furorUp(u)) out.str.push({ label: "Furor", v: 1 });
    if (custom(u, "Horse Runners") && SYR_CHARGE.enemiesInContact(s, t).some(o => germanicCav(s, u.owner).some(c => c.id === o.id))) out.acc.push({ label: "Horse Runners", v: 1 });
    return out;
  }
  function ruleShootMods(s, u, t, w) {
    const out = { str: [] };
    if (custom(u, "Footed Bow") && holding(s, u) && /Dhanus/i.test(w.name) && !M.groundsUnder(s, u).has("Marsh")) out.str.push({ label: "Footed Bow", v: 1 });
    return out;
  }

  // ---------- Hooks: what the cards in play change ----------
  const eff = (s, cid, owner) => (s.roundEffects || []).find(e => e.cardId === cid && e.round === s.round && (!owner || e.owner === owner)) || null;
  const chose = (s, cid, u) => (s.roundEffects || []).some(e => e.cardId === cid && e.round === s.round && e.owner === u.owner && (e.targets || []).includes(u.id));
  const ong = (s, cid, owner) => (s.ongoing || []).some(o => o.cardId === cid && (!owner || o.owner === owner));
  const wx = (s, cid) => !!(s.weather && s.weather.cardId === cid && s.weather.round === s.round);
  // A team (2v2) may have two of a character: a card then works from the one nearest to `near`.
  const charUnits = (s, p, c) => onTable(s, p).filter(u => hasChar(u, c) && u.tokens.action !== "flee" && !retinueOff(s, u));
  const charUnit = (s, p, c, near) => { const l = charUnits(s, p, c); return s.teams && near && l.length > 1 ? l.slice().sort((x, y) => dist(x, near) - dist(y, near))[0] : l[0]; };
  // Trasimene Fog halves the ranges of Special Character abilities.
  function cmdRange(s) { return wx(s, "trasimene-fog") ? 0.5 : 1; }
  // Sandstorm and Trasimene Fog: no line of fire, or Charge, to a unit more than 12" away.
  function rangeLimit(s) { return wx(s, "sandstorm") || wx(s, "trasimene-fog") ? 12 : null; }
  // Bribed Mercenaries: can't move, shoot or Rally, no melee attacks.
  function bribed(s, u) { return (s.roundEffects || []).some(e => e.cardId === "bribed-mercenaries" && e.round === s.round && e.owner !== u.owner && (e.targets || []).includes(u.id)); }
  // Shooting: extra modifiers. ctx: { weapon, dist, volley, aim, moved, close }.
  function shootMods(s, u, t, ctx) {
    const w = ctx.weapon, a = w.ability || "", out = { acc: [], str: [], supp: 0, sunder: 0, noDirectFire: false, noVolleyPenalty: false, noBraced: false };
    if (wx(s, "downpour")) { out.acc.push({ label: "Downpour", v: -1 }); out.noDirectFire = true; }
    if (chose(s, "mark-the-officers", u) && /Direct Fire/.test(a) && (["Lord", "Commander", "Army Standard Bearer", "Army Musician", "Standard Bearer", "Musician"].some(c => hasChar(t, c)) || t.stats.rules.includes("Tactician"))) out.acc.push({ label: "Mark the Officers", v: 1 });
    if (chose(s, "bruising-stones", u) && /Wide Attack/.test(a) && ctx.close) out.sunder += 2;
    if (chose(s, "storm-of-javelins", u) && /Throwing Weapon/.test(a)) out.supp += 1;
    if (eff(s, "shoot-in-ranks", u.owner) && ctx.volley) out.noVolleyPenalty = true;
    if (eff(s, "trampling-the-nine-bows", u.owner) && fam(u.type) === "Chariot" && (t.tokens.break > 0 || t.tokens.action === "flee")) out.str.push({ label: "Trampling the Nine Bows", v: 1 });
    if (eff(s, "archers-of-assur", u.owner) && onTable(s, u.owner).some(o => o.tokens.action === "hold" && (o.stats.armor.parts || []).some(pp => pp.grants.includes("Pavise")) && (o.id === u.id || dist(o, u) <= 6 + EPS))) out.acc.push({ label: "Archers of Assur", v: 1 });
    if (eff(s, "ta-seti", u.owner) && ctx.aim) { out.acc.push({ label: "Ta-Seti", v: 1 }); out.str.push({ label: "Ta-Seti", v: 1 }); }
    if (eff(s, "blot-out-the-sun", u.owner) && (ctx.volley || ctx.dist > w.range / 2 + EPS)) out.supp += 1;
    if (eff(s, "ten-thousand-crossbows", u.owner) && /Braced Shot/.test(a)) { out.noBraced = true; out.sunder += 1; }
    if (ong(s, "in-the-shade", t.owner) && t.stats.rules.includes("Phalanx")) out.supp -= 1;
    if (chose(s, "scythicon-poison", u)) { out.str.push({ label: "Scythicon Poison", v: -1 }); out.suppSet = t.stats.training; }
    if (chose(s, "visa", u)) { out.str.push({ label: "Visa", v: -1 }); out.visa = true; }
    ruleShootMods(s, u, t, w).str.forEach(m => out.str.push(m));
    if (crimisus(s, t)) out.armorDown = 1;
    return out;
  }
  // Synaspismos: units with the Makedonikḗ Aspís get +1 Armor on Hold (and can't Charge or Run).
  const aspis = u => (u.stats.armor.parts || []).some(pp => /Makedonik/i.test(pp.name));
  const synaspismos = (s, u) => !!eff(s, "synaspismos", u.owner) && aspis(u);
  const armorBonus = (s, t) => (synaspismos(s, t) && t.tokens.action === "hold" ? 1 : 0) - (crimisus(s, t) ? 1 : 0);   // Crimisus: -1 Armor in Difficult Terrain
  // Sweeping Flood: the Mugerri Šarri Retinue's Spearhead reaches 24".
  const spearheadRange = (s, o) => (eff(s, "sweeping-flood", o.owner) && /Mugerri/i.test(o.baseName || o.name) ? 24 : 12);
  // Thundering Barrage (storm-of-javelins): Volley with a Throwing Weapon after the Hold action.
  const volleyThrow = (s, u) => chose(s, "storm-of-javelins", u);
  // Melee: modifiers for u attacking t with weapon w.
  function meleeMods(s, u, t, w) {
    const a = (w && w.ability) || "", out = { acc: [], str: [], supp: 0 };
    if (chose(s, "cut-them-down", u) && u.tokens.action === "charge" && /Cleaving Blade/.test(a) && SYR_COMBAT.armorNow(t, { kind: "melee", strength: +w.strength }).value <= 1) out.acc.push({ label: "Cut Them Down", v: 1 });
    if (eff(s, "lead-from-the-front", u.owner) && hasChar(u, "Commander")) out.str.push({ label: "Lead from the Front", v: 1 });
    if (chose(s, "single-combat", u)) out.acc.push({ label: "Single Combat", v: 1 });
    const hg = eff(s, "thousand-gods-of-hatti", u.owner); if (hg && hg.str.includes(u.id)) out.str.push({ label: "Thousand Gods of Hatti", v: 1 });
    if (inspired(s, u)) out.acc.push({ label: "Inspired", v: 1 });
    const rm = ruleMeleeMods(s, u, t, w); rm.acc.forEach(m => out.acc.push(m)); rm.str.forEach(m => out.str.push(m));
    if (chose(s, "scythicon-poison", u)) out.str.push({ label: "Scythicon Poison", v: -1 });
    if (chose(s, "visa", u)) { out.str.push({ label: "Visa", v: -1 }); out.visa = true; }
    if (u.sweepRound === s.round && u.tokens.action === "charge") out.str.push({ label: "Sweeping Flood", v: 1 });
    if (chose(s, "blood-for-huitzilopochtli", u)) out.str.push({ label: "Blood for Huitzilopochtli", v: 1 });
    const bd = eff(s, "barditus", u.owner); if (bd && bd.roll >= 4 && u.tokens.action === "charge") out.str.push({ label: "Barditus", v: 1 });
    if (eff(s, "trampling-the-nine-bows", u.owner) && fam(u.type) === "Chariot" && (t.tokens.break > 0 || t.tokens.action === "flee")) out.str.push({ label: "Trampling the Nine Bows", v: 1 });
    if (eff(s, "melammu-of-assur", u.owner) && !u.stats.rules.includes("Mercenary")) out.supp += 1;   // gains Melee Suppression, or +1 if it has it
    if (ong(s, "in-the-shade", t.owner) && t.stats.rules.includes("Phalanx")) out.supp -= 1;
    return out;
  }
  // Close the Distance: +2 Length for a Thrusting Blade while charging.
  const lengthBonus = (s, u, w) => (chose(s, "close-the-distance", u) && u.tokens.action === "charge" && /Thrusting Blade/.test((w && w.ability) || "") ? 2 : 0);
  // Impenetrable Formation: on Hold, +1 Armor in Melee and only the front rank strikes with its Reach weapon.
  const setSpears = (s, u) => chose(s, "set-the-spears", u) && u.tokens.action === "hold";
  // Break tests and Fear tests.
  function breakMods(s, u) {
    const out = [];
    if (eff(s, "war-hymn", u.owner) && u.order === "closed" && u.lastMove && u.lastMove.round === s.round && ["standard", "charge"].includes(u.lastMove.action)) out.push({ label: "War Hymn", v: 1 });
    const bd = eff(s, "barditus", u.owner); if (bd && bd.roll <= 3) out.push({ label: "Barditus", v: -1 });
    if (changping(s, u)) out.push({ label: "Changping", v: -1 });
    ruleBreakMods(s, u).forEach(m => out.push(m));
    if (ong(s, "groups-of-five", u.owner) && !u.stats.rules.includes("Mercenary") && onTable(s, u.owner).some(o => o.id !== u.id && !o.stats.rules.includes("Mercenary") && dist(o, u) <= 6 + EPS)) out.push({ label: "Groups of Five", v: 1 });
    return out;
  }
  function fearMods(s, u) { return eff(s, "war-hymn", u.owner) && u.order === "closed" && u.lastMove && u.lastMove.round === s.round && ["standard", "charge"].includes(u.lastMove.action) ? [{ label: "War Hymn", v: 1 }] : []; }
  const fearAutoPass = (s, u) => !!eff(s, "purification-before-amun", u.owner);
  const noTerrify = (s, t) => !!eff(s, "purification-before-amun", t.owner);
  // Mercenaries in Mass Panic (Ndr): no automatic fail.
  const ndr = (s, u) => !!eff(s, "ndr", u.owner) && u.stats.rules.includes("Mercenary");
  // Rally tests and who may Rally whom.
  function rallyMods(s, by, t) {
    const asb = eff(s, "rally-to-the-standard", t.owner) && charUnit(s, t.owner, "Army Standard Bearer", t);
    return asb && t.type !== "Elephant" && dist(asb, t) <= 12 * cmdRange(s) + EPS ? [{ label: "Rally to the Standard", v: 2 }] : [];
  }
  function rallyAnyone(s, t) {
    if (ndr(s, t)) return true;
    const asb = eff(s, "rally-to-the-standard", t.owner) && charUnit(s, t.owner, "Army Standard Bearer", t);
    return !!asb && t.type !== "Elephant" && (t.stats.rules.includes("Mercenary") || t.stats.rules.includes("Levy")) && dist(asb, t) <= 12 * cmdRange(s) + EPS;
  }
  // Move bonuses. kind: "move" | "run" | "charge".
  function moveBonus(s, u, kind) {
    let b = 0; const notes = [];
    const am = ong(s, "sound-the-advance", u.owner) && charUnit(s, u.owner, "Army Musician", u);
    if (am && !["Chariot", "Elephant"].includes(fam(u.type)) && dist(am, u) <= 18 * cmdRange(s) + EPS) { b += 1; notes.push("Sound the Advance +1 Move"); }
    const asb = kind === "charge" && ong(s, "follow-the-eagle", u.owner) && charUnit(s, u.owner, "Army Standard Bearer", u);
    if (asb && dist(asb, u) <= 12 * cmdRange(s) + EPS) { b += 1; notes.push("Follow the Eagle +1 Move"); }
    const hg = eff(s, "thousand-gods-of-hatti", u.owner); if (hg && hg.move.includes(u.id)) { b += 1; notes.push("Thousand Gods of Hatti +1 Move"); }
    if (eff(s, "running-stele", u.owner) && WARRIORS.includes(u.type)) { b += 1; notes.push("Running Stele +1 Move"); }   // ruling #47
    if (crimisus(s, u)) { b -= 1; notes.push("Crimisus -1 Move"); }
    if (custom(u, "Horse Runners") && germanicCav(s, u.owner).some(c => dist(c, u) <= 2 + EPS)) { b += 1; notes.push("Horse Runners +1 Move"); }   // #96: +1 (was +2)
    if (custom(u, "Kāmboja Horses") && (kind === "run" || kind === "feign")) { b += 1; notes.push("Kāmboja Horses +1 Move"); }   // #95: +1 (was +2)
    return { bonus: b, notes };
  }
  // Follow the Eagle: no Army Morale lost for a failed Charge within 12" of the Army Standard Bearer.
  function eagleNoLoss(s, u) { const asb = ong(s, "follow-the-eagle", u.owner) && charUnit(s, u.owner, "Army Standard Bearer", u); return !!asb && dist(asb, u) <= 12 * cmdRange(s) + EPS; }
  // Din of Battle: enemy Commander and Musician Special Moves within 12" of the Army Musician.
  function specialMoveBlocked(s, u) { const foe = other(u.owner), am = ong(s, "din-of-battle", foe) && charUnit(s, foe, "Army Musician", u); return !!am && dist(am, u) <= 12 * cmdRange(s) + EPS; }
  // Hammer and Anvil: the charge counts as to the enemy's flank.
  function hammer(s, u, t) { return !!eff(s, "hammer-and-anvil", u.owner) && u.order === "closed" && ["Cavalry", "Chariot"].includes(fam(u.type)) && SYR_CHARGE.enemiesInContact(s, t).some(o => o.owner === u.owner && o.id !== u.id); }
  // Lead from the Front: Terrify All for the Commander's unit.
  const terrifyAll = (s, u) => !!eff(s, "lead-from-the-front", u.owner) && hasChar(u, "Commander");
  // Scorching Heat: Army Morale equal to the unit's Armor (without its type's bonus) for a Run, Flee or Charge.
  function scorch(s, u, what) {
    if (!wx(s, "scorching-heat")) return;
    const a = u.stats.armor || {}, v = u.type === "Elephant" ? 1 : Math.max(0, (a.value || 0) - (a.typeMod || 0));   // ruling #48: Elephants count as Armor 1
    if (v) R().loseMorale(s, u.owner, v, `Scorching Heat (${u.name} ${what})`);
  }
  // Fire Brands: the chosen unit makes no other melee attacks this Combat Phase.
  const noMeleeAttacks = (s, u) => bribed(s, u) || chose(s, "fire-brands", u);
  // Embolon: Closed Order Cavalry and Chariots that Charge count double Unit Strength for Terrify and Bumping.
  const usMult = (s, u) => (eff(s, "embolon", u.owner) && u.order === "closed" && ["Cavalry", "Chariot"].includes(fam(u.type)) ? 2 : 1);
  // Battle Net of Ningirsu: enemy units Locked in Combat with the card owner's units can't leave the Melee.
  const netted = (s, u) => (s.roundEffects || []).some(e => e.cardId === "battle-net-of-ningirsu" && e.round === s.round && e.owner !== u.owner && SYR_CHARGE.enemiesInContact(s, u).some(o => o.owner === e.owner));
  // Ipsus: enemy Cavalry and Chariots can't end a move within 6" of the chosen Elephant unless they charge it.
  function ipsusBlock(s, u) {
    if (!["Cavalry", "Chariot"].includes(fam(u.type))) return null;
    const o = (s.ongoing || []).find(x => x.cardId === "ipsus" && x.owner !== u.owner);
    const e = o && s.units[(o.targets || [])[0]];
    return e && e.status === "table" && dist(e, u) <= 6 + EPS ? e : null;
  }
  // Horses of Piye: these units may Rally themselves at Half Strength or Mass Casualties.
  const piye = (s, u) => !!eff(s, "horses-of-piye", u.owner) && /Wrrywt|Ssmtyw/i.test(u.baseName || u.name);
  // Downpour: Chariots treat the whole battlefield as Difficult Terrain.
  const downpourChariot = (s, u) => wx(s, "downpour") && fam(u.type) === "Chariot";
  // Sandstorm: at the end of each activation, a unit within 12" of Sand that didn't Hold takes 1 Hit at Strength 4.
  function sandstorm(s, u) {
    const m = s.terrain && s.terrain.major;
    if (!wx(s, "sandstorm") || !m || m.type !== "Sand" || u.status !== "table") return;
    if (u.lastMove && u.lastMove.round === s.round && u.lastMove.action === "hold") return;
    const R4 = [{ x: m.rect.x0, y: m.rect.y0 }, { x: m.rect.x1, y: m.rect.y0 }, { x: m.rect.x1, y: m.rect.y1 }, { x: m.rect.x0, y: m.rect.y1 }];
    if (minDist(U.footprints(u), [R4]) <= 12 + EPS) SYR_COMBAT.resolveHits(s, u, 1, 4, "Sandstorm");
  }
  // The Eclipse: Initiative bonuses become penalties.
  const eclipse = s => wx(s, "the-eclipse");
  // After a Melee: Lead from the Front, Ranks of Merit, Heads for Rank.
  function afterMelee(s, melee, rec) {
    const units = melee.units.map(id => s.units[id]).filter(Boolean);
    ["p1", "p2"].forEach(p => {
      const mine = units.filter(u => u.owner === p);
      if (!mine.length) return;
      if (rec.winner !== p && eff(s, "lead-from-the-front", p) && mine.some(u => hasChar(u, "Commander"))) {
        // (2v2: both teammates' Commanders may be in the same Melee.)
        const cs = mine.filter(u => hasChar(u, "Commander"));
        (s.teams ? cs : cs.slice(0, 1)).forEach(c => {
          R().loseMorale(s, p, 2 * c.stats.training, "Lead from the Front: the Commander's unit lost a Melee");
          rec.notes.push(`Lead from the Front: ${s.players[p].name || p} loses ${2 * c.stats.training} Army Morale`);
        });
      }
      if (rec.winner === p && eff(s, "ranks-of-merit", p)) mine.filter(u => u.status === "table" && u.tokens.break > 0).forEach(u => { u.tokens.break -= 1; rec.notes.push(`Ranks of Merit: ${u.name} removes 1 Break Token`); });
      if (rec.winner === p && eff(s, "heads-for-rank", p)) { const t = Math.max(...mine.map(u => u.stats.training)); R().loseMorale(s, other(p), t, "Heads for Rank"); rec.notes.push(`Heads for Rank: the opponent loses ${t} Army Morale`); }
    });
  }
  // Ongoing cards that end themselves.
  function discard(s, cid, owner, why) {
    const i = (s.ongoing || []).findIndex(o => o.cardId === cid && o.owner === owner);
    if (i >= 0) { s.ongoing.splice(i, 1); (s.cardLog = s.cardLog || []).push({ player: owner, cardId: cid, round: s.round, discarded: why, notes: [`${(card(cid) || {}).name || cid} is discarded: ${why}`] }); }
  }
  function onCharged(s, att, t) {
    if (ong(s, "sound-the-advance", t.owner)) discard(s, "sound-the-advance", t.owner, "one of your units was charged");
    if (ong(s, "follow-the-eagle", att.owner)) { s.eagleCharged = s.eagleCharged || {}; s.eagleCharged[att.owner] = s.round; }
    const am = charUnit(s, t.owner, "Army Musician") || charUnit(s, att.owner, "Army Musician");
    ["p1", "p2"].forEach(p => { const ms = s.teams ? charUnits(s, p, "Army Musician") : charUnits(s, p, "Army Musician").slice(0, 1); if (ong(s, "din-of-battle", p) && ms.some(m => SYR_CHARGE.locked(s, m))) discard(s, "din-of-battle", p, "the Army Musician's unit is Locked in Combat"); });
  }
  function onFlee(s, u) { if (ong(s, "groups-of-five", u.owner)) discard(s, "groups-of-five", u.owner, "a friendly unit gained a Flee token"); }
  function onBreakFail(s, u) { if (ong(s, "in-the-shade", u.owner) && u.stats.rules.includes("Phalanx")) discard(s, "in-the-shade", u.owner, "a Phalanx unit failed a Break test"); onFlee(s, u); }
  function endOfRoundDiscards(s) { ["p1", "p2"].forEach(p => { if (s.eagleCharged && s.eagleCharged[p] === s.round) discard(s, "follow-the-eagle", p, "one of your units declared a Charge this round"); }); }

  // Othismos: Phalanx units with a Charge token also count as having a Hold token.
  const holding = (s, u) => u.tokens.action === "hold" || (u.tokens.action === "charge" && u.stats.rules.includes("Phalanx") && !!eff(s, "othismos", u.owner));
  // Crossing the Orontes: non-Mercenary units treat Marsh as Difficult Terrain only (no Move limit, no Marsh hazards).
  const orontes = (s, u) => !!eff(s, "crossing-the-orontes", u.owner) && !u.stats.rules.includes("Mercenary");
  const dropMarsh = (s, u, set) => { if (!orontes(s, u)) return set; const o = new Set(set); o.delete("Marsh"); return o; };
  // Inspiring (unit rule): in the Combat Phase the unit may give up its Hold token to give one
  // friendly unit within 12" +1 Accuracy until the end of the phase (Amun My Father: every one).
  const amun = (s, p) => !!eff(s, "amun-my-father", p);
  function inspired(s, u) { return s.phase === "combat" && (s.inspired || []).some(i => i.round === s.round && i.owner === u.owner && (i.all ? dist(s.units[i.by], u) <= 12 + EPS : i.target === u.id)); }
  function inspireTargets(s, u) { return u.stats.rules.includes("Inspiring") && u.tokens.action === "hold" ? onTable(s, u.owner).filter(o => o.id !== u.id && dist(o, u) <= 12 + EPS) : []; }
  // Flaming Ammunition hooks.
  const flaming = (s, u, w) => chose(s, "flaming-ammunition", u) && /Direct Fire|Piercing Shot/.test((w && w.ability) || "");
  function afterFlamingHit(s, u, t, r) {
    if (!r.damage && !r.hits) return null;
    const notes = [];
    if (r.damage) { t.tokens.break += r.damage; notes.push(`+${r.damage} Break Token${r.damage > 1 ? "s" : ""}`); }
    if (r.hits && ["Cavalry", "Chariot", "Elephant"].includes(fam(t.type))) { const f = SYR_PSYCH.fearTest(s, t); if (!f.pass) t.tokens.break += 1; notes.push(`Fear test ${f.total}: ${f.pass ? "passed" : "failed, +1 Break Token"}`); }
    return notes.join("; ");
  }
  // Shields of Lagash: at the End of the Round, friendly units with a Shield on Hold, not Locked,
  // move straight forward up to half their Move, stopping 1" from enemies; they keep the Hold token.
  const shielded = u => (u.stats.armor.parts || []).some(pp => /Shield/i.test(pp.name));
  function lagash(s) {
    ["p1", "p2"].forEach(p => {
      if (!ong(s, "shields-of-lagash", p)) return;
      if (onTable(s, p).some(u => shielded(u) && SYR_CHARGE.locked(s, u))) { discard(s, "shields-of-lagash", p, "a friendly unit with a Shield is Locked in Combat"); return; }
      onTable(s, p).filter(u => shielded(u) && u.tokens.action === "hold").forEach(u => {
        const before = U.footprints(u), t = SYR_SPECIAL.furthest(s, u, G.forward(u.facing), M.moveValue(u) / 2, {});
        if (t > 0) { if (u.order === "closed") { const f = G.forward(u.facing); u.x += f.x * t; u.y += f.y * t; } else { const f = G.forward(u.facing); u.models.forEach(m => { if (m.x != null) { m.x += f.x * t; m.y += f.y * t; } }); const c = U.centre(u); u.x = c.x; u.y = c.y; } M.applyHazards(s, u, before, U.footprints(u), "Shields of Lagash"); }
        (s.cardLog = s.cardLog || []).push({ player: p, cardId: "shields-of-lagash", round: s.round, notes: [`${u.name} advances ${Math.round(t * 10) / 10}″ (Shields of Lagash)`] });
      });
    });
  }
  // Sound the Recall: losing units within 30" of the Army Musician may Withdraw.
  function recallUnits(s, melee, loser) {
    if (!eff(s, "sound-the-recall", loser)) return [];
    const am = charUnit(s, loser, "Army Musician"); if (!am) return [];
    return melee.units.map(id => s.units[id]).filter(u => u && u.status === "table" && u.owner === loser && SYR_CHARGE.enemiesInContact(s, u).length && dist(charUnit(s, loser, "Army Musician", u), u) <= 30 * cmdRange(s) + EPS && !netted(s, u));
  }
  // Changping (#51): enemy units in base contact with 2 or more of the player's units, until the
  // end of the Morale Phase: -1 to Break tests, and they can't be Rallied.
  const changping = (s, u) => (s.roundEffects || []).some(e => e.cardId === "changping" && e.round === s.round && e.owner !== u.owner && SYR_CHARGE.enemiesInContact(s, u).filter(o => o.owner === e.owner).length >= 2);
  // Trumpets of the Divisions (#52): a Musician's Special Move even on Hold (keeping the token), up to 2".
  const trumpets = (s, u) => !!eff(s, "trumpets-of-the-divisions", u.owner) && hasChar(u, "Musician");
  const riposte = (s, u) => chose(s, "riposte", u) && holding(s, u);
  const impetus = (s, u) => !!eff(s, "impetus", u.owner);
  return { burnable, burn, featuresTouching, panoplia, furorUp, furorPen, custom, ruleRallyBlock, rallyRange, tenThousand, cannotHold, impetus, changping, trumpets, riposte, recallUnits, flaming, afterFlamingHit, amun, inspired, inspireTargets, holding, orontes, dropMarsh, synaspismos, armorBonus, spearheadRange, noMeleeAttacks, usMult, netted, ipsusBlock, piye, initiativeCards, omens, eclipseRetinues, retinueOff, endOfOrders, discard, downpourChariot, sandstorm, shootMods, volleyThrow, meleeMods, lengthBonus, setSpears, breakMods, fearMods, fearAutoPass, noTerrify, ndr, rallyMods, rallyAnyone, moveBonus, eagleNoLoss, specialMoveBlocked, hammer, terrifyAll, scorch, eclipse, afterMelee, onCharged, onFlee, onBreakFail, endOfRoundDiscards, rangeLimit, bribed, cmdRange,
    REACTIVE, beastTarget, trigger, windowOpen, handlers, playable, targets, timingOf, def, DEFS, endOfRound, accuracyMods, quiet };
})();
