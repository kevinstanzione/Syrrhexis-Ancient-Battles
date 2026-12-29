import sys,collections as C
from an import load
# light/open units: Open Order or light types. usage: light.py KEY...
def lt(u): return u["order"]=="open" or "kirmish" in u["type"] or "Light" in u["type"]
def rep(ks):
    L={k:{(g["seed"],g["dummy"]):g for g in load(k) if "units" in g} for k in ks}; com=set.intersection(*[set(x) for x in L.values()])
    for k in ks:
        for d in (True,False):
            gs=[L[k][c] for c in com if c[1]==d]
            if not gs: continue
            for nm,f in (("LIGHT",lt),("rest",lambda u:not lt(u))):
                us=[u for g in gs for u in g["units"] if u["pts"] and (u["owner"]=="p1" or not d) and f(u)]
                if not us: continue
                A=[a for u in us for a in u["acts"] if not a["lk"]]; c=C.Counter(a["k"] for a in A); n=len(us)
                idle=[u for u in us if not u["melee"] and not u["shot"]]
                print(f"{k:9} {'HOLD' if d else 'NORM'} {nm:5} n{n} idle {len(idle)} ({100*len(idle)/n:.0f}%) shot {sum(1 for u in us if u['shot'])} shots {sum(u['shot'] for u in us)} melee {sum(1 for u in us if u['melee'])} acts {len(A)} hold {100*c['hold']/max(1,len(A)):.0f}% charges {c['charge']} removed {sum(1 for u in us if u['status']!='table')} moraleLost {sum(u['ml'] for u in us)} of {sum(u['pts'] for u in us)} dmg {sum(u['dmg'] for u in us)}")
            print("   winners",C.Counter((g["res"] or {}).get("winner") for g in gs),"rounds",sum(g["round"] for g in gs)/len(gs),"ms",sum(g["ms"] for g in gs)//len(gs),"err",sum(g["err"] for g in gs),"ref",sum(g["ref"] for g in gs))
if __name__=="__main__":
    rep(sys.argv[1:])
