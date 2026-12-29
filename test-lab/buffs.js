// Low-Accuracy swap weapons, as they are and with +1 or +2 Accuracy. Loaded after aztecs.js.
(() => {
  const J = x => JSON.parse(JSON.stringify(x)), by = SYR_SAMPLES.byId, L = {}, B = {};
  const GA = ["greek-b", "rome-a", "persia-a", "carthage-b", "hittite-a", "barbarians-a", "qin-b", "alexander-b"];
  window.BUF_INFO = []; window.bufAll = [];
  const add = (id, name, l, buff, seed) => { l.id = id; l.name = name; L[id] = l; B[id] = buff; const b = SYR_UNITS.buildArmy(l, "p1");
    BUF_INFO.push([id, name, b.points, b.startMorale, b.warnings.concat(b.skipped).join(";"), b.units.map(u => Object.keys(buff || {}).filter(k => u.stats.weapons[k]).map(k => u.name + " " + k + " A" + u.stats.weapons[k].accuracy).join()).filter(Boolean).join(" | ")]);
    for (let r = 0; r < 3; r++) GA.forEach((g, gi) => { const sd = seed + r * 100 + gi; bufAll.push([sd, id, g, false, r]); bufAll.push([sd + 50, g, id, false, r]); }); };
  // Every unit of a listed army gets the change, for its own lists only.
  const real = SYR_UNITS.buildArmy;
  SYR_UNITS.buildArmy = function (l, ...a) { const r = real.call(this, l, ...a), f = B[l.id]; if (f) r.units.forEach(u => Object.entries(f).forEach(([k, n]) => { const w = u.stats.weapons[k]; if (w) u.stats.weapons[k] = Object.assign({}, w, { accuracy: String(+w.accuracy + n) }); })); return r; };
  const Q = "Quauhol\u014dlli";
  ["aztec-a", "aztec-b"].forEach((s, hi) => { const club = Object.keys(by("z-" + s + "-3").units[0].counts).length ? 3 : 3;
    add(`b-${s}-clubs1`, "all clubs, +1 Accuracy", J(by(`z-${s}-3`)), { [Q]: 1 }, 60000 + hi * 1000); add(`b-${s}-job1`, "each unit its own job, clubs +1 Accuracy", J(by(`z-${s}-7`)), { [Q]: 1 }, 60000 + hi * 1000); });
  const sw = (src, uid, k, v) => { const l = J(by(src)); l.units.forEach(u => { if (uid.includes(u.unitId)) u.swaps = Object.assign({}, u.swaps, { [k]: v }); }); return l; };
  const hz = ["hattian-infantry", "hattian-royal-guard", "royal-retinue"], HZ = "\u1e2aa.Zi.In";
  const wn = (src, uid, k) => { const u = SYR_UNITS.buildArmy(J(by(src)), "p1").units.length, a = NHB_DATA.armies.find(x => x.id === by(src).armyId).units.find(x => x.id === uid); return Object.keys(a.weapons).find(n => n.normalize("NFD").replace(/[^A-Za-z.]/g, "") === k); };
  add("b-hit-0", "spears", J(by("hittite-b")), null, 71000); add("b-hit-1", "axes", sw("hittite-b", hz, 0, 3), null, 71000);
  const ax = wn("hittite-b", "hattian-infantry", "Ha.Zi.In"); add("b-hit-2", "axes +1", sw("hittite-b", hz, 0, 3), { [ax]: 1 }, 71000); add("b-hit-3", "axes +2", sw("hittite-b", hz, 0, 3), { [ax]: 2 }, 71000);
  const cl = wn("rome-b", "auxilia", "Clava");
  add("b-rom-0", "spears", sw("rome-b", ["auxilia"], 0, 0), null, 72000); add("b-rom-1", "maces", sw("rome-b", ["auxilia"], 0, 3), null, 72000); add("b-rom-2", "maces +1", sw("rome-b", ["auxilia"], 0, 3), { [cl]: 1 }, 72000); add("b-rom-3", "maces +2", sw("rome-b", ["auxilia"], 0, 3), { [cl]: 2 }, 72000);
  SYR_SAMPLES.byId = i => L[i] ? J(L[i]) : by(i);
  [0, 1, 2].forEach(r => { window["bufRun" + r] = bufAll.filter(j => j[4] === r); });
})();
