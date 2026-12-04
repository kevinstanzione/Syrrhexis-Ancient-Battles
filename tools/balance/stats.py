"""Round robin stats without numpy: run summaries, win % by army across runs, best and worst units of the last run.

Usage: python tools/balance/stats.py RR4=tools/balance/bal4-1500-baseline.json RR5=tools/balance/bal5-1500.json ...
Each file is what tools/balance/collect.js returns. Set PYTHONIOENCODING=utf-8 on Windows.
"""
import json, sys
runs = [(n, json.load(open(p, encoding="utf-8"))) for n, p in (a.split("=") for a in sys.argv[1:])]
def summary(d):
    g = [x for x in d["games"] if x.get("winner")]
    n = len(g); p1 = sum(1 for x in g if x["winner"] == "p1")
    early = sum(1 for x in g if (x.get("round") or 6) < 6)
    units = sum(x["units"] for x in g); idle = sum(x["idle"] for x in g)
    ml = sum((1 - x["m1"]) + (1 - x["m2"]) for x in g) / (2 * n)
    causes = {}
    for x in g:
        for side in (x.get("cause") or {}).values():
            for k, v in side.items(): causes[k] = causes.get(k, 0) + v
    tot = sum(causes.values()) or 1
    return dict(games=n, p1=p1, early=early, refused=sum(x["refused"] for x in g), errors=sum(x["errors"] for x in g),
                idle=f"{100*idle/units:.0f}%", morale=f"{100*ml:.0f}%", causes={k: f"{100*v/tot:.0f}%" for k, v in sorted(causes.items(), key=lambda kv: -kv[1])})
def wins(d):
    w = {}
    for x in d["games"]:
        if not x.get("winner"): continue
        for a, p in ((x["a"], "p1"), (x["b"], "p2")):
            w.setdefault(a, [0, 0]); w[a][1] += 1; w[a][0] += x["winner"] == p
    return {a: round(100 * v[0] / v[1]) for a, v in w.items()}
print("## Run summaries")
for n, d in runs: print(n, json.dumps(summary(d), ensure_ascii=False))
print("\n## Win % by army")
W = [(n, wins(d)) for n, d in runs]
armies = sorted(W[-1][1], key=lambda a: -W[-1][1][a])
print("| Army | " + " | ".join(n for n, _ in W) + " |"); print("|---|" + "---|" * len(W))
for a in armies: print(f"| {a} | " + " | ".join(f"{w.get(a,'–')}%" for _, w in W) + " |")
n, d = runs[-1]
us = [u for u in d["units"] if u["n"] >= 6]
for u in us:
    u["per100"] = u["swing"] / max(1, u["n"])
    u["rem"] = 100 * u["removed"] / u["n"]; u["nf"] = 100 * (u["idle"] + u["never"]) / u["n"]
print(f"\n## {n}: units (6+ games), net Morale swing per game (points of % caused minus lost)")
us.sort(key=lambda u: -u["per100"])
print("| Unit | Army | Games | Swing/game | Removed | Idle or never on |"); print("|---|---|---|---|---|---|")
for u in us[:15] + [None] + us[-15:]:
    if u is None: print("| … | | | | | |"); continue
    m = ",".join(f"{k} {v}" for k, v in u["modes"].items() if k != "deploy")
    print(f"| {u['name']}{' ('+m+')' if m else ''} | {u['army']} | {u['n']} | {u['per100']:+.1f} | {u['rem']:.0f}% | {u['nf']:.0f}% |")
