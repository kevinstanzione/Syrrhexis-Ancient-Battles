# After an activation close to the enemy with no Charge on offer (rej holds a 'noline'), does the fighter Charge next round? (Closed Order, never shot)
import sys,math
from an import load
def conv(k,post):
    per=[]; N=H=hold=0
    for g in load(k):
        if "units" not in g: continue
        n=h=0
        for u in g["units"]:
            if not u["pts"] or u["shot"] or u["order"]!="closed" or (g["dummy"] and u["owner"]=="p2"): continue
            A={a["r"]:a for a in u["acts"]}
            for r,a in A.items():
                if a["lk"] or r>=g["round"] or a["k"]=="charge" or (post and not (u["melee"] and u["melee"]<r)): continue
                if any("Charges" in t for t in a["top"]) or not any(x.get("why")=="noline" and x["d"]<=10 for x in a["rej"] or []): continue
                b=A.get(r+1); n+=1; hold+=a["k"]=="hold"; h+=bool(b and (b["lk"] or b["k"]=="charge" and b.get("hit")) or u["gaps"].get(str(r+1))==0)
        N+=n;H+=h
    p=H/max(1,N); return f"{H}/{N} = {100*p:.0f}% ±{100*math.sqrt(p*(1-p)/max(1,N)):.0f}, Held {100*hold/max(1,N):.0f}%"
for k in sys.argv[1:]: print(k,"| all:",conv(k,0),"| after a melee:",conv(k,1))
