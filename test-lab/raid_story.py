import json,sys,collections as C
from an import load
def traces(k):
    G={frozenset((u['id'],u['name']) for u in g['units']):g['seed'] for g in load(k) if 'units' in g}; o={}
    for l in open(f"out/{k}.trace",encoding='utf-8'):
        if l.strip():
            t=json.loads(l); q=frozenset((a,b[0]) for a,b in t['nm'].items()); s=t.get('seed') or G.get(q)
            if s is None:   # split units appear late: match on overlap
                s=max(G,key=lambda f:len(f&q)); s=G[s]
            o[s]=t
    return o
def events(t,uid):
    """what hurt it / what it did: (round, text, dmg, ml)"""
    E=[]; nm=t['nm']
    for e in t['combat']:
        r=e.get('round')
        if e.get('kind')=='melee':
            st=e.get('strikes',[]); rs={x.get('unit'):x for x in e.get('results',[])}
            if any(uid in (x['unit'],x['target']) for x in st) or uid in rs:
                d=sum(x['damage'] for x in st if x['unit']==uid); tk=[(nm[x['unit']][0],x['damage']) for x in st if x['target']==uid]
                E.append((r,'MELEE',d,tk))
        elif e.get('target')==uid: E.append((r,'SHOTBY '+nm.get(e.get('shooter'),['?'])[0],0,[('',e.get('damage')),('sup',e.get('suppression'))]))
        elif e.get('shooter')==uid: E.append((r,'SHOOTS '+nm.get(e.get('target'),['?'])[0]+f" acc{(e.get('plan')or{}).get('accuracy')} att{(e.get('plan')or{}).get('attacks')} hits{e.get('hits')} sup{e.get('suppression')} {e.get('failed') or ''}",e.get('damage') or 0,[]))
    for c in t['charge']:
        if c.get('attacker')==uid: E.append((c['round'],'CHARGES '+nm[c['target']][0]+' side '+str(c.get('side') or c.get('arc'))+(' feign' if c.get('feign') else '')+(' ok' if c.get('ok') else ' FAIL '+str(c.get('fail') or c.get('notes'))[:60]),0,[]))
        if c.get('target')==uid: E.append((c['round'],'CHARGED BY '+nm[c['attacker']][0]+' side '+str(c.get('side') or c.get('arc'))+(' feign' if c.get('feign') else '')+(' ok' if c.get('ok') else ' FAIL'),0,[]))
    for m in t['morale']:
        if nm[uid][0] in (m.get('why') or '') and m.get('player')==nm[uid][1] and m.get('amount',0)<0: E.append((m.get('round'),'LOSES '+str(m['amount'])+' '+m['why'][:80],0,[]))
    return E
if __name__=='__main__':
    k=sys.argv[1]; g={x['seed']:x for x in load(k) if 'units' in x}; every=int(sys.argv[2]); n=0
    for sd,t in sorted(traces(k).items()):
        for uid,(name,own,dep,st,*_) in t['nm'].items():
            if dep not in('scout','ambush'): continue
            n+=1
            if n%every: continue
            u=next(x for x in g[sd]['units'] if x['id']==uid)
            print(f"\n## {g[sd]['a']} v {g[sd]['b']} s{sd} {own} {name} [{u['type']} {u['order']}] {u['pts']}pt contrib{u.get('contrib')} {dep} -> {st} lost{u['ml']} caused{u.get('caused')}")
            E=events(t,uid)
            for r in range(1,8):
                for x in t['rows']:
                    if x['u']==uid and x['r']==r: print(f" R{r} at({x['x']},{x['y']}) {x['ground'] or ''} dmg{x['dmg']} near",' | '.join(f"{a[0]} {a[2]}\" {a[3]} {a[4]} {a[5]} o{a[6]}" for a in x['near'][:3]))
                for a in u['acts']:
                    if a['r']==r: print('    DOES',a['say'][:110])
                for e in E:
                    if e[0]==r: print('    *',*e[1:])
