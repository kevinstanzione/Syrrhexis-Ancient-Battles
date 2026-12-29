import json,re,sys,os,shutil,math
TB={1:(2/6,-3),2:(2/6,-2),3:(2/6,-1),4:(2/6,0),5:(3/6,0),6:(4/6,0),7:(4/6,1),8:(4/6,2),9:(4/6,3),10:(4/6,4)}
SV={0:0,1:1/6,2:2/6,3:3/6,4:4/6,5:5/6}
def roll(n,v): p,g=TB[max(1,min(10,v))]; return max(0,n+g)*p
def dmg(acc,st,ab):
    m=re.search(r"Sunder \((\d+)\)",ab); sv=SV[max(0,2-(int(m[1]) if m else 0))]
    return roll(roll(5,acc),st)*(1-sv)/5
def val(w,ab_extra=""):
    r=int(re.findall(r"(\d+)[”\"]",w[0])[0]); a=w[3]; n=3 if "per Crewman" in a else int((re.match(r"(\d+) Attack",a) or [0,1])[1])
    if "plus 1 if" in a and "Hold" in a: n+=0.5
    return n*dmg(int(w[1]),int(w[2]),a)*r/24
SKIP={"oxybeleis","scorpio","carroballista"}
def isbow(w): f=re.findall(r"(\d+)[”\"]",str(w[0])); return bool(f) and int(f[0])>=18 and "Throwing" not in w[3]
def frac(u,w):
    m=(u.get("weaponModels") or {}).get(w)
    return FR.get((u["id"],w),1)
FR={("msa","Pḏt"):0.75,("sparabara","Θanu"):0.75,("assyrian-pavise-teams","Qaštu"):0.5,("assyrian-paired-cavalry","Qaštu"):0.5}
def apply(d,k):
    out=[]
    for grp,us in [(a["id"],a["units"]) for a in d["armies"]]+[("mercs",d["mercs"]["units"])]:
        for u in us:
            if "weapons" not in u or u["id"] in SKIP: continue
            S={w:round(k*10*val(v)*frac(u,w)) for w,v in u["weapons"].items() if isbow(v)}
            if not S: continue
            old=u["points"]; notes=[]; inopt=set()
            for o in u["opts"]:
                if o["kind"]=="swap" and all("w" in c for c in o["choices"]):
                    for c in o["choices"]:
                        ws=[w for w in c.get("w",[]) if w in S]
                        if ws and old is not None: s=max(S[w] for w in ws); c["c"]=(c.get("c") or 0)+s; inopt|=set(ws); notes.append(f"{c['name']} +{s}")
            if any(o["kind"]=="swap" and all("w" in c for c in o["choices"]) and any(set(c.get("w",[]))&set(S) for c in o["choices"]) for o in u["opts"]): pass
            else:
                ws=[w for w in u["equip"] if w in S]
                if ws: u["points"]=old+max(S[w] for w in ws); notes.append(f"base +{max(S[w] for w in ws)}")
                for o in u["opts"]:
                    if o["kind"]=="count" and set(o.get("w",[]))&set(S): s=max(S[w] for w in o["w"] if w in S)-(S.get(o.get("replaces"),0)); o["c"]=(o.get("c") or 0)+s; notes.append(f"{o['label']} {s:+}")
            out.append((grp,u["id"],u["name"],u["type"],old,u["points"],notes))
    return out
if __name__=="__main__":
    for k in map(float,sys.argv[1:]):
        s=open("base/data/armies.js",encoding="utf-8").read(); i=s.index("{"); j=s.rindex("}")+1; d=json.loads(s[i:j]); out=apply(d,k); n="bow%d"%round(k*10)
        os.makedirs(f"variants/{n}/data",exist_ok=True); os.makedirs(f"variants/{n}/table/js",exist_ok=True); shutil.copy("variants/merge4/table/js/aiplay.js",f"variants/{n}/table/js/")
        open(f"variants/{n}/data/armies.js","w",encoding="utf-8",newline="\n").write(s[:i]+json.dumps(d,ensure_ascii=False,indent=1)+s[j:])
        print("##",n,len(out)); [print(*o) for o in out]
