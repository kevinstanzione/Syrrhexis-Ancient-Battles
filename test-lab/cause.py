# idle Holds of Open Order units by cause; ranges taken from the LIGHT notes of the light runs
import re,sys,collections as C
from an import load
rng={}
for k in ("light_h","light_n","light_big","light3_h","light3_n","light3_big"):
  for g in load(k):
    for u in g["units"]:
      for a in u["acts"]:
        for x in a.get("rej") or []:
          if x.get("t")=="LIGHT": rng[(g["a"] if u["owner"]=="p1" else g["b"],u["name"])]=x["range"]
def sh(o):
    m=re.search(r'shot=(-?[\d.]+)',o); return m and float(m.group(1))>0
for k in sys.argv[1:]:
  c=C.Counter()
  for g in load(k):
    for u in g["units"]:
      if not(u["pts"] and u["order"]=="open" and u["type"].split()[-1] in("Warrior","Cavalry") and (u["owner"]=="p1" or not g["dummy"])): continue
      for a in u["acts"]:
        if a["lk"] or a["k"]!="hold" or any(sh(o) for o in a["top"] if "Holds" in o): continue
        r=rng.get((g["a"] if u["owner"]=="p1" else g["b"],u["name"]))
        fw=[o for o in a["top"] if ("moves" in o or "Runs" in o) and "away" not in o]
        c["had moves, Hold scored higher" if fw else "range unknown" if r is None else "in range, no line of fire, no move tried" if a["g"]<=r else "out of range, every straight line blocked"]+=1
  print(k,sum(c.values()),dict(c))
