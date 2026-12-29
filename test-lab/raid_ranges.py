import json,sys
from raid_story import traces
import os
p='raid_ranges.json'; R=json.load(open(p,encoding='utf-8')) if os.path.exists(p) else {}
for k in sys.argv[1:]:
    for t in traces(k).values():
        for v in t['nm'].values():
            if len(v)>4: R[v[0].rstrip(' 0123456789abc')]=v[4]
json.dump(R,open(p,'w',encoding='utf-8'),ensure_ascii=False)
