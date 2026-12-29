# python second_cmp.py K1 K2..: fighting again after a melee, per game, paired differences with standard errors
import sys,math
from an import load
def frs(u,g):
    A={a["r"]:a for a in u["acts"]}; gp=u["gaps"]; fr={u["melee"]} if u["melee"] else set()
    for r in range(1,g["round"]+1):
        a=A.get(r); nx=gp.get(str(r+1)) if r<g["round"] else gp.get("end")
        if gp.get(str(r))==0 or nx==0 or (a and (a["lk"] or (a["k"]=="charge" and a.get("hit")))): fr.add(r)
    return A,fr
def row(g):
    n=ag=n4=ag4=free=idle=mr=ch=nx1=0; F=0
    for u in g["units"]:
        if not u["pts"] or u["shot"] or (g["dummy"] and u["owner"]=="p2"): continue
        F+=1; A,fr=frs(u,g); mr+=len(fr)
        if not fr: continue
        m=min(fr); ex=next((r for r in range(m,g["round"]) if r in fr and r+1 in A and not A[r+1]["lk"]),None)
        if ex is None: continue
        a=any(x>ex for x in fr); n+=1; ag+=a; nx1+=(ex+1 in fr)
        if ex<=4: n4+=1; ag4+=a
        for r in range(ex+1,g["round"]+1):
            if r in A and not A[r]["lk"]:
                free+=1; idle+=r not in fr
    M=g["res"]["morale"]
    return dict(left=n,again=ag,never=n-ag,nextrd=nx1,left4=n4,never4=n4-ag4,free=free,idle=idle,mrounds=mr,mr_unit=mr/max(1,F),lost=100*(2-M["p1"]-M["p2"])/2)
ks=sys.argv[1:]; D={k:{(g["seed"],g["dummy"]):row(g) for g in load(k) if "units" in g and g["res"]} for k in ks}; com=sorted(set.intersection(*[set(d) for d in D.values()])); print("paired games",len(com))
for f in D[ks[0]][com[0]]:
    b=[D[ks[0]][c][f] for c in com]; o=[f"{f:8} {ks[0]} {sum(b)/len(b):6.2f}"]
    for k in ks[1:]:
        x=[D[k][c][f] for c in com]; d=[p-q for p,q in zip(x,b)]; mu=sum(d)/len(d); se=math.sqrt(sum((z-mu)**2 for z in d)/(len(d)-1)/len(d)); o.append(f"| {k} {sum(x)/len(x):6.2f} ({mu:+.2f} ±{se:.2f})")
    print(" ".join(o))
for k in ks:
    r=[D[k][c] for c in com]; s=lambda f:sum(x[f] for x in r); print(k,f"never again {s('never')}/{s('left')} = {100*s('never')/max(1,s('left')):.0f}% | left by R4: {s('never4')}/{s('left4')} = {100*s('never4')/max(1,s('left4')):.0f}% | fought the very next round {100*s('nextrd')/max(1,s('left')):.0f}% | idle free rounds {s('idle')}/{s('free')} = {100*s('idle')/max(1,s('free')):.0f}%")
