// Weapon swap tests: the same army, opponents and seeds; only one unit type's weapon changes.
(() => {
  const J = x => JSON.parse(JSON.stringify(x)), by = SYR_SAMPLES.byId, L = {};
  const pts = l => SYR_UNITS.buildArmy(l, "p1").points;
  const H = [
    ["egypt", "egypt-a", ["snnw"], 2, l => l],
    ["hittite", "hittite-a", ["hattian-chariots"], 3, l => l],
    ["assyria", "assyria-a", ["assyrian-chariots", "assyrian-royal-chariot"], 2, l => l],
    ["persia", "persia-b", ["ratha"], 2, l => { l.units = l.units.filter(u => !/ratha-apaxsa|takabara/.test(u.unitId)).concat([{ unitId: "ratha", comp: 0, chars: {} }, { unitId: "ratha", comp: 1, chars: {} }]); return l; }],
    ["qin", "qin-b", ["lengs", "kaq-lengs-retinue"], 2, l => l],
    ["mauryan", "mauryan-a", ["hastin", "rajahastin-retinue"], 3, l => l],
    ["alexander", "alexander-b", ["elephantes"], 3, l => { l.units = l.units.filter(u => !/oxybeleis|tarantinoi/.test(u.unitId)).concat([{ unitId: "elephantes", comp: 0, adds: { 0: true }, chars: {} }]); return l; }],
  ];
  const GA = ["rome-a", "greek-b", "assyria-b", "mauryan-b", "persia-a", "barbarians-a"];
  window.SWP_INFO = []; window.swpAll = [];
  H.forEach(([k, src, ids, n, f], hi) => {
    const base = f(J(by(src))), units = NHB_DATA.armies.find(a => a.id === base.armyId).units;
    const mk = q => { const l = J(base); l.id = l.name = `w-${k}-${q}`; l.units.forEach(u => { if (ids.includes(u.unitId)) { const o = units.find(x => x.id === u.unitId).opts.findIndex(z => z.kind === "swap"); u.swaps = Object.assign({}, u.swaps, { [o]: q }); } }); return l; };
    // the dearest version must fit: the same characters come off every version
    const worst = () => Math.max(...Array.from({ length: n }, (_, q) => pts(mk(q))));
    for (const u of base.units) for (const c of Object.keys(u.chars || {}).reverse()) if (worst() > 2000 && c !== "0") delete u.chars[c];
    for (const u of base.units) if (worst() > 2000 && !/Commander/.test((u.chars || {})[0] || "Commander")) delete u.chars[0];
    for (let q = 0; q < n; q++) { const l = L[`w-${k}-${q}`] = mk(q), b = SYR_UNITS.buildArmy(l, "p1"); SWP_INFO.push([l.id, b.points, l.units.length, b.warnings.concat(b.skipped).join(";")]); }
    for (let r = 0; r < 9; r++) GA.forEach((g, gi) => { for (let q = 0; q < n; q++) { const sd = 30000 + hi * 1000 + r * 100 + gi, id = `w-${k}-${q}`; swpAll.push([sd, id, g, false, r]); swpAll.push([sd + 50, g, id, false, r]); } });
  });
  SYR_SAMPLES.byId = i => L[i] ? J(L[i]) : by(i);
  [0, 1, 2].forEach(r => { window["swpRun" + r] = swpAll.filter(j => j[4] === r); });
  window.swpChar = swpAll.filter(j => j[4] >= 3 && /w-(egypt|hittite|assyria|persia)-/.test(j[1] + j[2]));
  window.swpSmoke = swpAll.filter((j, i) => j[4] === 0 && j[0] % 100 === 0);
})();
