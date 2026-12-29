import json,math,collections as C,re
info={r[0]:r for r in json.loads(open("out/azl0.info",encoding="utf-8").readline())[1]}
R=C.defaultdict(dict);bad=0
for i in range(3):
    for l in open(f"out/azl{i}.jsonl",encoding="utf-8"):
        g=json.loads(l)
        me="p1" if g["a"].startswith("z-aztec") else "p2"; o="p2" if me=="p1" else "p1"
        lid,foe=(g["a"],g["b"]) if me=="p1" else (g["b"],g["a"])
        if not g.get("res"): bad+=1; print("BAD",lid,foe,g.get("crash"),g.get("stuck")); continue
        side,v=lid[8],int(lid[10:]); R[v][(side,g["seed"],foe,me)]=(g["res"].get("winner")==me,100*(g["res"]["morale"][me]-g["res"]["morale"][o]),foe)
def st(x): m=sum(x)/len(x); return m,math.sqrt(sum((y-m)**2 for y in x)/(len(x)-1)/len(x))
print("bad",bad,{v:len(R[v]) for v in sorted(R)})
heavy={"greek-b","rome-a","persia-a","carthage-b"}
for v in sorted(R):
    r=R[v]; k=[x for x in r if x in R[0]]; w=100*sum(x[0] for x in r.values())/len(r)
    out=f"{v} {info[f'z-aztec-a-{v}'][1][:44]:44} pts {info[f'z-aztec-a-{v}'][2]}/{info[f'z-aztec-b-{v}'][2]} win {w:3.0f}% lead {st([x[1] for x in r.values()])[0]:+6.1f}"
    if v:
        d=st([r[x][1]-R[0][x][1] for x in k]); dw=st([100.0*(r[x][0]-R[0][x][0]) for x in k]); out+=f" | vs base {d[0]:+5.1f}±{d[1]:.1f} win {dw[0]:+4.0f}±{dw[1]:.0f}"
        for nm,t in(("heavy",True),("light",False)):
            q=st([r[x][1]-R[0][x][1] for x in k if (r[x][2] in heavy)==t]); out+=f" {nm} {q[0]:+5.1f}±{q[1]:.1f}"
        for s in "ab": q=st([r[x][1]-R[0][x][1] for x in k if x[0]==s]); out+=f" {s} {q[0]:+5.1f}"
    print(out)
allr=[x for v in R.values() for x in v.values()]
for f in sorted({x[2] for x in allr}): z=[x for x in allr if x[2]==f]; print(f,f"{100*sum(x[0] for x in z)/len(z):.0f}% {st([x[1] for x in z])[0]:+.1f} n{len(z)}")
