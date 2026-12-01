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
  const dist = (a, b) => minDist(U.footprints(a), U.footprints(b));
  const hasChar = (u, c) => (u.stats.chars || []).includes(c);

  // ---------- What each card needs (the automated ones) ----------
  // grant: { rule, pick: max units to choose (omit = every eligible unit), ok(u) }.
  const WARRIORS = ["Warrior", "Light Warrior", "Skirmishing Warrior"];
  const DEFS = {
    "gods-steward": { grant: { rule: "Frenzy", ok: u => !u.stats.rules.includes("Mercenary") } },
    "feigned-flight": { grant: { rule: "Feign Retreat", pick: 2, ok: u => ["Light Cavalry", "Skirmishing Cavalry"].includes(u.type) } },
    "bodyguard": { grant: { rule: "Guard", pick: 1, ok: u => WARRIORS.includes(u.type) && u.stats.training >= 7 && !/Retinue/i.test(u.name) } },
    "mass-volley": { grant: { rule: "Volley", pick: 1, ok: u => SYR_SHOOT.rangedWeapons(u).length > 0 } },
    "hold-the-line": { grant: { rule: "Disciplined", ok: u => u.order === "closed" } },
    "local-guides": { grant: { rule: "Surefooted", pick: 2, ok: u => WARRIORS.includes(u.type) } },
    "last-stand": { grant: { rule: "Suicidal", ok: () => true } },
    "wall-of-shields": { grant: { rule: "Shieldwall", ok: u => u.type === "Warrior" || (u.type === "Light Warrior" && u.order === "closed") } },
    "words-of-the-rab-shaqe": { pickEnemy: 1, okEnemy: (s, p, t) => onTable(s, p).some(c => hasChar(c, "Commander") && dist(c, t) <= 12 + EPS) },
    "aristanders-eagle": { effect: "eagle" },
    "the-colors-must-not-fall": { pick: 99, ok: u => hasChar(u, "Standard Bearer") || hasChar(u, "Army Standard Bearer"), effect: "colors" },
    "chariots-of-the-storm-god": { effect: "accuracy", mod: { label: "Chariots of the Storm-God", v: 1, ok: u => fam(u.type) === "Chariot" } },
  };
  const def = id => DEFS[id] || null;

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
    if (s.phase === "reserves" && t.reserves && t.reserves.moving) return false;
    if (s.phase === "combat" && t.combat && t.combat.pending) return false;
    return true;
  }
  // The start of a round: its first phase (Reserves, or Orders), before anything has happened in it.
  const noneOrdered = s => ["p1", "p2"].every(p => !s.turn.orders[p].assign || !s.turn.orders[p].count);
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
    return onTable(s, p).some(u => hasChar(u, m[1]) && u.tokens.action !== "flee") ? null : `Needs your ${m[1]}'s unit on the battlefield and not Fleeing`;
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
    if (tm.kind === "list") return "Used when building the army";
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
    if (d.pick) return { units: onTable(s, player).filter(u => d.ok(u)), max: d.pick };
    return { units: [], max: 0 };
  }

  // ---------- Effects that last the round ----------
  // Rules granted "until the end of the round" are added to the unit and taken off again at the End
  // of the Round (only the copies the card added).
  function endOfRound(s) {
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
      const tg = targets(s, p.player, cid), chosen = p.targets || [];
      if (d && (tg.max || tg.enemy)) {
        need(chosen.length >= 1 && chosen.length <= (tg.max || 1) && chosen.every(id => tg.units.some(u => u.id === id)), tg.units.length ? `Choose up to ${tg.max} eligible unit${tg.max > 1 ? "s" : ""}` : "No eligible unit");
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
      } else if (d && d.effect === "accuracy") {
        s.roundEffects = s.roundEffects || [];
        s.roundEffects.push({ cardId: cid, owner: p.player, round: s.round, mod: true });
        rec.notes.push(`${d.mod.label}: +${d.mod.v} Accuracy until the end of the round`);
      } else rec.manual = true;   // the table doesn't automate this card: the players resolve its text
      if (tm.kind === "weather") { s.weather = { cardId: cid, owner: p.player, round: s.round + 1 }; rec.notes.push("Weather for the next round"); }
      if (/^Ongoing\./.test(k.text)) { s.ongoing = s.ongoing || []; s.ongoing.push({ cardId: cid, owner: p.player, round: s.round }); }
      c.played.push(rec);
      s.cardLog = s.cardLog || []; s.cardLog.push(Object.assign({ player: p.player }, rec));
    },
    // An Ongoing card's own condition ended it (the players say so).
    "cards/discard"(s, p) {
      const i = (s.ongoing || []).findIndex(o => o.cardId === p.cardId && o.owner === p.player);
      need(i >= 0, "That card is not in play");
      s.ongoing.splice(i, 1);
    }
  };

  return { handlers, playable, targets, timingOf, def, DEFS, endOfRound, accuracyMods, quiet };
})();
