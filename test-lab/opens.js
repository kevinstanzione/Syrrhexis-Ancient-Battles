// Light Warriors deployed in Open Order (needs the arm5o AI). Loaded after buffs.js; same seeds as the Closed Order versions.
(() => {
  const J = x => JSON.parse(JSON.stringify(x)), by = SYR_SAMPLES.byId, L = {}, B = {}, real = SYR_UNITS.buildArmy;
  const GA = ["greek-b", "rome-a", "persia-a", "carthage-b", "hittite-a", "barbarians-a", "qin-b", "alexander-b"];
  SYR_UNITS.buildArmy = function (l, ...a) { return real.call(this, B[l.id] ? Object.assign({}, l, { id: B[l.id] }) : l, ...a); };   // the Closed version's weapon change
  window.OPN_INFO = []; window.opnAll = [];
  [["z-aztec-a-1", 60000], ["z-aztec-a-3", 60000], ["b-aztec-a-clubs1", 60000], ["b-rom-0", 72000], ["b-rom-1", 72000], ["b-rom-2", 72000]].forEach(([src, seed]) => {
    const l = J(by(src)), id = "o-" + src; l.name += " (open)"; l.id = id; L[id] = l; B[id] = src; const b = SYR_UNITS.buildArmy(l, "p1");
    OPN_INFO.push([id, l.name, b.points, b.startMorale, b.name, b.units.filter(u => u.type === "Light Warrior" && u.canChooseOrder).length]);
    for (let r = 0; r < 3; r++) GA.forEach((g, gi) => { const sd = seed + r * 100 + gi; opnAll.push([sd, id, g, false, r]); opnAll.push([sd + 50, g, id, false, r]); });
  });
  SYR_SAMPLES.byId = i => L[i] ? J(L[i]) : by(i);
  window.opnRun = opnAll; window.opnSmk = [opnAll[0], opnAll[145]];
})();
