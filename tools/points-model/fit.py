"""Points model, step 2: fit a price formula to the current points and report every unit's gap.

Run:  node tools/points-model/features.js > tools/points-model/features.json
      python3 tools/points-model/fit.py
Writes model.json (coefficients), units.csv (every unit) and REPORT.md next to this file.

What it is: a formula that reproduces Kevin's own pricing as closely as it can, from each unit's
stats. A unit far from the formula is priced unlike the rest of the game. That flags it for a look;
it doesn't prove it's wrong. Playtests (and the AI round robins) say which way to move it.

Foot and cavalry units are priced per model by one formula. Chariots, elephants and war engines
are priced per vehicle or engine and too few to fit well, so they get a comparison table instead.
"""
import csv, json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
F = json.load(open(os.path.join(HERE, "features.json")))

CAV = {"Cavalry", "Light Cavalry", "Skirmishing Cavalry"}
LIGHT = {"Light Warrior", "Skirmishing Warrior", "Light Cavalry", "Skirmishing Cavalry"}
SKIRM = {"Skirmishing Warrior", "Skirmishing Cavalry"}

def rule(f, name):
    return any(r == name or r.startswith(name + " ") for r in f["rules"])

# (key, label, function, prior value, ridge weight). Ridge pulls each coefficient toward its prior:
# stats have weak priors (the data decides), special rules strong ones (most appear on a few units,
# so the fit can't pin them down alone). Rule priors are the October model's judgment values.
FEATURES = [
    ("base",      "Base (Training 5, Move 6, no armor, no shooting)", lambda f: 1, 0, 0),
    ("training",  "per point of Training above 5",                  lambda f: f["training"] - 5, 2.0, 0.3),
    ("move",      "per inch of Move above 6 (after gear)",            lambda f: f["move"] - 6, 0.5, 0.3),
    ("durability","per step of durability (wounds per Health lost, minus 1)", lambda f: f["durability"] - 1, 4.0, 0.3),
    ("melee",     "per 0.1 expected Damage per model in Melee",       lambda f: 10 * f["meleeEV"], 1.0, 0.3),
    ("reach",     "per point of Reach",                               lambda f: f["reach"], 1.0, 1.0),
    ("ranged",    "has a ranged weapon (flat)",                       lambda f: 1 if f["range"] else 0, 1.0, 1.0),
    ("shoot",     "per 0.1 expected Damage per shot, per 24\" of range", lambda f: 10 * f["shootEV"] * f["range"] / 24, 1.0, 0.3),
    ("cavalry",   "Cavalry (any)",                                    lambda f: 1 if f["type"] in CAV else 0, 3.0, 0.5),
    ("light",     "Light or Skirmishing",                             lambda f: 1 if f["type"] in LIGHT else 0, 0.0, 0.5),
    ("retinue",   "Retinue unit",                                     lambda f: 1 if f["retinue"] else 0, -3.0, 2.0),
    ("levy",      "Levy",                                             lambda f: rule(f, "Levy"), -1.5, 3.0),
    ("merc",      "Mercenary",                                        lambda f: rule(f, "Mercenary"), -1.0, 3.0),
    ("guard",     "Guard",                                            lambda f: rule(f, "Guard"), 0.5, 3.0),
    ("disciplined","Disciplined",                                     lambda f: rule(f, "Disciplined"), 1.0, 3.0),
    ("scout",     "Scout",                                            lambda f: rule(f, "Scout"), 0.5, 3.0),
    ("ambush",    "Ambush",                                           lambda f: rule(f, "Ambush"), 0.5, 3.0),
    ("feign",     "Feign Charge or Feign Retreat",                    lambda f: rule(f, "Feign Charge") or rule(f, "Feign Retreat"), 1.0, 3.0),
    ("surefoot",  "Surefooted (any)",                                 lambda f: rule(f, "Surefooted"), 0.5, 3.0),
    ("phalanx",   "Phalanx or Shieldwall",                            lambda f: rule(f, "Phalanx") or rule(f, "Shieldwall"), 2.0, 3.0),
    ("noble",     "Noble",                                            lambda f: rule(f, "Noble"), 0.5, 3.0),
    ("terrify",   "Terrify (any)",                                    lambda f: rule(f, "Terrify"), 1.0, 3.0),
    ("frenzy",    "Frenzy",                                           lambda f: rule(f, "Frenzy"), 0.5, 3.0),
]
KEYS = [k for k, *_ in FEATURES]

def design(rows):
    return np.array([[float(fn(f)) for _, _, fn, _, _ in FEATURES] for f in rows])

def fit(X, y, lam_scale=1.0):
    prior = np.array([p for *_, p, _ in FEATURES])
    lam = np.diag([w * lam_scale for *_, w in FEATURES]) * len(y) / 10
    return np.linalg.solve(X.T @ X + lam, X.T @ y + lam @ prior)

main = [f for f in F if not f["perVehicle"]]
X, y = design(main), np.array([f["pts"] for f in main], float)
w = fit(X, y)
pred = X @ w
# Leave-one-out error: how well the formula prices a unit it hasn't seen (an honest fit measure).
loo = np.array([design([main[i]])[0] @ fit(np.delete(X, i, 0), np.delete(y, i)) for i in range(len(main))])
mae, loo_mae = np.mean(np.abs(y - pred)), np.mean(np.abs(y - loo))
r2 = 1 - np.sum((y - pred) ** 2) / np.sum((y - y.mean()) ** 2)

# ---- Vehicles and engines: per vehicle, compared within type ----
veh = [f for f in F if f["perVehicle"]]
def vrow(f):
    tough = f["hpPer"] * f["durability"]
    off = 10 * (f["meleeEV"] + f["shootEV"] * f["range"] / 24)
    cost = f["pts"] if not f["type"].endswith("Warmachine") else None
    return tough, off, cost

rows = []
for f, p, l in zip(main, pred, loo):
    rows.append(dict(army=f["army"], name=f["name"], type=f["type"], pts=f["pts"], model=round(float(p), 1),
                     gap=round(f["pts"] - float(p), 1), loo_gap=round(f["pts"] - float(l), 1),
                     morale_per_pt=round(f["moralePer"] / f["pts"], 3), training=f["training"], move=f["move"],
                     armor=f["armor"], melee=f["meleeEV"], shoot=f["shootEV"], range=f["range"], rules=";".join(f["rules"])))
for f in veh:
    tough, off, _ = vrow(f)
    rows.append(dict(army=f["army"], name=f["name"], type=f["type"], pts=f["pts"], model="", gap="", loo_gap="",
                     morale_per_pt=round(f["moralePer"] / f["pts"], 3), training=f["training"], move=f["move"],
                     armor=f["armor"], melee=f["meleeEV"], shoot=f["shootEV"], range=f["range"], rules=";".join(f["rules"])))

with open(os.path.join(HERE, "units.csv"), "w", newline="", encoding="utf-8") as fh:
    wr = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); wr.writeheader(); wr.writerows(rows)
json.dump({"features": [{"key": k, "label": lab, "value": round(float(v), 3), "prior": p}
                        for (k, lab, _, p, _), v in zip(FEATURES, w)],
           "fit": {"units": len(main), "mae": round(float(mae), 2), "loo_mae": round(float(loo_mae), 2), "r2": round(float(r2), 3)}},
          open(os.path.join(HERE, "model.json"), "w"), indent=1, ensure_ascii=False)

# ---- Report ----
L = []
L.append("# Points model (rebuilt 2026-12-03)\n")
L.append("Generated by `fit.py` from `data/armies.js`. Don't edit by hand: rerun the two commands at the top of `fit.py`.\n")
L.append("A formula fitted to the game's current points, so a unit far from it is priced unlike the rest of the game. "
         "That makes it worth a look, not wrong by itself. Each unit uses its default loadout: no options, no characters.\n")
L.append(f"**Fit:** {len(main)} foot and cavalry units. Average miss {mae:.1f} pts per model "
         f"({loo_mae:.1f} pts when the unit is left out of the fit). R² {r2:.2f}.\n")
L.append("## How it prices a model\n")
L.append("- Offense is expected Damage per attack against an Armor 2 target, from the Hitting and Wounding Tables "
         "(Gain/Lose dice spread over a group of 5 attacks), with Sunder counted.")
L.append("- Durability is how many wounds it takes to lose one Health: 1 at Armor 0, then 1.2, 1.5, 2, 3 and 6 at Armor 5. "
         "This is the step the October model missed (Armor 3 to 4 is a bigger jump than 2 to 3).")
L.append("- Special rules are pulled toward judgment values, because most appear on only a few units.\n")
L.append("| Term | Points | Starting judgment |\n|---|---|---|")
for (k, lab, _, p, _), v in zip(FEATURES, w):
    L.append(f"| {lab} | {v:+.2f} | {p:+.1f} |" if k != "base" else f"| {lab} | {v:.2f} | |")
L.append("\n## Furthest from the formula\n")
L.append("Gap = actual points − formula. Positive: priced above what its stats suggest. Gap left out = the formula fitted without that unit.\n")
srt = sorted(rows[:len(main)], key=lambda r: -abs(r["loo_gap"]))
L.append("| Unit | Army | Type | Pts | Formula | Gap | Gap left out |\n|---|---|---|---|---|---|---|")
for r in srt[:30]:
    L.append(f"| {r['name']} | {r['army']} | {r['type']} | {r['pts']} | {r['model']} | {r['gap']:+} | {r['loo_gap']:+} |")
L.append("\n## By army: average gap per model\n")
L.append("Positive: the army's foot and cavalry cost more than their stats suggest, on average.\n")
L.append("| Army | Units | Avg gap | Avg gap % |\n|---|---|---|---|")
by = {}
for r in rows[:len(main)]:
    by.setdefault(r["army"], []).append(r)
for a, rs in sorted(by.items(), key=lambda kv: -np.mean([r["loo_gap"] for r in kv[1]])):
    L.append(f"| {a} | {len(rs)} | {np.mean([r['loo_gap'] for r in rs]):+.1f} | {100 * np.mean([r['loo_gap'] / r['pts'] for r in rs]):+.0f}% |")
L.append("\n## Chariots, elephants and war engines (per vehicle or engineer; not fitted)\n")
L.append("Toughness = Health × durability. Offense = 10 × (Melee + shooting × range/24) per vehicle, same scale as above.\n")
L.append("| Unit | Army | Type | Pts | Toughness | Offense | Pts per toughness | Army Morale per pt |\n|---|---|---|---|---|---|---|---|")
for f in sorted(veh, key=lambda f: (f["type"], f["army"])):
    tough, off, _ = vrow(f)
    per = "–" if f["engine"] else f"{f['pts'] / tough:.1f}"   # an engine's crew and engine don't compare with a vehicle
    L.append(f"| {f['name']} | {f['army']} | {f['type']} | {f['pts']}{' + ' + str(f['engine']) + ' engine' if f['engine'] else ''} | {tough:.1f} | {off:.1f} | {per} | {f['moralePer'] / f['pts']:.2f} |")
L.append("\n## Limits\n")
L.append("- It knows stats, not tactics: charges, flanks, Hold, terrain, Command cards and how a unit is used aren't in it.")
L.append("- Mixed Units and units whose main weapon is an option are priced on their default loadout only.")
L.append("- It reproduces the current pricing. Whether the pricing is right comes from playtests and the AI round robins (`table/AI-MODE.md`).")
open(os.path.join(HERE, "REPORT.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")

print(f"units {len(main)}  MAE {mae:.2f}  LOO MAE {loo_mae:.2f}  R2 {r2:.3f}")
for (k, *_), v in zip(FEATURES, w): print(f"  {k:12s} {v:+.2f}")
