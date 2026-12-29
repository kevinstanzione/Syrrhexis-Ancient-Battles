# python swapcmp.py KEY... : each weapon against the default, paired by opponent, side and seed
import sys,collections as C
from an import load
W={"egypt":["bow","javelins"],"hittite":["spear","javelins","bow"],"assyria":["bow","lance"],"persia":["bow","throwing spear"],"qin":["bow","crossbow"],"mauryan":["bow","spear","javelins"],"alexander":["bow","spear","javelins"]}
T={"egypt":"Snnyw","hittite":"Anše.Kur.Ra Ḫatti","assyria":"Narkabāti|Mugerri","persia":"Raθā","qin":"Ləngs|Ka Ləngs","mauryan":"Hastin|Rājahastin","alexander":"Eléphantes"}
R=C.defaultdict(dict); bad=0
for k in sys.argv[1:]:
    for g in load(k):
        if "crash" in g or not g.get("res") or g.get("stuck"): bad+=1; print("BAD",g["a"],g["b"],g["seed"],str(g.get("crash") or g.get("stuck"))[:200]); continue
        p="p1" if g["a"].startswith("w-") else "p2"; o="p2" if p=="p1" else "p1"; me,op=(g["a"],g["b"]) if p=="p1" else (g["b"],g["a"]); _,arm,q=me.split("-")
        U=[u for u in g["units"] if u["owner"]==p and any(u["name"].startswith(t) for t in T[arm].split("|"))]
        P=sum(u["pts"] for u in U); c=sum(u.get("caused") or 0 for u in U); m=sum(u.get("ml") or 0 for u in U)
        R[arm,int(q)][op,p,g["seed"]]=(g["res"]["winner"]==p,100*(g["res"]["morale"][p]-g["res"]["morale"][o]),c,m,100*(c-m)/P,P,sum(bool(u["melee"]) for u in U)/len(U),sum(bool(u["shot"]) for u in U)/len(U))
def ms(l): n=len(l); a=sum(l)/n; return a,(sum((x-a)**2 for x in l)/max(1,n-1)/n)**.5
print("bad",bad,"| army margin = own minus enemy Army Morale %, unit = Morale taken minus lost per 100 pts")
for (a,q),d in sorted(R.items()):
    v=list(d.values()); f=lambda i:ms([float(x[i]) for x in v])
    s=f"{a:10}{W[a][q]:15} n{len(v):3} won {100*f(0)[0]:3.0f}% margin {f(1)[0]:+6.1f} | pts {f(5)[0]:4.0f} took {f(2)[0]:5.0f} lost {f(3)[0]:5.0f} per100 {f(4)[0]:+6.1f} ±{f(4)[1]:.1f} melee {100*f(6)[0]:.0f}% shot {100*f(7)[0]:.0f}%"
    if q:
        K=[k for k in d if k in R[a,0]]; z=lambda i:ms([float(d[k][i])-float(R[a,0][k][i]) for k in K]); s+=f" || vs {W[a][0]}: margin {z(1)[0]:+.1f} ±{z(1)[1]:.1f}, per100 {z(4)[0]:+.1f} ±{z(4)[1]:.1f}"
    print(s)
