import sys,math
from an import load
a,b=[load(k) for k in sys.argv[1:3]]  # a: new is p1, b: new is p2
n=w=0; diff=[]
bad=[g.get("crash") for g in a+b if "crash" in g]; print("crashes",len(bad),bad[:1],"stuck",sum(1 for g in a+b if g.get("stuck")),"refused",sum(g.get("ref",0) for g in a+b))
for L,p,o in ((a,"p1","p2"),(b,"p2","p1")):
    r=[g for g in L if g.get("res")]; k=sum(1 for g in r if g["res"]["winner"]==p); print("new AI as",p,k,"of",len(r)); n+=len(r); w+=k; diff+=[100*(g["res"]["morale"][p]-g["res"]["morale"][o]) for g in r]
m=sum(diff)/len(diff); se=math.sqrt(sum((x-m)**2 for x in diff)/(len(diff)-1)/len(diff)); p=w/n
print(f"NEW wins {w} of {n} = {100*p:.0f}% (±{100*math.sqrt(p*(1-p)/n):.0f}) | Army Morale lead {m:+.1f} points (±{se:.1f})")
