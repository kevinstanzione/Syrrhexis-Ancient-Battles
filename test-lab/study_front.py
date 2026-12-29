# tray frontages of every sample list, via a throwaway headless page (no game is run)
import subprocess,tempfile,os,re,json,html,statistics as S
T="file:///REPO/"
js=["data/armies.js","js/rules.js","js/calc.js"]+["table/js/%s.js"%x for x in "geom rng units terrain setup movement combat shooting charge melee psych special cards rounds state samples".split()]
d=tempfile.mkdtemp(); p=os.path.join(d,"f.html")
open(p,"w",encoding="utf8").write("<meta charset=utf8><body>"+"".join(f'<script src="{T}{j}"></script>' for j in js)+"""<script>
let o;try{o=SYR_SAMPLES.lists.map(l=>{const a=SYR_UNITS.buildArmy(l,'p1');const us=Array.isArray(a.units)?a.units:Object.values(a.units||a);return{id:l.id,n:us.length,u:us.filter(x=>x&&x.stats).map(x=>[x.name,x.type,x.order,x.tray&&x.tray.w,x.tray&&x.tray.d,x.stats.move&&x.stats.move.value||x.stats.move,x.models])}})}catch(e){o=String(e.stack)}
document.body.innerHTML='<pre id=o></pre>';document.getElementById('o').textContent=JSON.stringify(o);</script>""")
r=subprocess.run([r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe","--headless=new","--disable-gpu","--no-first-run","--allow-file-access-from-files","--user-data-dir="+os.path.join(d,"prof"),"--dump-dom","file:///"+p.replace("\\","/")],capture_output=True,timeout=50)
m=re.search(r'<pre id="o">(.*?)</pre>',r.stdout.decode('utf8'),re.S); o=json.loads(html.unescape(m.group(1)))
if isinstance(o,str): print(o); raise SystemExit
json.dump(o,open("out/study_front.json","w"))
W=[];Wi=[];A=[]
for l in o:
    c=[u for u in l['u'] if u[2]=='closed' and u[3]]
    w=sum(u[3] for u in c); inf=sum(u[3] for u in c if u[1]=='Warrior'); a=sum(u[3]*u[4] for u in c); W.append(w);Wi.append(inf);A.append(a)
    print(l['id'],'units',l['n'],'closed',len(c),'total front %.1f'%w,'with 1in gaps %.1f'%(w+len(c)-1),'Warrior front %.1f'%inf,'area %.0f of 576'%a,'depth max %.1f'%max(u[4] for u in c))
print('mean front',S.mean(W),'Warrior',S.mean(Wi),'area',S.mean(A)); w=[u[3] for l in o for u in l['u'] if u[2]=='closed' and u[3]]; print('mean tray w',S.mean(w))
