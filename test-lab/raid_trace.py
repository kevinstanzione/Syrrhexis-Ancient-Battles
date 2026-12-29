# adds the raid trace (only with &trace=1) to a variant: posts what happened to Scouts/Ambushers to out/KEY.trace
import sys
p=f"variants/{sys.argv[1]}/table/js/aiplay.js"; t=open(p,encoding='utf-8').read(); assert 'RAIDTRACE' not in t
a="  // Before its own action at a quiet moment, the AI may play a Command card.\n  function next(s, who, shared) {\n"
assert t.count(a)==1
t=t.replace(a,"""  // RAIDTRACE (lab only, &trace=1): where Scouts and Ambushers stand each time a unit acts, and the logs at the end.
  const TR = typeof location !== "undefined" && new URLSearchParams(location.search).get("trace") ? { last: null, rows: [] } : null;
  function trace(s) {
    TR.last = s; if (s.phase !== "activation" || !s.turn || !s.turn.activating) return;
    const u = s.units[s.turn.activating]; if (!u || !["scout", "ambush"].includes(u.deployedAs)) return;
    const c = U.centre(u); TR.rows.push({ r: s.round, u: u.id, x: +c.x.toFixed(1), y: +c.y.toFixed(1), f: Math.round(u.facing), dmg: u.damage || 0, near: nearest(s, u).slice(0, 4).map(n => [n.o.name, n.o.type, +n.d.toFixed(1), arcFrom(n.o, u), chargeThreat(s, n.o, u) && chargeThreat(s, n.o, u).reach >= n.d ? "canCharge" : "", SYR_CHARGE.locked(s, n.o) ? "locked" : "", +(power(u) * 1.15 / power(n.o)).toFixed(2)]), ground: [...M.groundsUnder(s, u)] });
  }
  function traceEnd() {
    const s = TR.last; if (!s) return; const q = new URLSearchParams(location.search);
    const nm = {}; Object.values(s.units).forEach(u => { nm[u.id] = [u.name, u.owner, u.deployedAs, u.status]; });
    const slim = JSON.stringify({ seed: s.seed, armies: ["p1", "p2"].map(p => s.players[p].army.name || s.players[p].army.id), nm, rows: TR.rows, combat: s.combatLog || [], charge: s.chargeLog || [], morale: s.moraleLog || [] }, (k, v) => ["models", "steps", "dice", "rolls"].includes(k) ? undefined : v);
    fetch("/save/" + q.get("key") + ".trace", { method: "POST", body: slim }); TR.rows = []; TR.last = null;
  }
"""+a+"    if (TR && s) trace(s);\n")
b="debug: on => { debug = on ? [] : null;"; assert t.count(b)==1
t=t.replace(b,"debug: on => { if (TR && !on) traceEnd(); debug = on ? [] : null;")
open(p,'w',encoding='utf-8',newline='').write(t)
