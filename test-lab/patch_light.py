# builds variants/light/table/js/aiplay.js from variants/hunt (re-runnable)
src=open("variants/hunt/table/js/aiplay.js",encoding="utf-8",newline="").read()
nl="\r\n" if "\r\n" in src else "\n"; src=src.replace("\r\n","\n")
helper=r'''
  // ---------- LIGHT: routes for Open Order skirmishers and shooters (lab variant "light") ----------
  // Moves may not pass through friends and moveToward only tries straight lines, so an Open Order
  // unit behind its own units, or in range with its line of fire blocked, had no move at all.
  // This looks for places it could shoot from, and the way there round units and impassable terrain.
  // Only Open Order units that shoot (range 6"+); fighters, war engines and trays are untouched.
  const lightRouter = u => u.order === "open" && !u.isWarmachine && ["Warrior", "Cavalry"].includes(M.family(u.type)) && maxRange(u) >= 6;
  // Flood fill on a 1" grid of where the whole formation could stand (it keeps its shape), from
  // where it is now. Returns { path(k), cells: [{ k, dx, dy, len }] }, nearest first.
  function lightField(s, u) {
    const ms = u.models.filter(m => m.x != null);
    // Half the width of a base as it stands (a square turned 45 degrees takes up more room).
    const rad = Math.max(...ms.map(m => { const q = m.facing * Math.PI / 180; return Math.max(m.w, m.d) / 2 * (Math.abs(Math.cos(q)) + Math.abs(Math.sin(q))); })) + 0.05;
    const obs = [];
    R().onTable(s).forEach(o => { if (o.id !== u.id) M.pathBody(o, u).forEach(p => obs.push({ p, b: G.bounds(p), pad: rad + (o.owner === u.owner ? 0 : 1.05) })); });
    s.terrain.features.forEach(f => { if (SYR_TERRAIN.isGround(f) || f.cardId === "lilia" || (f.kind === "wall")) return; const p = SYR_TERRAIN.corners(f); obs.push({ p, b: G.bounds(p), pad: rad }); });
    const sq = (x, y, h) => [{ x: x - h, y: y - h }, { x: x + h, y: y - h }, { x: x + h, y: y + h }, { x: x - h, y: y + h }];
    const spot = new Map();   // one base at one place: shared by the formation's models where they land on the same spot
    const clear = (x, y) => {
      if (x < rad || y < rad || x > s.board.w - rad || y > s.board.h - rad) return false;
      const key = Math.round(x * 20) * 4096 + Math.round(y * 20); if (spot.has(key)) return spot.get(key);
      const ok = !obs.some(o => x > o.b.x0 - o.pad && x < o.b.x1 + o.pad && y > o.b.y0 - o.pad && y < o.b.y1 + o.pad && G.polysOverlap(sq(x, y, o.pad), o.p));
      spot.set(key, ok); return ok;
    };
    const N = 101, id = (i, j) => (i + 50) * N + j + 50, dist = new Map([[id(0, 0), 0]]), prev = new Map(), free = new Map([[id(0, 0), true]]);
    const isFree = (i, j) => { const k = id(i, j); if (!free.has(k)) free.set(k, ms.every(m => clear(m.x + i, m.y + j))); return free.get(k); };
    const open = [[0, 0, 0]], cells = [], done = new Set();
    while (open.length) {
      let b = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[b][0]) b = q;
      const [d, i, j] = open.splice(b, 1)[0], k = id(i, j); if (done.has(k)) continue; done.add(k);
      if (d > 6 * mv(u) || d > 60) break;
      cells.push({ k, dx: i, dy: j, len: d });
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
        if (!a && !c || Math.abs(i + a) > 49 || Math.abs(j + c) > 49) continue;
        if (!isFree(i + a, j + c) || (a && c && !(isFree(i + a, j) && isFree(i, j + c)))) continue;
        const k2 = id(i + a, j + c), d2 = d + Math.hypot(a, c); if (d2 < (dist.has(k2) ? dist.get(k2) : 1e9) - 1e-9) { dist.set(k2, d2); prev.set(k2, k); open.push([d2, i + a, j + c]); }
      }
    }
    const at = k => ({ x: Math.floor(k / N) - 50, y: k % N - 50 });
    return { cells, path: k => { const out = [at(k)]; while (prev.has(k)) { k = prev.get(k); out.unshift(at(k)); } return out; } };
  }
  // The unit as a copy moved by (dx, dy).
  const lightAt = (u, dx, dy) => { const v = Object.assign({}, u, { x: u.x + dx, y: u.y + dy }); v.models = u.models.map(m => m.x == null ? m : Object.assign({}, m, { x: m.x + dx, y: m.y + dy })); return v; };
  // Candidate moves: { steps, action, d, gain, why }. gain: inches of the way to the firing place covered.
  function lightRoutes(s, u, hasRun) {
    const r = maxRange(u), en = foes(s, u.owner).filter(o => o.tokens.action !== "flee" && !SYR_SHOOT.meleeShotProblem(s, u, o)); if (!en.length) return [];
    const F = lightField(s, u), goals = [], c0 = U.centre(u);
    // Firing places, nearest first: an enemy at 0.5 to 0.85 of its range with a line of fire. Up to
    // three, well apart, so there is a choice of side. (Reach is judged by eye, as elsewhere.)
    let looks = 0;
    for (const c of F.cells) {
      if (c.len < 1 || looks > 60 || goals.length >= 3) { if (looks > 60 || goals.length >= 3) break; continue; }
      if (goals.some(g => Math.hypot(g.dx - c.dx, g.dy - c.dy) < 8)) continue;
      const cx = c0.x + c.dx, cy = c0.y + c.dy;
      if (!en.some(o => { const q = U.centre(o); return Math.hypot(q.x - cx, q.y - cy) < r + 8; })) continue;
      const v = lightAt(u, c.dx, c.dy), ds = en.map(o => ({ o, g: gap(v, o) }));
      const lo = Math.min(...ds.map(x => x.g)); if (lo < Math.min(3, r * 0.5)) continue;
      const inR = ds.filter(x => x.g <= r * 0.85).sort((a, b) => a.g - b.g).slice(0, 3); if (!inR.length) continue;
      looks++;
      const hit = inR.find(x => { let l = null; try { l = SYR_SHOOT.lineOfFire(s, v, x.o, false); } catch (e) { return false; } return l && !l.blocked; });
      if (hit) goals.push(Object.assign({ o: hit.o }, c));
    }
    const out = [];
    goals.forEach(gl => {
      // Straighten the grid path into as few legs as possible (each leg checked with the table's own rules).
      const P = F.path(gl.k), cost = d => Math.ceil(d - 1e-6);
      const base = (m, dx, dy) => G.rectCorners(m.x + dx, m.y + dy, m.w, m.d, m.facing);
      const legOk = (a, b) => { const v = lightAt(u, a.x, a.y); return !u.models.some(m => m.x != null && M.sweepProblems(s, v, M.hull(base(m, a.x, a.y).concat(base(m, b.x, b.y))), "run", false, []).errors.length); };
      const legs = []; let i = 0;
      while (i < P.length - 1 && legs.length < 6) { let j = P.length - 1; while (j > i + 1 && !legOk(P[i], P[j])) j--; legs.push({ dx: P[j].x - P[i].x, dy: P[j].y - P[i].y }); i = j; }
      const total = legs.reduce((a, l) => a + Math.hypot(l.dx, l.dy), 0);
      ["standard"].concat(hasRun ? ["run"] : []).forEach(action => {
        // As far along the way as the Move goes; a leg that isn't the last rounds up to the inch.
        for (let allow = (action === "run" ? 2 : 1) * mv(u); allow >= 1; allow -= allow > 4 ? 2 : 1) {
          const steps = []; let left = allow, d = 0;
          for (const l of legs) { const L = Math.hypot(l.dx, l.dy), t = Math.min(L, left); if (t < 0.3) break; steps.push({ t: "group", dx: l.dx * t / L, dy: l.dy * t / L }); d += t; left -= cost(t); if (t < L) break; }
          if (!steps.length) return;
          const sim = M.simulate(s, u.id, { action, steps });
          if (sim.ok) { out.push({ action, steps, d, gain: d, total, v: sim.unit, why: `round to a firing place on ${gl.o.name}` }); return; }
        }
      });
    });
    return out;
  }
'''
a="  // One unit's activation. Returns a list of choices, best first"
assert src.count(a)==1; src=src.replace(a,helper.lstrip("\n")+"\n"+a)
b="    if (canHold(s, u)) scored.push({ sc: scoreMove(s, u, pf, { v: u, action: \"hold\" }), ev: hold(s, u) });\n"
assert src.count(b)==1
call=r'''    // LIGHT: an Open Order shooter with nothing it can shoot from here looks for a way round to a
    // firing place. Its progress is the way covered, not the straight distance (going round a friend
    // brings it no closer), and only counts beyond what scoreMove already gave it.
    if (lightRouter(u) && !shotValue(s, u, u, "hold")) {
      const moves = scored.filter(x => x.ev.type === "unit/activate").length, routes = lightRoutes(s, u, hasRun);
      REJ.push({ t: "LIGHT", moves, want: +want.toFixed(1), range: maxRange(u), routes: routes.length });
      routes.forEach(o => {
        const sc = scoreMove(s, u, pf, { v: o.v, action: o.action }), P = Math.min(1, o.gain / Math.min(2 * mv(u), Math.max(1, o.total)));
        scored.push({ sc: sc + LIGHT_ROUTE * P - 1.2 * pf.aggr * Math.max(0, progress(s, u, o.v)), ev: go(u, o, o.why) });
      });
    }
'''
src=src.replace(b,call+b)
c="  // ---------- LIGHT: routes"
src=src.replace(c,"  const LIGHT_ROUTE = 0.8;   // LIGHT: worth of covering the whole way (or a full Run of it) to a firing place\n"+c,1)
open("variants/light/table/js/aiplay.js","w",encoding="utf-8",newline="").write(src.replace("\n",nl))
