import os,re
def sub(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
# overlap fix in the lab's faster movement copy
p="variants/_fast/table/js/movement.js"; s=open(p,encoding="utf-8",newline="").read()
if "hit && !still" not in s: open(p,"w",encoding="utf-8",newline="").write(sub(s,"if (hit) end.add(`would end on top","if (hit && !still) end.add(`would end on top"))
p="drill.js"; s=open(p,encoding="utf-8",newline="").read()
if "meleeChoices" not in s:
    s=sub(s,'c=own.length?own:VS.p1.next(s,"p1",true);}','c=own.length?own:VS.p1.next(s,"p1",true);if(c&&c[0]&&c[0].type==="melee/resolve"){const m=s.turn.combat.melees.find(x=>x.id===c[0].payload.melee),ch={};["p1","p2"].forEach(q=>VS[q].meleeChoices&&Object.assign(ch,VS[q].meleeChoices(s,m,q)));c=[{type:"melee/resolve",payload:{melee:m.id,choices:ch},say:"resolves a Melee"},c[0]];}}')
    open(p,"w",encoding="utf-8",newline="").write(s)
src=open("variants/ship/table/js/aiplay.js",encoding="utf-8",newline="").read().replace("\r\n","\n")
HELP='''  // How well a unit's melee weapons suit an enemy: the chance that one attack does Damage to it, over
  // that of a plain weapon (Accuracy 5, Strength 5). A Mixed Unit's models count by what each carries.
  function dmgChance(w, o) {
    const C = SYR_COMBAT, a = w.ability || "", num = r => +((r.exec(a) || [])[1] || 0), arm = C.armorNow(o, { kind: "melee", strength: +w.strength || 0 }).value;
    const cl = num(/Cleaving Blade \\((\\d+)\\)/), str = (+w.strength || 0) + (cl && (o.type === "Elephant" || arm < cl) ? 2 : 0) - (/-1 Strength against Armor 3 or Greater/.test(a) && arm >= 3 ? 1 : 0);
    const P = v => { const t = C.table(v); return (7 - t.need) / 6 * (1 + 0.1 * t.gain); };
    const sv = C.saveNeed(arm - (/against units with a Shield/i.test(a) && !o.stats.shield ? 0 : num(/Sunder \\((\\d+)\\)/)) - (/Thrusting Blade/.test(a) ? 1 : 0));
    return P(+w.accuracy || 0) * P(str) * (sv ? (sv - 1) / 6 : 1);
  }
  const PLAIN = { accuracy: 5, strength: 5, ability: "" };
  function edge(u, o) {
    const ws = SYR_MELEE.meleeWeapons(u).filter(w => !/can only (?:use|be used) on Charge/i.test(w.ability)); if (!ws.length) return 0.5;
    const kit = u.stats.kitWeapons || [], ms = (u.models || []).slice(0, u.order === "closed" ? u.files || 99 : 99).filter(m => m.kit), long = l => l.sort((a, b) => b.length - a.length)[0];
    let v;
    if (ms.length) v = ms.reduce((a, m) => { const w = long(ws.filter(x => m.kit.includes(x.name))) || long(ws.filter(x => !kit.includes(x.name))); return a + (w ? dmgChance(w, o) : 0); }, 0) / ms.length;
    if (ms.length) v = Math.max(v, ...ws.filter(w => !kit.includes(w.name)).map(w => dmgChance(w, o)));   // or all of them with the sidearm
    else v = Math.max(...ws.map(w => dmgChance(w, o)));
    return v / Math.max(0.01, dmgChance(PLAIN, o));
  }
  // Odds of `u` against `o` in melee: fighting power, and how each side's weapons suit the other's armor.
  const odds2 = (u, o) => power(u) / power(o) * Math.pow(Math.max(0.4, Math.min(2.5, edge(u, o) / Math.max(0.05, edge(o, u)))), ARMK);
  // Which weapon each of `who`'s units fights a Melee with, and which enemy it strikes: the most Damage
  // expected (for how much that enemy has left), a longer weapon (it strikes first) worth a little more,
  // and a Parrying Blade on Hold worth the Damage it should turn aside.
  function meleeChoices(s, m, who) {
    const X = SYR_MELEE, out = {};
    m.units.map(id => s.units[id]).filter(u => u && u.status === "table" && u.owner === who).forEach(u => {
      const en = SYR_CHARGE.enemiesInContact(s, u), ws = X.usable(s, u).filter(w => !w.problem); if (!en.length || !ws.length) return;
      const hit = (a, w, t) => {
        const ks = X.kitStrikes(s, a, w), all = X.usable(s, a).filter(x => !x.problem);
        const list = ks ? all.filter(x => ks.byWeapon[x.name]) : [w].concat(X.conjunctionWith(s, a, w.name), X.rankPartners(s, a, w.name));
        return list.reduce((sum, x) => { const n = (ks ? ks.byWeapon[x.name] : X.attackers(s, a, x)) * X.perModel(s, a, x);
          const acc = X.meleeAccMods(s, a, t).reduce((q, y) => q + y.v, 0) - (/With Shield equipped: -1 Accuracy/i.test(x.ability) && a.stats.shield ? 1 : 0), st = X.meleeStrMods(s, a, t).reduce((q, y) => q + y.v, 0);
          return sum + n * dmgChance({ accuracy: +x.accuracy + acc, strength: +x.strength + st, ability: x.ability }, t); }, 0);
      };
      let best = null;
      en.forEach(t => {
        const dw = X.usable(s, t).filter(x => !x.problem).sort((a, b) => b.length - a.length)[0], back = dw ? hit(t, dw, u) : 0, left = Math.max(1, t.stats.health.hp - (t.damage || 0));
        ws.forEach(w => {
          const d = hit(u, w, t), first = dw ? (w.length > dw.length ? 1.12 : w.length < dw.length ? 0.9 : 1) : 1;
          const parry = /Parrying Blade/.test(w.ability || "") && u.tokens.action === "hold" ? 0.17 * back : 0;
          const sc = (d * first + parry) * (1 + 0.3 * Math.min(1, d / left)) + (en[0] === t ? 0.05 : 0) + 0.001 * w.length;
          if (!best || sc > best.sc) best = { sc, weapon: w.name, target: t.id };
        });
      });
      if (best) out[u.id] = { weapon: best.weapon, target: best.target };
    });
    return out;
  }
'''
def build(name,k):
    s=sub(src,"  // Weights by role. aggr:",f"  const ARMK = {k};\n"+HELP+"  // Weights by role. aggr:")
    if k:
        s=sub(s,"Math.max(0, power(o) / mine - 0.9)","Math.max(0, power(o) / mine * odds2(o, u) * power(u) / power(o) - 0.9)")
        s=sub(s,"return Math.min(2, power(u) / power(o)) * chase","return Math.min(2, odds2(u, o)) * chase")
        s=sub(s,"const g = guess(gap(v, o)), odds = power(u) / power(o);","const g = guess(gap(v, o)), odds = odds2(u, o);")
        s=sub(s,"odds = power(u) * 1.15 / power(o) *","odds = odds2(u, o) * 1.15 *")
        s=sub(s,"ratio = power(o) / power(u) *","ratio = odds2(o, u) *")
        s=sub(s,"const odds = power(u) * 1.15 / power(n.o) *","const odds = odds2(u, n.o) * 1.15 *")
    s=sub(s,"payload: { melee: m.id, choices: {} }, say","payload: { melee: m.id, choices: Object.assign({}, ...[\"p1\", \"p2\"].filter(mine).map(q => meleeChoices(s, m, q))) }, say")
    s=sub(s,"return { activation, moveToward,","return { meleeChoices, edge, activation, moveToward,")
    d=f"variants/{name}/table/js"; os.makedirs(d,exist_ok=True); open(d+"/aiplay.js","w",encoding="utf-8",newline="").write(s)
build("pick",0); build("arm5",0.5); build("arm10",1.0)
