"""Round robin report: per army, per unit type and per unit, joined with the points model.

Usage: python3 tools/balance/report.py collected.json [more.json ...] > report.md
collected.json is what tools/balance/collect.js returns in the browser (paste it into a file).
Needs tools/points-model/features.json and model.json (run the points model first).
"""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PM = os.path.join(HERE, "..", "points-model")
feat = {(f["army"], f["name"]): f for f in json.load(open(os.path.join(PM, "features.json")))}
model = {r["key"]: r["value"] for r in json.load(open(os.path.join(PM, "model.json")))["features"]}

games, units = [], {}
for path in sys.argv[1:]:
    d = json.load(open(path))
    games += d["games"]
    for u in d["units"]:
        k = (u["army"], u["name"])
        if k in units:   # several files: add up
            for f, v in u.items():
                if isinstance(v, (int, float)): units[k][f] += v
        else: units[k] = dict(u)
ok = [g for g in games if not g.get("crash") and g.get("winner")]   # a game with no winner (it never finished) counts for neither side
out = []
P = out.append
pct = lambda a, b: f"{100 * a / b:.0f}%" if b else "–"

# ---- Run summary ----
P(f"# Round robin report\n\nFiles: {', '.join(os.path.basename(p) for p in sys.argv[1:])}\n")
P(f"- Games: {len(ok)} (crashes or unfinished {len(games) - len(ok)}, games with refused moves {sum(1 for g in ok if g.get('refused'))}, with table errors {sum(1 for g in ok if g.get('errors'))})")
rounds = [g["round"] for g in ok if g.get("round")]
early = [g for g in ok if "Routed" in (g.get("why") or "")]   # every game has a why; only a Rout ends it early
if rounds: P(f"- Average last round {np.mean(rounds):.1f}; ended by a Complete Rout: {len(early)} ({pct(len(early), len(ok))})")
P(f"- Units that never shot or fought (deployed): {pct(sum(g['idle'] for g in ok), sum(g['units'] for g in ok))}")
P(f"- Seats: Player 1 won {sum(1 for g in ok if g['winner'] == 'p1')}, Player 2 {sum(1 for g in ok if g['winner'] == 'p2')}")
withc = [g for g in ok if g.get("cause")]
if withc:
    tot = {}
    for g in withc:
        for p in ("p1", "p2"):
            for k, v in g["cause"][p].items(): tot[k] = tot.get(k, 0) + v
    s = sum(tot.values())
    P("- Army Morale lost, by cause: " + ", ".join(f"{k} {pct(v, s)}" for k, v in sorted(tot.items(), key=lambda kv: -kv[1])))
margins = [abs(g["m1"] - g["m2"]) for g in ok if g.get("m1") is not None]
if margins: P(f"- Decided by less than 5% Morale: {sum(1 for m in margins if m < 0.05)} games")

# ---- Armies ----
P("\n## Armies\n\n| Army | W-L | Win % | Avg Morale left | Avg enemy Morale left |\n|---|---|---|---|---|")
arm = {}
for g in ok:
    for a, me, them, seat in ((g["a"], g["m1"], g["m2"], "p1"), (g["b"], g["m2"], g["m1"], "p2")):
        x = arm.setdefault(a, {"w": 0, "l": 0, "me": [], "them": []})
        x["w" if g["winner"] == seat else "l"] += 1
        if me is not None: x["me"].append(me); x["them"].append(them)
for a, x in sorted(arm.items(), key=lambda kv: -kv[1]["w"] / max(1, kv[1]["w"] + kv[1]["l"])):
    P(f"| {a} | {x['w']}-{x['l']} | {pct(x['w'], x['w'] + x['l'])} | {100 * np.mean(x['me']):.0f}% | {100 * np.mean(x['them']):.0f}% |")

# ---- Unit types ----
U = [u for u in units.values() if u["n"] and u["pts"]]
P("\n## Unit types\n\nSwing: the unit's share of the final Morale % margin (enemy Morale it caused as a % of the enemy's start, less its own loss as a % of its own start), per 100 points.\n")
P("| Type | Units | Caused per 100 pts | Swing per 100 pts | Idle | Avg first round in action |\n|---|---|---|---|---|---|")
types = {}
for u in U:
    t = types.setdefault(u["type"], {"n": 0, "pts": 0, "caused": 0, "swing": 0, "idle": 0, "fs": 0, "fn": 0})
    for k in ("n", "pts", "caused", "swing", "idle"): t[k] += u[k]
    t["fs"] += u.get("firstSum", 0); t["fn"] += u.get("firstN", 0)
for t, v in sorted(types.items(), key=lambda kv: -kv[1]["swing"] / kv[1]["pts"]):
    P(f"| {t} | {v['n']} | {100 * v['caused'] / v['pts']:.1f} | {100 * v['swing'] / v['pts']:+.2f} | {pct(v['idle'], v['n'])} | {v['fs'] / v['fn']:.1f} |" if v["fn"] else
      f"| {t} | {v['n']} | {100 * v['caused'] / v['pts']:.1f} | {100 * v['swing'] / v['pts']:+.2f} | {pct(v['idle'], v['n'])} | – |")

# ---- Time to act: Kevin's point that slow units get fewer rounds (needs runner v3: `first`) ----
fm = [(feat[(u["army"], u["name"])]["move"], u["firstSum"] / u["firstN"], u["firstN"]) for u in U if u.get("firstN") and (u["army"], u["name"]) in feat]
if fm:
    P("\n## Move against first round in action\n\n| Move | Units | Avg first round |\n|---|---|---|")
    for lo, hi in ((0, 5), (6, 6), (7, 8), (9, 11), (12, 99)):
        b = [(f, n) for m, f, n in fm if lo <= m <= hi]
        if b: P(f"| {lo}–{hi if hi < 99 else '+'} | {len(b)} | {sum(f * n for f, n in b) / sum(n for _, n in b):.1f} |")

# ---- Units ----
import csv
gaps = {(r["army"], r["name"]): r["loo_gap"] for r in csv.DictReader(open(os.path.join(PM, "units.csv"), encoding="utf-8"))}
P("\n## Units\n\nModel gap: actual points − points model, fitted without that unit (positive: priced above its stats; blank for vehicles). "
  "Feign: Army Morale its Feign Charges and Retreats drained (runner v3 only).\n")
P("| Unit | Army | Type | Games | Pts | Model gap | Swing per 100 pts | Caused per 100 pts | Morale lost / own value | Removed | Idle | Feign |\n|---|---|---|---|---|---|---|---|---|---|---|---|")
for u in sorted(U, key=lambda u: -u["swing"] / u["pts"]):
    g = gaps.get((u["army"], u["name"]), "")
    P(f"| {u['name']} | {u['army']} | {u['type']} | {u['n']} | {u['pts'] / u['n']:.0f} | {g} | {100 * u['swing'] / u['pts']:+.2f} | "
      f"{100 * u['caused'] / u['pts']:.1f} | {u['mlost'] / max(1, u['contrib']):.2f} | {pct(u['removed'], u['n'])} | {pct(u['idle'], u['n'])} | {u.get('feign', 0):.0f} |")

# ---- Which stats beat their price? ----
# Regress each unit's swing per 100 pts on the points model's stat terms (weighted by games played).
# A positive term: units with more of that stat do better than their points, so the game may be
# undercharging for it, as this AI plays. Noisy, and only as good as the AI's play.
rows = [(u, feat[(u["army"], u["name"])]) for u in U if (u["army"], u["name"]) in feat]
CAV = {"Cavalry", "Light Cavalry", "Skirmishing Cavalry"}; LIGHT = {"Light Warrior", "Skirmishing Warrior", "Light Cavalry", "Skirmishing Cavalry"}
terms = [("Training (per point)", lambda f: f["training"] - 5), ("Move (per inch)", lambda f: f["move"] - 6),
         ("Durability (per step)", lambda f: f["durability"] - 1), ("Melee (per 0.1 Damage)", lambda f: 10 * f["meleeEV"]),
         ("Shooting (per 0.1 Damage x range/24)", lambda f: 10 * f["shootEV"] * f["range"] / 24),
         ("Cavalry", lambda f: f["type"] in CAV), ("Light or Skirmishing", lambda f: f["type"] in LIGHT),
         ("Chariot", lambda f: f["type"] == "Chariot"), ("Elephant", lambda f: f["type"] == "Elephant"),
         ("War engine", lambda f: f["type"].endswith("Warmachine"))]
X = np.array([[1.0] + [float(fn(f)) for _, fn in terms] for u, f in rows])
y = np.array([100 * u["swing"] / u["pts"] for u, f in rows]); w = np.array([u["n"] for u, f in rows], float)
W = np.diag(w); lam = np.eye(X.shape[1]) * 2.0; lam[0, 0] = 0
beta = np.linalg.solve(X.T @ W @ X + lam, X.T @ W @ y)
res = y - X @ beta; sigma2 = (w * res ** 2).sum() / max(1, w.sum() - X.shape[1])
se = np.sqrt(np.diag(np.linalg.inv(X.T @ W @ X + lam)) * sigma2)
P("\n## Which stats beat their price\n\nEach unit's swing per 100 points, regressed on its stats. Positive: units with more of it do better than their points suggest. "
  "\"Clear\" means more than twice its uncertainty. Read with the AI's limits in mind.\n")
P("| Term | Swing per 100 pts | ± | |\n|---|---|---|---|")
for (lab, _), b, e in zip(terms, beta[1:], se[1:]):
    P(f"| {lab} | {b:+.2f} | {e:.2f} | {'clear' if abs(b) > 2 * e else ''} |")
print("\n".join(out))
