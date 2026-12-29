import json
src=open("buf.py",encoding="utf-8").read().split('S="ab"')[0].replace('g["a"][:2] in("b-","z-")','g["a"][:2] in("b-","z-","o-")')
exec(src); load("opn")
print({k:len(v) for k,v in R.items() if k[0]=="o"})
P=[("z-aztec-a-1","blades"),("z-aztec-a-3","clubs"),("b-aztec-a-clubs1","clubs+1"),("b-rom-0","rom spears"),("b-rom-1","rom maces"),("b-rom-2","rom maces+1")]
for k,n in P: cmp(n+" open vs closed",[("o-"+k,k)])
cmp("ALL",[("o-"+k,k) for k,_ in P]); cmp("aztec",[("o-"+k,k) for k,_ in P[:3]]); cmp("rome",[("o-"+k,k) for k,_ in P[3:]])
for a,b in((1,0),(2,0),(2,1)): print("open:",end=" "); cmp(f"{P[a][1]} vs {P[b][1]}",[("o-"+P[a][0],"o-"+P[b][0])]); print("open:",end=" "); cmp(f"{P[a+3][1]} vs {P[b+3][1]}",[("o-"+P[a+3][0],"o-"+P[b+3][0])])
D={}
for k in("arm5","arm10","full5"):
  for s,p,o in(("_A","p1","p2"),("_B","p2","p1")):
    for l in open(f"out/{k}{s}.jsonl",encoding="utf-8"):
        g=json.loads(l)
        if g.get("res"): D.setdefault((s,g["seed"]),{})[k]=(g["res"].get("winner")==p,100*(g["res"]["morale"][p]-g["res"]["morale"][o]))
        else: print("BAD",k,s,g["seed"],g.get("crash"),g.get("stuck"))
for b in("arm5","arm10"):
    z=[v for v in D.values() if b in v and "full5" in v]; print("full5 vs",b,len(z),"lead %+.1f±%.1f"%st([v["full5"][1]-v[b][1] for v in z]),"win %+.1f±%.1f"%st([100.*(v["full5"][0]-v[b][0]) for v in z]))
