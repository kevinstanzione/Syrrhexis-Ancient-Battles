import json,sys,io,re,collections as C
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf8')
G=[g for g in map(json.loads,open('out/base.jsonl',encoding='utf8')) if not g['dummy']]
def tgt(a):
    m=re.search(r' Charges (.+?)(?: in the (?:left|right|rear|front).*)?(?: \(.*)?$',a['say']); return m.group(1) if m else None
fr=lambda s:float((re.search(r'(?:moves|Runs) ([\d.]+)″',s) or [0,0])[1])
def prep(g):
    by={(u['owner'],u['name']):u for u in g['units']}
    if len(by)!=len(g['units']): print('dup names',g['seed'])
    for u in g['units']: u['mr']=set(); u['g']=g; u['charged']=set()
    for u in g['units']:
        foe='p2' if u['owner']=='p1' else 'p1'
        if u['melee']: u['mr'].add(u['melee'])
        for r,v in u['gaps'].items():
            if r!='end' and v<=0: u['mr'].add(int(r))
            if r=='end' and v<=0: u['mr'].add(g['round'])
        for a in u['acts']:
            if a['k']=='charge' and a['hit']:
                u['mr'].add(a['r']); t=by.get((foe,tgt(a)))
                if t: t['mr'].add(a['r']); t['charged'].add(a['r'])
                else: print('no tgt',a['say'])
        u['cat']='missile' if u['shot']and not u['mr'] else ''
for g in G: prep(g)
U=[u for g in G for u in g['units'] if u['pts']]
def shooter(u): return u['shot']>0
if __name__=='__main__':
    print('games',len(G),'units',len(U),'pts',sum(u['pts'] for u in U), 'zero-pt',sum(1 for g in G for u in g['units'] if not u['pts']))
    print('locked acts',sum(a['lk'] for u in U for a in u['acts']))
    P=sum(u['pts'] for u in U)
    pc=lambda f:"%.0f%% units %.0f%% pts"%(100*sum(1 for u in U if f(u))/len(U),100*sum(u['pts'] for u in U if f(u))/P)
    print('never melee',pc(lambda u:not u['mr']),'| never melee or shoot',pc(lambda u:not u['mr'] and not u['shot']),'| melee 2+ rounds',pc(lambda u:len(u['mr'])>1),'|3+',pc(lambda u:len(u['mr'])>2))
    print('melee rounds dist',sorted(C.Counter(len(u['mr']) for u in U).items()),'first',sorted(C.Counter(min(u['mr']) for u in U if u['mr']).items()))
    d=C.defaultdict(list)
    for u in U: d[u['type']+('/open' if u['order']=='open' else '')+(' SHOOTS' if u['shot'] else '')].append(u)
    for t,l in sorted(d.items(),key=lambda x:-len(x[1])):
        f=sorted(min(u['mr']) for u in l if u['mr'])
        print(f"{t:36} n{len(l):3} fought {sum(1 for u in l if u['mr']):3} meanMeleeRounds {sum(len(u['mr']) for u in l)/len(l):.2f} meanShots {sum(u['shot'] for u in l)/len(l):.1f} neither {sum(1 for u in l if not u['mr'] and not u['shot'])} medFirst {f[len(f)//2] if f else None} mv {sorted(C.Counter(u['mv'] for u in l).items())}")
    print('per side never-fought pts share', sorted(round(sum(u['pts'] for u in g['units'] if u['owner']==p and u['pts'] and not u['mr'] and not u['shot'])/sum(u['pts'] for u in g['units'] if u['owner']==p and u['pts']),2) for g in G for p in('p1','p2')))
    print('deployed as',C.Counter(str(u.get('dep')) for u in U),'status',C.Counter(u['status'] for u in U))
    print('mean final morale',sum(m for g in G for m in g['res']['morale'].values())/28,'under .25:',sum(1 for g in G for m in g['res']['morale'].values() if m<.25))
    # never-fought: why
    N=[u for u in U if not u['mr'] and not u['shot']]
    print('never-fought dep',C.Counter(str(u.get('dep')) for u in N),'status',C.Counter(u['status'] for u in N))
    # actions by class
    M=[u for u in U if not u['shot']]
    for nm,l in(('nonshooters',M),('shooters',[u for u in U if u['shot']])):
        print(nm,len(l))
        for r in range(1,7):
            A=[a for u in l for a in u['acts'] if a['r']==r]; c=C.Counter(a['k'] for a in A); ln=[fr(a['say'])/u['mv'] for u in l for a in u['acts'] if a['r']==r and a['k']in('run','standard')]
            gp=sorted(u['gaps'][str(r)] for u in l if str(r) in u['gaps'])
            print(' R',r,dict(c),'fighting',sum(1 for u in l if r in u['mr']),'on table',len(gp),'median gap',gp[len(gp)//2],'mean moved/Move %.2f'%(sum(ln)/len(ln)),'back',sum('back, away' in a['say'] for a in A),'short<half',sum(x<.5 for x in ln),'/',len(ln))
    ch=[(u,a) for u in U for a in u['acts'] if a['k']=='charge']
    print('charges',len(ch),'hit',sum(a['hit'] for _,a in ch))
    for lo,hi in((0,2),(2,4),(4,6),(6,9),(9,30)):
        x=[(u,a) for u,a in ch if lo<=a['g']<hi]; print('  gap',lo,hi,len(x),'hit',sum(a['hit'] for _,a in x))
    x=[a for _,a in ch]; al=[a for a in x if 'Alignment' in a['say']]; print('  with align',len(al),sum(a['hit'] for a in al),' straight',len(x)-len(al),sum(a['hit'] for a in x if 'Alignment' not in a['say']))
    # repeated failed charges
    print('failed',[(u['g']['seed'],u['name'],a['r'],a['g'],a['say'][len(u['name']):60]) for u,a in ch if not a['hit'] and a['g']<2.5])
