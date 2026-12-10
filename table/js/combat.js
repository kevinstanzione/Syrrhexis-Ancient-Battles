// Dice and damage: the Hitting / Wounding tables, Armor Saves, Suppression, and what Damage does
// to a unit (Damage & Health, chapter 18; Army Morale losses, chapter 19). Used by Shooting now
// and by Melee later. Dice come from the seeded generator in the state, so every roll replays.
window.SYR_COMBAT = (function () {
  const RNG = SYR_RNG, U = SYR_UNITS;

  // Hitting and Wounding Tables: value 1-10 -> { need, gain } (gain < 0 means Lose).
  const TABLE = { 1: [5, -3], 2: [5, -2], 3: [5, -1], 4: [5, 0], 5: [4, 0], 6: [3, 0], 7: [3, 1], 8: [3, 2], 9: [3, 3], 10: [3, 4] };
  const clamp10 = v => Math.max(1, Math.min(10, v));
  const table = v => { const t = TABLE[clamp10(v)]; return { value: clamp10(v), need: t[0], gain: t[1] }; };
  // Armor Save Table: Armor 0 has no save; 1 -> 6+, 2 -> 5+, 3 -> 4+, 4 -> 3+, 5 or more -> 2+.
  const saveNeed = a => (a <= 0 ? null : Math.max(2, 7 - a));

  function roll(s, n) {
    if (n <= 0) return [];
    const r = RNG.d6(s.rng, n); s.rng.draws = r.draws; return r.dice;
  }

  // Armor Value of unit u against one attack, at this moment.
  // attack: { kind: "shoot" | "melee" | "hit", strength (profile Strength, for "against Strength 6+") }
  function armorNow(u, attack) {
    const a = u.stats.armor;
    if (u.type === "Elephant") return { value: 3, notes: ["Great Toughness: always 3"] };
    if (!a.parts) return { value: a.value, notes: ["(older save: fixed Armor)"] };
    const t = u.tokens || {}, hold = t.action === "hold", rf = t.action === "run" || t.action === "flee";
    let v = a.typeMod || 0; const notes = [];
    a.parts.forEach(p => {
      v += p.v;
      if (attack.kind === "melee" && p.melee) { v += p.melee; notes.push(`${p.name} +${p.melee} in melee`); }
      if (attack.kind === "shoot" && p.shoot) { v += p.shoot; notes.push(`${p.name} +${p.shoot} against Shooting`); }
      if (hold && p.hold) { v += p.hold; notes.push(`${p.name} +${p.hold} on Hold`); }
      if (hold && attack.kind === "shoot" && p.holdShoot) { v += p.holdShoot; notes.push(`${p.name} +${p.holdShoot} against Shooting on Hold`); }
      if (rf && p.runflee) { v += p.runflee; notes.push(`${p.name} ${p.runflee} while Running or Fleeing`); }
      if (p.vsMin && attack.strength >= p.vsMin) { v -= 1; notes.push(`${p.name} -1 against Strength ${p.vsMin}+`); }
    });
    return { value: v, notes };
  }

  // Roll one attack group. o: {
  //   attacks, accuracy, strength, profileStrength,
  //   hitDieMod (Phalanx: -1 per die), sunder, saveMods (extra penalties), extraHitsPerHit (Piercing Shot),
  //   suppressionPerHit (0 for no Suppression), target, kind: "shoot" | "melee",
  //   givenHits (skip the hit roll: terrain hits), noGain (Warmachines never Gain or Lose dice) }
  // Returns a full record of every die, for the log and the debug report.
  function attack(s, o) {
    const rec = { kind: o.kind, attacks: o.attacks, accuracy: o.accuracy, strength: o.strength };
    let hits;
    if (o.givenHits != null) { hits = o.givenHits; rec.givenHits = hits; }
    else {
      const h = table(o.accuracy), n = Math.max(0, o.attacks + (o.noGain || o.noGainHit ? 0 : h.gain));
      const dice = roll(s, n), need = h.need + (o.hitDieMod || 0);
      hits = dice.filter(d => d >= need).length;
      Object.assign(rec, { hitTable: h, hitNeed: need, hitDice: dice, hits });
    }
    rec.suppression = (o.suppressionPerHit || 0) * hits;
    // No Wound roll (Kamanda): the hits do something else instead.
    if (o.noWound) { Object.assign(rec, { noWound: true, wounds: 0, saves: 0, damage: 0 }); return rec; }
    const extra = (o.extraHitsPerHit || 0) * hits;
    if (extra) rec.extraHits = extra;
    const toWound = hits + extra;
    const w = table(o.strength), wn = toWound ? Math.max(0, toWound + (o.noGain || o.noGainWound ? 0 : w.gain)) : 0;
    const wDice = roll(s, wn), wounds = wDice.filter(d => d >= w.need).length;
    Object.assign(rec, { woundTable: w, woundDice: wDice, wounds });
    const arm = armorNow(o.target, { kind: o.kind, strength: o.profileStrength != null ? o.profileStrength : o.strength });
    // Mixed units whose 1st Rank carries the shields (Guru, Pavise...): attacks from a flank or the
    // rear use the other ranks' Armor (the builder works it out: "Flanks and rear: Armor N").
    const restM = o.from && o.target.order === "closed" && /Flanks and rear: Armor (\d+)/.exec((o.target.stats.armor || {}).mixedNote || "");
    if (restM && SYR_SHOOT.arcOf(o.target, o.from) !== "front") { arm.value = +restM[1]; arm.notes = (arm.notes || []).concat([`from the ${SYR_SHOOT.arcOf(o.target, o.from)}: the other ranks' Armor ${restM[1]}`]); }
    const eff = arm.value + (o.armorBonus || 0) - (o.sunder || 0) - (o.saveMods || 0);
    if (o.armorBonus) arm.notes.push(`+${o.armorBonus} (${o.armorBonusWhy || "bonus"})`);
    const need = saveNeed(eff);
    const sDice = need ? roll(s, wounds) : [];
    const saves = need ? sDice.filter(d => d !== 1 && d >= need).length : 0;
    Object.assign(rec, { armor: arm.value, armorNotes: arm.notes, armorAfter: eff, saveNeed: need, saveDice: sDice, saves, damage: wounds - saves });
    return rec;
  }

  // ---------- Damage & Health ----------
  const CATS = ["full", "weakened", "half", "mass", "eradicated"];
  function categoryFor(u, hpLeft) {
    const h = u.stats.health;
    if (hpLeft <= 0) return "eradicated";
    if (hpLeft <= h.mass) return "mass";
    if (hpLeft <= h.half) return "half";
    if (hpLeft <= h.weakened) return "weakened";
    return "full";
  }
  const PEN = { full: [0, 0], weakened: [-1, -1], half: [-1, -1], mass: [-2, -2], eradicated: [-2, -2] };
  const BREAK_ON_ENTER = { weakened: 1, half: 2, mass: 2 };

  // Subtract Damage from a unit and apply every category it enters: Break Tokens, Accuracy and
  // Strength penalties, removing half its models at Half Strength, and 25% of its Contribution in
  // Army Morale for each category entered. Returns what happened, for the log.
  // opts.noBreak: no Break Tokens for the breakpoints crossed (Dāça's self-destroyed chariots, #55).
  function applyDamage(s, u, dmg, why, opts) {
    const out = { unit: u.id, damage: dmg, entered: [], removedModels: 0, moraleLost: 0, why };
    if (!dmg || u.status !== "table") return out;
    u.damage += dmg;
    u.damagedRound = s.round;           // for Break tests: a unit that took Damage this round removes only 1 Break Token
    const left = u.stats.health.hp - u.damage;
    const from = CATS.indexOf(u.healthCat || "full"), to = CATS.indexOf(categoryFor(u, left));
    for (let i = from + 1; i <= to; i++) {
      const cat = CATS[i];
      out.entered.push(cat);
      const cost = Math.ceil((u.stats.contribution || 0) * 0.25);
      if (cat === "eradicated") continue;
      out.moraleLost += cost;
      u.moraleLost = (u.moraleLost || 0) + cost;
      if (!(opts && opts.noBreak)) u.tokens.break += BREAK_ON_ENTER[cat] || 0;
      if (cat === "half") {
        const undo = { models: JSON.parse(JSON.stringify(u.models)), alive: u.alive != null ? u.alive : u.modelCount, breakTokens: BREAK_ON_ENTER.half || 0 };
        out.removedModels = removeHalf(u);
        // Open Order: the rearmost models went; the owner may choose others instead (a window).
        if (u.order === "open" && s.turn && out.removedModels > 0) { s.turn.windows = s.turn.windows || []; s.turn.windows.push({ player: u.owner, cards: [], ctx: { halfPick: u.id, before: undo.models, n: out.removedModels }, round: s.round }); }
        else if (u.order === "closed" && s.turn && out.removedModels > 0) { const pk = halfPickClosed(u, undo.models); if (pk) { s.turn.windows = s.turn.windows || []; s.turn.windows.push({ player: u.owner, cards: [], ctx: Object.assign({ halfPick: u.id, before: undo.models, closed: true }, pk), round: s.round }); } }
        // Golden Spearmen: a Mešedi unit entering Half Strength (response window).
        if (/Me[sš]edi/i.test(u.name)) SYR_CARDS.trigger(s, u.owner, ["golden-spearmen"], { unit: u.id, undo });
      }
    }
    // Sacred Band: at Half Strength or Mass Casualties it gains Frenzy and Suicidal.
    if (u.stats.custom && u.stats.custom["Sacred Band"] && to >= CATS.indexOf("half") && from < CATS.indexOf("half")) ["Frenzy", "Suicidal"].forEach(r => { if (!u.stats.rules.includes(r)) u.stats.rules.push(r); });
    // Furious (Elephants): reaching Half Strength gives Stampede and Suicidal.
    if (u.type === "Elephant" && to >= CATS.indexOf("half") && from < CATS.indexOf("half")) {
      ["Stampede", "Suicidal"].forEach(r => { if (!u.stats.rules.includes(r) && !(r === "Stampede" && u.stats.rules.includes("Run Them Down"))) u.stats.rules.push(r); });
      out.furious = true;
      if (u.stats.custom && u.stats.custom["Mallet and Chisel"] && s.turn) { out.malletAndChisel = true; s.turn.windows = s.turn.windows || []; s.turn.windows.push({ player: u.owner, cards: [], ctx: { mallet: u.id }, round: s.round }); }
    }
    if (to > from) {
      const c = CATS[to];
      u.healthCat = c === "eradicated" ? "mass" : c;
      [u.tokens.accPen, u.tokens.strPen] = PEN[c];
      if (out.moraleLost) SYR_ROUNDS.loseMorale(s, u.owner, out.moraleLost, `${u.name}: ${out.entered.filter(c => c !== "eradicated").join(", ")}`);
    }
    if (CATS[to] === "eradicated") {
      // Suicidal: not removed due to Damage until the end of the Combat Phase.
      if (SYR_SPECIAL.suicidal(u)) { if (!u.doomed) { u.doomed = { round: s.round, why: why || "Eradicated" }; out.doomed = true; } }
      else {
        u.status = "removed"; u.removedWhy = why || "Eradicated";
        SYR_ROUNDS.loseRestOfContribution(s, u, "Eradicated");
      }
    }
    return out;
  }

  // Half Strength: remove half the models, rounded down. Closed Order units lose their rear
  // ranks first (the tray stays); Open Order units lose models from the back of the unit.
  // Special Characters are never removed, which only matters for which figure stays on the tray.
  function removeHalf(u) {
    const n = Math.floor((u.alive != null ? u.alive : u.modelCount) / 2);
    u.alive = (u.alive != null ? u.alive : u.modelCount) - n;
    if (u.order === "open") {
      const pieces = u.models.filter(m => m.kind !== "engine");
      // Drop the models furthest back (relative to the unit's facing).
      const f = SYR_GEOM.forward(u.facing || 0);
      const order = pieces.map(m => ({ m, d: m.x == null ? -1e9 : m.x * f.x + m.y * f.y })).sort((a, b) => a.d - b.d);
      const drop = new Set(order.slice(0, n).map(o => o.m));
      u.models = u.models.filter(m => !drop.has(m));
    } else {
      // The tray keeps its size; models leave from the back of the models list (rear ranks), or from
      // the front rank first with Guru (which then has no shields left: it loses Shieldwall).
      if (u.stats.custom && u.stats.custom["Guru"]) { u.models = u.models.slice(n); if (n >= (u.files || n)) { u.guruNoShields = true; u.stats.rules = u.stats.rules.filter(r => r !== "Shieldwall"); } }
      else u.models = u.models.slice(0, Math.max(0, u.models.length - n));   // a rank that only partly goes loses its rightmost models (the owner may choose: halfPickClosed)
    }
    return n;
  }

  // Closed Order with per-model weapons (kits): Half Strength removes the rear ranks first. If a
  // rank only partly goes and its models carry different weapons, the owner chooses which of them
  // go (Kevin, 2026-12-10). Returns the window's choices, or null when there is nothing to choose.
  function halfPickClosed(u, before) {
    if (!u.files || !before.some(m => m.kit)) return null;
    const keep = u.models.length, start = Math.floor(keep / u.files) * u.files, end = Math.min(before.length, start + u.files);
    if (keep === start || end <= keep) return null;
    const choices = []; for (let i = start; i < end; i++) choices.push(i);
    if (new Set(choices.map(i => JSON.stringify(before[i].kit || []))).size < 2) return null;
    const forced = []; for (let i = end; i < before.length; i++) forced.push(i);
    return { n: end - keep, choices, forced, defaultRm: choices.slice(keep - start) };
  }

  // Unit Strength now: the profile's Unit Strength scaled by models left.
  function unitStrengthNow(u) {
    const base = u.order === "open" && u.stats.unitStrengthOpen != null ? u.stats.unitStrengthOpen : u.stats.unitStrength;
    const all = u.modelCount || 1, alive = u.alive != null ? u.alive : all;
    return Math.round(base * alive / all);
  }

  // Hits with no attack roll (terrain, Līlia): wound, save, damage. No Suppression.
  function resolveHits(s, u, n, strength, why) {
    const rec = attack(s, { kind: "hit", givenHits: n, strength, profileStrength: strength, target: u });
    rec.result = applyDamage(s, u, rec.damage, why);
    rec.why = why; rec.target = u.id; rec.round = s.round;
    s.combatLog = s.combatLog || [];
    s.combatLog.push(rec);
    return rec;
  }

  return { table, saveNeed, armorNow, attack, applyDamage, categoryFor, unitStrengthNow, resolveHits, removeHalf, CATS };
})();
