import sys,collections as C
from an import load
from math import sqrt
def run(ks):
  W=C.defaultdict(list); M=C.defaultdict(list); U=C.defaultdict(lambda:[0,0,0,0,0,0]); T=C.defaultdict(lambda:[0,0,0,0]); p1=0;n=0;st=0;ref=0;idle=[0,0]
  for k in ks:
    for g in load(k):
      if g.get("stuck") or not g.get("res"): st+=1; continue
      n+=1; ref+=g["ref"]; p1+=g["res"]["winner"]=="p1"
      for p,o,l in(("p1","p2",g["a"]),("p2","p1",g["b"])):
        W[l].append(g["res"]["winner"]==p); M[l].append(100*(g["res"]["morale"][p]-g["res"]["morale"][o]))
      for u in g["units"]:
        l=g["a"] if u["owner"]=="p1" else g["b"]; a=l.rsplit("-",1)[0]; b=u["name"].rstrip(" 0123456789"); i=u["melee"] is None and not u["shot"]
        for D,key in((U,(a,b)),(T,u["type"]+(" "+u["mode"] if u.get("mode") in("scout","ambush") else ""))):
          d=D[key]; d[0]+=1; d[1]+=u["pts"]; d[2]+=u.get("caused") or 0; d[3]+=u.get("ml") or 0
          if D is U: d[4]+=i; d[5]+=u["status"]!="table"
        idle[0]+=i; idle[1]+=1
  return dict(W=W,M=M,U=U,T=T,n=n,p1=p1,st=st,ref=ref,idle=idle[0]/idle[1])
if __name__=="__main__":
  R=run(sys.argv[1].split(",")); O=run(sys.argv[2].split(",")) if len(sys.argv)>2 else None
  print("games",R["n"],"p1 won",R["p1"],"stuck",R["st"],"refused",R["ref"],"idle %.0f%%"%(100*R["idle"]),"| before idle %.0f%%"%(100*O["idle"]) if O else "")
  arm=sorted({k.rsplit("-",1)[0] for k in R["W"]},key=lambda a:-sum(sum(R["W"][a+s])for s in("-a","-b") if a+s in R["W"]))
  f=lambda X,l:"%3.0f%%"%(100*sum(X["W"][l])/len(X["W"][l])) if l in X["W"] else " -- "
  for a in arm:
    w=sum((R["W"][a+s] for s in("-a","-b") if a+s in R["W"]),[]); m=sum((R["M"][a+s] for s in("-a","-b") if a+s in R["M"]),[])
    o=sum((O["W"][a+s] for s in("-a","-b") if O and a+s in O["W"]),[]) if O else []
    print(f"{a:11} {100*sum(w)/len(w):3.0f}% ±{100*sqrt(.25/len(w)):.0f} margin {sum(m)/len(m):+5.1f} | a {f(R,a+'-a')} b {f(R,a+'-b')}"+(f" | before {100*sum(o)/len(o):3.0f}%" if o else ""))
  u=sorted((100*(d[2]-d[3])/d[1],d[0],k,d) for k,d in R["U"].items() if d[0]>=20)
  pr=lambda l:[print(f"  {x:+6.1f} n{n:3} {k[0]:10} {k[1]:26} caused {100*d[2]/d[1]:.0f} lost {100*d[3]/d[1]:.0f} idle {100*d[4]/n:.0f}% gone {100*d[5]/n:.0f}%") for x,n,k,d in l]
  print("worst"); pr(u[:22]); print("best"); pr(u[::-1][:22])
  for k,d in sorted(R["T"].items(),key=lambda x:x[1][3]/x[1][1]-x[1][2]/x[1][1]):
    if d[0]>19: print(f"  type {k:28} n{d[0]:5} net/100 {100*(d[2]-d[3])/d[1]:+.1f}")
