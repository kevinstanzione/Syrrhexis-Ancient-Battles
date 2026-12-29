import re
p='variants/second/table/js/aiplay.js'; t=open('out/second_aiplay_knobs.bak.js',encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
def cut(a,b,new=''):
    global t
    i=t.index(a); j=t.index(b,i); t=t[:i]+new+t[j:]
m1=open('variants/merge1/table/js/aiplay.js',encoding='utf8').read()
cut('  const KN = new URLSearchParams','  // It also applies the AI')
rep(' const c = chargeLine(s2, w, o); if (!c || !KS.includes("6")) return !!c;\n    const d = gap(w, o), allow',' const d = gap(w, o), odds = power(u) * 1.15 / power(o);   // not the target\'s Hold token: it is gone by next round\n    // Quick answers first: hopeless odds, or out of reach whatever the road or an Alignment turn adds.\n    if (o.tokens.action !== "flee" && odds < 0.7 || d > 2 * cmv(s, u) + 2) return false;\n    const c = chargeLine(s2, w, o); if (!c) return false;\n    const allow')
rep('''    const odds = power(u) * 1.15 / power(o);   // not the target's Hold token: it is gone by next round\n    if (c.side''','''    if (c.side''')
cut('  // How safely it lines up','  function prospects(s, u, v, pf, cheap)')
rep('u.order === "closed" && KS.includes("1")','u.order === "closed"')
cut('          if (near1 && KS.includes("5"))','          const ok = near1')
cut('  // SECOND: an enemy already Locked','  function quarry')
t=t.replace(' * pinned(s, o)',''); 
rep('(power(u) * 1.15 + 0.5 * helpers(s, u, n.o)) / power(n.o)','power(u) * 1.15 / power(n.o)')
rep('KS.includes("2") && ','')
cut('    if (debug) {   // SECOND diag','    if (debug) debug')
# combat phase back to merge1
i=t.index('  function combatMove'); j=t.index('  // ---------- Setup and deployment',i); a=m1.index('  function combatMove'); b=m1.index('  // ---------- Setup and deployment',a); t=t[:i]+m1[a:b]+t[j:]
open(p,'w',encoding='utf8',newline='').write(t)
