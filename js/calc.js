// NHB calculations. Pure functions; no DOM. Shared by the page and the test script.
window.NHB = (function () {
  const ARMOR_CATALOG = {
    "Light Armor": { v: 1, text: "" },
    "Medium Armor": { v: 2, runflee: -1, text: "-1 Armor while the unit has a Run or Flee Action Token" },
    "Heavy Armor": { v: 3, runflee: -1, move: -1, text: "Unwieldy (1). -1 Armor while the unit has a Run or Flee Action Token" },
    "Buckler": { v: 0, melee: 1, text: "+1 Armor against Melee attacks" },
    "Shield": { v: 1, hold: 1, text: "+1 Armor while the unit has a Hold Action Token" },
    "Heavy Shield": { v: 2, hold: 1, runflee: -1, move: -1, text: "+1 Armor while the unit has a Hold Action Token. -1 Armor while the unit has a Run or Flee Action Token" },
    "Barding": { v: 1, move: -1, text: "Horse armor. Cavalry only" }
  };
  const TYPE_ARMOR = { "Cavalry": 1, "Light Cavalry": 1, "Skirmishing Cavalry": 1, "Chariot": 1 };
  const CLOSED_ONLY = ["Warrior", "Cavalry", "Chariot", "Elephant"];
  const RETINUE = ["Commander", "Army Musician", "Army Standard Bearer"];

  // Army Morale bonus per character, from the rulebook. T = model Training.
  const CHAR_MORALE = {
    "Lead Captain": t => t, "Rear Captain": t => t, "Lord": t => 3 * t,
    "Standard Bearer": t => 2 * t, "Army Standard Bearer": t => 4 * t,
    "Army Musician": t => 2 * t, "Commander": t => 3 * t, "Musician": t => t
  };
  const CHAR_GRANTS = {
    "Lord": ["Noble"], "Ranger Captain": ["Surefooted"],
    "Shaman": ["Frenzy"], "Volleymaster": ["Volley"], "Bowmaster": ["Aim"],
    "Tribal Leader": ["Noble"]
  };

  const isOpen = u => !!u.range;
  const saveFor = v => v <= 0 ? "–" : v === 1 ? "6+" : v === 2 ? "5+" : v === 3 ? "4+" : v === 4 ? "3+" : "2+";

  function models(u, sel) {
    if (u.range) return Math.min(u.range[1], Math.max(u.range[0], sel.count || u.range[0]));
    const c = u.comps[sel.comp || 0] || u.comps[0];
    return c[0] * c[1];
  }
  function ranksFiles(u, sel) {
    if (u.range) return null;
    const c = u.comps[sel.comp || 0] || u.comps[0];
    return { ranks: c[0], files: c[1] };
  }
  // Mixed Units by rank: models in the "front" and "rest" parts. Normally the 1st rank and the
  // others; with mixedLayout "alternate" (Nga Tsut), ranks 1, 3, ... and ranks 2, 4, ...
  function mixedSizes(u, sel) {
    const rf = ranksFiles(u, sel);
    if (!rf) return { front: 0, rest: 0 };
    if (u.mixedLayout === "alternate") return { front: Math.ceil(rf.ranks / 2) * rf.files, rest: Math.floor(rf.ranks / 2) * rf.files };
    return { front: rf.files, rest: rf.files * (rf.ranks - 1) };
  }

  function chosenChars(u, sel) {
    const out = [];
    (u.chars || []).forEach((g, i) => {
      const name = sel.chars && sel.chars[i];
      if (!name) return;
      const hit = g.one.find(o => o[0] === name);
      // A paired option (e.g. "Lord and Army Standard Bearer") lists its characters and their costs as a third element.
      if (hit && hit[2]) hit[2].forEach(([n, c]) => out.push({ name: n, cost: c, note: g.note || "" }));
      else if (hit) out.push({ name: hit[0], cost: hit[1], note: g.note || "" });
    });
    return out;
  }

  function loadout(u, sel) {
    let weapons = u.equip.slice();
    let shield = u.shield, body = u.body, barding = u.barding || null, crewPlus = 0, perModel = u.points || 0, gearOverride = null;
    const dropRules = [];   // special rules a choice takes away (e.g. Lbym lose Phalanx with the Roman kit)
    const addRules = [];    // special rules a choice grants (e.g. the Aga-ús Retinue's Heavy Shield gains Shieldwall)
    const opts = u.opts || [];
    // Mixed Units by rank: each part's weapons, after any swap aimed at one part ("part": "front" or "rest").
    // Such a swap replaces only that part's weapons and costs its "c" per model in that part.
    const kit = u.mixed ? { front: (u.mixed.front.w || []).slice(), rest: (u.mixed.rest.w || []).slice() } : null;
    const sizes = kit ? mixedSizes(u, sel) : null;
    let partCost = 0;
    opts.forEach((o, i) => {
      if (o.kind !== "swap") return;
      const ch = o.choices[(sel.swaps && sel.swaps[i]) || 0];
      if (o.part && kit) {
        const old = kit[o.part];
        if (ch.w) {
          kit[o.part] = ch.w.slice();
          weapons = weapons.filter(w => !old.includes(w));
          kit[o.part].forEach(w => { if (!weapons.includes(w)) weapons.push(w); });
        }
        if (ch.dropRules) dropRules.push(...ch.dropRules);
        if (ch.addRules) addRules.push(...ch.addRules);
        partCost += (ch.c || 0) * sizes[o.part];
        return;
      }
      if (ch.w) weapons = ch.w.slice();
      if ("shield" in ch) shield = ch.shield;
      if ("body" in ch) body = ch.body;
      if ("barding" in ch) barding = ch.barding;
      if (ch.gear) gearOverride = ch.gear;
      if (ch.dropRules) dropRules.push(...ch.dropRules);
      if (ch.addRules) addRules.push(...ch.addRules);
      perModel += ch.c || 0;
    });
    const disabled = {};
    opts.forEach((o, i) => {
      if (o.kind !== "add") return;
      if (o.unlessWeapon && weapons.includes(o.unlessWeapon)) { disabled[i] = true; return; }
      if (o.ifWeapon && !weapons.includes(o.ifWeapon)) { disabled[i] = true; return; }
      if (!(sel.adds && sel.adds[i])) return;
      if (o.w) o.w.forEach(w => { if (!weapons.includes(w)) weapons.push(w); });
      if (o.shield) shield = o.shield;
      if (o.body) body = o.body;
      if (o.barding) barding = o.barding;
      if (o.crewPlus) crewPlus += o.crewPlus;
      perModel += o.c || 0;
    });
    // Mixed Units: some models take an option. Cost is per model taking it; the unit's
    // armor uses the most common save, so a shield counts only if most models carry it.
    const n = models(u, sel);
    let countCost = partCost; const mixed = []; const groupUse = {}; const groupCap = {};
    opts.forEach((o, i) => {
      if (o.kind !== "count") return;
      const k = Math.max(0, Math.min(n, (sel.counts && sel.counts[i]) || 0));
      if (!k) return;
      countCost += k * (o.c || 0);
      mixed.push({ label: o.label, n: k });
      if (o.group) groupUse[o.group] = (groupUse[o.group] || 0) + k;
      if (o.group && o.groupCap) groupCap[o.group] = Math.floor(n * o.groupCap);
      if (o.w) o.w.forEach(w => { if (!weapons.includes(w)) weapons.push(w); });
      if (o.shield && k * 2 > n) shield = o.shield;
    });
    opts.forEach((o, i) => {
      if (o.kind !== "count" || !o.replaces) return;
      const used = o.group ? (groupUse[o.group] || 0) : ((sel.counts && sel.counts[i]) || 0);
      if (used >= n) weapons = weapons.filter(w => w !== o.replaces);
    });
    const gear = (gearOverride || u.gear || []).filter(g => !weapons.includes(g));
    return { weapons, gear, shield, body, barding, crewPlus, perModel, disabled, countCost, mixed, groupUse, groupCap, dropRules, addRules, kit };
  }

  function armorDef(u, name) {
    if (!name) return null;
    return Object.assign({ name, v: 0 }, ARMOR_CATALOG[name] || {}, (u.armors || {})[name] || {});
  }

  function armorCalc(u, body, shield, barding) {
    if (u.type === "Elephant") {
      return { value: 3, save: saveFor(3), melee: 3, shoot: 3, hold: 0, runflee: 0, notes: ["Great Toughness: 3 Armor, ignores mahout and crew armor"] };
    }
    const parts = [armorDef(u, body), armorDef(u, shield), armorDef(u, barding)].filter(Boolean);
    const mod = TYPE_ARMOR[u.type] || 0;
    let value = mod, melee = 0, shoot = 0, hold = 0, holdShoot = 0, runflee = 0;
    const notes = [];
    let vs6 = 0;
    parts.forEach(p => {
      value += p.v || 0; melee += p.melee || 0; shoot += p.shoot || 0; hold += p.hold || 0; holdShoot += p.holdShoot || 0; runflee += p.runflee || 0;
      if (p.vsStr) notes.push(p.vsStr);
      vs6 += p.vs6 || 0;
    });
    if (u.shorn && vs6 > 1) vs6 = 1;   // Shorn Ones: only 1 Armor lost with both pieces
    if (vs6) notes.unshift(`Against Strength 6+ weapons: Armor ${Math.max(0, value - vs6)} (${saveFor(value - vs6)})`);
    if (u.type === "Chariot") notes.push("Protected Platform: +1, uses crew armor");
    else if (mod) notes.push("Toughness: +1 (Cavalry)");
    return { value, save: saveFor(value), melee: value + melee, shoot: value + shoot, hold, holdShoot, runflee, notes, parts };
  }

  function armor(u, sel, lo) {
    lo = lo || loadout(u, sel);
    if (u.mixed) {
      // Mixed Unit: use the most common save, or the weaker if tied.
      const front = armorCalc(u, lo.body, u.mixed.front.shield, lo.barding);
      const rest = armorCalc(u, lo.body, u.mixed.rest.shield, lo.barding);
      const { front: frontN, rest: restN } = mixedSizes(u, sel);
      const useFront = frontN > restN || (frontN === restN && front.value < rest.value);
      if (u.frontArcArmor) {
        // Wall of Spara: the front arc uses the 1st Rank's armor; other arcs use the most common save.
        const other = useFront ? front : rest;
        front.mixedNote = `Front arc uses the ${u.mixed.front.label}: Armor ${front.value} (${front.save}). Flanks and rear: Armor ${other.value} (${other.save}).`;
        return front;
      }
      const main = useFront ? front : rest;
      if (front.value !== rest.value) main.mixedNote = `${u.mixed.front.label}: Armor ${front.value} (${front.save}); ${u.mixed.rest.label}: Armor ${rest.value} (${rest.save}). Unit uses the most common save.`;
      return main;
    }
    return armorCalc(u, lo.body, lo.shield, lo.barding);
  }

  function moveValue(u, lo) {
    // Profile Move is unmodified; every armor and shield Move penalty applies, default gear included.
    // Mixed units move as one tray, so the slowest loadout sets the Move.
    let m = u.move;
    const shield = u.mixed ? (u.mixed.front.shield || u.mixed.rest.shield) : lo.shield;
    if (lo.body) m += (armorDef(u, lo.body).move || 0);
    if (shield && !u.ignoreShieldMove) m += (armorDef(u, shield).move || 0);   // ignoreShieldMove: Ligurēs (Hill-Bred)
    if (lo.barding) m += (armorDef(u, lo.barding).move || 0);
    // Unwieldy (X): Open Order units lose X Move (Closed Order pay it when turning instead).
    if (isOpen(u)) {
      let x = 0;
      (lo.weapons || []).forEach(w => {
        const t = (u.weapons && u.weapons[w] && u.weapons[w][3]) || "";
        const mm = t.match(/Unwieldy \((\d+)\)/);
        if (mm && (!/With Shield/.test(t) || shield)) x = Math.max(x, +mm[1]);
      });
      // Heavy Armor carries Unwieldy (1), which stacks with a weapon's Unwieldy.
      if (lo.body === "Heavy Armor") x += 1;
      m -= x;
    }
    return m;
  }

  function health(u, sel, lo) {
    const n = models(u, sel);
    let hp;
    if (u.type === "Chariot") { const c = u.crew, extra = (lo || loadout(u, sel)).crewPlus || 0; hp = n * (c.driver + c.crew + extra + c.horses); } // extra: optional crewman (e.g. a shield-bearer)
    else if (u.type === "Elephant") hp = 6 * n;
    else if (/Warmachine/.test(u.type)) hp = n;
    else hp = n;
    return {
      hp,
      weakened: Math.floor(hp * 0.75),
      half: Math.floor(hp * 0.5),
      mass: Math.floor(hp * 0.25),
      removeAtHalf: Math.floor(n / 2)
    };
  }

  function activeRules(u, sel) {
    const chars = chosenChars(u, sel).map(c => c.name);
    const lo = loadout(u, sel);
    const drop = lo.dropRules || [];
    let rules = (u.rules || []).filter(r => !drop.includes(r));
    (lo.addRules || []).forEach(r => { if (!rules.includes(r)) rules.push(r); });
    chars.forEach(c => (CHAR_GRANTS[c] || []).forEach(r => { if (!rules.includes(r)) rules.push(r); }));
    if (chars.includes("Taskmaster") || chars.includes("Tribal Leader")) rules = rules.filter(r => r !== "Levy");
    // Unit-type abilities: units that fight on trays (Closed Order, including Light units deployed that way)
    // have Collision and Exposed Flanks; every Light and Skirmishing Warrior or Cavalry unit has Evasion.
    if (!u.range) ["Collision", "Exposed Flanks"].forEach(r => { if (!rules.includes(r)) rules.push(r); });
    if (/^(Light|Skirmishing) (Warrior|Cavalry)/.test(u.type) && !rules.includes("Evasion")) rules.push("Evasion");
    return rules;
  }

  function unitStrength(u, sel, lo) {
    lo = lo || loadout(u, sel);
    const n = models(u, sel);
    const levy = activeRules(u, sel).includes("Levy");
    const rf = ranksFiles(u, sel);
    if (u.type === "Chariot") { const c = u.crew; return n * (c.driver + c.crew + (lo.crewPlus || 0) + (c.horseUS == null ? 2 : c.horseUS) * c.horses); } // horseUS: Straddle Car
    if (u.type === "Elephant") { const c = u.crew; return n * (c.mahout + c.crew + lo.crewPlus + (u.elephantUS == null ? 12 : u.elephantUS)); } // elephantUS: Plm (Smaller Breed)
    if (/Warmachine/.test(u.type)) return n + (u.engineUS || 3);
    const per = /Cavalry/.test(u.type) ? 3 : 1;
    const riders = /Cavalry/.test(u.type) ? n * (lo.crewPlus || 0) : 0; // Camel Riders: +1 per extra rider
    if (!levy) return n * per + riders;
    if (rf) return (rf.ranks > 1 ? n - rf.files : n) * per; // Closed Order Levy: ignore rear rank (a single rank still counts)
    return Math.ceil(n * per / 2);                  // Open Order Levy: half, rounded up
  }

  // Light units choose Closed or Open Order at deployment; Levy changes their Unit Strength between the two.
  function unitStrengthOpen(u, sel) {
    if (!/^Light (Warrior|Cavalry)/.test(u.type)) return null;
    const n = models(u, sel), per = /Cavalry/.test(u.type) ? 3 : 1;
    return activeRules(u, sel).includes("Levy") ? Math.ceil(n * per / 2) : n * per;
  }

  function points(u, sel, lo) {
    lo = lo || loadout(u, sel);
    if (u.points == null) return null;
    return lo.perModel * models(u, sel) + (lo.countCost || 0) + (u.engine || 0) + chosenChars(u, sel).reduce((s, c) => s + (c.cost || 0), 0);
  }

  // Army Morale counts the men at their Training: drivers, mahouts and crewmen for Chariots and Elephants. Mounts are added separately (mountMorale).
  function moraleModels(u, sel) {
    const n = models(u, sel);
    if (u.type === "Chariot") return n * (u.crew.driver + u.crew.crew + (loadout(u, sel).crewPlus || 0));
    if (u.type === "Elephant") return n * (u.crew.mahout + u.crew.crew + loadout(u, sel).crewPlus);
    if (/Cavalry/.test(u.type)) return n * (1 + (loadout(u, sel).crewPlus || 0)); // Camel Riders: extra riders count
    return n;
  }
  // Mounts add a flat amount: 1 per horse, donkey or camel, 5 per elephant (not multiplied by Training).
  // u.mountMorale overrides the 1 per horse (Horses of Kush: 2).
  function mountMorale(u, sel) {
    const n = models(u, sel), per = u.mountMorale || 1;
    if (u.type === "Chariot") return n * u.crew.horses * per;
    if (u.type === "Elephant") return n * 5;
    if (/Cavalry/.test(u.type)) return n * per;
    return 0;
  }
  function morale(u, sel) {
    const t = u.training, n = moraleModels(u, sel);
    const base = t * n + mountMorale(u, sel);
    const bonus = chosenChars(u, sel).reduce((s, c) => s + (CHAR_MORALE[c.name] ? CHAR_MORALE[c.name](t) : 0), 0);
    return { base, bonus, total: base + bonus };
  }

  function armyMorale(total) {
    return {
      total,
      unease: Math.floor(total * 0.75),
      panic: Math.floor(total * 0.5),
      massPanic: Math.floor(total * 0.25)
    };
  }

  // Per-model options tied to a weapon ("with": e.g. Atlatls only for Mācuahuitl models): how many
  // models carry that weapon after the other per-model choices.
  function carriersOf(u, sel, weapon) {
    const n = models(u, sel), opts = u.opts || [], k = i => Math.max(0, Math.min(n, (sel.counts && sel.counts[i]) || 0));
    let took = 0, replaced = false, given = 0, optional = false;
    opts.forEach((o, i) => {
      if (o.kind !== "count") return;
      if (o.replaces === weapon) { replaced = true; took += k(i); }
      if (!o.with && (o.w || []).includes(weapon)) { optional = true; given += k(i); }
    });
    return replaced ? Math.max(0, n - took) : optional ? given : n;
  }
  // The most models option oi may have: the unit's size, or for a "with" option the models carrying
  // that weapon, less those that already took another option giving the same weapon(s).
  function countCap(u, sel, oi) {
    const n = models(u, sel), o = (u.opts || [])[oi];
    if (!o || !o.with) return n;
    const same = (u.opts || []).reduce((a, x, i) => a + (i !== oi && x.kind === "count" && x.with === o.with && String(x.w) === String(o.w) ? ((sel.counts && sel.counts[i]) || 0) : 0), 0);
    return Math.max(0, carriersOf(u, sel, o.with) - same);
  }

  function warnings(u, sel) {
    const w = [];
    (u.chars || []).forEach((g, i) => {
      if (g.req && !(sel.chars && sel.chars[i])) w.push(`Must take ${g.one.map(o => o[0]).join(" or ")}`);
    });
    const lo = loadout(u, sel), n = models(u, sel);
    Object.entries(lo.groupUse || {}).forEach(([g, k]) => { const cap = (lo.groupCap || {})[g] ?? n; if (k > cap) w.push(cap < n ? `Only ${cap} models (half the unit) can swap weapons (${k} chosen)` : `Only ${n} models can swap weapons (${k} chosen)`); });
    (u.opts || []).forEach((o, i) => {
      const k = (sel.counts && sel.counts[i]) || 0;
      if (o.kind === "count" && o.with && k > countCap(u, sel, i)) { const c = carriersOf(u, sel, o.with); w.push(`Only ${c} model${c === 1 ? "" : "s"} carry the ${o.with}, so at most ${countCap(u, sel, i)} can take the ${(o.w || [])[0] || "option"} (${k} chosen)`); }
    });
    return w;
  }

  // Mercenary slots come from Command cards: one slot per unit a card allows, optionally limited to some unit ids.
  // mercFit matches the chosen mercenary units to those slots (a small bipartite matching), so a unit only
  // counts if some card in the deck allows it.
  // pool (optional): the mercenary list; units marked cardOnly (e.g. Pḏtyw for King of Kings) are left out of open slots.
  // extra (optional): slots from an army's own rule (see armySlots).
  function mercSlots(cards, pool, extra) {
    const slots = [], open = pool && pool.units.some(u => u.cardOnly) ? pool.units.filter(u => !u.cardOnly).map(u => u.id) : null;
    (cards || []).forEach(c => { for (let k = 0; k < (c.mercs || 0); k++) slots.push({ card: c.id, name: c.name, units: c.mercUnits || open, dropMercenary: !!c.dropMercenary }); });
    (extra || []).forEach(s => slots.push(s));
    // Slots whose units lose the Mercenary rule (e.g. Lord of Asia) are filled first.
    return slots.sort((a, b) => b.dropMercenary - a.dropMercenary);
  }
  // Army rules that give mercenary slots through Retinue characters (Hannibal's Forces, Mḥšbm):
  // army.paymasters = { name, pool: [unit ids], drop: character whose unit loses Mercenary, keep: character whose unit keeps it }.
  function armySlots(army, list) {
    const pm = army && army.paymasters;
    if (!pm) return [];
    const slots = [];
    (list || []).filter(s => !s.src).forEach(sel => {
      const u = army.units.find(x => x.id === sel.unitId); if (!u) return;
      chosenChars(u, sel).forEach(c => {
        if (c.name === pm.drop) slots.push({ card: "paymasters", name: `${pm.name} (${c.name})`, units: pm.pool, dropMercenary: true, loyalSlot: true });
        if (c.name === pm.keep) slots.push({ card: "paymasters", name: `${pm.name} (${c.name})`, units: pm.pool, dropMercenary: false });
      });
    });
    return slots;
  }

  function mercFit(slots, ids) {
    const owner = slots.map(() => -1);
    const can = (s, id) => !slots[s].units || slots[s].units.includes(id);
    function place(i, seen) {
      for (let s = 0; s < slots.length; s++) {
        if (seen[s] || !can(s, ids[i])) continue;
        seen[s] = true;
        if (owner[s] < 0 || place(owner[s], seen)) { owner[s] = i; return true; }
      }
      return false;
    }
    const unplaced = [];
    ids.forEach((id, i) => { if (!place(i, [])) unplaced.push(id); });
    return { ok: unplaced.length === 0, unplaced, owner };
  }

  // opts.pools: extra unit lists by source (e.g. { mercs: ... }); opts.mercSlots: mercenary slots from the Command deck (see mercSlots).
  function summarize(army, list, limit, opts) {
    opts = opts || {};
    const pools = opts.pools || {};
    let pts = 0, morale = 0;
    list = list.filter(sel => ((sel.src && pools[sel.src]) || army).units.some(x => x.id === sel.unitId));
    const units = list.map(sel => {
      const u = ((sel.src && pools[sel.src]) || army).units.find(x => x.id === sel.unitId);
      const lo = loadout(u, sel);
      const p = points(u, sel, lo) || 0;
      const m = NHB.morale(u, sel);
      pts += p; morale += m.total;
      return { u, sel, lo, pts: p, morale: m, armor: armor(u, sel, lo), health: health(u, sel, lo), us: unitStrength(u, sel, lo), usOpen: unitStrengthOpen(u, sel), move: moveValue(u, lo), rules: activeRules(u, sel), chars: chosenChars(u, sel), warn: warnings(u, sel) };
    });
    const retCount = {};
    units.forEach(x => x.chars.forEach(c => { if (RETINUE.includes(c.name)) retCount[c.name] = (retCount[c.name] || 0) + 1; }));
    // retinueMax: an army rule may allow more than one (Armies of Alexander, Two Wings: 2 Commanders).
    const maxOf = k => (army.retinueMax && army.retinueMax[k]) || 1;
    const armyWarn = Object.keys(retCount).filter(k => retCount[k] > maxOf(k)).map(k => maxOf(k) > 1 ? `Only ${maxOf(k)} ${k}s allowed in this army (you have ${retCount[k]})` : `Only one ${k} allowed per army (you have ${retCount[k]})`);
    let slots = opts.mercSlots || [];
    // Mḥšbm: the Commander may instead take the Mercenary rule away from one unit of the army's own list.
    const pm = army.paymasters;
    const loyal = pm ? units.filter(x => !x.sel.src && x.sel.loyal && (x.u.rules || []).includes("Mercenary")) : [];
    if (loyal.length) {
      const hasDrop = units.some(x => !x.sel.src && x.chars.some(c => c.name === pm.drop));
      if (!hasDrop) armyWarn.push(`${pm.name}: only a ${pm.drop} can take the Mercenary rule away from a unit`);
      else if (loyal.length > 1) armyWarn.push(`${pm.name}: only 1 unit can lose the Mercenary rule (you have ${loyal.length})`);
      else {
        loyal[0].rules = loyal[0].rules.filter(r => r !== "Mercenary");
        loyal[0].viaCard = `${pm.name} (${pm.drop})`;
        slots = slots.map(s => s.loyalSlot ? Object.assign({}, s, { dropMercenary: false }) : s);
      }
    }
    const mercIds = list.filter(s => s.src === "mercs").map(s => s.unitId);
    if (mercIds.length) {
      const fit = mercFit(slots, mercIds), mercName = id => ((pools.mercs || { units: [] }).units.find(x => x.id === id) || { name: id }).name;
      if (!slots.length) armyWarn.push(`Mercenary units need a mercenary Command card in your deck${pm ? ` or ${pm.name} from a ${pm.drop} or ${pm.keep}` : ""} (you have ${mercIds.length})`);
      else if (mercIds.length > slots.length) armyWarn.push(`Your Command deck allows ${slots.length} mercenary unit${slots.length > 1 ? "s" : ""} (you have ${mercIds.length})`);
      else if (!fit.ok) armyWarn.push(`No mercenary Command card in your deck has room for ${[...new Set(fit.unplaced.map(mercName))].join(", ")}`);
      // Units placed in a slot from a card like Lord of Asia fight without the Mercenary rule; every other
      // card (e.g. King of Kings, which borrows units from other army lists) always gives them Mercenary.
      const mercUnits = units.filter(x => x.sel.src === "mercs");
      fit.owner.forEach((i, s) => {
        if (i < 0) return;
        const x = mercUnits[i];
        if (!slots[s].dropMercenary) { if (!x.rules.includes("Mercenary")) x.rules = x.rules.concat("Mercenary"); return; }
        x.rules = x.rules.filter(r => r !== "Mercenary");
        x.viaCard = slots[s].name;
      });
    }
    if (pts > limit) armyWarn.unshift(`Over the limit by ${pts - limit} points`);
    const under = Math.max(0, limit - pts);
    return { units, pts, limit, under, bid: Math.min(25, under), morale: armyMorale(morale), armyWarn };
  }

  const charMorale = (name, t, parts) => parts ? parts.reduce((s, [n]) => s + charMorale(n, t), 0) : CHAR_MORALE[name] ? CHAR_MORALE[name](t) : 0;
  return { mercSlots, armySlots, mercFit, charMorale, armorDef, models, ranksFiles, mixedSizes, countCap, carriersOf, loadout, armor, health, unitStrength, points, morale, armyMorale, moveValue, activeRules, chosenChars, warnings, summarize, saveFor, isOpen, CLOSED_ONLY, RETINUE };
})();
if (typeof module !== "undefined") module.exports = window.NHB;
