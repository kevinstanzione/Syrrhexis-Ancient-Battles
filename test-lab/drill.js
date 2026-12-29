// drill(seed, listA, listB, dummy): one AI game with per-unit notes. dummy: player 2 only Holds and never shoots.
(() => {
 const A=SYR_AIPLAY,U=SYR_UNITS,G=SYR_GEOM,R=SYR_ROUNDS;
 const K=new URLSearchParams(location.search); window.LAB_FUDGE=K.has("fz")?+K.get("fz"):0.25;
 const gap=(a,b)=>Math.min(...U.footprints(a).flatMap(x=>U.footprints(b).map(y=>G.polyDistance(x,y))));
 window.drill=(seed,la,lb,dummy)=>{
  A.seed(seed*7919+13); const VS=window.LAB_AI; if(VS){VS.p1.seed(seed*7919+13);VS.p2.seed(seed*7919+14);} const dbg=A.debug(true);
  const S=SYR_STATE.createStore({noAutosave:true}); S.newGame({seed});
  [la,lb].forEach((l,i)=>{const p=i?"p2":"p1";S.dispatch("player/setArmy",{player:p,list:l,army:U.buildArmy(l,p)});});
  const TM=[]; const T={}; const tr=u=>T[u.id]||(T[u.id]={id:u.id,owner:u.owner,name:u.name,type:u.type,order:u.order,role:null,mv:u.stats.move&&u.stats.move.value||u.stats.move,pts:u.stats.points,gaps:{},acts:[],melee:null,shot:0});
  let lastR=0,ref=0,stuck=null;const REFS=[],OV={};
  for(let i=0;i<5000;i++){ const s=S.state; if(s.phase==="over")break;
   const act=s.phase==="activation"&&s.turn&&(s.turn.shooting||s.turn.activating);
   if(K.has("e1")){const w=act?s.units[act].owner:(s.turn&&s.turn.active)||"p1"; A.setError(+K.get(w==="p2"?"e2":"e1"));}
   let c; if(VS){const own=(VS.p1.next(s,"p1",false)||[]).concat(VS.p2.next(s,"p2",false)||[]); c=own.length?own:VS.p1.next(s,"p1",true);if(c&&c[0]&&c[0].type==="melee/resolve"){const m=s.turn.combat.melees.find(x=>x.id===c[0].payload.melee),ch={};["p1","p2"].forEach(q=>VS[q].meleeChoices&&Object.assign(ch,VS[q].meleeChoices(s,m,q)));c=[{type:"melee/resolve",payload:{melee:m.id,choices:ch},say:"resolves a Melee"},c[0]];}} else {const t0=performance.now();c=A.next(s,"both",true);const dt=performance.now()-t0;TM.push([Math.round(dt),s.phase+(act?' '+(s.units[act].name):'')]);}
   if(dummy&&act&&s.units[act].owner==="p2") c= s.turn.shooting? [{type:"unit/holdFire",payload:{unit:act}}] : [{type:"unit/activate",payload:{unit:act,plan:{action:"hold",steps:[]}}},{type:"unit/activate",payload:{unit:act,plan:{action:"standard",steps:[]}}}].concat(c||[]);
   if(!c||!c.length){stuck="none "+s.phase;if(K.has("ovl")){REFS.push("SETUP "+JSON.stringify(s.setup).slice(0,1500));{const u=s.units["p1-u1"],b=s.terrain.features.find(f=>f.cardId==="teutoburg"),W={};let n=0,ok=0,best=99;const fo=Object.values(s.units).filter(o=>o.owner==="p2"&&o.status==="table");
for(let fc=0;fc<360;fc+=15)for(let x=b.x-6.5;x<=b.x+6.5;x+=0.5)for(const sg of [-1,1])for(const ax of [0,1]){const v=JSON.parse(JSON.stringify(u));v.status="table";v.facing=fc;const o=x-b.x;if(ax){v.x=b.x+sg*20;v.y=b.y+o;}else{v.x=b.x+o;v.y=b.y+sg*20;}
const bp=SYR_TERRAIN.corners(b);let lo=0,hi=20;const put=t=>{if(ax)v.x=b.x+sg*t;else v.y=b.y+sg*t;return U.footprints(v).some(q=>G.polysOverlap(q,bp));};if(!put(0))continue;for(let i=0;i<18;i++){const m=(lo+hi)/2;if(put(m))lo=m;else hi=m;}put(hi+0.003);n++;
const pr=SYR_SETUP.deployProblems(s,v,"ambush");if(!pr.length)ok++;pr.forEach(q=>W[q]=(W[q]||0)+1);best=Math.min(best,...fo.map(e=>Math.min(...U.footprints(e).flatMap(z=>U.footprints(v).map(q=>G.polyDistance(q,z))))));}
REFS.push("BRUTE tried "+n+" legal "+ok+" nearest enemy "+best.toFixed(2)+" "+JSON.stringify(W));}
REFS.push("UNITS "+JSON.stringify(Object.values(s.units).filter(u=>u.status!=="table").map(u=>[u.id,u.name,u.type,u.status,u.order,u.tray&&[u.tray.w,u.tray.d],u.stats.rules])));REFS.push("TERR "+JSON.stringify(s.terrain.features.map(f=>[f.name,+f.x.toFixed(1),+f.y.toFixed(1),+f.w.toFixed(1),+f.d.toFixed(1),f.facing])));}break;}
   const before=act&&s.units[act]?s.units[act]:null; const foes=before?R.onTable(s,before.owner==="p1"?"p2":"p1"):[]; const g=before&&foes.length&&s.turn.activating?Math.min(...foes.map(o=>gap(before,o))):null;
   const lk=before&&SYR_CHARGE.locked(s,before)?1:0, r0=s.round;
   let ok=null; for(const e of c){const r=S.dispatch(e.type,e.payload); if(r.ok){ok=e;break;} ref++; REFS.push([s.round,s.phase,e.type,(s.units[(e.payload||{}).unit]||{}).name,JSON.stringify(e.payload).slice(0,160),r.error].join(" | "));}
   if(!ok){stuck="refused "+s.phase;break;}
   const n=S.state;
   if(K.has("ovu")){const us=Object.values(n.units).filter(u=>u.status==="table");for(let i=0;i<us.length;i++)for(let j=i+1;j<us.length;j++){const k=us[i].id+us[j].id,on=U.footprints(us[i]).some(p=>U.footprints(us[j]).some(z=>G.polysOverlap(p,z)));if(on&&!OV[k]){let dep=0;const w=us.slice();REFS.push("OVU r"+n.round+" "+n.phase+" "+us[i].id+" "+us[i].name+"/"+us[i].order+" & "+us[j].id+" "+us[j].name+"/"+us[j].order+" after "+ok.type+" "+(ok.say||"")+" "+JSON.stringify(ok.payload).slice(0,260)+" | pos before "+[us[i].id,us[j].id].map(q=>{const o=s.units[q];return o.status+" "+[o.x,o.y,o.facing].map(v=>+(+v).toFixed(2));}).join(" ; ")+" after "+[us[i],us[j]].map(o=>[o.x,o.y,o.facing].map(v=>+(+v).toFixed(2))).join(" ; "));}OV[k]=on;}}
   if(K.has("ovl")){n.terrain.features.filter(f=>f.kind==="impass"||f.kind==="block"||f.obstacle&&f.kind!=="wall"&&f.kind!=="trench").forEach(f=>{const p=SYR_TERRAIN.corners(f);Object.values(n.units).forEach(u=>{if(u.status!=="table")return;const k=u.id+f.id,on=U.footprints(u).some(q=>G.polysOverlap(q,p));if(on&&!OV[k])REFS.push(["OVERLAP","tray/engine "+f.w+"x"+f.d,"poses "+JSON.stringify((u.models||[]).filter(m=>m.x!=null&&(u.order==="closed"||G.polysOverlap(G.rectCorners(m.x,m.y,m.w,m.d,m.facing),p))).slice(0,4).map(m=>[+(m.x-f.x).toFixed(3),+(m.y-f.y).toFixed(3),+m.w.toFixed(2),+m.d.toFixed(2),Math.round(m.facing)]))+" engine facing "+Math.round(f.facing),"act before "+(s.units[u.id].tokens.action)+" now "+u.tokens.action+" locked "+SYR_CHARGE.locked(n,u),n.round,n.phase,u.name,u.order,f.name,"after "+ok.type,(n.units[(ok.payload||{}).unit]||{}).name,JSON.stringify(ok.payload).slice(0,220)].join(" | "));OV[k]=on;});});}
   if(before&&(ok.type==="unit/activate"||ok.type==="unit/charge")){const L=dbg[dbg.length-1],d=L&&L.unit===before.name&&L.round===r0?L.opts.slice(0,5):[];
     const au=n.units[act];
     tr(before).acts.push({r:r0,k:ok.type==="unit/charge"?(ok.payload.feign?"feign":"charge"):ok.payload.plan.action,g:g==null?null:+g.toFixed(1),lk,hit:ok.type==="unit/charge"&&au&&au.status==="table"?(SYR_CHARGE.locked(n,au)?1:0):undefined,say:ok.say||"",top:d,rej:L&&L.unit===before.name&&L.round===r0?L.rej:undefined});}
   if(ok.type==="unit/charge"){const L=n.chargeLog||n.charges||(n.turn&&n.turn.charges)||[],c=L[L.length-1],tg=n.units[ok.payload.target];tr(n.units[act]).acts.slice(-1).forEach(x=>{x.c=c?JSON.parse(JSON.stringify(c,(k,v)=>k==="models"||k==="steps"?undefined:v)):null;x.tg={n:tg.name,ty:tg.type,own:tg.owner,st:tg.status,tk:tg.tokens&&tg.tokens.action};});}
   if(ok.type==="unit/shoot")tr(n.units[ok.payload.unit]).shot++;
   Object.values(n.units).forEach(u=>{const t=tr(u); if(u.status==="table"&&t.melee==null&&SYR_CHARGE.locked(n,u))t.melee=n.round;});
   if(n.round!==lastR||n.phase==="over"){lastR=n.round;R.onTable(n,"p1").concat(R.onTable(n,"p2")).forEach(u=>{const f=R.onTable(n,u.owner==="p1"?"p2":"p1");if(f.length)tr(u).gaps[n.phase==="over"?"end":n.round]=+Math.min(...f.map(o=>gap(u,o))).toFixed(1);});}
  }
  const s=S.state; Object.values(s.units).forEach(u=>{const t=tr(u);t.status=u.status;t.dep=u.deployedAs;t.ml=u.moraleLost||0;t.dmg=u.damage||0;}); A.debug(false);
  if(window.LAB_CREDIT){const us=Object.values(s.units),cr=LAB_CREDIT.unitStats(s,la.armyId,lb.armyId);us.forEach((u,i)=>{const t=T[u.id],c=cr[i];if(t&&c){t.caused=c.caused;t.dealt=c.dealt;t.contrib=c.contrib;t.mode=c.mode;t.first=c.first;t.active=c.active;}});}
  return {tm:TM.sort((a,b)=>b[0]-a[0]).slice(0,40),ntm:TM.length,refs:K.has("ovl")||K.has("ovu")?REFS:REFS.slice(-6),seed,a:la.id,b:lb.id,dummy:!!dummy,round:s.round,over:s.phase==="over",res:s.result,stuck,ref,err:S.errors.length,nev:S.events.length,hh:S.events.map(e=>JSON.stringify([e.type,e.payload,e.round,e.phase])).concat([JSON.stringify([Object.values(S.state.units).map(u=>[u.id,u.x,u.y,u.facing,u.damage,u.status,u.tokens,u.models]),S.state.rng,S.state.players.p1.army.morale,S.state.players.p2.army.morale])]).reduce((h,x)=>{for(const c of x)h=(Math.imul(h,31)+c.charCodeAt(0))|0;return h;},7),units:Object.values(T)};
 };
 const ar=["sumer","egypt","hittite","assyria","kush","persia","greek","alexander","qin","mauryan","carthage","barbarians","rome","aztec"];
 const mk=(off,both,flip)=>{const j=[];ar.forEach((x,i)=>{const v=(i%2)^flip?"-b":"-a",w=(i%2)^flip?"-a":"-b",y=ar[(i+off)%14];both.forEach(d=>j.push([500+i+100*off,x+v,y+w,d]));});return j;};
 window.drillJobs=mk(5,[true,false],0);                                       // 14 pairings, drill and normal
 window.holdJobs=mk(5,[true],0); // 14 holding-opponent games
 window.hash3=[[1000,"sumer-a","persia-b",true],[1005,"persia-b","carthage-a",false],[1008,"qin-a","aztec-b",false]];
 window.norm10=drillJobs.filter(j=>!j[3]).slice(0,10);
 window.hold5=holdJobs.slice(1,6);
 window.hold10=holdJobs.slice(0,10);
 // Round robin: every sample list against every list of another army once, seats alternating (364 games), shuffled into 4 equal quarters.
 (()=>{const L=NHB_DATA.armies.flatMap(a=>[a.id+"-a",a.id+"-b"]).filter(x=>SYR_SAMPLES.byId(x)),J=[];
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(L[i].slice(0,-2)!==L[j].slice(0,-2)){const n=J.length,f=(i+j)%2;J.push([20000+n,f?L[j]:L[i],f?L[i]:L[j],false]);}
  window.balJobs=J; [0,1,2,3].forEach(q=>window["balJobs"+q]=J.filter((x,k)=>k%4===q));})();
 window.balHalf=balJobs0.concat(balJobs1);window.balHalf2=balJobs2.concat(balJobs3); window.smk=balJobs0.slice(0,3).concat([[1,"aztec-a","greek-b",false],[2,"alexander-b","aztec-b",false],[3,"rome-a","aztec-a",false]]);
 window.ovuJobs=[[20027,"sumer-b","egypt-b",false]];
 window.ovlJobs=[[3111,"barbarians-b","assyria-a",false]].concat(balJobs.slice(0,26));
 window.ovlJobs=[[20231,"barbarians-b","persia-a",false]];
 window.normalJobs=[].concat(mk(3,[false],0),mk(4,[false],1),mk(6,[false],0)); // 42 normal games, other pairings
 window.ovlJobs=[[20231,"barbarians-b","persia-a",false]];
 window.allJobs=[].concat(mk(5,[true,false],0),mk(3,[true,false],1),mk(4,[false],1),mk(6,[false],0)); // 84
})();
