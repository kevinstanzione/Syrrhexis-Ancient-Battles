import sys,io
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf8')
from an import load
k=sys.argv[1]; lim=int(sys.argv[2]); n=0
for g in load(k):
    if 'units' not in g: continue
    for u in g['units']:
        if u.get('dep') not in('scout','ambush') or not u['pts']: continue
        n+=1
        if n%int(sys.argv[3])!=0 or n//int(sys.argv[3])>lim: continue
        print(f"\n### {g['a']} v {g['b']} s{g['seed']} {u['owner']} {u['name']} [{u['type']}] {u['pts']}pt {u['dep']} mv{u['mv']} -> {u['status']} dmg{u['dmg']} ml{u['ml']} melee{u['melee']} shot{u['shot']} caused{u.get('caused')} gaps{u['gaps']}")
        for a in u['acts']:
            print(f"  R{a['r']} {a['k']} g{a['g']} {'LOCKED' if a['lk'] else ''} {a['say']} {('hit' if a.get('hit') else 'NOHIT') if 'hit' in a else ''}")
            for t in a['top'][:3]: print("       ",t[:170])
            if a.get('rej'): print("        rej",[(x['t'],x.get('why'),x.get('odds'),x.get('d')) for x in a['rej']][:3])
