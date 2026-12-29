import json,math,collections as C
R=C.defaultdict(dict)
def load(f):
    for l in open(f"out/{f}.jsonl",encoding="utf-8"):
        g=json.loads(l)
        me="p1" if g["a"][:2] in("b-","z-") else "p2"; o="p2" if me=="p1" else "p1"
        lid,foe=(g["a"],g["b"]) if me=="p1" else (g["b"],g["a"])
        if not g.get("res"): print("BAD",f,lid,foe,g["seed"],g.get("crash"),g.get("stuck")); continue
        R[lid][(g["seed"],foe,me)]=(g["res"].get("winner")==me,100*(g["res"]["morale"][me]-g["res"]["morale"][o]),foe)
for i in range(3): load(f"azl{i}"); load(f"buf{i}")
def st(x): m=sum(x)/len(x); return m,math.sqrt(sum((y-m)**2 for y in x)/(len(x)-1)/len(x))
print({k:len(v) for k,v in R.items() if k[0]=="b"})
H={"greek-b","rome-a","persia-a","carthage-b"}
def cmp(n,pairs):
    d=[];w=[];h=[];l=[];wa=[];wb=[]
    for a,b in pairs:
        for k in R[a]:
            if k in R[b]:
                x,y=R[a][k],R[b][k]; d.append(x[1]-y[1]); w.append(100.*(x[0]-y[0])); wa.append(x[0]); wb.append(y[0]); (h if x[2] in H else l).append(x[1]-y[1])
    if len(d)<3: print(n,"no pairs",len(d)); return
    f=lambda q:"%+.1f±%.1f"%st(q) if len(q)>2 else "-"
    print(f"{n:34} n{len(d)} win {100*sum(wa)/len(wa):.0f}% vs {100*sum(wb)/len(wb):.0f}% ({f(w)}) lead {f(d)} | heavy {f(h)} light {f(l)}")
S="ab"
cmp("clubs+1 vs clubs",[(f"b-aztec-{s}-clubs1",f"z-aztec-{s}-3") for s in S])
cmp("clubs+1 vs blades",[(f"b-aztec-{s}-clubs1",f"z-aztec-{s}-1") for s in S])
cmp("clubs+1 vs sample",[(f"b-aztec-{s}-clubs1",f"z-aztec-{s}-0") for s in S])
cmp("job+1 vs job",[(f"b-aztec-{s}-job1",f"z-aztec-{s}-7") for s in S])
cmp("job+1 vs sample",[(f"b-aztec-{s}-job1",f"z-aztec-{s}-0") for s in S])
for n in("hit","rom"):
    for a,b in((1,0),(2,0),(3,0),(2,1),(3,1)): cmp(f"{n} {a} vs {b}",[(f"b-{n}-{a}",f"b-{n}-{b}")])
