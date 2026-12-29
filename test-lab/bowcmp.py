from an import load
import collections as C,re,sys
def grab(pre):
    U=C.defaultdict(list); W=C.defaultdict(list); T=C.defaultdict(list); bad=0
    for q in range(4):
        for g in load(f"{pre}{q}"):
            if g.get("crash") or g.get("stuck") or not g.get("res"): bad+=1; continue
            for p,l in(("p1",g["a"]),("p2",g["b"])): W[l].append(g["res"]["winner"]==p)
            for u in g["units"]:
                if not u["pts"]: continue
                l=g["a"] if u["owner"]=="p1" else g["b"]; v=(100*(u.get("caused") or 0)/u["pts"],100*(u.get("ml") or 0)/u["pts"])
                U[(l[:-2],re.sub(r"\s*\d+[a-z]?$","",u["name"]))].append(v); T[("shot " if u["shot"] else "no shot ")+u["type"]].append(v)
    return U,W,T,bad
A=grab("bal"); B=grab(sys.argv[1]); m=lambda l:(sum(a-b for a,b in l)/len(l) if l else float("nan"))
print("bad",A[3],B[3]); sd=lambda W:(lambda r:(sum((x-.5)**2 for x in r)/len(r))**.5)([sum(v)/len(v) for v in W.values()])
print(f"spread of list win rates {sd(A[1]):.3f} -> {sd(B[1]):.3f}")
for l in sorted(A[1],key=lambda l:-sum(A[1][l])/len(A[1][l])): print(f"{l:14} {sum(A[1][l])/len(A[1][l]):.0%} -> {sum(B[1][l])/max(1,len(B[1][l])):.0%}")
for t in sorted(A[2],key=lambda t:-m(A[2][t])): print(f"{t:32} n{len(A[2][t]):5} {m(A[2][t]):+6.1f} -> {m(B[2][t]):+6.1f}")
bow={(o[0],o[2]) for o in __import__("bowprice").apply(__import__("json").loads((lambda s:s[s.index("{"):s.rindex("}")+1])(open("base/data/armies.js",encoding="utf-8").read())),2.3)}
print("## bow units"); [print(f"{k[0]:11}{k[1]:26} n{len(A[0][k]):4} {m(A[0][k]):+6.1f} -> {m(B[0][k]):+6.1f}") for k in sorted((k for k in A[0] if k in bow),key=lambda k:-m(A[0][k]))]
