p='variants/second/table/js/aiplay.js'; t=open(p,encoding='utf8').read()
a=t.index("  function canStrike(s, u, v, o) {"); b=t.index("  // How safely it lines up")
t=t[:a]+'''  // It also applies the AI's own tests for declaring a Charge (activation(): distance and odds), so a
  // unit no longer lines up on an enemy it will then refuse to Charge.
  function canStrike(s, u, v, o) {
    const w = Object.assign({}, v, { arrivedRound: null, noChargeRound: null }), s2 = Object.assign({}, s, { units: Object.assign({}, s.units, { [u.id]: w }) });
    const c = chargeLine(s2, w, o); if (!c || !KS.includes("6")) return !!c;
    const d = gap(w, o), allow = c.allowance != null ? c.allowance : 2 * cmv(s, u);
    if (Math.max(d, c.distance || 0) > allow - (c.align ? 1 + M.unwieldy(u) : 0) - 0.25) return false;
    if (o.tokens.action === "flee") return true;
    const odds = power(u) * 1.15 / power(o);   // not the target's Hold token: it is gone by next round
    if (c.side && c.side !== "front") return odds >= (SYR_CHARGE.locked(s, o) ? 0.7 : 0.9);
    const need = profile(s, u).minOdds; return odds >= (2 * cmv(s, o) >= d && !o.isWarmachine ? Math.min(need, 0.85) : need);
  }
'''+t[b:]
open(p,'w',encoding='utf8',newline='').write(t)
