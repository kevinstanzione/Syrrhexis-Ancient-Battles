// ?key=NAME&part=0&parts=10&jobs=drillJobs  -> one JSON line per game to out/NAME.jsonl, then out/NAME.done
(async()=>{const q=new URLSearchParams(location.search),key=q.get("key"),part=+q.get("part"),parts=+q.get("parts");
const post=(n,b)=>fetch("/save/"+n,{method:"POST",body:b});
const bad=[...document.scripts].filter(s=>s.src&&!performance.getEntriesByName(s.src).some(e=>e.responseStatus===200||e.responseStatus===0&&e.decodedBodySize));
const tries=+(q.get("try")||0);if((bad.length||!window.drill)&&tries<5){q.set("try",tries+1);location.search=q.toString();return;}
if(bad.length)await post(key+".err","part "+part+" missing "+bad.map(s=>s.src));
if(q.has("prof")){const T={},st=[];const wrap=(o,n)=>{const f=o&&o[n];if(typeof f!=="function")return;o[n]=function(){const t=performance.now();st.push(0);try{return f.apply(this,arguments);}finally{const d=performance.now()-t,c=st.pop();if(st.length)st[st.length-1]+=d;const x=T[n]=T[n]||[0,0,0];x[0]+=d;x[1]+=d-c;x[2]++;}}};
[[SYR_MOVE,"simulate"],[SYR_SHOOT,"lineOfFire"],[SYR_CHARGE,"plan"],[SYR_CHARGE,"locked"],[SYR_CHARGE,"terrainCap"],[SYR_CHARGE,"chargeMove"],[SYR_GEOM,"polyDistance"],[SYR_GEOM,"polysOverlap"],[SYR_AIPLAY,"next"],[SYR_UNITS,"footprints"],[SYR_CARDS,"playable"],[SYR_CARDS,"targets"],[JSON,"parse"],[JSON,"stringify"]].forEach(a=>wrap(...a));
const cs=SYR_STATE.createStore;SYR_STATE.createStore=o=>{const x=cs(o);wrap(x,"dispatch");return x;};
const t0=performance.now();drill(1000,SYR_SAMPLES.byId("sumer-a"),SYR_SAMPLES.byId("persia-b"),true);const tot=performance.now()-t0;
await post(key+".jsonl",JSON.stringify({total:Math.round(tot),rows:Object.entries(T).sort((a,b)=>b[1][1]-a[1][1]).map(([k,v])=>`${k} incl ${Math.round(v[0])} self ${Math.round(v[1])} calls ${v[2]}`)}));await post(key+".done","0");return;}
(0,eval)(await(await fetch("/lab/credit.js")).text());
if(/^ext/.test(q.get("jobs")||""))(0,eval)(await(await fetch("/lab/extreme.js")).text());
if(/^swp/.test(q.get("jobs")||"")){(0,eval)(await(await fetch("/lab/swaps.js")).text());if(part===0)await post(key+".info",JSON.stringify(SWP_INFO));}
if(/^azl/.test(q.get("jobs")||"")){(0,eval)(await(await fetch("/lab/aztecs.js")).text());if(part===0)await post(key+".info",JSON.stringify([azlAll.length,AZL_INFO]));}
if(/^buf/.test(q.get("jobs")||"")){for(const f of ["aztecs.js","buffs.js"])(0,eval)(await(await fetch("/lab/"+f)).text());if(part===0)await post(key+".info",JSON.stringify([bufAll.length,BUF_INFO]));}
if(/^opn/.test(q.get("jobs")||"")){for(const f of ["aztecs.js","buffs.js","opens.js"])(0,eval)(await(await fetch("/lab/"+f)).text());if(part===0)await post(key+".info",JSON.stringify([opnAll.length,OPN_INFO]));}
if(/^twk/.test(q.get("jobs")||"")){(0,eval)(await(await fetch("/lab/tweaks.js")).text());if(part===0)await post(key+".info",JSON.stringify([twkAll.length,TWK_INFO]));}
if(/^spm/.test(q.get("jobs")||"")){(0,eval)(await(await fetch("/lab/spam.js")).text());if(part===0)await post(key+".info",JSON.stringify([spmAll.length,SPM_INFO]));}
if(q.has("p1")){const keep=window.SYR_AIPLAY;window.LAB_AI={};for(const p of ["p1","p2"]){const t=await(await fetch("/v/"+q.get(p)+"/table/js/aiplay.js")).text();if(!/SYR_AIPLAY/.test(t))throw new Error("no AI for "+p);window.SYR_AIPLAY=null;(0,eval)(t);window.LAB_AI[p]=window.SYR_AIPLAY;}window.SYR_AIPLAY=keep;}
try{const mine=window[q.get("jobs")||"drillJobs"].filter((_,i)=>i%parts===part);
for(const [sd,a,b,d] of mine){const t=performance.now();let r;try{const PT=+q.get("pts")||0,L2=PT?SYR_AIPLAY.matchup(a.replace(/-[ab]$/,""),b.replace(/-[ab]$/,""),PT):[SYR_SAMPLES.byId(a),SYR_SAMPLES.byId(b)];if(PT){L2[0].id=a;L2[1].id=b;}r=drill(sd,L2[0],L2[1],d);r.pts=PT||2000;r.ms=Math.round(performance.now()-t);}catch(e){r={crash:String(e.stack).slice(0,400),a,b,dummy:d,seed:sd};}await post(key+".jsonl",JSON.stringify(r));}
}catch(e){await post(key+".err",String(e.stack));}
await post(key+".done",String(part));document.title="DONE";})();
