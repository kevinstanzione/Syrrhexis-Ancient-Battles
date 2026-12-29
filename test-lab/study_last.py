import collections as C
from study_agg import G,U,fr,tgt
U=[u for u in U if u['id'].count('-')==1]
by={(g['seed'],u['owner'],u['name']):u for g in G for u in g['units']}
c=C.Counter()
for u in U:
    for a in u['acts']:
        if a['k']=='charge':
            t=by[(u['g']['seed'],'p2' if u['owner']=='p1' else 'p1',tgt(a))]; c[(t['type'] if t['order']=='open' else 'closed','hit' if a['hit'] else 'miss','<=4in' if a['g']<=4 else '>4in')]+=1
for k in sorted(c): print(k,c[k])
N=[(u,a) for u in U if not u['shot'] for a in u['acts'] if a['g']<=2 and a['k']!='charge']
print('within2 nocharge',len(N),'full list shown & no Charge',sum(len(a['top'])<5 and not any('Charges' in t for t in a['top']) for _,a in N),'5 shown no charge',sum(len(a['top'])==5 and not any('Charges' in t for t in a['top']) for _,a in N),'order',C.Counter(u['order'] for u,_ in N))
# free after melee, unharmed
n=0;k=0;ex=[]
for u in U:
    if u['shot'] or not u['mr'] or u['ml']>0 or u['status']!='table': continue
    last=max(u['mr']); 
    if last<u['g']['round']: n+=1; ex.append((u['g']['seed'],u['name'].encode('ascii','replace').decode(),u['type'],u['pts'],sorted(u['mr']),{a['r']:(a['k'],a['g']) for a in u['acts'] if a['r']>last}))
print('non-shooters that fought, lost no morale, ended idle before last round',n,'of',sum(1 for u in U if not u['shot'] and u['mr'] and u['ml']==0)); [print('  ',e) for e in ex]
for s in (1007,1009,1011,1013,1008): 
    print(s,[(u['name'].encode('ascii','replace').decode(),u['pts'],u['gaps']) for u in U if u['g']['seed']==s and not u['mr'] and not u['shot']])
