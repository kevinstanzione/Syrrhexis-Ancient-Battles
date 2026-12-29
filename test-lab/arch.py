from an import load
import collections as C,sys
def rows(keys):
    G=[g for k in keys for g in load(k) if "archers" in g.get("a","")+g.get("b","")]; w=n=0; M=[];mel=[];rem=[];R=C.defaultdict(list);bad=0
    for g in G:
        if g.get("crash") or g.get("stuck") or not g.get("res"): bad+=1; continue
        me,x=("p1",g["a"]) if g["a"].startswith("x-") else ("p2",g["b"]); fo="p2" if me=="p1" else "p1"; n+=1; w+=g["res"]["winner"]==me; M.append((g["res"]["morale"][me],g["res"]["morale"][fo]))
        for u in g["units"]:
            if u["owner"]!=me and u["pts"] and not u["shot"]: mel.append(bool(u["melee"])); rem.append(u["status"]=="removed")
            if u["owner"]!=me and u["pts"] and not u["shot"]:
                for a in u["acts"]: R[a["r"]].append(a["k"])
    print(keys,"bad",bad,f"archers won {w}/{n} | Morale left archers {sum(a for a,_ in M)/n:.0%} foes {sum(b for _,b in M)/n:.0%} | foe melee units reaching melee {sum(mel)/len(mel):.0%} removed {sum(rem)/len(rem):.0%}")
    print("   ",{r:dict(C.Counter(v).most_common(4)) for r,v in sorted(R.items())})
rows(["ext0","ext1","ext2"]); [rows([k]) for k in sys.argv[1:]]
