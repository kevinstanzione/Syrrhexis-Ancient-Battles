p='variants/second/table/js/aiplay.js'; t=open(p,encoding='utf8').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
rep('''  function prospects(s, u, v, pf, cheap) {
    if (fighter(u)) {
      let b = 0;
''','''  // SECOND: could `u`, standing as `v`, really Charge `o` next activation? eta() only looks at
  // angles, so a unit wedged 1.6" from an enemy, or with a neighbour in the way of its turn, seemed
  // about to Charge and Held for the rest of the game. This asks the Charge rules themselves.
  const KN = new URLSearchParams(location.search), KS = KN.get("sec") || "123";
  function canStrike(s, u, v, o) {
    const w = Object.assign({}, v, { arrivedRound: null, noChargeRound: null });
    return !!chargeLine(Object.assign({}, s, { units: Object.assign({}, s.units, { [u.id]: w }) }), w, o);
  }
  function prospects(s, u, v, pf, cheap) {
    if (fighter(u)) {
      let b = 0;
      if (!cheap && u.order === "closed" && KS.includes("1")) {
        // Best first, so the Charge check runs only until one is confirmed.
        foes(s, u.owner).filter(o => o.tokens.action !== "flee").map(o => {
          const arc = arcFrom(o, v), angle = arc === "rear" ? 0.5 : arc === "front" ? 0 : 0.35, e = eta(s, u, v, o);
          return { o, e, w: worth(u, o) * (1 + pf.flank * angle * flankSens(o)) * Math.pow(0.6, e - 1) };
        }).sort((x, y) => y.w - x.w).forEach(x => {
          if (x.w <= b) return;
          const near1 = x.e < 1.35, ok = near1 ? canStrike(s, u, v, x.o) : !wayBlocked(s, u, v, x.o);
          b = Math.max(b, (ok ? 1 : 0.55) * x.w);
        });
        return 0.8 * b * pf.aggr;
      }
''')
rep('''  function routes(s, u, pf) {''','''  function routes(s, u, pf, wide) {''')
rep('''i < out.length && i < 70 && good.length < 6;''','''i < out.length && i < (wide ? 400 : 70) && good.length < (wide ? 16 : 6);''')
rep('''    if (fighter(u) && u.order === "closed" && u.tray) routes(s, u, pf).forEach(o => {''','''    // SECOND: with no Charge on offer, look at more ways out (a wedged unit's best few are often all illegal).
    const stuckNow = KS.includes("2") && !scored.some(x => x.ev.type === "unit/charge") && near[0].d <= 2 * cmv(s, u);
    if (fighter(u) && u.order === "closed" && u.tray) routes(s, u, pf, stuckNow).forEach(o => {''')
rep('''    scored.sort((a, b) => b.sc - a.sc);
    if (debug) debug''','''    scored.sort((a, b) => b.sc - a.sc);
    if (debug) {   // SECOND diagnostics (lab only)
      const lm = (s.combatLog || []).filter(e => e.kind === "melee" && (e.strikes || []).some(x => x.unit === u.id || x.target === u.id)).pop();
      if (lm) REJ.push({ t: "SECOND", last: lm.round, foes: [...new Set(lm.strikes.filter(x => x.target === u.id || x.unit === u.id).map(x => x.unit === u.id ? x.target : x.unit))].map(id => { const f = s.units[id]; return f ? f.status + ":" + (f.tokens && f.tokens.action || "") : "?"; }), tok: u.tokens.break || 0, now: canStrikeAny(s, u, u), nmoves: scored.filter(x => x.ev.type === "unit/activate").length, fr: +Math.min(99, ...R().onTable(s, u.owner).filter(f => f.id !== u.id).map(f => gap(u, f))).toFixed(1) });
    }
    if (debug) debug''')
rep('''  function prospects(s, u, v, pf, cheap) {''','''  const canStrikeAny = (s, u, v) => foes(s, u.owner).some(o => o.tokens.action !== "flee" && gap(v, o) <= 2 * cmv(s, u) && canStrike(s, u, v, o)) ? 1 : 0;
  function prospects(s, u, v, pf, cheap) {''')
open(p,'w',encoding='utf8',newline='').write(t)
