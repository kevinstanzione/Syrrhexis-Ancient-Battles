import json,sys,collections as C
def load(k): return [json.loads(l) for l in open(f"out/{k}.jsonl",encoding="utf-8") if l.strip()]
def show(tag,gs,own):
    gs=[g for g in gs if "units" in g]
    us=[(g,u) for g in gs for u in g["units"] if u["owner"] in own and u["pts"] and not (u.get("role")=="x")]
    def cat(u):
        t=u["type"]; return t+(" [shoots]" if u["shot"] else "")
    n=len(us); m=[u for _,u in us if u["melee"]]
    print(f"\n== {tag}: {len(gs)} games, {n} units; stuck {sum(1 for g in gs if g['stuck'])}, refused {sum(g['ref'] for g in gs)}, avg ms {sum(g['ms'] for g in gs)//max(1,len(gs))}")
    print("ever in melee %.0f%% (by pts %.0f%%) | melee or shot %.0f%% | first melee round"%(100*len(m)/n,100*sum(u['pts'] for u in m)/sum(u['pts'] for _,u in us),100*sum(1 for _,u in us if u['melee'] or u['shot'])/n),dict(sorted(C.Counter(u['melee'] for u in m).items())))
    d=C.defaultdict(list); [d[u["type"]].append(u) for _,u in us]
    for t,l in sorted(d.items(),key=lambda x:-len(x[1])):
        ne=[u for u in l if not u["melee"]]
        ge=[u["gaps"].get("end") for u in ne if u["gaps"].get("end") is not None]
        print(f"  {t:24} n{len(l):4} melee {100*sum(1 for u in l if u['melee'])/len(l):3.0f}% shot {100*sum(1 for u in l if u['shot'])/len(l):3.0f}% neither {100*sum(1 for u in l if not u['melee'] and not u['shot'])/len(l):3.0f}%  avg end gap of non-fighters {sum(ge)/len(ge) if ge else 0:.1f}")
    print("  actions by round (unlocked):")
    for r in range(1,7):
        c=C.Counter(a["k"] for _,u in us for a in u["acts"] if a["r"]==r and not a["lk"]); s=sum(c.values()) or 1
        gp=[u["gaps"][str(r)] for _,u in us if str(r) in u["gaps"]]
        print("   R%d"%r,{k:f"{100*v/s:.0f}%" for k,v in c.most_common()},"mean gap %.1f"%(sum(gp)/max(1,len(gp))))
    ch=[a for _,u in us for a in u["acts"] if a["k"]=="charge"]; print("  charges",len(ch),"hit",sum(1 for a in ch if a.get("hit")))
if __name__=="__main__":
    for k in sys.argv[1:]:
        g=load(k); print("####",k,"crashes",[x["crash"][:150] for x in g if "crash" in x][:3])
        show("HOLDING OPPONENT, moving side",[x for x in g if x.get("dummy")],("p1",)) if any(x.get("dummy") for x in g) else 0
        show("NORMAL",[x for x in g if not x.get("dummy")],("p1","p2"))
