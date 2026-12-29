from an import load
import collections as C,re,math
U=C.defaultdict(list); Ty=C.defaultdict(list); D=C.defaultdict(list)
for q in range(4):
    for g in load(f"bal{q}"):
        if "crash" in g or not g.get("res"): continue
        for u in g["units"]:
            if not u["pts"]: continue
            l=g["a"] if u["owner"]=="p1" else g["b"]; n=re.sub(r"\s*\d+[a-z]?$","",u["name"]); v=(100*(u.get("caused") or 0)/u["pts"],100*(u.get("ml") or 0)/u["pts"],u["status"]=="removed",bool(u["melee"]),bool(u["shot"]),u["pts"])
            U[(l[:-2],n)].append(v+(l,)); Ty[u["type"]+(" shooter" if u["shot"] else "")].append(v); D[(u.get("mode") or u.get("dep"),"shot" if u["shot"] else "no shot")].append(v)
def row(k,l): n=len(l); a=[sum(x[i] for x in l)/n for i in range(5)]; d=[x[0]-x[1] for x in l]; m=sum(d)/n; se=(sum((y-m)**2 for y in d)/max(1,n-1)/n)**.5; return (m,f"{str(k):52} n{n:4} net {m:+6.1f} ±{se:4.1f} took {a[0]:5.1f} lost {a[1]:5.1f} removed {100*a[2]:3.0f}% melee {100*a[3]:3.0f}% shot {100*a[4]:3.0f}%")
for t,X in(("TYPES",Ty),("DEPLOY",D)):
    print("##",t); [print(r) for _,r in sorted((row(k,l) for k,l in X.items() if len(l)>9),reverse=True)]
R=sorted((row(k,l) for k,l in U.items() if len(l)>=20),reverse=True); print("## UNITS top"); [print(r) for _,r in R[:18]]; print("## bottom"); [print(r) for _,r in R[-18:]]
