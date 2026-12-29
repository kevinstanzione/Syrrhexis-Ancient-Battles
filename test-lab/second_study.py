import sys,re,collections as C
from an import load
def study(key,verbose=False):
    n=0;never=0;oppN=0;rec=[];cat=C.Counter();why=C.Counter();act1=C.Counter();byround=C.Counter();games=0;first=C.Counter();allr=C.Counter();allrN=0
    for g in load(key):
        if "units" not in g: continue
        games+=1
        for u in g["units"]:
            if not u["pts"] or u["shot"] or not u["melee"] or (g["dummy"] and u["owner"]=="p2"): continue
            A={a["r"]:a for a in u["acts"]}; gp=u["gaps"]
            # locked at start of round r+1 / r: gap 0. fought in r: charge hit, or gap 0 at start of r, or lk
            fr=set()
            for r in range(1,7):
                a=A.get(r)
                if gp.get(str(r))==0 or (a and (a["lk"] or (a["k"]=="charge" and a.get("hit")))): fr.add(r)
                nx=gp.get(str(r+1)) if r<g["round"] else gp.get("end")
                if nx==0: fr.add(r)
            fr.add(u["melee"])
            # first exit: round r fought, r+1 activation unlocked
            ex=None
            for r in range(u["melee"],g["round"]):
                a=A.get(r+1)
                if r in fr and a and not a["lk"]: ex=r;break
            if ex is None: continue
            n+=1; again=any(x>ex and ((A.get(x) and A[x]["k"]=="charge" and A[x].get("hit")) or x in fr) for x in range(ex+1,7))
            a=A[ex+1]; first[a["k"]]+=1; byround[(ex,again)]+=1
            if not again:
                never+=1
                rej=[x for x in a["rej"] or [] if "why" in x and x["why"]!="LIGHT"]
                ch=any("Charges" in t for t in a["top"])
                kind="had charge" if ch else "+".join(sorted({x["why"] for x in rej})) or "none in reach"
                cat[(u["order"],kind)]+=1
                for x in rej: why[(x["why"],re.sub(r"(Hop|[A-Z]).*","X",x.get("fail","")) [:60])]+=1
                rec.append((g["seed"],u["name"],u["type"],u["dmg"],round(u["ml"],2),ex,[(x,A[x]["k"],A[x]["g"]) for x in sorted(A) if x>ex],kind,rej[:3],a["top"][:2]))
    return games,n,never,first,byround,cat,why,rec
if __name__=="__main__":
    for k in sys.argv[1:]:
        g,n,nv,f,b,c,w,rec=study(k); print(k,"games",g,"free after melee w rounds left",n,"never again",nv,f"{100*nv/max(1,n):.0f}%"); print(" next act",dict(f)); print(" (exit round,again)",sorted(b.items()))
        if len(sys.argv)==2:
            print(c.most_common(20)); print(w.most_common(30))
            for r in rec[::6]: print(str(r).encode("ascii","replace").decode()[:900])
