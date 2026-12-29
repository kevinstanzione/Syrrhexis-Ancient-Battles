// Small changes to weak and strong sample lists: same opponents, sides and seeds for every version.
(() => {
  const J = x => JSON.parse(JSON.stringify(x)), by = SYR_SAMPLES.byId, L = {};
  const LC = { 0: "Lead Captain" };
  const to = (i, u) => l => { l.units[i] = u; }, on = (is, f) => l => is.forEach(i => f(l.units[i]));
  const sw = (is, k, v) => on(is, u => { u.swaps = Object.assign({}, u.swaps, { [k]: v }); });
  const ad = (is, k) => on(is, u => { u.adds = Object.assign({}, u.adds, { [k]: true }); });
  // Aztec load-outs: the same units, armed for a purpose. A melee block = Eagles/Jaguars, Shorn Ones, novices.
  const idx = u => ({ cuauhocelotl: { spear: 0, club: 1, dartB: 2, sh: 3, dartC: 4 }, cuachic: { spear: 0, club: 1, dartB: 2, sh: 3, dartC: 4 }, yaonamicqui: { spear: 0, club: 1, sh: 2 }, quimichtin: { sh: 1 }, yaominqui: { sh: 1 }, yaomotlatqui: { sh: 1 } })[u.unitId];
  const arm = f => l => { let k = 0; l.units.forEach(u => { const x = idx(u); if (!x || x.spear == null) return; const e = !!(u.adds && u.adds[x.sh]); u.counts = {}; const v = typeof f === "function" ? f(u, k++) : f; const n = u.count || 15;
    const M = u.count ? n : u.unitId === "cuachic" ? 12 : 15;
    if (v === "spears") u.counts[x.spear] = 99; if (v === "clubs") u.counts[x.club] = 99;
    if (v === "front spears") u.counts[x.spear] = u.count ? Math.round(n / 3) : M / 3;
    if (v === "half clubs") u.counts[x.club] = Math.ceil(M / 2);
    if (v === "darts" && x.dartB != null) u.counts[x.dartB] = 99; }); };
  const shieldsAll = on => l => l.units.forEach(u => { const x = idx(u); if (!x) return; u.adds = Object.assign({}, u.adds); if (on) u.adds[x.sh] = true; else delete u.adds[x.sh]; });
  const both = (a, b) => l => { a(l); b(l); };
  const V = { "all blades": arm("blades"), "all spears": arm("spears"), "all clubs": arm("clubs"), "blades and darts": arm("darts"), "spears in front, blades behind": arm("front spears"), "half clubs, half blades": arm("half clubs"),
    "each unit its own job": arm((u, k) => ["blades", "clubs", "darts", "spears"][k % 4]), "blades, no shields": both(arm("blades"), shieldsAll(false)), "blades, shields everywhere": both(arm("blades"), shieldsAll(true)) };
  const T = { "aztec-a": V, "aztec-b": V };
  const built = l => SYR_UNITS.buildArmy(l, "p1"), pts = l => built(l).points;
  window.AZL_INFO = []; window.azlAll = [];
  const GA = ["greek-b", "rome-a", "persia-a", "carthage-b", "hittite-a", "barbarians-a", "qin-b", "alexander-b"];
  Object.entries(T).forEach(([src, vs], hi) => {
    const army = NHB_DATA.armies.find(a => a.id === by(src).armyId), names = ["base"].concat(Object.keys(vs));
    names.forEach((n, q) => {
      const l = J(by(src)); if (q) vs[n](l);
      const cu = l.units.map(u => ({ u, r: (army.units.find(x => x.id === u.unitId) || {}).range })).filter(x => x.u.count && x.r && !x.u.src);
      if (q) {
        for (let k = 0; k < 60 && pts(l) > 2000; k++) { const c = cu.filter(x => x.u.count > x.r[0]).sort((a, b) => b.u.count / b.r[1] - a.u.count / a.r[1])[0]; if (!c) break; c.u.count--; }
        for (const u of l.units.slice().reverse()) for (const k of Object.keys(u.chars || {}).reverse()) if (pts(l) > 2000 && !/Commander|Lord|Lead Captain/.test(u.chars[k])) delete u.chars[k];
        for (const u of l.units.slice().reverse()) for (const k of Object.keys(u.chars || {}).reverse()) if (pts(l) > 2000 && !/Commander|Lord/.test(u.chars[k])) delete u.chars[k];
        for (let k = 0; k < 60; k++) { const c = cu.filter(x => x.u.count < x.r[1]).find(x => { x.u.count++; const ok = pts(l) <= 2000; if (!ok) x.u.count--; return ok; }); if (!c) break; }
      }
      l.id = `z-${src}-${q}`; l.name = n; L[l.id] = l; const b = built(l);
      AZL_INFO.push([l.id, n, b.points, b.startMorale, b.warnings.concat(b.skipped).join(";"), l.units.map(u => u.unitId + (u.count ? "x" + u.count : "")).join(" ")]);
      for (let r = 0; r < 3; r++) GA.filter(g => g !== src).forEach((g, gi) => { const sd = 60000 + hi * 1000 + r * 100 + gi; azlAll.push([sd, l.id, g, false, r]); azlAll.push([sd + 50, g, l.id, false, r]); });
    });
  });
  SYR_SAMPLES.byId = i => L[i] ? J(L[i]) : by(i);
  [0, 1, 2].forEach(r => { window['azlRun' + r] = azlAll.filter(j => j[4] === r); });
})();
