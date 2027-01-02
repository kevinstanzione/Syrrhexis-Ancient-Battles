// Turns a list-builder list into table units, using the builder's own data and calculations
// (data/armies.js and js/calc.js), so points and profiles always match the builder.
window.SYR_UNITS = (function () {
  const G = SYR_GEOM;
  const DATA = window.NHB_DATA;
  const MERCS = DATA.mercs || { units: [] };

  // Base sizes in mm (width across the front x depth), from Physical Aspects of a Model.
  // These match trays/make_trays.py. Open Order models use the same square or rectangular bases.
  // War engine bases by class (ruling #28): Light 40×40, Heavy 60×60, Massive 60×80 mm;
  // a profile may override it (Carroballista 40×60, a mule cart).
  const ENGINE_BY_PROFILE = { carroballista: [40, 60] };
  function engineMM(unit) {
    if (ENGINE_BY_PROFILE[unit.profileId]) return ENGINE_BY_PROFILE[unit.profileId];
    return /Massive/.test(unit.type) ? [60, 80] : /Heavy/.test(unit.type) ? [60, 60] : [40, 40];
  }
  function baseMM(u) {
    const t = u.type;
    if (t === "Elephant" || (t === "Chariot" && ((u.crew || {}).horses || 0) >= 4)) return [60, 80];
    if (t === "Chariot") return [40, 60];
    if (/Cavalry/.test(t)) return [25, 50];
    return [20, 20];   // Warriors of every kind, and Engineers
  }

  // Light units may fight Closed or Open Order; the player picks at deployment.
  const canChooseOrder = u => /^Light (Warrior|Cavalry)$/.test(u.type) && !!u.comps;
  const defaultOrder = u => (u.range ? "open" : "closed");

  const armyById = id => DATA.armies.find(a => a.id === id);
  const deckFor = (army, ids) => (ids || []).map(id => (DATA.commands || []).find(c => c.id === id && (!c.armies || c.armies.includes(army.id)))).filter(Boolean);

  // Gap left between Open Order bases when a unit is first laid out (inside 1" Cohesion).
  const OPEN_GAP = 0.25;

  // Lay out an Open Order unit's models in rows facing `facing`, centred on (x, y).
  // Returns model poses; each model keeps its own base size.
  // Rows are spaced by their own bases, so a war engine sits in front with its Engineers
  // close behind it, all inside 1" Cohesion.
  function layoutOpen(unit, x, y, facing) {
    const ms = unit.models, perRow = unit.isWarmachine ? 4 : 5;
    const rows = [];
    ms.forEach((m, i) => {
      const last = rows[rows.length - 1];
      if (!last || last.items.length >= perRow || (m.kind === "engine") !== (ms[last.items[0]].kind === "engine")) rows.push({ items: [i] });
      else last.items.push(i);
    });
    rows.forEach(rw => { rw.w = Math.max(...rw.items.map(i => ms[i].w)); rw.d = Math.max(...rw.items.map(i => ms[i].d)); });
    const total = rows.reduce((s, rw) => s + rw.d, 0) + OPEN_GAP * (rows.length - 1);
    const f = G.forward(facing), r = G.right(facing), out = new Array(ms.length);
    let front = total / 2;                               // distance ahead of the centre to this row's front edge
    rows.forEach(rw => {
      const b = front - rw.d / 2;
      rw.items.forEach((i, col) => {
        const a = (col - (rw.items.length - 1) / 2) * (rw.w + OPEN_GAP);
        out[i] = { x: x + r.x * a + f.x * b, y: y + r.y * a + f.y * b, facing };
      });
      front -= rw.d + OPEN_GAP;
    });
    return out;
  }

  // Where each model stands inside a Closed Order tray: front rank first, left to right.
  // Used when a Light unit leaves its tray, so its models start exactly where they were.
  function trayModelPoses(unit) {
    const f = G.forward(unit.facing), r = G.right(unit.facing), out = [];
    for (let i = 0; i < unit.models.length; i++) {
      const rank = Math.floor(i / unit.files), file = i % unit.files;
      const a = (file - (unit.files - 1) / 2) * unit.base.w;
      const b = ((unit.ranks - 1) / 2 - rank) * unit.base.d;
      out.push({ x: unit.x + r.x * a + f.x * b, y: unit.y + r.y * a + f.y * b, facing: unit.facing });
    }
    return out;
  }

  function weaponsOf(u, lo) {
    const names = [...new Set([...(lo.weapons || []), ...(lo.gear || [])])];
    const out = {};
    names.forEach(n => {
      const w = (u.weapons || {})[n];
      if (w) out[n] = { length: w[0], accuracy: w[1], strength: w[2], ability: w[3] || "" };
    });
    return out;
  }

  // Which models carry each weapon: all of them, only the 1st rank or only the other ranks
  // (Mixed Units like the Ṣāb Qašti), alternate ranks ("odd": ranks 1, 3...; "even": ranks 2, 4...,
  // the Nga Tsut), or a counted number (per-model options).
  function weaponModels(u, x) {
    const out = {}, lo = x.lo, sel = x.sel;
    Object.keys(weaponsOf(u, lo)).forEach(n => { out[n] = { kind: "all" }; });
    if (u.mixed) {
      const alt = u.mixedLayout === "alternate", kit = lo.kit || {};
      (kit.front || u.mixed.front.w || []).forEach(n => { out[n] = { kind: alt ? "odd" : "front" }; });
      (kit.rest || u.mixed.rest.w || []).forEach(n => { out[n] = { kind: alt ? "even" : "rest" }; });
    }
    // A weapon that several options replace (the Aztec Mācuahuitl, the Đông Sơn Rìu Xéo) keeps
    // the models that took none of them.
    const replaced = {};
    (u.opts || []).forEach((o, i) => {
      if (o.kind !== "count") return;
      const k = (sel.counts && sel.counts[i]) || 0;
      if (!k) return;
      (o.w || []).forEach(n => { out[n] = { kind: "count", n: k }; });
      if (o.replaces && out[o.replaces]) replaced[o.replaces] = (replaced[o.replaces] || 0) + k;
    });
    Object.entries(replaced).forEach(([n, k]) => { out[n] = { kind: "count", n: Math.max(0, NHB.models(u, sel) - k) }; });
    return out;
  }

  // Armor pieces with every conditional modifier, so saves can be worked out at the moment of
  // each attack (Hold, Run/Flee, Shooting, attacks of Strength 6+ or 7+).
  function armorParts(x) {
    return (x.armor.parts || []).map(p => {
      const m = /(?:-|−)1 Armor against (?:Weapon Attacks|attacks) (?:with|of) Strength (\d+)/i.exec((p.text || "") + " " + (p.vsStr || ""));
      return { name: p.name, v: p.v || 0, melee: p.melee || 0, shoot: p.shoot || 0, hold: p.hold || 0, holdShoot: p.holdShoot || 0, runflee: p.runflee || 0,
        vsMin: p.vs6 ? 6 : m ? +m[1] : null, grants: p.grants || [] };
    });
  }

  // The named abilities unit u has from its unit type: { name: text } (rules.js typeAbilities).
  function typeAbilities(u) {
    const A = (window.NHB_RULES || {}).typeAbilities || {}, closed = u.order === "closed", t = u.type;
    const out = Object.assign({}, /^Light (Warrior|Cavalry)$/.test(t) && closed ? A.Light : null, /Cavalry$/.test(t) ? A.Cavalry : null, /Warmachine$/.test(t) ? A.Warmachine : null, A[t === "Cavalry" ? "" : t]);
    if (!closed) delete out["Mounted Fire"];
    if ((u.stats.custom || {})["Kikkuli's Horses"]) delete out["Wheeled Vehicle"];
    return out;
  }

  // Build one table unit. `x` is the row NHB.summarize returns for this list entry.
  // mate: which teammate ("a" or "b") commands it, in a 2v2 game only.
  function buildUnit(x, owner, index, mate) {
    const u = x.u, sel = x.sel, n = NHB.models(u, sel), rf = NHB.ranksFiles(u, sel);
    const [bw, bd] = baseMM(u).map(v => v * G.MM);
    const isWarmachine = /Warmachine/.test(u.type);
    const unit = {
      id: `${owner}${mate || ""}-u${index + 1}`,
      owner, ...(mate ? { mate } : {}), listIndex: index,
      profileId: u.id, src: sel.src || null,
      name: u.name, desc: u.desc || "", type: u.type,
      order: defaultOrder(u), canChooseOrder: canChooseOrder(u), isWarmachine,
      ranks: rf ? rf.ranks : null, files: rf ? rf.files : null,
      modelCount: n,
      // drivers, crew and pulling animals (Chariots, Elephants), with an Elephant's extra crewman; a camel's extra riders
      crew: u.crew ? Object.assign({}, u.crew, u.type === "Elephant" && x.lo.crewPlus ? { crew: u.crew.crew + x.lo.crewPlus } : null)
        : /Cavalry/.test(u.type) && x.lo.crewPlus ? { riders: x.lo.crewPlus } : null,
      base: { w: G.round(bw, 4), d: G.round(bd, 4) },
      tray: rf ? { w: G.round(rf.files * bw, 4), d: G.round(rf.ranks * bd, 4) } : null,
      stats: {
        move: x.move, training: u.training, points: x.pts,
        armor: { value: x.armor.value, save: x.armor.save, melee: x.armor.melee, shoot: x.armor.shoot, notes: x.armor.notes || [], mixedNote: x.armor.mixedNote || null,
          typeMod: u.type === "Elephant" ? null : ({ "Cavalry": 1, "Light Cavalry": 1, "Skirmishing Cavalry": 1, "Chariot": 1 }[u.type] || 0), parts: armorParts(x) },
        weaponModels: weaponModels(u, x),
        health: x.health, unitStrength: x.us, unitStrengthOpen: x.usOpen,
        contribution: x.morale.total,
        rules: x.rules.slice(), custom: Object.assign({}, u.custom || {}), chars: x.chars.map(c => c.name),
        equip: x.lo.weapons.slice(), gear: x.lo.gear.slice(), body: x.lo.body, shield: x.lo.shield, barding: x.lo.barding,
        weapons: weaponsOf(u, x.lo), viaCard: x.viaCard || null, warnings: x.warn.slice()
      },
      status: "unplaced",          // unplaced | table | reserve | removed
      x: null, y: null, facing: 0,  // Closed Order: tray centre and facing
      models: [],                   // Open Order: one entry per base
      damage: 0,                    // Damage taken in total (Health left = health.hp - damage)
      alive: n,                     // models still in the unit (chariots / elephants for those types)
      healthCat: "full",            // full | weakened | half | mass
      tokens: { order: null, action: null, break: 0, accPen: 0, strPen: 0, trnPen: 0, pass: 0 }
    };
    unit.models = openModels(unit);
    assignKits(unit, u, x);
    return unit;
  }

  // ---------- Per-model weapons (Mixed Units with per-model options) ----------
  // Each model gets m.kit: the option weapons it carries (Tepoztōpīlli, Qua, Nỏ, Atlatl...). Weapons
  // every model carries (a sidearm, or the base weapon nobody replaced) are not in any kit.
  // stats.kitWeapons lists every weapon that is in some kit. Only units whose list entry took
  // per-model ("count") options get kits; front/rest and alternate-rank Mixed Units keep their
  // fixed rank layout (weaponModels kinds).
  const lenOf = w => { const m = /^(\d+)(?:\s*\/|$)/.exec(String((w && w[0]) || "")); return m ? +m[1] : null; };   // melee Length, or null for ranged-only
  const reachOfW = w => { const m = /Reach \((\d+)\)/.exec((w && w[3]) || ""); return m ? +m[1] : 0; };
  function assignKits(unit, u, x) {
    const sel = x.sel, n = unit.modelCount, opts = (u.opts || []).map((o, i) => ({ o, k: Math.min(n, (sel.counts && sel.counts[i]) || 0) })).filter(c => c.o.kind === "count" && c.k > 0 && (c.o.w || []).length);
    if (!opts.length || unit.isWarmachine) return;
    const ms = unit.models.filter(m => m.kind === "model");
    const replaced = [...new Set(opts.map(c => c.o.replaces).filter(r => r && (x.lo.weapons || []).concat(u.equip || []).includes(r)))];
    ms.forEach(m => { m.kit = replaced.slice(); });
    let next = 0;
    // Replacing options: each takes the next models still carrying the weapon it replaces.
    opts.filter(c => c.o.replaces && replaced.includes(c.o.replaces)).forEach(c => {
      for (let j = 0; j < c.k && next < ms.length; j++, next++) ms[next].kit = ms[next].kit.filter(w => w !== c.o.replaces).concat(c.o.w);
    });
    // Options that add a weapon (an Atlatl, a sword): the first models that don't have it yet; an
    // option "with" a weapon goes only to models carrying it (Aztec Atlatls: Mācuahuitl or
    // Quauholōlli models, never the Tepoztōpīlli).
    const optW = opts.flatMap(c => c.o.w);
    const fits = (m, wi) => !wi || m.kit.includes(wi) || (!replaced.includes(wi) && !optW.includes(wi));
    opts.filter(c => !(c.o.replaces && replaced.includes(c.o.replaces))).forEach(c => {
      let k = c.k; ms.forEach(m => { if (k > 0 && fits(m, c.o.with) && !c.o.w.every(w => m.kit.includes(w))) { m.kit = m.kit.concat(c.o.w.filter(w => !m.kit.includes(w))); k--; } });
    });
    unit.stats.kitWeapons = [...new Set(ms.flatMap(m => m.kit))];
    // Default arrangement: the most models able to attack, i.e. short weapons in front and Reach
    // weapons behind; among equal Reach, the longest weapon first (it strikes first).
    const own = m => { const ws = m.kit.map(k => [k, (u.weapons || {})[k]]).filter(([, w]) => lenOf(w) != null).sort((a, b) => lenOf(b[1]) - lenOf(a[1])); return ws.length ? ws[0][1] : null; };
    const key = m => { const w = own(m); return w ? [reachOfW(w), -lenOf(w)] : [99, 0]; };
    const order = ms.map((m, i) => ({ m, i, k: key(m) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.i - b.i).map(o => o.m);
    unit.models = unit.models.filter(m => m.kind !== "model").concat(order);
    unit.arrangeable = true;
  }
  // The weapons a model carries: its kit plus every weapon no model has in its kit.
  function carries(u, m, name) {
    if (!m || !m.kit) return true;
    return m.kit.includes(name) || !((u.stats && u.stats.kitWeapons) || []).includes(name);
  }
  // Short labels for weapons in kits, unique within the unit (Te, Qua, Mā...), for the board and the panel.
  function kitLabels(u) {
    const names = (u.stats && u.stats.kitWeapons) || [], out = {};
    names.forEach(nm => {
      let k = 1;
      while (k < nm.length && names.some(o => o !== nm && o.slice(0, k) === nm.slice(0, k))) k++;
      out[nm] = nm.slice(0, Math.max(k, Math.min(2, nm.length)));
    });
    return out;
  }
  // A model's own weapon for labels: its longest melee weapon in the kit, else its first kit weapon.
  function kitMain(u, m) {
    if (!m || !m.kit || !m.kit.length) return null;
    const mel = m.kit.filter(k => lenOf(weaponRow(u, k)) != null);
    const pick = (mel.length ? mel : m.kit).slice().sort((a, b) => (lenOf(weaponRow(u, b)) || 0) - (lenOf(weaponRow(u, a)) || 0));
    return pick[0];
  }
  const weaponRow = (u, k) => { const w = (u.stats.weapons || {})[k]; return w ? [w.length, w.accuracy, w.strength, w.ability] : null; };

  // Open Order pieces: one base per model. Warmachines add the war engine as its own piece.
  function openModels(unit) {
    const ms = [];
    for (let i = 0; i < unit.modelCount; i++) ms.push({ i, kind: unit.isWarmachine ? "engineer" : "model", w: unit.base.w, d: unit.base.d, x: null, y: null, facing: 0 });
    if (unit.isWarmachine) ms.unshift({ i: -1, kind: "engine", w: G.round(engineMM(unit)[0] * G.MM, 4), d: G.round(engineMM(unit)[1] * G.MM, 4), x: null, y: null, facing: 0 });
    return ms;
  }

  // The mercenary cards (deck positions) a list needs in its 3-card hand: each card's note says it must be one
  // of them if a mercenary unit is taken through it. The fewest cards that cover the units no army rule pays
  // for; a card that changed a unit (Lord of Asia) is always one of them.
  function requiredCards(deck, extraSlots, mercIds, viaCards) {
    if (!mercIds.length) return [];
    const at = deck.map((c, i) => i).filter(i => deck[i].mercs);
    let best = null;
    for (let bits = 0; bits < 1 << at.length; bits++) {
      const pick = at.filter((_, k) => bits & (1 << k)), cards = pick.map(i => deck[i]);
      if (best && pick.length >= best.length) continue;
      if (at.some(i => viaCards.includes(deck[i].name) && !pick.includes(i))) continue;
      if (NHB.mercFit(NHB.mercSlots(cards, MERCS, extraSlots), mercIds).ok) best = pick;
    }
    return best || [];
  }

  // Build a whole army from a list-builder list ({ armyId, size, units, commands, name }).
  function buildArmy(list, owner, mate) {
    const army = armyById(list.armyId);
    if (!army) throw new Error(`Unknown army "${list.armyId}" in imported list`);
    const pools = { mercs: MERCS };
    const skipped = [];
    const entries = (list.units || []).filter(sel => {
      const ok = ((sel.src && pools[sel.src]) || army).units.some(u => u.id === sel.unitId);
      if (!ok) skipped.push(sel.unitId);
      return ok;
    });
    const deck = deckFor(army, list.commands);
    const slots = NHB.mercSlots(deck, MERCS, NHB.armySlots(army, entries));
    // Lists saved before builder 0.57.0 used a smaller points scale: their sizes become the matching new ones.
    const size = { 1500: 2000, 1250: 1650 }[list.size] || list.size || 2000;
    const sum = NHB.summarize(army, entries, size, { pools, mercSlots: slots });
    return {
      armyId: army.id, armyName: army.name, listName: list.name || "", size,
      points: sum.pts, bid: sum.bid, startMorale: sum.morale.total,
      deck: deck.map(c => c.id), required: requiredCards(deck, NHB.armySlots(army, entries), entries.filter(e => e.src === "mercs").map(e => e.unitId), sum.units.map(x => x.viaCard).filter(Boolean)), warnings: sum.armyWarn.slice(), skipped,
      units: numberRepeats(sum.units.map((x, i) => buildUnit(x, owner, i, mate)))
    };
  }
  // Units with the same name get a number ("Sparabara 1", "Sparabara 2") so players can tell them
  // apart in orders, rosters and the log. Rules that look for a unit by name use `baseName`.
  function numberRepeats(units) {
    const count = {}, seen = {};
    units.forEach(u => { count[u.name] = (count[u.name] || 0) + 1; });
    units.forEach(u => { u.baseName = u.name; if (count[u.name] > 1) { seen[u.name] = (seen[u.name] || 0) + 1; u.name = `${u.baseName} ${seen[u.baseName]}`; } });
    return units;
  }

  // 2v2: teammates may both have a unit of the same name; number them across the whole team.
  function renumberTeam(units) { units.forEach(u => { u.name = u.baseName || u.name; }); return numberRepeats(units); }

  // Footprint polygons of a unit on the table (one for a tray, one per base for Open Order).
  function footprints(unit) {
    if (unit.status !== "table") return [];
    if (unit.order === "closed") return [G.rectCorners(unit.x, unit.y, unit.tray.w, unit.tray.d, unit.facing)];
    return unit.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
  }

  // Centre of a unit (tray centre, or the centroid of its bases).
  function centre(unit) {
    if (unit.order === "closed") return { x: unit.x, y: unit.y };
    const ms = unit.models.filter(m => m.x != null);
    if (!ms.length) return null;
    return { x: ms.reduce((s, m) => s + m.x, 0) / ms.length, y: ms.reduce((s, m) => s + m.y, 0) / ms.length };
  }

  // War engines (Warmachines): can't be Bumped, Pushed or moved through; only their Engineers can.
  function enginePolys(unit) { return unit.status === "table" && unit.isWarmachine ? unit.models.filter(m => m.kind === "engine" && m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing)) : []; }
  return { typeAbilities, enginePolys, buildArmy, renumberTeam, layoutOpen, trayModelPoses, footprints, centre, baseMM, armyById, carries, kitLabels, kitMain };
})();
