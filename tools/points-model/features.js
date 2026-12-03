// Points model, step 1: turn every unit profile in data/armies.js into numbers a model can price.
// Run: node tools/points-model/features.js > tools/points-model/features.json
// Uses the builder's own calculations (js/calc.js) for armor, Move, Health and Army Morale, on the
// unit's default loadout (first composition or minimum size, no options, no characters).
global.window = {};
const path = require("path");
require(path.join(__dirname, "../../data/armies.js"));
const NHB = require(path.join(__dirname, "../../js/calc.js"));
const D = window.NHB_DATA;

// Hitting and Wounding Tables (table/js/combat.js): value -> [need on a d6, Gain (+) or Lose (-) dice].
const TABLE = { 1: [5, -3], 2: [5, -2], 3: [5, -1], 4: [5, 0], 5: [4, 0], 6: [3, 0], 7: [3, 1], 8: [3, 2], 9: [3, 3], 10: [3, 4] };
// Gain/Lose adds or removes dice from a whole attack group, not per attack. Priced as if a group
// throws GROUP attacks (about a front rank of five).
const GROUP = 5;
const roll = v => { const [need, gain] = TABLE[Math.max(1, Math.min(10, v))]; return (7 - need) / 6 * Math.max(0, 1 + gain / GROUP); };
// Armor Save Table: Armor a saves on 7-a (2+ at best); a natural 1 always fails.
const saveP = a => (a <= 0 ? 0 : (Math.min(6, a + 1) - 1) / 6);
const durability = a => 1 / (1 - saveP(a));       // wounds it takes to lose one Health: 1, 1.2, 1.5, 2, 3, 6
const REF_ARMOR = 2;                               // offense is priced against an Armor 2 target
const unsaved = sunder => 1 - saveP(Math.max(0, REF_ARMOR - (sunder || 0)));

function parseWeapon(name, w, u, lo) {
  const [lenRaw, acc, str, abil = ""] = w;
  const m = /^(\d+)(?:\s*\/\s*(\d+)”)?$/.exec(lenRaw.trim()), r = /^(\d+)”$/.exec(lenRaw.trim());
  const length = m ? +m[1] : null, range = m && m[2] ? +m[2] : r ? +r[1] : 0;
  const crew = u.crew ? (u.crew.crew || 0) + (lo.crewPlus || 0) : 0;
  const num = re => { const x = re.exec(abil); return x ? +x[1] : null; };
  // Attacks: "N Attacks" (all uses), "N Attacks Shooting" / "N Attacks Melee", "1 attack per Crewman, plus 1".
  let melee = 1, shoot = 1;
  const all = num(/(\d+) [Aa]ttacks?(?![^,.]*(?:Shooting|Melee|per))/);
  if (all != null) melee = shoot = all;
  const sh = num(/(\d+) Attacks Shooting/); if (sh != null) shoot = sh;
  const me = num(/(\d+) Attacks? Melee/); if (me != null) melee = me;
  if (/attack per Crewman/i.test(abil)) { melee = shoot = Math.max(1, crew); if (/plus 1(?! if)/.test(abil)) shoot = melee = melee + 1; else if (/plus 1 if Shooting/.test(abil)) shoot += 1; }
  if (/Attack per Rider/i.test(abil)) melee = shoot = 1 + (lo.crewPlus || 0);
  const extraCharge = num(/(\d+) extra attacks on Charge/);
  if (extraCharge) melee += extraCharge * 0.5;     // half the time it's a Charge
  // Charge-only weapons count half; "cannot be used on Charge" a little less than full.
  const mw = /only (?:be )?use(?:d)? on Charge/.test(abil) ? 0.5 : /cannot be used on Charge/.test(abil) ? 0.8 : 1;
  const sunder = num(/Sunder \((\d+)\)(?! against)/) || (num(/Sunder \((\d+)\) against units with a Shield/) || 0) * 0.5;
  const reach = num(/Reach \((\d+)\)/) || 0;
  const conj = /in conjunction with/.test(abil);
  // A weapon with no Strength (the Kamanda lasso) makes no Wound roll: priced as a hit only.
  const ev = (n, a, s) => n * roll(a) * (isNaN(s) ? 1 : roll(s)) * unsaved(sunder);
  return {
    name, length, range, acc: +acc, str: +str, reach, sunder, conj, throwing: /Throwing Weapon/.test(abil),
    meleeEV: length != null ? ev(melee, +acc, +str) * mw : 0,
    shootEV: range ? ev(shoot, +acc, +str) : 0,
    suppress: /Massive Suppression|Melee Suppression|Morale lost to Suppression/.test(abil)
  };
}

const TYPE_RULES = ["Collision", "Exposed Flanks", "Evasion", "Mixed Unit"];
const out = [];
const armies = D.armies.map(a => [a.id, a.name, a.units]).concat([["mercs", "Supplemental Mercenaries", D.mercs.units]]);
for (const [armyId, armyName, units] of armies) for (const u of units) {
  if (u.cardOnly || u.points == null) continue;
  const sel = {};
  const lo = NHB.loadout(u, sel), n = NHB.models(u, sel), ar = NHB.armor(u, sel, lo), hp = NHB.health(u, sel, lo);
  const ws = lo.weapons.concat(lo.gear).filter((w, i, a) => a.indexOf(w) === i && u.weapons[w]).map(w => parseWeapon(w, u.weapons[w], u, lo));
  // Melee: the best weapon group; vehicles add the weapons used in conjunction (horses + crew).
  const best = ws.reduce((b, w) => (w.meleeEV > (b ? b.meleeEV : 0) ? w : b), null);
  let meleeEV = best ? best.meleeEV : 0;
  if (["Chariot", "Elephant"].includes(u.type)) meleeEV = ws.filter(w => w.conj || w === best).reduce((s, w) => s + w.meleeEV, 0);
  const shooter = ws.filter(w => w.range).sort((a, b) => b.shootEV * b.range - a.shootEV * a.range)[0];
  const rules = NHB.activeRules(u, sel).filter(r => !TYPE_RULES.includes(r));
  const mor = NHB.morale(u, sel);
  const perVehicle = ["Chariot", "Elephant"].includes(u.type) || /Warmachine/.test(u.type);
  out.push({
    army: armyId, armyName, id: u.id, name: u.name, type: u.type,
    pts: u.points, engine: u.engine || 0, models: n, perVehicle,
    training: u.training, move: NHB.moveValue(u, lo), armor: ar.value, durability: +durability(ar.value).toFixed(3),
    holdArmor: ar.hold || 0,
    hpPer: hp.hp / n, moralePer: mor.total / n, usPer: NHB.unitStrength(u, sel, lo) / n,
    meleeEV: +meleeEV.toFixed(4), reach: Math.max(0, ...ws.map(w => w.reach)), meleeWeapon: best ? best.name : null,
    shootEV: shooter ? +shooter.shootEV.toFixed(4) : 0, range: shooter ? shooter.range : 0, throwing: !!(shooter && shooter.throwing),
    shootWeapon: shooter ? shooter.name : null, sunderMax: Math.max(0, ...ws.map(w => w.sunder)),
    suppress: ws.some(w => w.suppress),
    retinue: /Retinue/.test(u.name), rules,
    weapons: ws.map(w => `${w.name} ${w.length != null ? "L" + w.length : ""}${w.range ? " R" + w.range : ""} A${w.acc} S${w.str}`)
  });
}
process.stdout.write(JSON.stringify(out, null, 1));
