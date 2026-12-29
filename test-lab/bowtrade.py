# Every weapon choice of units whose default weapon is a bow: total per model now, and in the draft with the price moved to the headline.
import json,copy
from bowprice import apply,isbow
s=open("base/data/armies.js",encoding="utf-8").read(); d0=json.loads(s[s.index("{"):s.rindex("}")+1]); d1=copy.deepcopy(d0); apply(d1,2.3); d2=copy.deepcopy(d1)
us=lambda d:[(a["id"],u) for a in d["armies"] for u in a["units"]]+[("mercs",u) for u in d["mercs"]["units"]]
bad=0; n=0
for (g,a),(_,b),(_,c) in zip(us(d0),us(d1),us(d2)):
    bows={w for w,v in a.get("weapons",{}).items() if isbow(v)}
    if not bows&set(a.get("equip",[])): continue
    for oi,o in enumerate(c["opts"]):       # headline price = the default (bow) price; other choices are relative to it
        if o["kind"]=="swap":
            z=o["choices"][0].get("c") or 0
            if z:
                c["points"]+=z
                for ch in o["choices"]: ch["c"]=(ch.get("c") or 0)-z
    for oi,o in enumerate(a["opts"]):
        if o["kind"]!="swap" or not all("w" in ch for ch in o["choices"]): continue
        row=[]
        for k,ch in enumerate(o["choices"]):
            t=[x["points"]+(x["opts"][oi]["choices"][k].get("c") or 0) for x in (a,b,c)]; keep=bool(set(ch["w"])&bows); n+=1
            if t[1]!=t[2] or (t[1]>t[0])!=keep: bad+=1; row.append("PROBLEM")
            row.append(f"{ch['name']}{'' if keep else ' [no bow]'} {t[0]}>{t[2]} (shown {c['opts'][oi]['choices'][k]['c']:+})")
        print(g,c["name"],"headline",a["points"],">",c["points"],"|"," ; ".join(row))
print("choices checked",n,"problems",bad)
json.dump(d2,open("out/bowdraft.json","w",encoding="utf-8"),ensure_ascii=False)
