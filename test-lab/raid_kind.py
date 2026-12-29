# missile: carries a ranged weapon of 6" or more (names found from the sample lists); melee: the rest
import json,os
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'raid_ranges.json'); R=json.load(open(p,encoding='utf-8')) if os.path.exists(p) else {}
def kind(u):
    n=u['name'].rstrip(' 0123456789abc'); return 'missile' if R.get(n,0)>=6 or (n not in R and u['shot']) else 'melee'
