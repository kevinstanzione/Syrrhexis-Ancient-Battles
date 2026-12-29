import sys,collections as C
from an import load
for k in sys.argv[1:]:
    r=C.defaultdict(list); caused=pts=ml=0
    for g in load(k):
        if "crash" in g or not g["res"]: print("BAD",g.get("crash","no result")[:200]); continue
        p="p1" if "eng" in g["a"] else "p2"; o="p2" if p=="p1" else "p1"; r[g["a"] if p=="p1" else g["b"]].append((g["res"]["winner"]==p,g["res"]["morale"][p],g["res"]["morale"][o],g["round"]))
        for u in g["units"]:
            if u["owner"]==p and u["pts"]: caused+=u.get("caused") or 0; pts+=u["pts"]; ml+=u.get("ml") or 0
    print("##",k,"Army Morale caused per 100 pts %.1f, lost %.1f"%(100*caused/pts,100*ml/pts))
    for x,l in r.items(): n=len(l); print(" ",x,"won",sum(a[0] for a in l),"of",n,"| own Morale left %.0f%% enemy %.0f%% | rounds %.1f"%(100*sum(a[1] for a in l)/n,100*sum(a[2] for a in l)/n,sum(a[3] for a in l)/n))
