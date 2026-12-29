from an import load
import collections as C,sys
N=("Hetaîroi","Basilikḕ","Pródromoi","Thessaloì","Hippeîs","Asabārā","Ša Pētḫalli","Pršm")
A,B=load("m4A"),load("m4B"); arc=C.defaultdict(lambda:[0,0,0]); shown=0; K=C.Counter()
for L,p in((A,"p1"),(B,"p2")):
  for g in L:
    for u in g["units"]:
      if u["owner"]!=p or not u["name"].startswith(N): continue
      K["n"]+=1; K["gone"]+=u["status"]!="table"; ch=[a for a in u["acts"] if a["k"]=="charge"]; K["charged"]+=bool(ch); K["st "+u["status"]]+=1
      if ch: K["first charge r%d"%ch[0]["r"]]+=1
      for a in ch:
        t=a.get("tg") or {}; s="flank" if " in the " in a["say"] else "front"; d=arc[s,t.get("ty")]; d[0]+=1; d[1]+=bool(a.get("hit")); 
      if shown<14 and u["name"].startswith(("Hetaî","Hippeî","Thess")):
        shown+=1; print("\n",g["a"],g["b"],u["name"],u["pts"],u["status"],"ml",u.get("ml"),"caused",u.get("caused"),"melee",u["melee"],"mode",u.get("mode"))
        for a in u["acts"]: print("   r%d gap %s lk%s %s%s"%(a["r"],a["g"],a["lk"],a["say"][:95]," HIT" if a.get("hit") else "" if a["k"]!="charge" else " FAILED"))
print(K); [print(k,v[:2]) for k,v in sorted(arc.items(),key=lambda x:-x[1][0])]
