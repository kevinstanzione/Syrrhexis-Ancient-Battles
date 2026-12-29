import os
src=open("variants/ship/table/js/aiplay.js",encoding="utf-8",newline="").read().replace("\r\n","\n")
def sub(s,a,b): assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
def fine(s):
    a=s.index("    const aligns = [null];\n"); b=s.index("    return far;\n  }\n",a)
    return s[:a]+'''    // Every turn it could make, not the first that works: a flank or rear beats a front. Turns
    // between the round numbers are tried when none of those lines it up.
    let far = null, bestC = null; const rank = x => x === "rear" ? 2 : x && x !== "front" ? 1 : 0;
    const look = align => {
      const p = SYR_CHARGE.plan(s, u.id, t.id, { align });
      if (p.ok) { const c = { align, side: p.arc || p.side || null, allowance: p.allowance, bumps: p.bumps || [], distance: p.distance }; if (!bestC || rank(c.side) > rank(bestC.side)) bestC = c; }
      else if (!far && /too far/.test(p.fail || "")) far = { align, side: null, allowance: p.allowance, distance: p.distance };
    };
    const off = u.order === "closed" ? norm180(bearing(U.centre(u), U.centre(t)) - u.facing) : 0;
    const turns = l => l.forEach(d => ["L", "R"].forEach(dir => { if (Math.abs(off) < 110 || (off > 0) === (dir === "R")) look({ dir, deg: d }); }));
    look(null);
    if (u.order === "closed") { turns([15, 30, 45]); if (!bestC && !far && Math.abs(off) < 110) turns([5, 10, 20, 25, 35, 40]); }
    if (bestC) return bestC;
'''+s[b:]
def hammer(s):
    # early Charges only when they should pay
    s=sub(s,"        if (ambushWait(s, u) && !fleeing","        if (heavyHorse(u) && s.round < 3 && !fleeing && !SYR_CHARGE.locked(s, n.o) && !theyCan && odds < 1.5) return;   // the hammer waits for the lines to meet\n        if (ambushWait(s, u) && !fleeing")
    s=sub(s,"  const ambushWait = (s, u) =>","  const heavyHorse = u => u.type === \"Cavalry\" && !isLight(u);\n  const ambushWait = (s, u) =>")
    # don't end a move where an enemy can Charge it
    s=sub(s,"laneScore(s, u, pf, v) - crowding(s, u, v);","laneScore(s, u, pf, v) - crowding(s, u, v) - caught(s, u, v, token);")
    s=sub(s,"  // Shooting danger: enemy shooters that can see it","""  // Heavy cavalry gives up its Charge (and may be caught with a Run token) when it ends inside an
  // enemy's Charge reach: a player keeps it outside theirs and inside its own.
  function caught(s, u, v, token) {
    if (!heavyHorse(u) || s.round >= 6) return 0;
    let c = 0;
    foes(s, u.owner).forEach(o => {
      if (o.tokens.action === "flee" || o.isWarmachine || SYR_CHARGE.locked(s, o) || power(o) < 0.4 * power(u)) return;
      const th = chargeThreat(s, o, v); if (!th || guess(gap(v, o)) > th.reach + 0.5) return;
      c = Math.max(c, Math.min(1, power(o) / power(u)) * th.factor);
    });
    return c * (token === "run" ? 1 : token === "hold" ? 0.45 : 0.6);
  }
  // Shooting danger: enemy shooters that can see it""")
    return s
for n,f in (("fine",fine),("hammer",hammer),("both",lambda s:hammer(fine(s)))):
    os.makedirs(f"variants/{n}/table/js",exist_ok=True); open(f"variants/{n}/table/js/aiplay.js","w",encoding="utf-8",newline="").write(f(src)); print(n)
