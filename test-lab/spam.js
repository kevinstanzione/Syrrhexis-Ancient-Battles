// Archer spam against foot melee armies, at 1500 and at 2000 points (same pairings, same seeds).
(() => {
  const ARCH = [["mauryan",["dhanvin"]],["egypt",["styw"]],["qin",["kwat-trang"]],["kush",["pdtyw"]]];
  const MEL = [["aztec",["cuauhocelotl","yaonamicqui"]],["egypt",["mnfyt","nhtw-a"]],["sumer",["eren","sub-lugal"]],["hittite",["levy-infantry","hattian-infantry"]],["rome",["legionarius","auxilia"]]];
  const L = {}; window.SPM_INFO = []; window.spmAll = [];
  const build = l => { try { return SYR_UNITS.buildArmy(l, "p1"); } catch (e) { return { err: String(e.message) }; } };
  const make = (kind, [armyId, ids], size) => {
    const id = `${kind}-${armyId}-${size}`, A = NHB_DATA.armies.find(a => a.id === armyId), one = x => build({ name: id, armyId, size, commands: [], units: [x] }).points || 1e9;
    const E = ids.map(i => { const u = A.units.find(z => z.id === i), e = []; if (u.range) for (let c = u.range[1]; c >= u.range[0]; c--) e.push({ unitId: i, count: c, chars: {} }); else (u.comps || [0]).forEach((_, k) => e.push({ unitId: i, comp: k, chars: {} })); return e.map(x => ({ x, p: one(x) })).sort((a, b) => b.p - a.p); });
    const units = []; let pts = 0, go = true; while (go) { go = false; for (const e of E) { const f = e.find(z => pts + z.p <= size); if (f) { units.push(JSON.parse(JSON.stringify(f.x))); pts += f.p; go = true; } } }
    L[id] = { id, name: id, armyId, size, commands: SYR_AIPLAY.armyList(armyId, size).commands || [], units }; const b = build(L[id]); SPM_INFO.push([id, b.points, units.length, (b.warnings || [b.err]).slice(0, 2)]); return id;
  };
  [1500, 2000].forEach(size => { const a = ARCH.map(x => make("s-arch", x, size)), m = MEL.map(x => make("s-mel", x, size));
    a.forEach((x, i) => m.forEach((y, j) => { for (let r = 0; r < 2; r++) { const sd = 95000 + 100 * r + 10 * i + j; spmAll.push([sd, x, y, false], [sd + 50, y, x, false]); } })); });
  const by = SYR_SAMPLES.byId; SYR_SAMPLES.byId = i => L[i] ? JSON.parse(JSON.stringify(L[i])) : by(i);
})();
