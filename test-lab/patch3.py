p='variants/second/table/js/aiplay.js'; t=open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
# 4: a locked enemy will still be there next round
rep('''  function quarry(s, u) {''','''  // SECOND: an enemy already Locked in Combat stays where it is, so a plan to Charge it next round
  // holds; most plans fail because the enemy moves first. It is also fighting someone else.
  const pinned = (s, o) => KS.includes("4") && SYR_CHARGE.locked(s, o) ? 1.35 : 1;
  // Fighting power of the friends already in contact with `o` (their half of the fight).
  const helpers = (s, u, o) => KS.includes("4") && SYR_CHARGE.locked(s, o) ? SYR_CHARGE.enemiesInContact(s, o).reduce((a, f) => a + (f.owner === u.owner && f.id !== u.id ? power(f) : 0), 0) : 0;
  function quarry(s, u) {''')
rep('''const x = worth(u, o) * Math.pow(0.6, eta(s, u, u, o) - 1); if''','''const x = worth(u, o) * pinned(s, o) * Math.pow(0.6, eta(s, u, u, o) - 1); if''')
rep('''          return { o, e, w: worth(u, o) *''','''          return { o, e, w: worth(u, o) * pinned(s, o) *''')
rep('''        const w = worth(u, o) * (1 + pf''','''        const w = worth(u, o) * pinned(s, o) * (1 + pf''')
rep('''        const odds = power(u) * 1.15 / power(n.o) *''','''        const odds = (power(u) * 1.15 + 0.5 * helpers(s, u, n.o)) / power(n.o) *''')
# 5: share of the ways to line up that work
rep('''  const canStrikeAny =''','''  // How safely it lines up: the share of Alignment turns (none, 20 or 40 degrees each way) that work,
  // since the enemy usually moves a little before the Charge comes.
  function lineUp(s, u, v, o) {
    const w = Object.assign({}, v, { arrivedRound: null, noChargeRound: null }), s2 = Object.assign({}, s, { units: Object.assign({}, s.units, { [u.id]: w }) });
    return [null, ["L", 20], ["R", 20], ["L", 40], ["R", 40]].filter(a => { const p = SYR_CHARGE.plan(s2, u.id, o.id, { align: a && { dir: a[0], deg: a[1] } }); return p.ok || /too far/.test(p.fail || ""); }).length / 5;
  }
  const canStrikeAny =''')
rep('''const near1 = x.e < 1.35, ok = near1 ? canStrike(s, u, v, x.o) : !wayBlocked(s, u, v, x.o);
          b = Math.max(b, (ok ? 1 : 0.55) * x.w);''','''const near1 = x.e < 1.35;
          if (near1 && KS.includes("5")) { const n = SYR_CHARGE.locked(s, x.o) && canStrike(s, u, v, x.o) ? 1 : lineUp(s, u, v, x.o); b = Math.max(b, (n ? 0.75 + 0.25 * Math.min(1, n / 0.6) : 0.55) * x.w); return; }
          const ok = near1 ? canStrike(s, u, v, x.o) : !wayBlocked(s, u, v, x.o);
          b = Math.max(b, (ok ? 1 : 0.55) * x.w);''')
open(p,'w',encoding='utf8',newline='').write(t)
