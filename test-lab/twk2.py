import json,math,collections as C
R=C.defaultdict(dict)
for l in open("out/twk2.jsonl",encoding="utf-8"):
    g=json.loads(l); me="p1" if g["a"].startswith("t-") else "p2"; o="p2" if me=="p1" else "p1"
    lid,foe=(g["a"],g["b"]) if me=="p1" else (g["b"],g["a"])
    if not g.get("res"): print("BAD",lid,foe,g["seed"],g.get("crash"),str(g.get("refs"))[:300]); continue
    R[lid][(g["seed"],foe,me)]=(100.*(g["res"].get("winner")==me),100*(g["res"]["morale"][me]-g["res"]["morale"][o]))
def st(x): m=sum(x)/len(x); return "%+.1f±%.1f"%(m,math.sqrt(sum((y-m)**2 for y in x)/(len(x)-1)/len(x)))
for lid in sorted(R):
    x=R[lid]; b=R[lid.rsplit("-",1)[0]+"-0"]; k=[q for q in x if q in b]
    print(lid,len(x),"win %.0f%%"%(sum(v[0] for v in x.values())/len(x)),"" if lid.endswith("-0") else "lead vs base "+st([x[q][1]-b[q][1] for q in k])+" win "+st([x[q][0]-b[q][0] for q in k]))
