// Extreme 2000-point lists: only the named units, as many as fit, checked by the builder's own rules.
(() => {
  // Bow price variants: sample lists that no longer fit lose models from their shooters, then crew and characters.
  window.TRIMMED = []; if (/\/v\/bow/.test(location.pathname)) SYR_SAMPLES.lists.forEach(l => {
    const A = NHB_DATA.armies.find(a => a.id === l.armyId), pts = () => SYR_UNITS.buildArmy(l, "p1").points, p0 = pts(); if (p0 <= l.size) return;
    const def = s => (s.src === "mercs" ? NHB_DATA.mercs : A).units.find(u => u.id === s.unitId) || NHB_DATA.mercs.units.find(u => u.id === s.unitId);
    const shoots = s => Object.values(def(s).weapons || {}).some(w => /\d{2}[”"]/.test(w[0]));
    const S = l.units.filter(shoots); let go = true;
    while (pts() > l.size && go) { go = false; for (const s of S) { const u = def(s); if (u.range && (s.count || u.range[0]) > u.range[0]) { s.count = (s.count || u.range[0]) - 1; go = true; if (pts() <= l.size) break; } } }
    for (const s of S) { const u = def(s); if (pts() > l.size && u.comps) { let best = s.comp || 0; u.comps.forEach((c, k) => { if (c[0] * c[1] < u.comps[best][0] * u.comps[best][1]) best = k; }); s.comp = best; } }
    for (const s of l.units.slice().reverse()) for (const k of Object.keys(s.chars || {})) if (pts() > l.size && k !== "0" && !/Commander|Army/.test(s.chars[k])) delete s.chars[k];
    for (const s of l.units.slice().reverse()) for (const k of Object.keys(s.chars || {})) if (pts() > l.size && !/Commander|Army|Captain/.test(s.chars[k])) delete s.chars[k];
    while (pts() > l.size && l.units.length > 4) { const c = l.units.map((s, i) => [i, SYR_UNITS.buildArmy(Object.assign({}, l, { units: [s] }), "p1").points]).filter(([i]) => !Object.values(l.units[i].chars || {}).some(z => /Commander|Army/.test(z))).sort((a, b) => a[1] - b[1])[0]; l.units.splice(c[0], 1); }
    TRIMMED.push([l.id, p0, pts()]);
  });
  const DEF = [
    ["x-phalanx-alexander","alexander",["pezhetairoi","argyraspides"]],["x-phalanx-greek","greek",["hoplitai","hieros-lochos"]],["x-phalanx-carthage","carthage",["lbym","am-qrthdst"]],
    ["x-heavycav-alexander","alexander",["hetairoi","thessaloi-hippeis"]],["x-heavycav-persia","persia",["asabara","baxtriya"]],["x-heavycav-carthage","carthage",["equites-galli","equites-campani"]],
    ["x-lightcav-qin","qin",["gajs-sreq"]],["x-lightcav-persia","persia",["saka","asagartiya"]],
    ["x-chariots-assyria","assyria",["assyrian-chariots"]],["x-chariots-hittite","hittite",["hattian-chariots","allied-chariots"]],
    ["x-elephants-mauryan","mauryan",["hastin"]],["x-elephants-carthage","carthage",["plm"]],
    ["x-engines-rome","rome",["scorpio","carroballista"]],["x-engines-alexander","alexander",["oxybeleis"]],
    ["x-archers-mauryan","mauryan",["dhanvin"]],["x-archers-qin","qin",["kwat-trang"],["dzen-phong"]],
    ["x-skirmish-aztec","aztec",["yaominqui","yaonamicqui"]],["x-skirmish-barbarians","barbarians",["gaisarioi","jungoz"]],["x-ambush-aztec","aztec",["yaomotlatqui"]],
    ["x-elite-rome","rome",["veteranus","legionarius"],["auxilia"]],["x-horde-barbarians","barbarians",["agrestes"]],["x-horde-egypt","egypt",["nfrw"]],
  ];
  const build = l => { try { return SYR_UNITS.buildArmy(l, "p1"); } catch (e) { return { err: String(e.message) }; } };
  window.EXTREME = {}; window.EXTREME_INFO = [];
  DEF.forEach(([id, armyId, ids, fill]) => {
    const A = NHB_DATA.armies.find(a => a.id === armyId), us = ids.map(i => A.units.find(u => u.id === i));
    // every size of every unit, biggest first
    const mk = u => { const e = [];
      if (u.range) for (let c = u.range[1]; c >= u.range[0]; c--) e.push({ unitId: u.id, count: c, chars: {} });
      else (u.comps || [0]).forEach((_, i) => e.push({ unitId: u.id, comp: i, chars: {} }));
      return e.map(x => ({ x, p: build({ name: id, armyId, size: 2000, commands: [], units: [x] }).points || 1e9 })).sort((a, b) => b.p - a.p); };
    const entries = us.map(mk);
    const list = { id, name: id, armyId, size: 2000, commands: [], units: [] }; let pts = 0, go = true;
    while (go && list.units.length < 40) { go = false; for (const e of entries) { const f = e.find(z => pts + z.p <= 2000); if (f) { list.units.push(JSON.parse(JSON.stringify(f.x))); pts += f.p; go = true; } } }
    (fill || []).forEach(i => { const f = mk(A.units.find(u => u.id === i)).find(z => pts + z.p <= 2000); if (f) { list.units.push(f.x); pts += f.p; } });
    list.commands = (SYR_AIPLAY.armyList(armyId, 2000).commands || []);
    const b = build(list); EXTREME[id] = list; EXTREME_INFO.push([id, b.points, list.units.length + " units", (b.warnings || [b.err]).slice(0, 3)]);
  });
  const by = SYR_SAMPLES.byId; SYR_SAMPLES.byId = i => EXTREME[i] ? JSON.parse(JSON.stringify(EXTREME[i])) : by(i);
  const GA = ["rome-a", "greek-b", "assyria-a", "mauryan-b", "persia-a", "barbarians-a"];   // balanced opponents
  window.extJobs = []; window.extSmoke = [];
  DEF.forEach(([id], i) => { extSmoke.push([3000 + i, id, GA[i % 6], false]); GA.forEach((g, k) => { extJobs.push([3000 + 10 * i + k, id, g, false]); extJobs.push([3000 + 10 * i + k, g, id, false]); }); });
  window.extEngines = extJobs.filter(j => /engines/.test(j[1] + j[2]));
  // The same engine armies with the smallest crews (#102: extra Engineers add no shots).
  window.extEngMin = [];
  [["x-engmin-rome","rome","scorpio"],["x-engmin-alexander","alexander","oxybeleis"]].forEach(([id, armyId, uid], i) => {
    const u = NHB_DATA.armies.find(a => a.id === armyId).units.find(x => x.id === uid), one = { unitId: uid, count: u.range[0], chars: {} };
    const p = build({ name: id, armyId, size: 2000, commands: [], units: [one] }).points, n = Math.floor(2000 / p);
    EXTREME[id] = { id, name: id, armyId, size: 2000, commands: (SYR_AIPLAY.armyList(armyId, 2000).commands || []), units: Array.from({ length: n }, () => JSON.parse(JSON.stringify(one))) };
    const b = build(EXTREME[id]); EXTREME_INFO.push([id, b.points, n + " units", (b.warnings || [b.err]).slice(0, 3)]);
    GA.forEach((g, k) => { extEngMin.push([4000 + 10 * i + k, id, g, false]); extEngMin.push([4000 + 10 * i + k, g, id, false]); });
  });
  // Fewer small-crew engines for the same 2000 points: which price per engine makes it even?
  window.extEngPrice = [];
  [22, 17, 13].forEach((n, j) => ["x-engmin-rome", "x-engmin-alexander"].forEach((b, i) => {
    const id = b.replace("engmin", "eng" + n), L = JSON.parse(JSON.stringify(EXTREME[b])); L.id = L.name = id; L.units = L.units.slice(0, n); EXTREME[id] = L;
    GA.forEach((g, k) => { const q = [5000 + 100 * j + 10 * i + k, id, g, false]; extEngPrice.push(k % 2 ? q : [q[0], g, id, false]); });
  }));
  // Smallest-crew armies of each engine at the current prices, as many as fit.
  window.extEngNew = [];
  [["x-engnew-scorpio","rome","scorpio"],["x-engnew-oxybeleis","alexander","oxybeleis"],["x-engnew-carro","rome","carroballista"]].forEach(([id, armyId, uid], i) => {
    const u = NHB_DATA.armies.find(a => a.id === armyId).units.find(x => x.id === uid), one = { unitId: uid, count: u.range[0], chars: {} };
    const p = build({ name: id, armyId, size: 2000, commands: [], units: [one] }).points, n = Math.floor(2000 / p);
    EXTREME[id] = { id, name: id, armyId, size: 2000, commands: (SYR_AIPLAY.armyList(armyId, 2000).commands || []), units: Array.from({ length: n }, () => JSON.parse(JSON.stringify(one))) };
    GA.forEach((g, k) => { extEngNew.push([6000 + 10 * i + k, id, g, false]); extEngNew.push([6000 + 10 * i + k, g, id, false]); });
  });
  window.extOvl = extEngNew.filter(j => [6011, 6002, 6003].includes(j[0]));
  { const r = extJobs.filter(j => !/engines/.test(j[1] + j[2])); [0, 1, 2].forEach(q => { window["extRest" + q] = r.filter((_, k) => k % 3 === q); }); }
  window.extArch = extJobs.filter(j => /archers/.test(j[1] + j[2]));
  // Archer armies cut to what 2000 points would buy if the archers cost more: drop units from the end.
  window.extArchCut = {}; [["x-archers-qin"], ["x-archers-mauryan"]].forEach(([id]) => { [0.77, 0.63].forEach(k => { const l = JSON.parse(JSON.stringify(EXTREME[id])), nid = id + "-cut" + Math.round(k * 100); l.id = l.name = nid;
    const full = build(l).points; while (l.units.length > 1 && build(l).points > full * k + 60) l.units.pop(); EXTREME[nid] = l; EXTREME_INFO.push([nid, build(l).points, l.units.length + " of " + EXTREME[id].units.length + " units"]);
    const q = "extCut" + Math.round(k * 100); window[q] = (window[q] || []).concat(extArch.filter(j => j[1] === id || j[2] === id).map(j => j.map(z => z === id ? nid : z))); }); });
  [0, 1, 2, 3].forEach(q => { window["extBal" + q] = window["balJobs" + q]; });
  { const L = SYR_SAMPLES.lists.map(l => l.id); window.extTrim = L.filter((_, i) => i % 2 === 0).map((a, i) => [7000 + i, a, L[i * 2 + 1], false]); }
})();
