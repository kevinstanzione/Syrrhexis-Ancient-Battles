import json,sys,collections as C
from raid_story import traces
from an import load
k=sys.argv[1]; T=traces(k); G={g['seed']:g for g in load(k) if 'units' in g}
B=C.defaultdict(list)
for sd,t in T.items():
    if sd not in G: continue
    U={u['id']:u for u in G[sd]['units']}
    for c in t['charge']:
        a=c.get('attacker'); d=c.get('target')
        if not a or c.get('feign') or c.get('trample') or a not in U or d not in t['nm']: continue
        rnd=c['round']; dep=t['nm'][a][2]
        if not c.get('ok'): B[(dep if dep in('scout','ambush') else 'other','failed')].append((0,0,0,0,0)); continue
        mel=[e for e in t['combat'] if e.get('kind')=='melee' and e['round']==rnd and any(a in(x['unit'],x['target']) for x in e.get('strikes',[]))]
        if not mel: continue
        e=mel[0]; S=e['strikes']; dealt=sum(x['damage'] for x in S if x['unit']==a); tk=sum(x['damage'] for x in S if x['target']==a)
        # Army Morale that name lost this round (damage, break, flee)
        am=lambda q:sum(-m['amount'] for m in t['morale'] if m.get('player')==t['nm'][q][1] and m['amount']<0 and m.get('round')==rnd and t['nm'][q][0]+':' in (m.get('why') or ''))
        od=[n[6] for r in t['rows'] if r['u']==a and r['r']==rnd for n in r['near'] if n[0]==t['nm'][d][0]]
        B[(dep if dep in('scout','ambush') else 'other',c.get('side') or 'open')].append((dealt,tk,am(d),am(a),od[0] if od else None))
for q,l in sorted(B.items()): n=len(l); print(q,n,'dealt %.1f taken %.1f won %d | AM foe %.1f own %.1f'%(sum(x[0] for x in l)/n,sum(x[1] for x in l)/n,sum(x[0]>x[1] for x in l),sum(x[2] for x in l)/n,sum(x[3] for x in l)/n))
R=[(x[4],q[1])+x[:4] for q,l in B.items() if q[0]!='other' for x in l if x[4]]
for lo,hi in((0,.7),(.7,1),(1,1.4),(1.4,2),(2,3),(3,99)):
    l=[x for x in R if lo<=x[0]<hi]; n=len(l)
    if n: print('odds',lo,hi,n,'won',sum(x[2]>x[3] for x in l),'AM foe %.1f own %.1f'%(sum(x[4] for x in l)/n,sum(x[5] for x in l)/n))
