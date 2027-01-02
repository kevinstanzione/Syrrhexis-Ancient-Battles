// Melee (rulebook chapter 17): finding Melees, choosing weapons, strikes in Length order with
// First Blood, Collision, Resolution (the winner) and Combat Moves. Dice come from the seeded
// generator in the state, so a Melee replays exactly.
window.SYR_MELEE = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, M = SYR_MOVE, C = SYR_COMBAT, CH = SYR_CHARGE, SH = SYR_SHOOT;
  const EPS = 1e-6, TOUCH = 0.02;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const fam = t => M.family(t);
  const onTable = s => s.unitOrder.map(id => s.units[id]).filter(u => u.status === "table");
  const alive = u => (u.alive != null ? u.alive : u.modelCount);

  // ---------- Melees ----------
  // Every unit joined, through base contact, with an enemy; chains of contact make one Melee.
  function findMelees(s) {
    const us = onTable(s), seen = new Set(), out = [];
    us.forEach(u => {
      if (seen.has(u.id) || !CH.enemiesInContact(s, u).length) return;
      const group = [], stack = [u];
      seen.add(u.id);
      while (stack.length) {
        const x = stack.pop(); group.push(x.id);
        CH.enemiesInContact(s, x).forEach(o => { if (!seen.has(o.id)) { seen.add(o.id); stack.push(o); } });
      }
      out.push(group);
    });
    const usOf = g => g.reduce((a, id) => a + CH.US(s.units[id]), 0);
    return out.sort((a, b) => usOf(b) - usOf(a)).map((g, i) => ({ id: `m${s.round}-${i + 1}`, units: g, us: usOf(g), resolved: false }));
  }

  // ---------- Weapons ----------
  function meleeWeapons(u) {
    return Object.entries(u.stats.weapons || {}).map(([name, w]) => Object.assign({ name }, w, { length: SH.parseLR(w.length).length })).filter(w => w.length != null);
  }
  const inDifficult = (s, u) => M.inDifficult(s, u);
  // Does the unit get its Charge bonuses right now? (Charge token, not in Difficult Terrain, not
  // broken by a wall or the Fossa.)
  function chargeActive(s, u) { return u.tokens.action === "charge" && !inDifficult(s, u) && !(u.chargeBroken && u.chargeBroken.round === s.round); }
  function weaponProblem(s, u, w) {
    const pn = SYR_CARDS.panoplia(u, w); if (pn) return pn;
    if (/can only (?:use|be used) on Charge/i.test(w.ability) && !chargeActive(s, u)) return "only on the Charge";
    if (/cannot be used on Charge/i.test(w.ability) && u.tokens.action === "charge") return "not on the Charge";
    if (/can only be used with a Hold Action Token/i.test(w.ability) && u.tokens.action !== "hold") return "only with a Hold Action Token";
    return null;
  }
  // Testūdō: on Hold the unit may use its Pīlum in Melee (Length 6, -1 Strength, no Sunder).
  function testudoPilum(s, u) {
    if (!(u.stats.custom && u.stats.custom["Testūdō"]) || !SYR_CARDS.holding(s, u) || M.groundsUnder(s, u).has("Marsh")) return [];
    const e = Object.entries(u.stats.weapons || {}).find(([n]) => /P[īi]lum/i.test(n) && !/Test/.test(n));
    if (!e || (u.stats.weapons[`${e[0]} (Testūdō)`])) return [];
    const [n, w] = e;
    return [{ name: `${n} (Testūdō)`, length: 6, accuracy: w.accuracy, strength: String((+w.strength || 0) - 1), ability: (w.ability || "").replace(/,?\s*Sunder \(\d+\)/i, "").replace(/Throwing Weapon,?\s*/i, "") }];
  }
  const usable = (s, u) => meleeWeapons(u).concat(testudoPilum(s, u)).map(w => Object.assign(w, { problem: weaponProblem(s, u, w) }));
  // Weapons that strike alongside the chosen one ("May be used in conjunction with ...").
  function conjunctionWith(s, u, chosen) {
    return meleeWeapons(u).filter(w => w.name !== chosen && !weaponProblem(s, u, w) && (() => { const m = /in conjunction with (?:the )?([^.]+)/i.exec(w.ability || ""); return m && m[1].split(/\s+or\s+|,\s*/).map(x => x.trim()).includes(chosen); })());
  }
  // Mixed Units by rank: each model uses its own weapon, so the other ranks' melee weapon strikes
  // alongside the chosen one (Nga Tsut: ranks 1 and 3 and ranks 2 and 4). Ranged weapons (the
  // Ṣāb Qašti's bows) and weapons every model carries are not included.
  const RANK_KINDS = ["front", "rest", "odd", "even"];
  function rankPartners(s, u, chosen) {
    const wm = u.stats.weaponModels || {}, kind = (wm[chosen] || {}).kind;
    if (!RANK_KINDS.includes(kind)) return [];
    return meleeWeapons(u).filter(w => w.name !== chosen && !weaponProblem(s, u, w) && RANK_KINDS.includes((wm[w.name] || {}).kind) && wm[w.name].kind !== kind);
  }
  // Mixed Units with per-model options (Aztec Cuāuhocēlōmeh, Đông Sơn Axemen): each model strikes
  // with its own weapon. When the chosen weapon is one of those options, the models able to attack
  // (in base contact, or in the ranks the weapon reaches) go first to the chosen weapon's models,
  // then to the other melee groups, longest weapon first. Models with no melee weapon of their own
  // in a group (the Đông Sơn crossbowmen) use the longest weapon every model carries (a sidearm)
  // with whatever room is left. Returns { weapon: attacking models }, or null when it doesn't apply.
  function countAlloc(s, u, w) {
    const wm = u.stats.weaponModels || {}, kindOf = x => (wm[x.name] || { kind: "all" }).kind;
    if (kindOf(w) !== "count") return null;
    const ws = usable(s, u).filter(x => !x.problem);
    const groups = ws.filter(x => kindOf(x) === "count").sort((a, b) => (a.name === w.name ? -1 : b.name === w.name ? 1 : b.length - a.length));
    const out = {};
    let used = 0, carried = 0;
    groups.forEach(x => {
      const n = wm[x.name].n;
      carried += n;
      out[x.name] = Math.min(n, Math.max(0, attackers(s, u, x, true) - used));
      used += out[x.name];
    });
    const side = ws.filter(x => kindOf(x) === "all").sort((a, b) => b.length - a.length)[0];
    const rest = Math.max(0, alive(u) - carried);
    if (side && rest) out[side.name] = Math.min(rest, Math.max(0, attackers(s, u, side) - used));
    return out;
  }
  // Default choice: the longest usable weapon.
  function defaultWeapon(s, u) { const ws = usable(s, u).filter(w => !w.problem).sort((a, b) => b.length - a.length); return ws.length ? ws[0].name : null; }

  // Attacks per model in melee from the ability text.
  function perModel(s, u, w) {
    const a = w.ability || "";
    let n = 1, m;
    // "1 attack per Crewman" / "per Rider", with an unconditional "plus 1" if it has one (checked before the plain "1 Attack")
    if ((m = /attacks? per (Crewman|Rider)/i.exec(a))) n = (/Crew/i.test(m[1]) ? (u.crew && u.crew.crew) || 1 : 1 + ((u.crew && u.crew.riders) || 0)) + (/per (?:Crewman|Rider), plus 1(?! if)/i.test(a) ? 1 : 0);
    else if ((m = /(\d+) Attacks? Melee/i.exec(a))) n = +m[1];
    else if ((m = /^(\d+) Attacks?(?! Shooting)\b/i.exec(a))) n = +m[1];
    if (/plus 1 if (?:the )?unit has (?:a )?Hold Token/i.test(a) && SYR_CARDS.holding(s, u)) n += 1;
    if ((m = /(\d+) extra attacks? on Charge/i.exec(a)) && chargeActive(s, u)) n += +m[1];
    return n;
  }
  // Reach (X); a Stony Plain, Marsh or Woodland negates it (only the front rank attacks).
  const reachOf = (w, s, u) => { const m = /Reach \((\d+)\)/.exec(w.ability || ""); return m && !(s && u && M.negatedIn(s, u, "Reach")) ? +m[1] : 0; };

  // Models in each rank of a Closed Order unit (front rank first).
  function rankCounts(u) { const n = alive(u), out = []; for (let k = 0; k < u.ranks; k++) out.push(Math.max(0, Math.min(u.files, n - k * u.files))); return out; }

  // Open Order models in base contact with an enemy (or with a wall linked to an enemy).
  function contactModels(s, u) {
    const enemies = CH.enemiesInContact(s, u);
    const walls = (s.wallLinks || []).filter(l => (l.a === u.id || l.b === u.id) && enemies.some(e => e.id === (l.a === u.id ? l.b : l.a))).map(l => s.terrain.features.find(f => f.id === l.wall)).filter(Boolean);
    return u.models.filter(m => { if (m.x == null) return false; const mp = G.rectCorners(m.x, m.y, m.w, m.d, m.facing); return enemies.some(e => U.footprints(e).some(p => G.polyDistance(p, mp) <= TOUCH)) || walls.some(f => G.polyDistance(SYR_TERRAIN.corners(f), mp) <= TOUCH); });
  }

  // Units whose models carry their own weapons (m.kit; Aztec units, Đông Sơn Axemen): each model
  // strikes with the chosen weapon if it carries it, else with its own longest melee weapon, else
  // with the longest weapon every model carries (a sidearm). A model attacks if it is in base
  // contact (Open Order) or in a rank its weapon reaches (Closed Order).
  // Returns { byWeapon: { name: models attacking }, ranks: Set of ranks with an attacking model }, or null.
  const kitted = u => (u.models || []).some(m => m.kit);
  function kitStrikes(s, u, w) {
    if (!kitted(u)) return null;
    const ws = usable(s, u).filter(x => !x.problem), kitW = u.stats.kitWeapons || [];
    const longest = list => list.sort((a, b) => b.length - a.length)[0] || null;
    const weaponFor = m => (w && U.carries(u, m, w.name) ? w : longest(ws.filter(x => (m.kit || []).includes(x.name))) || longest(ws.filter(x => !kitW.includes(x.name))));
    const out = { byWeapon: {}, ranks: new Set() };
    const add = (x, rank) => { out.byWeapon[x.name] = (out.byWeapon[x.name] || 0) + 1; if (rank != null) out.ranks.add(rank); };
    const ms = u.models.filter(m => m.kind === "model").slice(0, alive(u));
    if (u.order === "open") {
      const touching = new Set(contactModels(s, u));
      ms.forEach(m => { const x = touching.has(m) && weaponFor(m); if (x) add(x); });
      return out;
    }
    const one = SYR_CARDS.setSpears(s, u) || engagedFlankOrRear(s, u);
    ms.forEach((m, i) => { const x = weaponFor(m), rank = Math.floor(i / u.files); if (x && rank < (one ? 1 : 1 + reachOf(x, s, u))) add(x, rank); });
    return out;
  }

  // How many models attack with weapon w. nocap: ignore a per-model option's count (countAlloc
  // shares the attacking models out between the groups itself).
  function attackers(s, u, w, nocap) {
    const spec = (u.stats.weaponModels || {})[w.name] || { kind: "all" };
    const ks = kitStrikes(s, u, w);
    if (ks) return ks.byWeapon[w.name] || 0;
    if (u.order === "open") {
      const inContact = contactModels(s, u).length;
      return spec.kind === "count" && !nocap ? Math.min(inContact, spec.n) : inContact;
    }
    // Impenetrable Formation (set-the-spears): on Hold only the front rank strikes with the Reach weapon. Engaged on a flank
    // or the rear, a Closed Order unit loses Reach: only its front rank attacks (#86).
    const ranks = rankCounts(u), use = SYR_CARDS.setSpears(s, u) || engagedFlankOrRear(s, u) ? 1 : 1 + reachOf(w, s, u);
    let n = 0;
    ranks.slice(0, use).forEach((c, k) => {
      if (spec.kind === "front" && k > 0) return; if (spec.kind === "rest" && k === 0) return;
      if (spec.kind === "odd" && k % 2) return; if (spec.kind === "even" && !(k % 2)) return;   // alternate ranks (Nga Tsut)
      n += c;
    });
    if (spec.kind === "count" && !nocap) n = Math.min(n, spec.n);
    return n;
  }

  // Closed Order sides touched by enemies; a unit engaged on a flank or the rear loses Collision.
  function engagedFlankOrRear(s, u) { if (u.flankedRound === s.round) return true; return u.order === "closed" && CH.enemiesInContact(s, u).some(o => ["left", "right", "rear"].includes(CH.sideTouched(u, o))); }
  // Collision bonus Hits: full ranks not contributing attacks (every full rank if no weapon).
  function collisionHits(s, u, w) {
    if (u.order !== "closed") return 0;
    if (engagedFlankOrRear(s, u)) return 0;
    if (u.chargeBroken && u.chargeBroken.round === s.round) return 0;
    if (M.negatedIn(s, u, "Collision")) return 0;
    const ks = kitStrikes(s, u, w);
    if (ks) return rankCounts(u).filter((c, k) => !ks.ranks.has(k) && c === u.files).length;   // Mixed Unit: ranks with no model attacking
    const ranks = rankCounts(u), contributing = w ? (SYR_CARDS.setSpears(s, u) ? 1 : 1 + reachOf(w, s, u)) : 0;
    const guruFront = u.stats.custom && u.stats.custom["Guru"] && !u.guruNoShields && contributing > 0 && ranks[0] === u.files ? 1 : 0;   // Guru: the front rank makes no Melee attacks
    return ranks.filter((c, k) => k >= contributing && c === u.files).length + guruFront;
  }

  // One "model's worth" of Damage, for First Blood.
  function perModelHealth(u) {
    if (u.type === "Elephant") return 6;
    if (u.type === "Chariot") return Math.max(1, u.stats.health.hp / (u.modelCount || 1));
    return 1;
  }

  // ---------- Resolving a Melee ----------
  // choices: { unitId: { weapon, target } }. Returns the full record (every die).
  function resolve(s, melee, choices) {
    const units = melee.units.map(id => s.units[id]).filter(u => u && u.status === "table");
    const rec = { id: melee.id, round: s.round, strikes: [], damage: {}, notes: [] };
    const dmg = {}; units.forEach(u => { dmg[u.id] = 0; });
    const selfLoss = {};   // models destroyed by their own weapon (Dāça), applied after the Melee result
    const lostApplied = {};
    const groups = [];
    units.forEach(u => {
      const ch = (choices && choices[u.id]) || {};
      const enemies = CH.enemiesInContact(s, u);
      if (!enemies.length) return;
      const target = enemies.find(e => e.id === ch.target) || enemies[0];
      const ws = usable(s, u);
      let w = ws.find(x => x.name === ch.weapon && !x.problem);
      if (!w) { const d = defaultWeapon(s, u); w = d ? ws.find(x => x.name === d) : null; }
      // Per-model weapons (kits) or, for older games without them, the count options' share-out.
      const ks = w ? kitStrikes(s, u, w) : null, alloc = ks ? ks.byWeapon : w ? countAlloc(s, u, w) : null;
      const countPartners = alloc ? ws.filter(x => !x.problem && x.name !== w.name && alloc[x.name] > 0) : [];
      const profiles = w ? [w].concat(conjunctionWith(s, u, w.name), rankPartners(s, u, w.name), countPartners) : [];
      // Gain/Lose: only the highest-Accuracy group on hits, the highest-Strength group on wounds.
      const topAcc = Math.max(...profiles.map(p => +p.accuracy || 0)), topStr = Math.max(...profiles.map(p => +p.strength || 0));
      let gotHitGain = false, gotWoundGain = false;
      // Dividing attacks (Melee: "may divide its attacks between them"): ch.split gives how many
      // of the main weapon's attacks go to each enemy in base contact; weapons used in conjunction
      // follow the same split in proportion. Without a split, everything goes to one target.
      const split = ch.split && Object.keys(ch.split).length ? ch.split : null;
      profiles.forEach((p, k) => {
        let attacks = (alloc && alloc[p.name] != null ? alloc[p.name] : attackers(s, u, p)) * perModel(s, u, p);
        if (k === 0) attacks += u.stats.chars.filter(c => ["Lead Captain", "Tribal Leader"].includes(c)).length;
        const noGainHit = !(+p.accuracy === topAcc && !gotHitGain); if (!noGainHit) gotHitGain = true;
        const noGainWound = !(+p.strength === topStr && !gotWoundGain); if (!noGainWound) gotWoundGain = true;
        let shares = [[target.id, attacks]];
        if (split) {
          const ids = Object.keys(split), want = ids.map(id => Math.max(0, Math.floor(+split[id] || 0)));
          need(ids.every(id => enemies.some(e => e.id === id)), `${u.name} can only attack enemy units in base contact with it`);
          if (k === 0) { need(want.reduce((a, b) => a + b, 0) === attacks, `${u.name}: divide all ${attacks} attacks (${want.reduce((a, b) => a + b, 0)} given)`); shares = ids.map((id, i) => [id, want[i]]); }
          else {
            // Largest remainder, in proportion to the main split.
            const tot = want.reduce((a, b) => a + b, 0) || 1, raw = want.map(w => attacks * w / tot), base = raw.map(Math.floor);
            let left = attacks - base.reduce((a, b) => a + b, 0);
            raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
            shares = ids.map((id, i) => [id, base[i]]);
          }
        }
        // Bribed Mercenaries make no melee attacks; Close the Distance adds Length.
        if (SYR_CARDS.noMeleeAttacks(s, u)) return;
        shares.filter(([, n]) => n > 0).forEach(([tid, n]) => groups.push({ unit: u.id, target: tid, weapon: p.name, length: p.length + SYR_CARDS.lengthBonus(s, u, p), attacks: n, profile: p, noGainHit, noGainWound }));
      });
      // Collision: a Strength 5 strike at Length 0 against an enemy in front.
      const coll = SYR_CARDS.bribed(s, u) ? 0 : collisionHits(s, u, w);   // ruling #49: no Collision Hits either
      if (coll) {
        const front = enemies.find(e => CH.sideTouched(u, e) === "front");
        // The Collision target: the player's choice among the enemies on its front, else its target or the first one.
        const fronts = enemies.filter(e => CH.sideTouched(u, e) === "front");
        const ct = fronts.find(e => e.id === ch.collision) || (front && (target.id === front.id || CH.sideTouched(u, target) === "front") ? target : front);
        if (ct) groups.push({ unit: u.id, target: ct.id, weapon: "Collision", length: 0, collision: coll });
      }
    });
    // Riposte: each Armor Save a chosen unit on Hold makes (up to 1 per front-rank model) becomes a
    // Parrying Blade attack: saves made before it strikes join that strike; later ones strike again at the end.
    const rip = {};
    units.forEach(u => { if (SYR_CARDS.riposte(s, u)) rip[u.id] = { cap: u.order === "closed" ? Math.min(u.files || alive(u), alive(u)) : CH.enemiesInContact(s, u).reduce((n, e) => n + modelsInContact(s, u, e), 0), n: 0, before: 0, after: 0, struck: false }; });
    // Strike in order of Length, longest first; equal Lengths strike together.
    const lengths = [...new Set(groups.map(g => g.length))].sort((a, b) => b - a);
    lengths.forEach(L => {
      const tier = groups.filter(g => g.length === L), snapshot = Object.assign({}, dmg);
      // Work out First Blood for the whole tier before any of its Damage lands.
      tier.forEach(g => {
        const u = s.units[g.unit], t = s.units[g.target];
        if (g.collision) {
          const str = 5 + meleeStrMods(s, u, t).reduce((a, m) => a + m.v, 0) + (SYR_CARDS.custom(u, "Cuneus") && SYR_CARDS.furorUp(u) && u.tokens.action === "charge" ? 1 : 0);   // Cuneus
          const r = C.attack(s, { kind: "melee", givenHits: g.collision, strength: str, profileStrength: 5, target: t });
          Object.assign(r, { unit: u.id, target: t.id, weapon: "Collision", length: 0, collisionHits: g.collision, strMods: meleeStrMods(s, u, t) });
          rec.strikes.push(r); dmg[t.id] += r.damage;
          return;
        }
        // First Blood: one fewer attack per model's worth of Damage already taken, never more
        // than half the unit's attacks. A unit attacking in several groups loses each attack only
        // once, taken from its highest-Accuracy group that has not struck yet: so this group only
        // loses what is left after any higher-Accuracy groups still to strike have taken theirs.
        let attacks = g.attacks;
        const mine = groups.filter(x => x.unit === u.id && !x.collision);
        const cap = Math.floor(mine.reduce((a, x) => a + x.attacks, 0) / 2);
        let owed = Math.min(Math.floor((snapshot[u.id] || 0) / perModelHealth(u)), cap) - (lostApplied[u.id] || 0);
        if (owed > 0) {
          const queue = mine.filter(x => !x.struck).sort((a, b) => (+b.profile.accuracy || 0) - (+a.profile.accuracy || 0));
          for (const x of queue) {
            const take = Math.min(owed, x.attacks);
            if (x === g) { attacks -= take; g.firstBlood = take; lostApplied[u.id] = (lostApplied[u.id] || 0) + take; break; }
            owed -= take;
            if (owed <= 0) break;
          }
        }
        g.struck = true;
        const p = g.profile;
        if (rip[u.id] && !rip[u.id].struck && /Parrying Blade/.test(p.ability || "")) { attacks += rip[u.id].before; g.riposte = rip[u.id].before; rip[u.id].struck = true; rip[u.id].before = 0; }
        const cmm = SYR_CARDS.meleeMods(s, u, t, p);
        const accMods = meleeAccMods(s, u, t).concat(cmm.acc), strMods = meleeStrMods(s, u, t).concat(cmm.str);
        // "With Shield equipped: -1 Accuracy" (the Hittite Šukur).
        if (/With Shield equipped: -1 Accuracy/i.test(p.ability || "") && u.stats.shield) accMods.push({ label: `${p.name} with a Shield`, v: -1 });
        // Dāça: before rolling to hit, each enemy unit in the Melee takes a Fear Test (once for each
        // unit using it); against units that pass, the weapon has Accuracy 5.
        let baseAcc = +p.accuracy || 0;
        if (/each enemy unit in the Melee takes a Fear Test; against units that pass, this weapon has Accuracy (\d+)/i.test(p.ability || "")) {
          const accPass = +/against units that pass, this weapon has Accuracy (\d+)/i.exec(p.ability)[1];
          rec.fear = rec.fear || {};
          if (!rec.fear[u.id]) { rec.fear[u.id] = {}; units.filter(o => o.owner !== u.owner).forEach(o => { rec.fear[u.id][o.id] = SYR_PSYCH.fearTest(s, o); }); }
          const f = rec.fear[u.id][t.id];
          if (f && f.pass) { baseAcc = accPass; accMods.push({ label: `${t.name} passed its Fear Test (${f.total}): ${p.name} at Accuracy ${accPass}`, v: 0 }); }
          else if (f) accMods.push({ label: `${t.name} failed its Fear Test (${f.total}): ${p.name} keeps Accuracy ${p.accuracy} (no other effect)`, v: 0 });
        }
        // "Destroy model after resolving Wounds": the models that attacked with it are lost afterwards.
        if (/Destroy model after resolving Wounds/i.test(p.ability || "")) selfLoss[u.id] = (selfLoss[u.id] || 0) + Math.ceil(g.attacks / Math.max(1, perModel(s, u, p)));
        // Cleaving Blade (X): +2 Strength unless the target's Armor is X or more (always against Elephants).
        const cleave = /Cleaving Blade \((\d+)\)/.exec(p.ability || "");
        if (cleave && (t.type === "Elephant" || C.armorNow(t, { kind: "melee", strength: +p.strength }).value < +cleave[1])) strMods.push({ label: `Cleaving Blade (${cleave[1]})`, v: 2 });
        // "-1 Strength against Armor 3 or Greater" (the Aztec Tepoztōpīlli).
        const blunt = /-(\d+) Strength against Armor (\d+) or Greater/i.exec(p.ability || "");
        if (blunt && C.armorNow(t, { kind: "melee", strength: +p.strength }).value >= +blunt[2]) strMods.push({ label: `${p.name} against Armor ${blunt[2]}+`, v: -blunt[1] });
        const acc = baseAcc + accMods.reduce((a, m) => a + m.v, 0);
        const str = (+p.strength || 0) + strMods.reduce((a, m) => a + m.v, 0);
        let saveMods = 0; const saveNotes = [];
        if (/Thrusting Blade/.test(p.ability) && !["flee", "charge", "run"].includes(u.tokens.action)) { saveMods += 1; saveNotes.push("Thrusting Blade -1"); }
        if (/Hooking/.test(p.ability) && ["Cavalry", "Chariot"].includes(fam(t.type))) { saveMods += 1; saveNotes.push("Hooking -1"); }
        // Parrying Blade: +1 Armor in melee for a defender holding with it as its chosen weapon.
        const tChoice = (choices && choices[t.id]) || {}, tW = meleeWeapons(t).find(x => x.name === (tChoice.weapon || defaultWeapon(s, t)));
        const parry = (tW && /Parrying Blade/.test(tW.ability) && SYR_CARDS.holding(s, t) ? 1 : 0) + (SYR_CARDS.setSpears(s, t) ? 1 : 0) + SYR_CARDS.armorBonus(s, t);
        const r = C.attack(s, { kind: "melee", attacks, accuracy: acc, strength: str, profileStrength: +p.strength,
          hitDieMod: CH.phalanxActive(s, t) ? 1 : 0, sunder: sunderOf(p, t), saveMods, armorBonus: parry, armorBonusWhy: "Parrying Blade on Hold",
          suppressionPerHit: Math.max(0, (/Melee Suppression/.test(p.ability) ? 1 : 0) + cmm.supp), target: t, from: U.centre(u), noGainHit: g.noGainHit, noGainWound: g.noGainWound, noGain: !!u.isWarmachine });
        Object.assign(r, { unit: u.id, target: t.id, weapon: p.name, length: p.length, firstBlood: g.firstBlood || 0, accMods, strMods, saveNotes, phalanx: CH.phalanxActive(s, t) });
        if (r.suppression) SYR_ROUNDS.loseMorale(s, t.owner, r.suppression, `Melee Suppression on ${t.name}`);
        if (cmm.visa && r.damage) { t.tokens.break += r.damage; r.visa = r.damage; }   // Visa
        if (g.riposte) r.riposte = g.riposte;
        if (rip[t.id] && r.saves) { const add = Math.min(r.saves, rip[t.id].cap - rip[t.id].n); rip[t.id].n += add; if (rip[t.id].struck) rip[t.id].after += add; else rip[t.id].before += add; }
        rec.strikes.push(r);
        dmg[t.id] += r.damage;
      });
    });
    // Riposte: the saves made after it struck (or before, if it never struck) strike now, with Collision.
    Object.keys(rip).forEach(id => {
      const u = s.units[id], R0 = rip[id], n = R0.after + R0.before; if (!n || u.status !== "table") return;
      const w = meleeWeapons(u).find(x => /Parrying Blade/.test(x.ability || "")), foes = CH.enemiesInContact(s, u);
      const ch = (choices && choices[u.id]) || {}, t = foes.find(e => e.id === ch.target) || foes[0];
      if (!w || !t) return;
      const cmm = SYR_CARDS.meleeMods(s, u, t, w), accMods = meleeAccMods(s, u, t).concat(cmm.acc), strMods = meleeStrMods(s, u, t).concat(cmm.str);
      const r = C.attack(s, { kind: "melee", attacks: n, accuracy: (+w.accuracy || 0) + accMods.reduce((a, m) => a + m.v, 0), strength: (+w.strength || 0) + strMods.reduce((a, m) => a + m.v, 0), profileStrength: +w.strength, hitDieMod: CH.phalanxActive(s, t) ? 1 : 0, sunder: numRule(w, "Sunder"), target: t, noGain: false });
      Object.assign(r, { unit: u.id, target: t.id, weapon: `${w.name} (Riposte)`, length: 0, accMods, strMods, riposte: n });
      rec.strikes.push(r); dmg[t.id] += r.damage;
    });
    // Resolution: Damage comes off Health; the side that suffered less Damage wins.
    rec.results = [];
    units.forEach(u => { if (dmg[u.id]) rec.results.push(C.applyDamage(s, u, dmg[u.id], "melee")); });
    rec.damage = dmg;
    const sideDmg = { p1: 0, p2: 0 }; units.forEach(u => { sideDmg[u.owner] += dmg[u.id]; });
    // Dāça: the chariots that used it are destroyed (not counted as Damage in this Melee's result).
    Object.entries(selfLoss).forEach(([id, n]) => { const uu = s.units[id]; if (uu.status !== "table") return; const r = C.applyDamage(s, uu, n * perModelHealth(uu), "destroyed after attacking (Dāça)", { noBreak: true }); r.selfDestroyed = n; rec.results.push(r); });   // Army Morale as normal, no Break Tokens (#55)
    rec.sideDamage = sideDmg;
    rec.winner = sideDmg.p1 < sideDmg.p2 ? "p1" : sideDmg.p2 < sideDmg.p1 ? "p2" : s.turn.initiative.order[0];
    rec.tieBroken = sideDmg.p1 === sideDmg.p2;
    return rec;
  }
  const numRule = (w, name) => { const m = new RegExp(name + " \\((\\d+)\\)").exec(w.ability || ""); return m ? +m[1] : 0; };
  // Sunder (X), or "Sunder (X) against units with a Shield" (the Egyptian Ḫpš): only against those.
  const sunderOf = (w, t) => (/Sunder \(\d+\) against units with a Shield/i.test(w.ability || "") && !t.stats.shield ? 0 : numRule(w, "Sunder"));

  function meleeAccMods(s, u, t) {
    const out = [];
    if (u.tokens.accPen) out.push({ label: "Health penalty", v: u.tokens.accPen });
    if (SYR_CARDS.holding(s, u) && !inDifficult(s, u)) out.push({ label: u.tokens.action === "hold" ? "Hold Action Token" : "Othismos (counts as Hold)", v: 1 });
    SYR_CARDS.accuracyMods(s, u).forEach(m => out.push(m));
    if (SYR_CARDS.holding(s, t) && t.stats.rules.includes("Shieldwall") && !M.negatedIn(s, t, "Shieldwall")) out.push({ label: "Shieldwall", v: -1 });
    return out;
  }
  function meleeStrMods(s, u, t) {
    const out = [];
    if (u.tokens.strPen) out.push({ label: "Health penalty", v: u.tokens.strPen });
    if (u.tokens.action === "run") out.push({ label: "Run Action Token", v: -1 });
    if (t.tokens.action === "flee") out.push({ label: "Target is Fleeing", v: 1 });
    // Pavise planted: no Charge Strength bonuses against its front.
    const pavise = t.order === "closed" && SYR_CARDS.holding(s, t) && (t.stats.armor.parts || []).some(p => p.grants.includes("Pavise")) && !M.negatedIn(s, t, "Pavise") && SH.arcOf(t, U.centre(u)) === "front";
    if (chargeActive(s, u) && !pavise) {
      out.push({ label: "Charge", v: 1 });
      if (["Cavalry", "Chariot", "Elephant"].includes(fam(u.type)) && !M.negatedIn(s, u, "Momentum")) out.push({ label: "Momentum", v: 1 });
    }
    return out;
  }

  // ---------- Combat Moves ----------
  // Furthest a unit can slide along v (up to 2") without overlapping anything but `ignore`, touching
  // enemies other than `allowTouch`, crossing impassable terrain or leaving the board.
  function slide(s, u, v, maxT, ignore, allowTouch) {
    const ok = t => {
      const nv = JSON.parse(JSON.stringify(u));
      if (nv.order === "closed") { nv.x += v.x * t; nv.y += v.y * t; }
      else nv.models.forEach(m => { if (m.x != null) { m.x += v.x * t; m.y += v.y * t; } });
      const fp = U.footprints(nv);
      if (!fp.every(p => p.every(q => q.x >= -EPS && q.y >= -EPS && q.x <= s.board.w + EPS && q.y <= s.board.h + EPS))) return false;
      for (const o of onTable(s)) {
        if (o.id === u.id || ignore.includes(o.id)) continue;
        const d = Math.min(...fp.flatMap(a => U.footprints(o).map(b => G.polyDistance(a, b))));
        if (d <= EPS) return false;
        if (o.owner !== u.owner && !allowTouch.includes(o.id) && d <= TOUCH) return false;
      }
      if (s.terrain.features.some(f => !SYR_TERRAIN.isGround(f) && f.cardId !== "lilia" && fp.some(p => G.polysOverlap(p, SYR_TERRAIN.corners(f))))) return false;
      return true;
    };
    let best = 0;
    for (let t = 0.05; t <= maxT + EPS; t = Math.round((t + 0.05) * 100) / 100) { if (ok(t)) best = t; else break; }
    return best;
  }
  function moveBy(u, v, t) {
    if (u.order === "closed") { u.x += v.x * t; u.y += v.y * t; }
    else { u.models.forEach(m => { if (m.x != null) { m.x += v.x * t; m.y += v.y * t; } }); const c = U.centre(u); u.x = c.x; u.y = c.y; }
  }
  const trainingNow = u => u.stats.training + (u.tokens.trnPen || 0) + SYR_CARDS.furorPen(u);

  const handlers = {
    "melee/resolve"(s, p) {
      need(s.phase === "combat", "Not the Combat Phase");
      const cb = s.turn.combat, m = cb && cb.melees.find(x => x.id === p.melee);
      need(m && !m.resolved, "No such Melee to resolve");
      need(!cb.pending, "Finish the last Melee's Combat Move first");
      need(!cb.recall, "Finish the Sound the Recall Withdrawals first");
      need(!cb.musician || !cb.musician.queue.length, "The Army Musician decision comes first");
      need(!(cb.runners || []).length, "The Runners' bonus attacks come first");
      need(cb.melees.filter(x => !x.resolved)[0].id === m.id, "Melees are resolved from the largest total Unit Strength down");
      const rec = resolve(s, m, p.choices || {});
      m.resolved = true; m.winner = rec.winner;
      SYR_CARDS.afterMelee(s, m, rec);   // Lead from the Front, Ranks of Merit, Heads for Rank
      // Pardon: the first Melee it wins as its side's only unit.
      const sole = m.units.map(id => s.units[id]).filter(u => u && u.owner === rec.winner);
      if (sole.length === 1 && SYR_CARDS.custom(sole[0], "Pardon") && !sole[0].pardoned) { sole[0].pardoned = true; rec.notes.push(`${sole[0].name} is Pardoned: no more Damage from its Taskmaster`); }
      // Sound the Recall: the losing side's units near its Army Musician may Withdraw (after the winner's move).
      const loser = rec.winner === "p1" ? "p2" : "p1", rec2 = SYR_CARDS.recallUnits(s, m, loser);
      cb.recall = rec2.length ? { melee: m.id, player: loser, units: rec2.map(u => u.id) } : null;
      s.combatLog = s.combatLog || [];
      s.combatLog.push(Object.assign({ kind: "melee" }, rec));
      // A Fleeing unit that wins must Withdraw as far back as possible: that is the winner's Combat Move.
      const fleeing = m.units.map(id => s.units[id]).filter(u => u.status === "table" && u.owner === rec.winner && u.tokens.action === "flee" && CH.enemiesInContact(s, u).length && !SYR_CARDS.netted(s, u));
      if (fleeing.length) {
        cb.lastMove = { kind: "withdraw", forced: true, moves: [] };
        fleeing.forEach(u => {
          const before = U.footprints(u), foes = CH.enemiesInContact(s, u);
          let back;
          if (u.order === "closed") back = { x: -G.forward(u.facing).x, y: -G.forward(u.facing).y };
          else { const c = U.centre(u), fc = foes.reduce((a, f) => { const x = U.centre(f); return { x: a.x + x.x / foes.length, y: a.y + x.y / foes.length }; }, { x: 0, y: 0 }); const dx = c.x - fc.x, dy = c.y - fc.y, l = Math.hypot(dx, dy) || 1; back = { x: dx / l, y: dy / l }; }
          const t = slide(s, u, back, 2, [], []); moveBy(u, back, t);
          cb.lastMove.moves.push({ unit: u.id, dist: t });
          Object.assign(cb.lastMove, { unit: u.id, dist: t });
          const h = M.applyHazards(s, u, before, U.footprints(u), "Combat Move");
          if (h) (cb.lastMove.hazards = cb.lastMove.hazards || []).push({ unit: u.id, breakTokens: h.breakTokens, hits: h.hits });
        });
        cb.pending = null;
        return;
      }
      // The winner may make one Combat Move with a Closed Order unit still in the Melee.
      const movers = m.units.map(id => s.units[id]).filter(u => u.status === "table" && u.owner === rec.winner && u.order === "closed" && CH.enemiesInContact(s, u).length);
      cb.pending = movers.length ? { melee: m.id, winner: rec.winner } : null;
    },
    // Sound the Recall: a losing unit Withdraws up to 2" (or the player is done).
    "melee/recall"(s, p) {
      const cb = s.turn.combat, rc = cb && cb.recall; need(rc && rc.melee === p.melee && !cb.pending, "No Withdrawal to make");
      if (p.unit) {
        need(rc.units.includes(p.unit), "That unit can't Withdraw");
        const u = s.units[p.unit], before = U.footprints(u), foes = CH.enemiesInContact(s, u);
        let back;
        if (u.order === "closed") back = { x: -G.forward(u.facing).x, y: -G.forward(u.facing).y };
        else { const c = U.centre(u), fc = foes.reduce((a, f) => { const x = U.centre(f); return { x: a.x + x.x / foes.length, y: a.y + x.y / foes.length }; }, { x: 0, y: 0 }); const dx = c.x - fc.x, dy = c.y - fc.y, l = Math.hypot(dx, dy) || 1; back = { x: dx / l, y: dy / l }; }
        const t = slide(s, u, back, 2, [], []); moveBy(u, back, t);
        M.applyHazards(s, u, before, U.footprints(u), "Combat Move");
        rc.units = rc.units.filter(id => id !== p.unit);
        (rc.done = rc.done || []).push({ unit: u.id, dist: t });
      }
      if (!p.unit || !rc.units.length) cb.recall = null;
    },
    "melee/move"(s, p) {
      need(s.phase === "combat", "Not the Combat Phase");
      const cb = s.turn.combat, pend = cb && cb.pending; need(pend && pend.melee === p.melee, "No Combat Move to make");
      // Terrain hazards apply to Combat Moves too: note where every unit in the Melee starts.
      const meleeUnits = s.turn.combat.melees.find(x => x.id === p.melee).units.map(id => s.units[id]).filter(x => x && x.status === "table");
      const before = {}; meleeUnits.forEach(x => { before[x.id] = U.footprints(x); });
      if (p.kind !== "none") {
        const u = s.units[p.unit];
        need(u && u.owner === pend.winner && u.order === "closed" && s.turn.combat.melees.find(x => x.id === p.melee).units.includes(u.id), "Choose one of your Closed Order units in this Melee");
        const enemies = CH.enemiesInContact(s, u), back = { x: -G.forward(u.facing).x, y: -G.forward(u.facing).y };
        // "Up to 2"": the player picks the distance (default the full 2").
        const want = p.dist == null ? 2 : Math.max(0, Math.min(2, +p.dist));
        need(isFinite(want), "Choose a distance up to 2″");
        if (p.kind === "withdraw") {
          need(!SYR_CARDS.netted(s, u), "Battle Net of Ningirsu: it cannot Withdraw");
          const t = Math.min(want, slide(s, u, back, 2, [], [])); moveBy(u, back, t);
          cb.lastMove = { kind: "withdraw", unit: u.id, dist: t, chose: want };
        } else {
          const t = s.units[p.target]; need(t && enemies.some(e => e.id === t.id), "Choose an enemy unit in base contact");
          const frontArc = CH.sideTouched(u, t) === "front";
          const otherContact = () => CH.enemiesInContact(s, u).some(e => e.id !== t.id);
          if (p.kind === "push") {
            need(!CH.disciplined(t), `${t.name} is Disciplined and cannot be Pushed`);
            // #100: the war engine can't be Pushed, but its Engineers can: they move back and the
            // engine stays where it is, abandoned (an obstacle they can't be pushed through). Their
            // own unit can recover it as usual (2 Engineers ending a move in base contact).
            const engF = U.enginePolys(t).length ? SYR_SPECIAL.abandonEngine(s, t) : null;
            const tv = t.order === "closed" ? { x: -G.forward(t.facing).x, y: -G.forward(t.facing).y } : (() => { const a = U.centre(u), b = U.centre(t), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; })();
            // The 2 Break Tokens are for a unit that CAN'T move 1", not one pushed a short way by choice.
            // #81: "directly back", stopping if it would move into a unit. Pushed from its rear, moving
            // back runs into the pusher, so it can't move at all (and gains 2 Break Tokens below).
            // Pushed from a flank, staying in contact with the pusher doesn't stop it: it slides back
            // along the pusher until it comes free (the pusher is ignored by the slide).
            const backIntoPusher = t.order === "closed" && CH.sideTouched(t, u) === "rear";
            // Touching the pusher doesn't stop it, but moving into it does (#81): the slide ignores
            // the pusher, then is cut where the Pushed unit would first overlap it (an angled contact
            // that isn't squarely its rear: found by AI vs AI).
            let room = backIntoPusher ? 0 : slide(s, t, tv, 2, [u.id], []);
            for (let x = 0.05; x <= room + 1e-9; x = Math.round((x + 0.05) * 100) / 100) {
              const nv = JSON.parse(JSON.stringify(t)); moveBy(nv, tv, x);
              if (U.footprints(nv).some(p2 => U.footprints(u).some(q => G.polysOverlap(p2, q)))) { room = Math.max(0, Math.round((x - 0.05) * 100) / 100); break; }
            }
            const d = Math.min(want, room); moveBy(t, tv, d);
            cb.lastMove = { kind: "push", unit: u.id, target: t.id, dist: d, chose: want };
            if (engF) { if (d > EPS) cb.lastMove.engineLeft = true; else SYR_SPECIAL.restoreEngine(s, t, engF); }
            if (room < 1 - EPS) { t.tokens.break += 2; cb.lastMove.breakTokens = 2; }
            // Following up is optional ("may follow up"); the default is to follow.
            if (t.order === "closed" && frontArc && !otherContact() && p.followUp !== false) {
              const f = G.forward(u.facing);
              // Follow up straight ahead, up to 2", back into contact with the pushed unit.
              let ft = 0; for (let x = 0.05; x <= 2 + EPS; x = Math.round((x + 0.05) * 100) / 100) { const nv = JSON.parse(JSON.stringify(u)); nv.x += f.x * x; nv.y += f.y * x; if (Math.min(...U.footprints(nv).flatMap(a => U.footprints(t).map(b => G.polyDistance(a, b)))) <= EPS) break; if (slide(s, u, f, x, [], [t.id]) + EPS < x) break; ft = x; if (CH.touching(nv, t)) break; }
              moveBy(u, f, ft); cb.lastMove.followUp = ft;
            }
          } else if (p.kind === "pull") {
            const ours = trainingNow(u);
            need(enemies.every(e => ours > trainingNow(e)) && s.turn.combat.melees.find(x => x.id === p.melee).units.map(id => s.units[id]).filter(o => o.owner !== u.owner && o.status === "table").every(o => ours > trainingNow(o)), "Pull needs a Training higher than every enemy unit in the Melee");
            const d = Math.min(want, slide(s, u, back, 2, [], [])); moveBy(u, back, d);
            cb.lastMove = { kind: "pull", unit: u.id, target: t.id, dist: d, chose: want };
            if (frontArc && !CH.enemiesInContact(s, u).length) {
              // The enemy follows into contact with our front, then piles in (no Charge token).
              if (t.order === "closed") {
                // #62: a real Charge into our front (Alignment turn, straight move, Pile In), no Charge token.
                const fr = CH.pullFollow(s, u, t);
                if (fr) { Object.assign(t, { x: fr.att.x, y: fr.att.y, facing: fr.att.facing }); if (fr.def) Object.assign(u, { x: fr.def.x, y: fr.def.y, facing: fr.def.facing }); if (fr.align) cb.lastMove.followTurn = fr.align; }
                cb.lastMove.followed = !!fr;
              }
              else { const ms = p.packed ? CH.pilePacked(s, t, CH.sides(u).front, M.moveValue(t) * 2) : CH.pileOntoSegment(s, t, CH.sides(u).front, M.moveValue(t) * 2, [u.id]); t.models.forEach((m, i) => Object.assign(m, ms[i])); const c = U.centre(t); t.x = c.x; t.y = c.y; cb.lastMove.followed = true; }
            }
          } else need(false, "Choose Push, Withdraw, Pull or no move");
        }
      } else cb.lastMove = { kind: "none" };
      meleeUnits.forEach(x => { if (x.status === "table") { const h = M.applyHazards(s, x, before[x.id], U.footprints(x), "Combat Move"); if (h) (cb.lastMove.hazards = cb.lastMove.hazards || []).push({ unit: x.id, breakTokens: h.breakTokens, hits: h.hits }); } });
      cb.pending = null;
    }
  };

  // A Closed Order unit following a Pull lines up flush and centred on our front.
  function pullAlign(s, u, t) {
    const f = G.forward(u.facing), c = G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, u.facing);
    const mid = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 };
    const p = { x: mid.x + f.x * (t.tray.d / 2 + 0.001), y: mid.y + f.y * (t.tray.d / 2 + 0.001), facing: G.norm(u.facing + 180) };
    const nv = Object.assign(JSON.parse(JSON.stringify(t)), p);
    const clash = onTable(s).some(o => o.id !== t.id && o.id !== u.id && Math.min(...U.footprints(nv).flatMap(a => U.footprints(o).map(b => G.polyDistance(a, b)))) <= EPS)
      || s.terrain.features.some(f => !SYR_TERRAIN.isGround(f) && f.cardId !== "lilia" && U.footprints(nv).some(p => G.polysOverlap(p, SYR_TERRAIN.corners(f))));   // e.g. a Pull across a wall
    return clash ? null : p;
  }

  // A Stampeding Elephant trampling a friendly unit (ruling #41): its attacks and Collision Hits,
  // one-sided, no strikes back, no Melee. Returns the strikes; Damage is applied here.
  // Models of u in base contact with t (a Closed Order unit's front rank if it touches t).
  function modelsInContact(s, u, t) {
    if (u.order === "open") return u.models.filter(m => m.x != null && U.footprints(t).some(p => G.polyDistance(p, G.rectCorners(m.x, m.y, m.w, m.d, m.facing)) <= TOUCH)).length;
    return CH.touching(u, t) ? Math.min(u.files || alive(u), alive(u)) : 0;
  }
  function trample(s, u, t) {
    const ws = usable(s, u), d = defaultWeapon(s, u), w = d ? ws.find(x => x.name === d) : null;
    const profiles = w ? [w].concat(conjunctionWith(s, u, w.name)) : [];
    const strikes = []; let dmg = 0;
    profiles.forEach((p, k) => {
      const attacks = alive(u) * perModel(s, u, p) + (k === 0 ? u.stats.chars.filter(c => ["Lead Captain", "Tribal Leader"].includes(c)).length : 0);
      if (!attacks) return;
      const accMods = meleeAccMods(s, u, t), strMods = meleeStrMods(s, u, t);
      const r = C.attack(s, { kind: "melee", attacks, accuracy: (+p.accuracy || 0) + accMods.reduce((a, m) => a + m.v, 0), strength: (+p.strength || 0) + strMods.reduce((a, m) => a + m.v, 0), profileStrength: +p.strength,
        hitDieMod: CH.phalanxActive(s, t) ? 1 : 0, sunder: numRule(p, "Sunder"), saveMods: 0, suppressionPerHit: /Melee Suppression/.test(p.ability) ? 1 : 0, target: t, noGain: false });
      Object.assign(r, { unit: u.id, target: t.id, weapon: p.name, length: p.length, accMods, strMods });
      if (r.suppression) SYR_ROUNDS.loseMorale(s, t.owner, r.suppression, `Melee Suppression on ${t.name}`);
      strikes.push(r); dmg += r.damage;
    });
    const coll = collisionHits(s, u, w);
    if (coll) {
      const str = 5 + meleeStrMods(s, u, t).reduce((a, m) => a + m.v, 0);
      const r = C.attack(s, { kind: "melee", givenHits: coll, strength: str, profileStrength: 5, target: t });
      Object.assign(r, { unit: u.id, target: t.id, weapon: "Collision", length: 0, collisionHits: coll });
      strikes.push(r); dmg += r.damage;
    }
    const result = dmg ? C.applyDamage(s, t, dmg, `trampled by ${u.name}`) : null;
    return { strikes, damage: dmg, result };
  }
  // The main weapon's attacks (what a split divides).
  function mainAttacks(s, u, wname) {
    const w = usable(s, u).find(x => x.name === wname && !x.problem);
    return w ? attackers(s, u, w) * perModel(s, u, w) + u.stats.chars.filter(c => ["Lead Captain", "Tribal Leader"].includes(c)).length : 0;
  }
  return { meleeAccMods, meleeStrMods, modelsInContact, trample, mainAttacks, findMelees, resolve, handlers, meleeWeapons, usable, defaultWeapon, attackers, perModel, collisionHits, conjunctionWith, rankPartners, countAlloc, kitStrikes, contactModels, chargeActive, engagedFlankOrRear, trainingNow };
})();
