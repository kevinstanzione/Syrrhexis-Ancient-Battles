p='variants/second/table/js/aiplay.js'; t=open(p,encoding='utf8').read()
a='''      if (f) out.push({ type: "melee/move", payload: { melee: m.id, kind: "push", unit: u.id, target: f.id, dist: 2, followUp: true }, say: `${u.name} Pushes ${f.name}` });'''
assert t.count(a)==1
t=t.replace(a,'''      // SECOND: a mounted unit that is winning lets the enemy go and Charges it again next round (+2 Strength), instead of staying locked.
      const again = KS.includes("3") && f && s.round < 6 && role(u) === "mounted" && f.order === "closed" && SYR_CHARGE.enemiesInContact(s, u).length === 1 && power(u) >= power(f);
      if (f) out.push({ type: "melee/move", payload: { melee: m.id, kind: "push", unit: u.id, target: f.id, dist: 2, followUp: !again }, say: `${u.name} Pushes ${f.name}${again ? " and stands off to Charge again" : ""}` });''')
open(p,'w',encoding='utf8',newline='').write(t)
