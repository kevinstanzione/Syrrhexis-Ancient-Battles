import sys,collections as C
from an import load
from light import lt
for k in sys.argv[1:]:
  for g in load(k):
    for u in g["units"]:
      if u["pts"] and lt(u) and (u["owner"]=="p1" or not g["dummy"]) and not u["melee"] and not u["shot"]:
        print(k,g["seed"],g["dummy"],g["a"],g["b"],u["owner"],u["name"],u["type"],u["order"],"mv",u["mv"],u.get("dep"),u["status"])
        for a in u["acts"]: print("    r%d %s g%s lk%d %s || %s"%(a["r"],a["k"],a["g"],a["lk"],a["say"][-60:],[t[:130] for t in a["top"][:2]]))
