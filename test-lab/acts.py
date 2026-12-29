import sys,re,collections as C
from an import load
from light import lt
def parts(o): return dict((a,float(b)) for a,b in re.findall(r'(\w+)=(-?[\d.]+)',o.split("|")[-1])) if "|" in o else {}
def fn(o):
    m=re.search(r'(?:moves|Runs) ([\d.]+)″',o); return float(m.group(1)) if m else 0
for k in sys.argv[1:]:
  for d in (True,False):
    c=C.Counter();ty=C.Counter();ty2=C.Counter();n=0;ex=[]
    for g in load(k):
      if g["dummy"]!=d: continue
      for u in g["units"]:
        if not(u["pts"] and lt(u) and (u["owner"]=="p1" or not d)): continue
        for a in u["acts"]:
          if a["lk"]: continue
          n+=1; ty2[u["type"]+"/"+u["order"]]+=1
          if a["k"]!="hold": continue
          h=[parts(o) for o in a["top"] if "Holds" in o]
          if h and h[0].get("shot",0)>0: c["hold to shoot"]+=1; continue
          fw=[o for o in a["top"] if "Holds" not in o and "away" not in o and "Charges" not in o and "makes a" not in o]
          b=max([fn(o) for o in fw] or [0])
          t="idle: no forward move" if not fw else "idle: best move <2in" if b<2 else "idle: moves scored below Hold"
          c[t]+=1; ty[u["type"]+"/"+u["order"]+" "+t[6:20]]+=1; ex.append((t,g["seed"],u["name"],a["r"],a["g"],[x[:150] for x in a["top"][:3]]))
    if n:
      print(k,"HOLD" if d else "NORM","free activations",n,dict(c)); print("   ",dict(ty)); print("   ",dict(ty2))
      if "-v" in sys.argv or 1:
        for e in ex[:26]: print("     ",e)
