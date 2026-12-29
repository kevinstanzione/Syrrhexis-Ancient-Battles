import sys,io,re,collections as C
from study_agg import G,U,fr,tgt
U=[u for u in U if u['id'].count('-')==1]; P=sum(u['pts'] for u in U)
pc=lambda f:"%d units %.0f%%, %.0f%% pts"%(sum(1 for u in U if f(u)),100*sum(1 for u in U if f(u))/len(U),100*sum(u['pts'] for u in U if f(u))/P)
print(len(U),'never melee',pc(lambda u:not u['mr']),'| neither',pc(lambda u:not u['mr'] and not u['shot']),'|1 round',pc(lambda u:len(u['mr'])==1),'|2+',pc(lambda u:len(u['mr'])>1),'|3+',pc(lambda u:len(u['mr'])>2))
print('shot',pc(lambda u:u['shot']),'shot4+',pc(lambda u:u['shot']>=4))
print('shares',sorted(round(100*sum(u['pts'] for u in U if u['g'] is g and u['owner']==p and not u['mr'] and not u['shot'])/sum(u['pts'] for u in U if u['g'] is g and u['owner']==p)) for g in G for p in('p1','p2')))
def grp(u):
    if u['shot']>=3 and not (len(u['mr'])>=2): pass
    t=u['type']
    if t=='Warrior': return 'Warrior shooting' if u['shot'] else 'Warrior melee, Retinue' if 'Retinue' in u['name'] else 'Warrior melee Move<=5' if u['mv']<=5 else 'Warrior melee Move 6+'
    if t.startswith('Light War') and 'machine' not in t: return 'Light Warrior'
    if t.startswith('Skirmishing W'): return 'Skirmishing Warrior'
    if 'Cavalry' in t: return 'Cavalry' if t=='Cavalry' else 'Light/Skirm Cavalry'
    return t.split('/')[0]
d=C.defaultdict(list)
for u in U: d[grp(u)].append(u)
for k,l in sorted(d.items(),key=lambda x:-len(x[1])):
    f=sorted(min(u['mr']) for u in l if u['mr']); print(f"{k:26} n{len(l):3} melee {sum(bool(u['mr']) for u in l):3} rounds/unit {sum(len(u['mr']) for u in l)/len(l):.1f} shots/unit {sum(u['shot'] for u in l)/len(l):.1f} neither {sum(not u['mr'] and not u['shot'] for u in l)} median first melee {f[len(f)//2] if f else '-'}")
# Closed Order Warriors that never shot: contact round, deployment
W=[u for u in U if u['type']=='Warrior' and not u['shot']]
print('melee Warriors',len(W),'first contact',sorted(C.Counter(min(u['mr']) if u['mr'] else 9 for u in W).items()))
D=[u for u in W if u.get('dep')=='deploy' and u['gaps'].get('1',0)>=9]
r1=[a for u in D for a in u['acts'] if a['r']==1]; print('R1 of normal-deployed:',len(D),C.Counter(a['k'] for a in r1),'mean move/2xMove %.2f'%(sum(fr(a['say'])/(2*u['mv']) for u in D for a in u['acts'] if a['r']==1)/len(r1)))
near=[(min([int(r) for r,v in u['gaps'].items() if r!='end' and v<=2*u['mv']] or [9])) for u in D]; print('first round START within own charge distance',sorted(C.Counter(near).items()))
# front/second line at deployment: reserve etc
for nm,f in(('reserve',lambda u:'dep' not in u or u.get('dep') is None),('Retinue',lambda u:'Retinue' in u['name']),('gapR2>=12 (second line)',lambda u:u['gaps'].get('2',0)>=12 and not u['shot'] )):
    l=[u for u in U if f(u)]; print(nm,len(l),'melee',sum(bool(u['mr']) for u in l),'neither',sum(not u['mr'] and not u['shot'] for u in l),'first',sorted(C.Counter(min(u['mr']) for u in l if u['mr']).items()))
# after a unit is freed from melee: rounds until next melee
nxt=C.Counter();k=C.Counter();n=0;ex=[]
for u in U:
    if u['shot']: continue
    rs=sorted(u['mr'])
    for i,r in enumerate(rs):
        if r+1 in rs or r>=u['g']['round']: continue
        g=u['gaps'].get(str(r+1))
        if g is None: continue
        later=[x for x in rs if x>r]; nxt[(later[0]-r) if later else 'never again']+=1; n+=1
        a=[a for a in u['acts'] if a['r']==r+1]
        k[a[0]['k'] if a else 'no choice (fleeing?)']+=1
print('non-shooters out of a melee, still on table, rounds remain:',n,'fights again after',nxt,'next action',k)
# locked at end/over
# standoffs
S=[(u,sorted(a['r'] for a in u['acts'] if a['g']<=2 and a['k']!='charge')) for u in U if not u['shot']]
S=[(u,r) for u,r in S if len(r)>=3]; print('standoff units (non-shooter, 3+ activations within 2in not charging)',len(S),'games',len({u['g']['seed'] for u,_ in S}),'never melee',sum(not u['mr'] for u,_ in S),'pts',sum(u['pts'] for u,_ in S))
A=[(u,a) for u in U if not u['shot'] for a in u['acts'] if a['g']<=2]
H=[(u,a) for u,a in A if a['k']!='charge']; print('nonshooter acts within 2in',len(A),'charge',len(A)-len(H),'no charge',len(H),'charge offered',sum(any('Charges' in t for t in a['top']) for _,a in H),'only Holds available',sum(all('Holds' in t for t in a['top']) for _,a in H if a['top']))
# in reach of 2xMove
A=[(u,a) for u in U if not u['shot'] and u['order']=='closed' for a in u['acts'] if a['g']<=2*u['mv']]; print('closed nonshooter in charge distance',len(A),'charged',sum(a['k']=='charge' for _,a in A),'offered',sum(any('Charges' in t for t in a['top']) for _,a in A))
# back away
B=[(u,a) for u in U if not u['shot'] for a in u['acts'] if 'back, away' in a['say']]; print('nonshooter retreats',len(B)); 
for u,a in B: print('  ',u['g']['seed'],a['r'],a['g'],u['pts'],a['say'])
# failed charges at round 6 / far 
F=[(u,a) for u in U for a in u['acts'] if a['k']=='charge' and not a['hit']]
print('failed',len(F),'with align',sum('Alignment' in a['say'] for _,a in F),'45deg',sum('45' in a['say'] for _,a in F),'of 45deg total',sum('45' in a['say'] for u in U for a in u['acts'] if a['k']=='charge'))
r=C.Counter(); 
for u,a in F:
    al='Alignment' in a['say']; need=a['g']+(1 if al else 0); r['short (gap>allowance)' if need>2*u['mv'] else 'had the distance']+=1
print(r); 
for u,a in F:
    if a['g']>=9 or a['r']==1: print('  ',u['g']['seed'],a['r'],a['g'],'mv',u['mv'],a['say'])
print('last-round nonshooter not in melee, g<=2Move:',sum(1 for u in U if not u['shot'] for a in u['acts'] if a['r']==6 and a['k']!='charge' and a['g']<=2*u['mv']),'charges',sum(1 for u in U if not u['shot'] for a in u['acts'] if a['r']==6 and a['k']=='charge'))
