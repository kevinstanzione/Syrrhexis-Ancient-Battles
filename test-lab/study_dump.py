import json,sys,io
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf8')
G=[json.loads(l) for l in open('out/base.jsonl',encoding='utf8')]
G=[g for g in G if not g.get('dummy')]
seed=int(sys.argv[1]) if len(sys.argv)>1 else None
if seed is None:
    for g in G: print(g['seed'],g['a'],g['b'],'round',g['round'],g['over'],g['stuck'],g['ref'],g['err'],json.dumps(g['res']),len(g['units']))
    print(json.dumps(G[0]['units'][0],ensure_ascii=False,indent=0)[:6000])
else:
    det=len(sys.argv)>2
    g=[g for g in G if g['seed']==seed][0]; print(g['a'],g['b'],g['round'],g['res'])
    for u in g['units']:
        print(f"\n{u['id']} {u['name']} | {u['type']}/{u['order']} role={u['role']} mv{u['mv']} pts{u['pts']} {u.get('dep')} melee{u['melee']} shot{u['shot']} st={u['status']} dmg{u['dmg']} ml{u['ml']} gaps={u['gaps']}")
        for a in u['acts']:
            print(f"  R{a['r']} {a['k']} g{a['g']} lk{a['lk']} hit={a.get('hit')} :: {a['say'][:230]}")
            if det:
                for t in a['top'][:3]: print('       ',t[:260])
                if a.get('rej'): print('      rej',json.dumps(a['rej'],ensure_ascii=False)[:400])
