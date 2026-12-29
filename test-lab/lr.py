# where the LIGHT router looked, and what the unit did
import sys,collections as C
from an import load
k=sys.argv[1]; c=C.Counter()
for g in load(k):
  if "crash" in g: print(g)
  for u in g["units"]:
    if not u["pts"] or (g["dummy"] and u["owner"]=="p2"): continue
    L=[(a,x) for a in u["acts"] for x in (a.get("rej") or []) if x.get("t")=="LIGHT"]
    if not L: continue
    for a,x in L:
      cause="in range, blocked (want<0)" if x["want"]<=0.3 else "path blocked" if x["moves"]==0 else "had moves"
      c[(cause,"routes" if x["routes"] else "NO routes","took" if "round to a firing" in a["say"] else a["k"])]+=1
    print(g["seed"],u["name"],u["type"],"shot",u["shot"],"ml",u["ml"],u["status"],"|",*["r%d g%s want%s rng%s mv%d rt%d %s%s;"%(a["r"],a["g"],x["want"],x["range"],x["moves"],x["routes"],a["k"],"*" if "round to a firing" in a["say"] else "") for a,x in L])
for a,b in c.most_common(): print(b,a)
