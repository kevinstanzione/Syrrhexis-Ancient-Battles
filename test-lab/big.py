import sys,math
from an import load
def row(g):
    us=[u for u in g["units"] if u["pts"] and (u["owner"]=="p1" or not g["dummy"])]; F=[u for u in us if not u["shot"]]; ch=[a for u in us for a in u["acts"] if a["k"]=="charge"]; A=[a for u in us for a in u["acts"] if not a["lk"]]
    m=g["res"]["morale"]; W=g["res"]["winner"]
    return dict(melee=100*sum(1 for u in us if u["melee"])/len(us),fighters=100*sum(1 for u in F if u["melee"])/max(1,len(F)),neither=100*sum(1 for u in us if not u["melee"] and not u["shot"])/len(us),hold=100*sum(1 for a in A if a["k"]=="hold")/len(A),charges=len(ch),missed=sum(1 for a in ch if not a["hit"]),removed=sum(1 for u in us if u["status"]=="removed"),lost=100*(2-m["p1"]-m["p2"])/2,early=100*(g["round"]<6),p1win=100*(W=="p1"))
ks=sys.argv[1:]; D={k:{(g["seed"],g["dummy"]):row(g) for g in load(k) if "units" in g and g["res"]} for k in ks}; com=sorted(set.intersection(*[set(d) for d in D.values()])); print("paired games",len(com))
for f in D[ks[0]][com[0]]:
    b=[D[ks[0]][c][f] for c in com]; o=[f"{f:9} {ks[0]} {sum(b)/len(b):6.1f}"]
    for k in ks[1:]:
        x=[D[k][c][f] for c in com]; d=[p-q for p,q in zip(x,b)]; mu=sum(d)/len(d); se=math.sqrt(sum((z-mu)**2 for z in d)/(len(d)-1)/len(d)); o.append(f"| {k} {sum(x)/len(x):6.1f} ({mu:+.1f} ±{se:.1f})")
    print(" ".join(o))
