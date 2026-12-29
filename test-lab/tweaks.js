// Small changes to weak and strong sample lists: same opponents, sides and seeds for every version.
(() => {
  const J = x => JSON.parse(JSON.stringify(x)), by = SYR_SAMPLES.byId, L = {};
  const LC = { 0: "Lead Captain" };
  const to = (i, u) => l => { l.units[i] = u; }, on = (is, f) => l => is.forEach(i => f(l.units[i]));
  const sw = (is, k, v) => on(is, u => { u.swaps = Object.assign({}, u.swaps, { [k]: v }); });
  const ad = (is, k) => on(is, u => { u.adds = Object.assign({}, u.adds, { [k]: true }); });
  const T = {
    "aztec-a": { shields: l => { ad([6, 7], 2)(l); ad([9, 10], 1)(l); }, "slings for Shorn Ones": to(5, { unitId: "yaominqui", count: 15, chars: LC }), "slings for melee skirmishers": to(7, { unitId: "yaominqui", count: 12, chars: LC }), "ambushers for melee skirmishers": to(7, { unitId: "yaomotlatqui", count: 10, chars: { 0: "Skirmish Captain" } }), clubs: l => { [0, 1, 2, 4, 5].forEach(i => { l.units[i].counts = { 1: 6 }; }); } },
    "egypt-b": { "archers for spearmen": to(1, { unitId: "styw", comp: 0, swaps: { 0: 1 }, chars: LC }), "chariots for spearmen": to(1, { unitId: "snnw", comp: 0, chars: {} }), "javelins for levy": to(6, { unitId: "phrrw", count: 12, chars: LC }), khopesh: sw([0, 1], 0, 1) },
    "hittite-b": { "archers for spearmen": to(3, { unitId: "hattian-archers", comp: 0, chars: LC }), "javelins for levy": to(1, { unitId: "hattian-peltasts", count: 12, chars: LC }), "chariots for spearmen": to(3, { unitId: "hattian-chariots", comp: 0 }), axes: sw([2, 3, 4], 0, 3) },
    "rome-b": { "archers for Auxilia": to(3, { unitId: "sagittarius", comp: 0, swaps: { 0: 1 }, chars: LC }), "javelin Auxilia": sw([1, 2, 3], 0, 1), "legionaries for Auxilia and Thracians": l => { l.units[3] = { unitId: "legionarius", comp: 0, chars: {} }; l.units.splice(5, 1); }, "archers for cavalry": to(6, { unitId: "sagittarius", comp: 0, swaps: { 0: 1 }, chars: LC }) },
    "sumer-a": { "slings for levy": to(6, { unitId: "lu-dalus", count: 12, chars: LC }), "archers for Šub-lugal": to(4, { unitId: "lu-gespan", comp: 0, swaps: { 0: 1 }, chars: LC }), "Martu for spearmen": to(2, { unitId: "martu", comp: 0, chars: LC }), "wagons for Šub-lugal": to(4, { unitId: "gigir", comp: 0, chars: {} }) },
    "kush-a": { "spears for marksmen": to(5, { unitId: "ahawtyw", comp: 0, adds: { 0: true }, chars: LC }), "levy for marksmen": to(5, { unitId: "djamw", comp: 0, chars: LC }), "cavalry for marksmen": to(5, { unitId: "ssmtyw", comp: 0, chars: LC }), "ambushers for archer-spearmen": to(2, { unitId: "mswsw", comp: 0, chars: LC }) },
    "mauryan-b": { "spearmen for archers": to(1, { unitId: "carmin", comp: 1, chars: LC }), "levies for forest tribes": to(8, { unitId: "sreni", comp: 0, chars: LC }), "elephants for levies": to(6, { unitId: "hastin", comp: 0, chars: {} }), "javelin elephants": sw([10], 1, 2) },
    "assyria-a": { "bow chariots": sw([7, 8, 9], 0, 0), "spearmen for chariots": to(8, { unitId: "assyrian-spearmen", comp: 1, chars: LC }), "Gurrāyū for slingers": to(4, { unitId: "assyrian-gurreans", comp: 1, chars: LC }), "pavise archers for spearmen": to(1, { unitId: "assyrian-pavise-teams", comp: 0, chars: LC }) },
  };
  const built = l => SYR_UNITS.buildArmy(l, "p1"), pts = l => built(l).points;
  window.TWK_INFO = []; window.twkAll = [];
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
      l.id = `t-${src}-${q}`; l.name = n; L[l.id] = l; const b = built(l);
      TWK_INFO.push([l.id, n, b.points, b.startMorale, b.warnings.concat(b.skipped).join(";"), l.units.map(u => u.unitId + (u.count ? "x" + u.count : "")).join(" ")]);
      for (let r = 0; r < 2; r++) GA.filter(g => g !== src).forEach((g, gi) => { const sd = 50000 + hi * 1000 + r * 100 + gi; twkAll.push([sd, l.id, g, false, r]); twkAll.push([sd + 50, g, l.id, false, r]); });
    });
  });
  SYR_SAMPLES.byId = i => L[i] ? J(L[i]) : by(i);
  window.twkRun0 = twkAll.filter(j => j[4] === 0); window.twkRun1 = twkAll.filter(j => j[4] === 1); window.twkNone = [];
  { const want = ["t-aztec-a-0", "t-aztec-a-2", "t-hittite-b-0", "t-hittite-b-1", "t-hittite-b-2", "t-sumer-a-0", "t-sumer-a-1"], J = twkRun0.filter(j => want.includes(j[1]) || want.includes(j[2]));
    window.twkMore = []; for (let r = 0; r < 4; r++) J.forEach(j => twkMore.push([j[0] + 40000 + r * 100, j[1], j[2], false, r])); }
})();
