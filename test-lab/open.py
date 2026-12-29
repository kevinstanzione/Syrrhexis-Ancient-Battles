# Open Order (not war engines), paired by seed: python open.py KEY1 KEY2
import sys,re,collections as C
from an import load
ks=sys.argv[1:]; L={k:{g["seed"]:g for g in load(k) if "units" in g} for k in ks}; com=set.intersection(*[set(x) for x in L.values()])
def sh(o):
    m=re.search(r'shot=(-?[\d.]+)',o); return m and float(m.group(1))>0
for k in ks:
    gs=[L[k][s] for s in sorted(com)]
    us=[u for g in gs for u in g["units"] if u["pts"] and u["order"]=="open" and u["type"].split()[-1] in("Warrior","Cavalry") and (u["owner"]=="p1" or not g["dummy"])]
    A=[a for u in us for a in u["acts"] if not a["lk"]]
    idle=[a for a in A if a["k"]=="hold" and not any(sh(o) for o in a["top"] if "Holds" in o)]
    print(k,"games",len(gs),"units",len(us),"acts",len(A),"idle holds",len(idle),"shots",sum(u["shot"] for u in us),"shots/act %.2f"%(sum(u["shot"] for u in us)/len(A)),"never acted",sum(1 for u in us if not u["shot"] and not u["melee"]),"charges",sum(a["k"]=="charge" for a in A),"melee",sum(1 for u in us if u["melee"]),"lost",sum(1 for u in us if u["status"]!="table"),"ML",sum(u["ml"] for u in us),"of",sum(u["pts"] for u in us),"winners",dict(C.Counter((g["res"] or {}).get("winner") for g in gs)))
