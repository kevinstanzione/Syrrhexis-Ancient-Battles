import sys,collections as C
from an import load
ks=sys.argv[1:]; L={k:{(g["seed"],g["dummy"]):g for g in load(k) if "units" in g} for k in ks}; common=set.intersection(*[set(x) for x in L.values()])
for k in ks:
    for d in (True,False):
        gs=[L[k][c] for c in common if c[1]==d]
        if not gs: continue
        us=[u for g in gs for u in g["units"] if u["pts"] and (u["owner"]=="p1" or not d)]; A=[a for u in us for a in u["acts"] if not a["lk"]]
        c=C.Counter(a["k"] for a in A); e=[u["gaps"]["end"] for u in us if "end" in u["gaps"]]
        w=sum(1 for g in gs if g["res"] and g["res"]["winner"]=="p1")
        print(f"{k:12} {'HOLD-OPP' if d else 'NORMAL  '} games {len(gs)} melee {100*sum(1 for u in us if u['melee'])/len(us):3.0f}% melee/shot {100*sum(1 for u in us if u['melee'] or u['shot'])/len(us):3.0f}% hold {100*c['hold']/len(A):2.0f}% charges {c['charge']:3} p1 wins {w} end gap {sum(e)/max(1,len(e)):.1f} refused {sum(g['ref'] for g in gs)} stuck {sum(1 for g in gs if g['stuck'])} errors {sum(g['err'] for g in gs)}")
