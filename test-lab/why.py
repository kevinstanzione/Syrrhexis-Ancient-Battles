import re,sys,collections as C
from an import load
def fnum(o):
    m=re.search(r'(?:moves|Runs) ([\d.]+)″',o); return float(m.group(1)) if m else 0
def P(o): return dict((k,float(v)) for k,v in re.findall(r'(\w+)=(-?[\d.]+)',o.split("|")[1])) if "|" in o else {}
def why(k):
    gs=[g for g in load(k) if g.get("dummy")]
    us=[u for g in gs for u in g["units"] if u["owner"]=="p1" and u["pts"]]
    A=[(u,a) for u in us for a in u["acts"] if not a["lk"]]; n=len(A)
    print(f"## {k}: games {len(gs)} units {len(us)} melee {100*sum(1 for u in us if u['melee'])/len(us):.0f}% melee-or-shot {100*sum(1 for u in us if u['melee'] or u['shot'])/len(us):.0f}% | acts",{x:f"{100*c/n:.0f}%" for x,c in C.Counter(a["k"] for _,a in A).items()})
    H=[(u,a) for u,a in A if a["k"]=="hold" and not u["shot"]]; c=C.Counter(); d=C.defaultdict(list)
    for u,a in H:
        fw=[o for o in a["top"] if "Holds" not in o and "back, away" not in o and "Charges" not in o]; best=max([fnum(o) for o in fw] or [0]); ch=[o for o in a["top"] if "Charges" in o]
        near=a["g"] is not None and a["g"]<=2*(u["mv"] or 5)
        t=("in Charge reach, no Charge offered" if near and not ch else "in Charge reach, Charge outscored" if near else "far")+(", no forward move" if not fw else ", only moves under 2\"" if best<2 else ", could move 2\"+")
        c[t]+=1
        hp=[P(o) for o in a["top"] if "Holds" in o]; op=[P(o) for o in fw]
        if hp and op and hp[0] and op[0]: d[t].append({x:hp[0][x]-op[0][x] for x in hp[0]})
    print(f"  Holds by units that never shot: {len(H)}")
    for t,x in c.most_common():
        l=d[t]; print(f"   {x:3} {t}", {q:round(sum(z[q] for z in l)/len(l),2) for q in l[0] if abs(sum(z[q] for z in l)/len(l))>0.04} if l else "")
if __name__=="__main__": [why(k) for k in sys.argv[1:]]
