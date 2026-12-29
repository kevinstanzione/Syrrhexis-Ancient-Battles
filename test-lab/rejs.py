from an import load
import collections as C,re,sys
W=C.Counter(); F=C.Counter(); O=[]; tot=0; B=C.Counter(); T=C.Counter(); nx=C.Counter(); Rn=C.Counter()
for k in sys.argv[1:]:
  for g in load(k):
    for u in g["units"]:
      if u["order"]!="closed" or u["type"] not in("Warrior","Cavalry","Light Warrior") or u["shot"]>1: continue
      A=u["acts"]
      for i,a in enumerate(A):
        if a["lk"] or a["g"] is None or a["g"]>1.7*u["mv"]: continue
        tot+=1; T[a["k"]]+=1
        if a["k"]=="charge": continue
        rj=[r for r in (a.get("rej") or []) if r.get("t")!="LIGHT" and r.get("why")!="block" and r.get("d",99)<=2*u["mv"]]
        if not rj: W["no reason / Charge was offered but scored lower" if any("Charges" in t for t in a["top"]) else "nothing logged"]+=1; continue
        r=rj[0]; W[r["why"]]+=1
        if r["why"]=="noline": F[re.sub(r"[\d.]+","#",re.sub(r"(move through|on top of) .*",r"\1 X",r.get("fail","")))[:80]]+=1
        if r["why"]=="odds": O.append((r["odds"],r["need"])); Rn[r.get("role")]+=1
print("closed-order fighters' turns within easy Charge reach:",tot,T); print(W.most_common()); print(F.most_common(25))
O.sort(); print("odds turned down",len(O),"quartiles",[O[int(len(O)*q)] for q in(.1,.25,.5,.75,.9)],Rn)
