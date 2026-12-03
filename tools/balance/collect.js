// Run in a table tab (same origin as the runner tabs). Reads the round robin results from
// localStorage and returns them shrunk to a JSON string small enough to copy out:
// per game (no unit list) and per unit summed over games. tools/balance/report.py reads it.
// Usage: set window.COLLECT = ["bal2-0", "bal2-1"] (or "bal3-2000-0" ...) first.
(() => {
  const keys = window.COLLECT || ["bal2-0", "bal2-1"];
  const recs = keys.flatMap(k => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { return []; } });
  const games = [], units = {};
  recs.forEach(r => {
    if (r.crash || !r.units) { games.push({ a: r.a, b: r.b, seed: r.seed, crash: r.crash || "no units" }); return; }
    const start = {}, side = {};
    r.units.forEach(u => { start[u.army] = (start[u.army] || 0) + u.contrib; });
    const foe = a => (a === r.a ? r.b : r.a);
    games.push({ a: r.a, b: r.b, seed: r.seed, pts: r.pts || 2000, winner: r.winner, m1: r.m1, m2: r.m2, round: r.round || null, why: r.why || null, terrain: r.terrain || null,
      cause: r.cause || null, refused: r.refused, errors: r.errors,
      units: r.units.filter(u => !u.split).length, idle: r.units.filter(u => !u.split && !u.never && !u.shot && !u.melee).length });
    r.units.forEach(u => {
      const k = u.army + "|" + u.name;
      const x = units[k] = units[k] || { army: u.army, name: u.name, type: u.type, n: 0, pts: 0, contrib: 0, caused: 0, mlost: 0, swing: 0, dealt: 0, taken: 0,
        removed: 0, never: 0, idle: 0, shot: 0, melee: 0, active: 0, firstSum: 0, firstN: 0, feign: 0, feigns: 0, charges: 0, wins: 0, modes: {} };
      if (!u.split) {
        x.n++; x.pts += u.pts; x.contrib += u.contrib; x.removed += u.removed; x.never += u.never;
        x.idle += (!u.never && !u.shot && !u.melee) ? 1 : 0;
        x.wins += (r.winner === (u.army === r.a ? "p1" : "p2")) ? 1 : 0;
        if (u.mode) x.modes[u.mode] = (x.modes[u.mode] || 0) + 1;
      }
      x.caused += u.caused; x.mlost += u.mlost; x.dealt += u.dealt; x.taken += u.taken; x.shot += u.shot; x.melee += u.melee;
      x.swing += 100 * u.caused / Math.max(1, start[foe(u.army)]) - 100 * u.mlost / Math.max(1, start[u.army]);
      if (u.active != null) x.active += u.active;
      if (u.first != null) { x.firstSum += u.first; x.firstN++; }
      x.feign += u.feign || 0; x.feigns += u.feigns || 0; x.charges += u.charges || 0;
    });
  });
  Object.values(units).forEach(x => Object.keys(x).forEach(k => { if (typeof x[k] === "number") x[k] = +x[k].toFixed(2); }));
  return JSON.stringify({ keys, games, units: Object.values(units) });
})();
