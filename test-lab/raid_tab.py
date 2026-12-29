# python -X utf8 raid_tab.py KEY [KEY2...] [owner p1|p2]: Army Morale caused and lost per 100 points, Scouts/Ambushers, missile and melee
import sys,math,collections as C
from an import load
from raid_kind import kind
args=sys.argv[1:]; own=[a for a in args if a in('p1','p2')]; ks=[a for a in args if a not in own]
import json
EL=json.load(open('raid_elig.json',encoding='utf-8'))
def boot(l):   # ratio per 100 pts with a delete-one-game standard error
    G=C.defaultdict(lambda:[0,0,0]);
    for sd,u in l: g=G[sd]; g[0]+=u.get('caused') or 0; g[1]+=u['ml']; g[2]+=u['pts']
    T=[sum(x[i] for x in G.values()) for i in range(3)]; f=lambda t:(100*t[0]/t[2],100*t[1]/t[2],100*(t[0]-t[1])/t[2])
    n=len(G); J=[f([T[i]-x[i] for i in range(3)]) for x in G.values() if T[2]>x[2]]
    return f(T),[math.sqrt((n-1)/n*sum((j[i]-sum(q[i] for q in J)/len(J))**2 for j in J)) if len(J)>1 else 0 for i in range(3)]
for k in ks:
    gs=[g for g in load(k)]; ok=[g for g in gs if 'units' in g]
    print(f"\n== {k} games {len(ok)} crash {len(gs)-len(ok)} stuck {sum(1 for g in ok if g['stuck'])} refused {sum(g['ref'] for g in ok)} errors {sum(g['err'] for g in ok)} ms/game {sum(g['ms'] for g in ok)//len(ok)}")
    D=C.defaultdict(list)
    for g in ok:
        for u in g['units']:
            if not u['pts'] or (own and u['owner'] not in own): continue
            m=u.get('mode') or 'x'
            nn=u['name'].rstrip(' 0123456789abc')
            if nn in EL: D[('ELIG',kind(u))].append((g['seed'],u)); D[('ELIG',)].append((g['seed'],u))
            D[(m,)].append((g['seed'],u))
            if m in('scout','ambush'): D[(m,kind(u))].append((g['seed'],u)); D[('S+A',)].append((g['seed'],u)); D[('S+A',kind(u))].append((g['seed'],u))
    for q,l in sorted(D.items()):
        (c,o,n),(ec,eo,en)=boot(l); L=len(l)
        print(f"  {' '.join(q):16} n{L:4} removed {100*sum(u['status']!='table' for _,u in l)/L:3.0f}%  caused/100 {c:5.1f} ±{ec:.1f}  lost/100 {o:5.1f} ±{eo:.1f}  net {n:+6.1f} ±{en:.1f}  shot {100*sum(u['shot']>0 for _,u in l)/L:3.0f}% shots/unit {sum(u['shot'] for _,u in l)/L:.1f} melee {100*sum(1 for _,u in l if u['melee'])/L:3.0f}%")
