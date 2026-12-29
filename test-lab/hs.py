# shots the AI Held for but did not get, Open Order units. usage: hs.py KEY...
import re,sys
from an import load
def parts(o): return dict((a,float(b)) for a,b in re.findall(r'(\w+)=(-?[\d.]+)',o.split("|")[-1])) if "|" in o else {}
for k in sys.argv[1:]:
  T=S=0
  for g in load(k):
    for u in g["units"]:
      if not (u["pts"] and u["order"]=="open" and (u["owner"]=="p1" or not g["dummy"])): continue
      n=[ (a["r"],a["g"]) for a in u["acts"] if not a["lk"] and a["k"]=="hold" and any(parts(o).get("shot",0)>0 for o in a["top"] if "Holds" in o)]
      T+=len(n);S+=min(len(n),u["shot"])
      if len(n)>u["shot"]: print(" ",k,g["seed"],u["name"],u["type"],"holds to shoot",len(n),"shots",u["shot"],n)
  print(k,T,S)
