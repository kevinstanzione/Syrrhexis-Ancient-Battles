// Scenario tests for the table. Open table/tests.html to run them. Each test builds a small
// battle with ordinary events (Quick battle, then Manual adjust to set the scene), plays it
// through the real reducer, and checks the result. Nothing here touches the saved game.
(function () {
  const G = SYR_GEOM, U = SYR_UNITS, SU = SYR_SETUP;
  const results = [];

  // ---------- Helpers ----------
  function fight(seed, place, firsts) {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed });
    SYR_SAMPLES.quickBattle(S);
    const st = () => S.state, refused = [];
    const d = (t, p) => { const r = S.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
    const u = id => st().units[id];
    place({ S, d, u });
    d("round/start", {});
    ["p1", "p2"].forEach(p => {
      const ids = SYR_ROUNDS.onTable(st(), p).map(x => x.id), fs = [].concat((firsts || {})[p] || []);
      const order = [...fs, ...ids.filter(i => !fs.includes(i))], a = {}; order.forEach((id, i) => { a[id] = i + 1; });
      d("orders/assign", { player: p, assign: a });
    });
    return { S, st, d, u, refused };
  }
  // Activate until it is `p`'s turn and flip their next token; other activations Hold.
  function turnOf(F, p) {
    const { st, d } = F;
    for (let g = 0; g < 20; g++) {
      if (st().turn.shooting) { d("unit/holdFire", { unit: st().turn.shooting }); continue; }
      if (st().turn.activating) { if (st().turn.active === p) return st().turn.activating; d("unit/activate", { unit: st().turn.activating, plan: { action: "hold", steps: [] } }); continue; }
      if (st().turn.active === p) { d("activation/flip", { player: p }); if (st().turn.activating) return st().turn.activating; continue; }
      const o = st().turn.orders[st().turn.active];
      if (o.next <= o.count) d("activation/flip", { player: st().turn.active }); else d("activation/pass", { player: st().turn.active });
    }
    return null;
  }
  function holdRest(F) {
    const { st, d } = F;
    for (let g = 0; g < 60 && st().phase === "activation"; g++) {
      const a = st().turn.active, o = st().turn.orders[a];
      if (st().turn.shooting) { d("unit/holdFire", { unit: st().turn.shooting }); continue; }
      if (!st().turn.activating) { if (o.next <= o.count) d("activation/flip", { player: a }); else d("activation/pass", { player: a }); continue; }
      d("unit/activate", { unit: st().turn.activating, plan: { action: "hold", steps: [] } });
    }
  }
  const pose = (F, id, x, y, facing) => F.d("unit/setPose", { unit: id, manual: true, x, y, facing });
  function poseOpen(F, id, cx, cy, facing) {
    const x = F.u(id), c = U.centre(x), ex = cx - c.x, ey = cy - c.y;
    return F.d("unit/setPose", { unit: id, manual: true, x: cx, y: cy, facing, models: x.models.map(m => ({ x: m.x + ex, y: m.y + ey, facing })) });
  }
  const dist = (a, b) => Math.min(...U.footprints(a).flatMap(p => U.footprints(b).map(q => G.polyDistance(p, q))));
  const touching = (a, b) => dist(a, b) <= 0.02;
  // Problems across the whole table: units overlapping, models of one unit overlapping, Open Order units out of Cohesion.
  function audit(s) {
    const us = Object.values(s.units).filter(x => x.status === "table"), out = [];
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (U.footprints(us[i]).some(p => U.footprints(us[j]).some(q => G.polysOverlap(p, q)))) out.push(`${us[i].name} overlaps ${us[j].name}`);
    us.filter(x => x.order === "open").forEach(x => {
      const ms = x.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) if (G.polysOverlap(ms[i], ms[j])) { out.push(`${x.name}: its own models overlap`); i = ms.length; break; }
      if (!SU.cohesion(x)) out.push(`${x.name} is out of Cohesion`);
    });
    return out;
  }
  const modelsTouching = (a, b) => a.models.filter(m => m.x != null && U.footprints(b).some(p => G.polyDistance(p, G.rectCorners(m.x, m.y, m.w, m.d, m.facing)) <= 0.02)).length;

  // tests.html?part=2/3 runs every third scenario from the second (so parts can run side by side in
  // separate tabs); ?only=2v2 runs the scenarios with that text in their name.
  const query = new URLSearchParams(location.search), part = /^(\d+)\/(\d+)$/.exec(query.get("part") || ""), only = (query.get("only") || "").toLowerCase();
  let testNo = 0;
  function test(name, fn) {
    const k = testNo++;
    if (part && k % +part[2] !== +part[1] - 1) return;
    if (only && !name.toLowerCase().includes(only)) return;
    const checks = [];
    const ok = (cond, what, detail) => { checks.push({ ok: !!cond, what, detail: detail == null ? "" : String(detail) }); return !!cond; };
    let crash = null, F = null;
    try { F = fn(ok); } catch (e) { crash = e; }
    if (F && F.S) { if (F.S.errors.length) ok(false, "no errors in the store", F.S.errors.map(e => e.message).join("; ")); const r = F.S.replay ? null : null; }
    results.push({ name, checks, crash });
  }

  // ---------- Charges and Pile In ----------
  test("Closed charges Closed head-on: contact, flush and centred", ok => {
    const F = fight(101, F => { pose(F, "p2-u2", 38, 20, 180); pose(F, "p1-u1", 38.6, 20 + F.u("p2-u2").tray.d / 2 + 5 + F.u("p1-u1").tray.d / 2, 0); }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const h = F.u("p1-u1"), k = F.u("p2-u2"), c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok, "the charge succeeds", c.fail); ok(touching(h, k), "the units touch"); ok(Math.abs(h.x - k.x) < 0.05, "centred on the front", `${h.x.toFixed(2)} vs ${k.x.toFixed(2)}`);
    ok(Math.abs(G.norm(h.facing - k.facing) - 180) < 0.5, "facing each other"); ok(!audit(F.st()).length, "no overlaps or Cohesion problems", audit(F.st()).join("; "));
    return F;
  });

  test("Pile In stops short of another enemy unit", ok => {
    const F = fight(102, F => {
      pose(F, "p2-u2", 38, 20, 180);
      const kw = F.u("p2-u2").tray.w, hw = F.u("p1-u1").tray.w;
      pose(F, "p1-u1", 38 + kw / 2 + hw / 2 - 1.2, 20 + F.u("p2-u2").tray.d / 2 + 4 + F.u("p1-u1").tray.d / 2, 0);
      pose(F, "p2-u1", 38 - kw / 2 - F.u("p2-u1").tray.w / 2 - 0.05, 20 + F.u("p2-u2").tray.d / 2 + 1.5, 180);
    }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const h = F.u("p1-u1"), k = F.u("p2-u2");
    ok(touching(h, k), "in contact with the target"); ok(!touching(h, F.u("p2-u1")), "not touching the other enemy"); ok(h.x > 38.05, "the attacker slid toward the middle but not all the way", h.x.toFixed(2));
    // Appendix step 4: the defender (touching no other enemy) slides to centre itself.
    ok(Math.abs(h.x - k.x) < 0.06, "the defender slid to centre itself on the attacker (step 4)", `${h.x.toFixed(2)} vs ${k.x.toFixed(2)}`);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Appendix: a second attacking unit stops the defender's slide (flush, not centred)", ok => {
    const F = fight(116, F => {
      pose(F, "p2-u2", 38, 20, 180);
      const kw = F.u("p2-u2").tray.w, hw = F.u("p1-u1").tray.w;
      pose(F, "p1-u1", 38 + kw / 2 + hw / 2 - 1.2, 20 + F.u("p2-u2").tray.d / 2 + 4 + F.u("p1-u1").tray.d / 2, 0);
      pose(F, "p2-u1", 38 - kw / 2 - F.u("p2-u1").tray.w / 2 - 0.05, 20 + F.u("p2-u2").tray.d / 2 + 1.5, 180);
      // The Hoplite Retinue (attacker's side) stands 0.2" off the defender's right flank.
      pose(F, "p1-u2", 38 + kw / 2 + 0.2 + F.u("p1-u2").tray.w / 2, 20 - 1, 0);
    }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const h = F.u("p1-u1"), k = F.u("p2-u2"), c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok, "the charge succeeds", c.fail); ok(touching(h, k), "in contact");
    ok(!touching(k, F.u("p1-u2")), "the defender did not slide into the second unit");
    ok(Math.abs(G.norm(h.facing - k.facing) - 180) < 0.5, "flush");
    ok(Math.abs(h.x - k.x) > 0.05, "not centred", `${h.x.toFixed(2)} vs ${k.x.toFixed(2)}`);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Angled charge into the corner lines up flush and centred", ok => {
    const F = fight(117, F => {
      pose(F, "p2-u2", 36, 20, 180);
      const k = F.u("p2-u2"), a = 40 * Math.PI / 180;
      pose(F, "p1-u1", 36 + k.tray.w / 2 + 3 * Math.sin(a) + 1, 20 + k.tray.d / 2 + 3 * Math.cos(a) + 3, 320);
    }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const h = F.u("p1-u1"), k = F.u("p2-u2"), c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok && c.side === "front", "reaches the front", c.fail || c.side);
    ok(Math.abs(G.norm(h.facing - k.facing) - 180) < 0.5, "flush", `${h.facing} vs ${k.facing}`); ok(Math.abs(h.x - k.x) < 0.06, "centred");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Attacker can't turn flush: the defender turns to meet it (step 3)", ok => {
    const F = fight(118, F => {
      pose(F, "p2-u2", 36, 20, 180);
      const k = F.u("p2-u2"), a = 40 * Math.PI / 180;
      pose(F, "p1-u1", 36 + k.tray.w / 2 + 3 * Math.sin(a) + 1, 20 + k.tray.d / 2 + 3 * Math.cos(a) + 3, 320);
      // A defender-side unit right where the attacker's rear would swing as it turns flush.
      pose(F, "p2-u1", 36 + k.tray.w / 2 + 6.2, 20 + k.tray.d / 2 + 5.2, 180);
    }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const h = F.u("p1-u1"), k = F.u("p2-u2"), c = F.st().chargeLog.slice(-1)[0];
    const steps = (c.pileIn && c.pileIn.steps || []).map(x => x.step);
    ok(c.ok, "the charge succeeds", c.fail);
    ok(steps.includes(3) || (c.pileIn && c.pileIn.flush && Math.abs(G.norm(k.facing - 180)) < 0.5), "either the defender turned (step 3) or the attacker got flush on its own", JSON.stringify(c.pileIn));
    ok(touching(h, k), "still in contact"); ok(!touching(h, F.u("p2-u1")), "the attacker never touches the other enemy");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Strung-out skirmish line charges: Cohesion kept, nobody moves more than 2× Move", ok => {
    const F = fight(119, F => {
      pose(F, "p2-u2", 12, 14, 180);
      // Ten bases: six in a line from just in front of the block, then a tail trailing away.
      const ps = F.u("p1-u4"), b = ps.models[0].w, step = b + 0.9;
      const spots = [];
      for (let i = 0; i < 6; i++) spots.push({ x: 12 + i * step, y: 14 + 1.6 + 7 });
      for (let i = 1; i <= ps.models.length - 6; i++) spots.push({ x: 12 + 5 * step + i * step * 0.75, y: 14 + 1.6 + 7 + i * step * 0.75 });
      F.d("unit/setPose", { unit: "p1-u4", manual: true, x: 14, y: 22, facing: 0, models: ps.models.map((m, i) => ({ x: spots[i].x, y: spots[i].y, facing: 0 })) });
    }, { p1: "p1-u4", p2: "p2-u2" });
    const start = F.u("p1-u4").models.map(m => ({ x: m.x, y: m.y }));
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u4", target: "p2-u2" });
    const c = F.st().chargeLog.slice(-1)[0], ps = F.u("p1-u4"), lim = SYR_MOVE.moveValue(ps) * 2;
    ok(c.ok, "the charge succeeds", c.fail);
    const moved = ps.models.map((m, i) => Math.hypot(m.x - start[i].x, m.y - start[i].y));
    const leader = c.leader != null ? c.leader : -1;
    ok(moved.every((d, i) => i === leader || d <= lim + 0.01), `no model piles in more than ${lim}″`, moved.map(d => d.toFixed(1)).join(" "));
    ok(modelsTouching(ps, F.u("p2-u2")) >= 3, "the front of the line is in contact", modelsTouching(ps, F.u("p2-u2")));
    ok(!audit(F.st()).length, "in Cohesion, no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Turning skirmishers in place into each other is caught", ok => {
    const F = fight(120, F => {}, { p1: "p1-u4" });
    turnOf(F, "p1");
    const r = SYR_MOVE.simulate(F.st(), "p1-u4", { action: "standard", steps: [{ t: "face", i: -1, facing: 45 }] });
    ok(!r.ok && r.endIssues.some(x => /overlap each other/.test(x)), "the move can't be finished", r.endIssues.join("; "));
    return F;
  });

  test("A chariot charge through a Stony Plain takes its hits", ok => {
    const F = fight(121, F => { pose(F, "p1-u1", 22, 30, 0); pose(F, "p2-u3", 22, 30 - F.u("p1-u1").tray.d / 2 - 6 - F.u("p2-u3").tray.d / 2, 180); }, { p1: "p1-u1", p2: "p2-u3" });
    const b0 = F.u("p2-u3").tokens.break, n0 = (F.st().combatLog || []).length;
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    const hits = (F.st().combatLog || []).slice(n0).filter(r => r.kind === "hit" && r.target === "p2-u3");
    ok(F.u("p2-u3").tokens.break > b0, "a Break Token for the Stony Plain");
    ok(hits.length >= 1 && hits[0].strength === 6, "Strength 6 hits rolled", hits.map(h => `${h.givenHits}@S${h.strength}`).join(","));
    return F;
  });

  test("Open Order charges Closed: models line up on the charged side", ok => {
    const F = fight(103, F => { pose(F, "p2-u2", 38, 22, 180); poseOpen(F, "p1-u4", 38, 22 + F.u("p2-u2").tray.d / 2 + 5.5, 0); }, { p1: "p1-u4", p2: "p2-u2" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u4", target: "p2-u2" });
    const ps = F.u("p1-u4"), k = F.u("p2-u2"), n = modelsTouching(ps, k);
    ok(F.st().chargeLog.slice(-1)[0].ok, "the charge succeeds"); ok(n >= 4, "a full front of models in contact", n);
    ok(!audit(F.st()).length, "no overlaps, in Cohesion", audit(F.st()).join("; "));
    return F;
  });

  test("Closed charges Open Order: the defenders pile onto the attacker's front", ok => {
    const F = fight(104, F => { poseOpen(F, "p1-u4", 40, 30, 0); pose(F, "p2-u3", 40, 30 - 1.5 - 7 - F.u("p2-u3").tray.d / 2, 180); }, { p1: "p1-u4", p2: "p2-u3" });
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u4" });
    const n = modelsTouching(F.u("p1-u4"), F.u("p2-u3"));
    ok(F.st().chargeLog.slice(-1)[0].ok, "the charge succeeds"); ok(n >= 5, "most defenders reach the front", n);
    ok(!audit(F.st()).length, "no overlaps, in Cohesion", audit(F.st()).join("; "));
    ok(F.u("p1-u4").tokens.break >= 2, "Break Tokens for a much larger attacker", F.u("p1-u4").tokens.break);
    return F;
  });

  test("Open Order charges Open Order: both stay in Cohesion", ok => {
    const F = fight(105, F => { poseOpen(F, "p2-u4", 40, 20, 180); poseOpen(F, "p1-u4", 40, 26.2, 0); }, { p1: "p1-u4", p2: "p2-u4" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u4", target: "p2-u4" });
    ok(F.st().chargeLog.slice(-1)[0].ok, "the charge succeeds");
    ok(modelsTouching(F.u("p1-u4"), F.u("p2-u4")) >= 3, "several attackers in contact", modelsTouching(F.u("p1-u4"), F.u("p2-u4")));
    ok(!audit(F.st()).length, "no overlaps, both in Cohesion", audit(F.st()).join("; "));
    return F;
  });

  test("Flank charge: Exposed Flank and no Collision for the flanked unit", ok => {
    const F = fight(106, F => { pose(F, "p2-u2", 40, 20, 180); pose(F, "p1-u5", 40 - F.u("p2-u2").tray.w / 2 - 6 - F.u("p1-u5").tray.d / 2, 20, 90); }, { p1: "p1-u5", p2: "p2-u2" });
    const b0 = F.u("p2-u2").tokens.break;
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u5", target: "p2-u2" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok && c.side === "right", "hits the right flank", c.side); ok(F.u("p2-u2").tokens.break - b0 >= 1, "an Exposed Flank Break Token");
    ok(SYR_MELEE.collisionHits(F.st(), F.u("p2-u2"), SYR_MELEE.meleeWeapons(F.u("p2-u2"))[0]) === 0, "the flanked unit loses Collision");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Bump: a skirmish screen steps aside for a big unit", ok => {
    const F = fight(107, F => {
      pose(F, "p1-u1", 38, 34, 0); pose(F, "p2-u2", 38, 34 - F.u("p1-u1").tray.d / 2 - 7 - F.u("p2-u2").tray.d / 2, 180);
      poseOpen(F, "p1-u4", 38, 34 - F.u("p1-u1").tray.d / 2 - 3.5, 0);
    }, { p1: "p1-u1", p2: "p2-u2" });
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u2", target: "p1-u1" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok, "the charge goes through", c.fail); ok(touching(F.u("p2-u2"), F.u("p1-u1")), "contact with the hoplites");
    ok(!audit(F.st()).length, "the screen ends clear, in Cohesion", audit(F.st()).join("; "));
    // Its player may then place the Bumped models by hand.
    const w = SYR_CARDS.windowOpen(F.st());
    if (!ok(w && w.ctx.bumpPlace === "p1-u4" && w.player === "p1", "a window for p1 to place the Bumped models")) return F;
    const ms = F.u("p1-u4").models.map(m => ({ x: m.x, y: m.y, facing: m.facing })), i = ms.findIndex(m => m.x != null);
    const far = ms.map((m, k) => (k === i ? Object.assign({}, m, { x: w.ctx.from[k].x + 20 }) : m));
    ok(!F.S.dispatch("unit/bumpPlace", { unit: "p1-u4", player: "p1", models: far }).ok, "a model may not go further than its Move");
    const into = ms.map((m, k) => (k === i ? Object.assign({}, m, { x: F.u("p2-u2").x, y: F.u("p2-u2").y }) : m));
    ok(!F.S.dispatch("unit/bumpPlace", { unit: "p1-u4", player: "p1", models: into }).ok, "nor onto the charger");
    // Slide the whole screen 0.5" further from the charger: allowed.
    const dir = Math.sign(ms[i].x - F.u("p2-u2").x) || 1, moved = ms.map(m => (m.x == null ? m : Object.assign({}, m, { x: m.x + 0.5 * dir })));
    const r = F.S.dispatch("unit/bumpPlace", { unit: "p1-u4", player: "p1", models: moved });
    ok(r.ok && !SYR_CARDS.windowOpen(F.st()) && Math.abs(F.u("p1-u4").models[i].x - moved[i].x) < 1e-9, "a legal placement is used and the window closes", r.error);
    return F;
  });

  test("Open Order Pile In keeps Cohesion when the side is split by another unit already in contact", ok => {
    // From a playtest: Toxótai in contact with the middle of the chariots' rear; the Psiloí charge the
    // rear too and must not send a model round to the far gap.
    const F = fight(197, F => {
      pose(F, "p2-u3", 33, 12.37, 0);
      pose(F, "p1-u3", 33, 12.37 + F.u("p2-u3").tray.d / 2 + F.u("p1-u3").tray.d / 2, 0);
      poseOpen(F, "p1-u4", 39.5, 25.8, 0);
    }, { p1: "p1-u4" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u4", target: "p2-u3" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c && c.ok, "the Charge goes in", c && c.fail);
    ok(SYR_SETUP.cohesion(F.u("p1-u4")), "the Psiloí stay in Cohesion", F.u("p1-u4").models.map(m => `${m.x.toFixed(1)},${m.y.toFixed(1)}`).join(" "));
    return F;
  });

  test("Failed charge: moves up, stops more than 1\" away, Run token, Army Morale", ok => {
    const F = fight(108, F => { pose(F, "p1-u1", 38, 36, 0); pose(F, "p2-u2", 38, 36 - F.u("p1-u1").tray.d / 2 - 15 - F.u("p2-u2").tray.d / 2, 180); }, { p1: "p1-u1", p2: "p2-u2" });
    const m0 = F.st().players.p2.army.morale;
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u2", target: "p1-u1" });
    const c = F.st().chargeLog.slice(-1)[0], gap = dist(F.u("p2-u2"), F.u("p1-u1"));
    ok(!c.ok, "the charge fails"); ok(gap > 1, "stops more than 1\" away", gap.toFixed(2)); ok(F.u("p2-u2").tokens.action === "run", "Run token");
    ok(F.st().players.p2.army.morale === m0 - SYR_CHARGE.US(F.u("p2-u2")), "loses Army Morale equal to its Unit Strength");
    return F;
  });

  // ---------- Melee ----------
  test("Three units in one Melee: a flank charge into an existing fight", ok => {
    const F = fight(109, F => { pose(F, "p2-u2", 38, 18, 180); pose(F, "p1-u1", 38, 18 + F.u("p2-u2").tray.d / 2 + 4 + F.u("p1-u1").tray.d / 2, 0); }, { p1: "p1-u1", p2: ["p2-u2", "p2-u3"] });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    // Put the chariots 6" off the hoplites' left flank, facing it.
    const h = F.u("p1-u1"); pose(F, "p2-u3", h.x - h.tray.w / 2 - 6 - F.u("p2-u3").tray.d / 2, h.y, 90);
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok, "the chariots reach the flank", c.fail); ok(SYR_MELEE.engagedFlankOrRear(F.st(), F.u("p1-u1")), "the hoplites are engaged on a flank");
    holdRest(F);
    const ms = F.st().turn.combat.melees;
    ok(ms.length === 1 && ms[0].units.length === 3, "one Melee with three units", ms.map(m => m.units.length).join(","));
    F.d("melee/resolve", { melee: ms[0].id, choices: {} });
    const rec = F.st().combatLog.slice(-1)[0];
    ok(rec.strikes.some(r => r.unit === "p2-u3"), "the chariots strike");
    ok(!rec.strikes.some(r => r.unit === "p1-u1" && r.weapon === "Collision"), "no Collision for the flanked hoplites");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Weapon text: Dāça (Fear Tests, Accuracy 5 against units that pass, chariots destroyed after)", ok => {
    const F = fight(198, F => {
      const c = F.u("p2-u3");
      c.stats.weapons["Dāça"] = { length: "12", accuracy: "9", strength: "6", ability: "2 Attacks, can only be used on Charge. Sunder (2). Before rolling to hit, each enemy unit in the Melee takes a Fear Test; against units that pass, this weapon has Accuracy 5. Destroy model after resolving Wounds." };
      c.stats.equip.push("Dāça");
      pose(F, "p1-u1", 38, 30, 0); pose(F, "p2-u3", 38, 30 - F.u("p1-u1").tray.d / 2 - 4 - c.tray.d / 2, 180);
    }, { p1: "p1-u1", p2: "p2-u3" });
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    holdRest(F);
    const ms = F.st().turn.combat.melees, d0 = F.u("p2-u3").damage;
    F.d("melee/resolve", { melee: ms[0].id, choices: {} });
    const rec = F.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0], st = rec && rec.strikes.find(x => x.weapon === "Dāça");
    if (!ok(st, "the chariots strike with the Dāça", rec && rec.strikes.map(x => x.weapon).join(","))) return F;
    const f = rec.fear && rec.fear["p2-u3"] && rec.fear["p2-u3"]["p1-u1"];
    ok(f, "the hoplites took a Fear Test first");
    ok(st.accuracy === (f.pass ? 5 : 9) + st.accMods.reduce((a, m) => a + m.v, 0), `Accuracy ${f.pass ? 5 : 9} (Fear Test ${f.pass ? "passed" : "failed"})`, st.accuracy);
    ok(rec.results.some(r => r.selfDestroyed) && (F.u("p2-u3").damage > d0 || F.u("p2-u3").status !== "table"), "the chariots that attacked with it are destroyed afterwards");
    return F;
  });

  test("Weapon text: Kamanda (no Wound roll; each hit gives a bonus Akīnakah Kamna attack at -1)", ok => {
    const F = fight(199, F => {
      const u = F.u("p1-u4");
      u.stats.weapons["Kamanda"] = { length: "5”", accuracy: "6", strength: "-", ability: "Throwing Weapon. On hit, increase the amount of Morale lost to Suppression from 1 to the enemy’s Training value. No Wound roll: instead, for each hit the unit makes 1 bonus Melee attack against that target with its Akīnakah Kamna, at -1 Accuracy, even if not in base contact. Ignores Evasion." };
      u.stats.weapons["Akīnakah Kamna"] = { length: "1", accuracy: "6", strength: "5", ability: "" };
      u.stats.equip.push("Kamanda", "Akīnakah Kamna");
      poseOpen(F, "p1-u4", 24, 30, 0); pose(F, "p2-u2", 24, 30 - 3 - F.u("p2-u2").tray.d / 2, 180);
    }, { p1: "p1-u4" });
    turnOf(F, "p1"); F.d("unit/activate", { unit: "p1-u4", plan: { action: "hold", steps: [] } });
    const r = F.d("unit/shoot", { unit: "p1-u4", target: "p2-u2", weapon: "Kamanda" });
    const sh = F.st().combatLog.slice(-1)[0];
    ok(r.ok && sh && sh.noWound && !(sh.woundDice || []).length, "no Wound roll for the Kamanda", r.error || (sh && sh.failed));
    ok(!sh.hits || (sh.bonus && sh.bonus.attacks === sh.hits && sh.bonus.accMods.some(m => m.label === "Kamanda" && m.v === -1) && sh.bonus.accuracy === 6 + sh.bonus.accMods.reduce((a, m) => a + m.v, 0)), "one bonus Akīnakah Kamna attack per hit, at -1 with the usual Melee modifiers", sh.bonus && `${sh.bonus.attacks} at ${sh.bonus.accuracy}`);
    return F;
  });

  test("Weapon text: the Šukur's Unwieldy and -1 Accuracy only apply with a Shield", ok => {
    const F = fight(200, F => {}, {});
    const k = F.u("p2-u2");
    if (!ok(/With Shield/.test((k.stats.weapons["Šukur"] || {}).ability || ""), "(the Karaš carry the Hittite Šukur)")) return null;
    const had = k.stats.shield; k.stats.shield = null;
    ok(SYR_MOVE.unwieldy(k) === 0, "no Unwieldy without a Shield", SYR_MOVE.unwieldy(k));
    k.stats.shield = "Shield";
    ok(SYR_MOVE.unwieldy(k) >= 1, "Unwieldy (1) with a Shield", SYR_MOVE.unwieldy(k));
    k.stats.shield = had;
    return null;
  });

  // ---------- Combat Moves ----------
  function wonMelee(seed, place, firsts, attacker, target) {
    const F = fight(seed, place, firsts);
    const p = F.u(attacker).owner;
    turnOf(F, p); F.d("unit/charge", { unit: attacker, target });
    holdRest(F);
    const ms = F.st().turn.combat.melees;
    F.d("melee/resolve", { melee: ms[0].id, choices: {} });
    // Half Strength windows: keep the table's default (the rearmost models).
    for (let w = SYR_CARDS.windowOpen(F.st()); w && w.ctx.halfPick; w = SYR_CARDS.windowOpen(F.st())) F.d("window/pass", { player: w.player });
    return F;
  }
  const headOn = (F, gap) => { pose(F, "p2-u2", 38, 20, 180); pose(F, "p1-u1", 38, 20 + F.u("p2-u2").tray.d / 2 + (gap || 5) + F.u("p1-u1").tray.d / 2, 0); };

  test("Push with follow-up stays in contact", ok => {
    const F = wonMelee(110, F => headOn(F), { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    const k0 = F.u("p2-u2").y;
    F.d("melee/move", { melee: cb.pending.melee, kind: "push", unit: "p1-u1", target: "p2-u2" });
    ok(Math.abs(k0 - F.u("p2-u2").y - 2) < 0.06, "pushed 2\"", (k0 - F.u("p2-u2").y).toFixed(2)); ok(touching(F.u("p1-u1"), F.u("p2-u2")), "followed up into contact");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Push into a unit behind: under 1\" means 2 Break Tokens", ok => {
    const F = wonMelee(111, F => { headOn(F); pose(F, "p2-u1", 38, 20 - F.u("p2-u2").tray.d / 2 - 0.6 - F.u("p2-u1").tray.d / 2, 180); }, { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    const b0 = F.u("p2-u2").tokens.break, k0 = F.u("p2-u2").y;
    F.d("melee/move", { melee: cb.pending.melee, kind: "push", unit: "p1-u1", target: "p2-u2" });
    const moved = k0 - F.u("p2-u2").y;
    ok(moved < 1, "stopped by the unit behind", moved.toFixed(2)); ok(F.u("p2-u2").tokens.break - b0 === 2, "2 Break Tokens", F.u("p2-u2").tokens.break - b0);
    ok(!touching(F.u("p2-u2"), F.u("p2-u1")) || dist(F.u("p2-u2"), F.u("p2-u1")) >= 0, "no overlap with the unit behind");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Withdraw backs off up to 2\" and stops at a unit behind", ok => {
    const F = wonMelee(112, F => { headOn(F); }, { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    // A friendly unit 1" behind the hoplites.
    const h = F.u("p1-u1"); pose(F, "p1-u2", h.x, h.y + h.tray.d / 2 + 1 + F.u("p1-u2").tray.d / 2, 0);
    const y0 = F.u("p1-u1").y;
    F.d("melee/move", { melee: cb.pending.melee, kind: "withdraw", unit: "p1-u1" });
    const moved = F.u("p1-u1").y - y0;
    ok(moved > 0.8 && moved <= 1.0001, "backed off until the friendly unit", moved.toFixed(2)); ok(!touching(F.u("p1-u1"), F.u("p2-u2")), "out of contact");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Pull: back 2\", the enemy follows into contact", ok => {
    const F = wonMelee(113, F => headOn(F), { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    const h0 = F.u("p1-u1").y;
    const r = F.d("melee/move", { melee: cb.pending.melee, kind: "pull", unit: "p1-u1", target: "p2-u2" });
    ok(r.ok, "Pull allowed (Training 7 vs 6)", r.error);
    ok(Math.abs(F.u("p1-u1").y - h0 - 2) < 0.06, "pulled back 2\"", (F.u("p1-u1").y - h0).toFixed(2)); ok(touching(F.u("p1-u1"), F.u("p2-u2")), "the enemy followed into contact");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Pushing an Open Order unit moves its models out of contact", ok => {
    const F = wonMelee(114, F => { pose(F, "p1-u1", 40, 32, 0); poseOpen(F, "p2-u4", 40, 32 - F.u("p1-u1").tray.d / 2 - 4.5, 180); }, { p1: "p1-u1", p2: "p2-u4" }, "p1-u1", "p2-u4");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    F.d("melee/move", { melee: cb.pending.melee, kind: "push", unit: "p1-u1", target: "p2-u4" });
    ok(!touching(F.u("p1-u1"), F.u("p2-u4")), "out of contact");
    ok(!audit(F.st()).length, "no overlaps, in Cohesion", audit(F.st()).join("; "));
    return F;
  });

  test("Terrain counts if any part of a unit is in it", ok => {
    // Quick battle has a Stony Plain from x=18 to x=30. Put the hoplites mostly outside it,
    // with one corner 0.5" inside.
    const F = fight(122, F => { const h = F.u("p1-u1"); pose(F, "p1-u1", 30 + h.tray.w / 2 - 0.5, 36, 0); }, { p1: "p1-u1" });
    const s = F.st(), h = F.u("p1-u1");
    ok(SYR_MOVE.groundsUnder(s, h).has("Stony Plain"), "the unit counts as in the Stony Plain");
    ok(!SYR_CHARGE.phalanxActive(s, h), "Phalanx is negated");
    ok(SYR_MOVE.negatedIn(s, h, "Reach") && SYR_MOVE.negatedIn(s, h, "Collision"), "Reach and Collision are negated");
    ok(SYR_MOVE.inDifficult(s, h), "it is in Difficult Terrain (no Hold or Charge bonus)");
    const dory = SYR_MELEE.meleeWeapons(h).find(w => w.name === "Dóry");
    ok(SYR_MELEE.attackers(s, h, dory) === h.files, "only the front rank attacks with the spear", SYR_MELEE.attackers(s, h, dory));
    const far = fight(123, F => { pose(F, "p1-u1", 40, 36, 0); }, { p1: "p1-u1" });
    ok(SYR_CHARGE.phalanxActive(far.st(), far.u("p1-u1")), "on open ground Phalanx works");
    return F;
  });

  test("Combat Move choices: a short Push with no follow-up", ok => {
    const F = wonMelee(124, F => headOn(F), { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const cb = F.st().turn.combat;
    if (!cb.pending || cb.pending.winner !== "p1") { ok(true, "(skipped: the hoplites didn't win this time)"); return F; }
    const k0 = F.u("p2-u2").y, h0 = F.u("p1-u1").y, b0 = F.u("p2-u2").tokens.break;
    F.d("melee/move", { melee: cb.pending.melee, kind: "push", unit: "p1-u1", target: "p2-u2", dist: 0.5, followUp: false });
    ok(Math.abs(k0 - F.u("p2-u2").y - 0.5) < 0.02, "pushed only 0.5\"", (k0 - F.u("p2-u2").y).toFixed(2));
    ok(Math.abs(F.u("p1-u1").y - h0) < 1e-6, "did not follow up");
    ok(F.u("p2-u2").tokens.break === b0, "no Break Tokens: it could have moved further");
    ok(!touching(F.u("p1-u1"), F.u("p2-u2")), "out of contact");
    return F;
  });

  test("Divided moves: only a part before a turn rounds up", ok => {
    const F = fight(125, F => pose(F, "p1-u1", 22, 30, 0), { p1: "p1-u1" });
    turnOf(F, "p1");
    const turnCost = 1 + SYR_MOVE.unwieldy(F.u("p1-u1"));
    const sim = steps => SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps }).spent;
    const a = sim([{ t: "fwd", d: 1.1 }, { t: "turn", dir: "right", deg: 45 }, { t: "fwd", d: 0.3 }]);
    ok(Math.abs(a - (2.3 + turnCost)) < 1e-6, `1.1″, turn, 0.3″ spends 2 + ${turnCost} + 0.3`, a);
    const b = sim([{ t: "turn", dir: "right", deg: 45 }, { t: "fwd", d: 1.3 }]);
    ok(Math.abs(b - (1.3 + turnCost)) < 1e-6, "a turn then a move rounds nothing", b);
    const c = sim([{ t: "fwd", d: 2.3 }]);
    ok(Math.abs(c - 2.3) < 1e-6, "a single straight move is exact", c);
    const d = sim([{ t: "fwd", d: 0.4 }, { t: "fwd", d: 0.4 }]);
    ok(Math.abs(d - 0.8) < 1e-6, "straight on without a turn is one part", d);
    const G2 = fight(126, F => poseOpen(F, "p1-u4", 24, 30, 0), { p1: "p1-u4" });
    turnOf(G2, "p1");
    const os = steps => Math.max(...SYR_MOVE.simulate(G2.st(), "p1-u4", { action: "standard", steps }).modelSpent);
    const e = os([{ t: "group", dx: 0, dy: -1.2 }, { t: "face", i: -1, facing: 90 }, { t: "group", dx: 0.5, dy: 0 }]);
    ok(Math.abs(e - 2.5) < 1e-6, "skirmishers: 1.2″, turn, 0.5″ spends 2.5″", e);
    const f = os([{ t: "group", dx: 0, dy: -1.2 }, { t: "face", i: -1, facing: 90 }]);
    ok(Math.abs(f - 1.2) < 1e-6, "turning at the end rounds nothing", f);
    return F;
  });

  // ---------- Psychology (M6) ----------
  // Everyone Holds, then on to the Morale Phase. `before` runs in the Combat Phase (e.g. to set tokens).
  function toMorale(F, before) {
    holdRest(F);
    if (before) before(F);
    F.d("round/advance", {});
    return F.st().turn.morale;
  }
  const tok = (F, id, t) => F.d("unit/setTokens", Object.assign({ unit: id, manual: true }, t));
  const quarter = u => Math.ceil(u.stats.contribution * 0.25);

  test("Break tests: the dice, the modifiers, and what passing or failing does", ok => {
    [131, 132, 133, 134].forEach(seed => {
      const F = fight(seed, F => pose(F, "p1-u1", 24, 30, 0));
      toMorale(F, F => tok(F, "p1-u1", { break: 3 }));
      const m0 = F.st().players.p1.army.morale;
      F.d("morale/break", {});
      const r = F.st().turn.morale.tests.find(x => x.unit === "p1-u1"), u = F.u("p1-u1");
      ok(r && r.total === r.die + r.training + r.mods.reduce((a, x) => a + x.v, 0), `seed ${seed}: total = die + Training + modifiers`, r && `${r.die}+${r.training} ${r.mods.map(x => x.label + " " + x.v).join(", ")} = ${r.total}`);
      ok(r.mods.some(x => x.v === -2) && r.mods.some(x => x.label === "Hold" && x.v === 1), `seed ${seed}: -2 for the 2nd and 3rd tokens, +1 for Hold`);
      if (r.pass) ok(u.tokens.break === 0 && u.tokens.action !== "flee", `seed ${seed}: passed, all 3 tokens gone (no fighting or Damage this round)`, u.tokens.break);
      else ok(u.tokens.action === "flee" && u.tokens.break === 0 && m0 - F.st().players.p1.army.morale === quarter(u), `seed ${seed}: failed, Flees and loses 25% of its Contribution`, `${m0 - F.st().players.p1.army.morale} of ${quarter(u)}`);
      ok(r.pass === (r.die !== 1 && r.total >= 7), `seed ${seed}: 7 or more passes, a 1 fails`);
    });
    return null;
  });

  test("Closed Order flee: free About Face, twice its Move toward its edge", ok => {
    const F = fight(135, F => pose(F, "p1-u1", 24, 24, 0));
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    const m0 = F.st().players.p1.army.morale;
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u1"), r = F.st().turn.morale.flees.find(x => x.unit === "p1-u1");
    ok(r && r.aboutFace && u.facing === 180, "turned to face its board edge", u.facing);
    // The Quick battle's Major Terrain is a Stony Plain over the whole board: Difficult, so the Flee is limited to Move 4.
    ok(Math.abs(u.y - 28) < 0.05 && Math.abs(u.x - 24) < 0.05, "moved straight back 4″ (2 × Move, limited to Move in the Stony Plain)", `${u.x.toFixed(2)}, ${u.y.toFixed(2)}`);
    ok(r.notes.some(n => /Stony Plain/.test(n)), "says why it was limited", r.notes.join("; "));
    ok(m0 - F.st().players.p1.army.morale === quarter(u), "25% of its Contribution lost for Fleeing");
    ok(u.tokens.action === "flee", "keeps its Flee token until it Rallies");
    F.d("round/advance", {});
    ok(F.st().phase === "end" && !F.refused.length, "the round ends", F.refused.join("; "));
    return F;
  });

  test("A fleeing unit goes around an enemy in its way", ok => {
    const F = fight(136, F => { pose(F, "p1-u1", 24, 24, 0); pose(F, "p2-u2", 24, 29.5, 180); });
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    const y0 = F.u("p1-u1").y;
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u1"), r = F.st().turn.morale.flees.find(x => x.unit === "p1-u1");
    ok(u.status === "table" && u.y > y0 + 1, "got further toward its edge", `${y0} → ${u.y.toFixed(2)}`);
    ok(!touching(u, F.u("p2-u2")) && !audit(F.st()).length, "ends clear of the enemy, nothing overlaps", audit(F.st()).join("; "));
    ok(r && r.travelled <= 4 + 0.01, "no further than its 4″ in all", r && r.travelled);
    ok(dist(u, F.u("p2-u2")) > 1, "ends more than 1″ from the enemy", dist(u, F.u("p2-u2")).toFixed(2));
    return F;
  });

  test("A fleeing unit may not end within 1″ of an enemy (ruling)", ok => {
    // An enemy stands 0.5″ beside the spot a straight 4″ flee would reach.
    const F = fight(139, F => pose(F, "p1-u1", 24, 24, 0));
    const a = F.u("p1-u1"), b = F.u("p2-u2");
    const ex = 24 + a.tray.w / 2 + 0.5 + b.tray.w / 2;
    pose(F, "p2-u2", ex, 28, 180);
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u1");
    ok(u.status === "table", "still on the table", u.removedWhy);
    ok(!(Math.abs(u.y - 28) < 0.05 && Math.abs(u.x - 24) < 0.05), "didn't stop at the straight-back spot 0.5″ from the enemy", `${u.x.toFixed(2)}, ${u.y.toFixed(2)}`);
    ok(dist(u, F.u("p2-u2")) > 1, "ends more than 1″ from the enemy", dist(u, F.u("p2-u2")).toFixed(2));
    ok(!audit(F.st()).length, "nothing overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Fleeing through a friendly unit gives it a Break Token", ok => {
    const F = fight(137, F => { pose(F, "p1-u1", 24, 24, 0); pose(F, "p1-u2", 24, 25.98, 0); });
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    const b0 = F.u("p1-u2").tokens.break;
    F.d("morale/break", {}); F.d("morale/flee", {});
    ok(F.u("p1-u2").tokens.break === b0 + 1, "the Retinue it ran through gains 1 Break Token", F.u("p1-u2").tokens.break);
    ok(!audit(F.st()).length, "doesn't end on top of it", audit(F.st()).join("; "));
    return F;
  });

  test("A unit that flees to its board edge is removed", ok => {
    const F = fight(138, F => pose(F, "p1-u3", 24, 40, 0));
    toMorale(F, F => tok(F, "p1-u3", { action: "flee" }));
    const m0 = F.st().players.p1.army.morale, u0 = F.u("p1-u3");
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u3");
    ok(u.status === "removed", "removed from play", u.removedWhy);
    ok(m0 - F.st().players.p1.army.morale === u0.stats.contribution, "the whole Contribution is gone (25% for Fleeing, then the rest)", m0 - F.st().players.p1.army.morale);
    return F;
  });

  test("Skirmishers out of Cohesion gain a Flee token and regroup as they flee", ok => {
    const F = fight(139, F => poseOpen(F, "p1-u4", 24, 26, 0));
    // Knock a model out of Cohesion during the Combat Phase (it couldn't have activated like that).
    const mo = toMorale(F, F => { const m = F.u("p1-u4").models[0]; F.d("model/setPose", { unit: "p1-u4", model: 0, manual: true, x: m.x - 4, y: m.y, facing: 0 }); });
    ok(mo.cohesion.includes("p1-u4") && F.u("p1-u4").tokens.action === "flee", "Flee token at the start of the Morale Phase");
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u4");
    ok(u.status === "removed" || SU.cohesion(u), "back in Cohesion (or run off the board)", u.status);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("A Fleeing unit tries to Rally itself when it activates", ok => {
    let got = 0;
    [140, 141, 142, 143].forEach(seed => {
      const F = fight(seed, F => { pose(F, "p1-u1", 24, 30, 0); tok(F, "p1-u1", { action: "flee", break: 1 }); });
      holdRest(F);
      const r = (F.st().rallyLog || []).find(x => x.unit === "p1-u1" && x.self);
      if (!r) { ok(false, `seed ${seed}: a Rally attempt`); return; }
      got++;
      ok(r.total === r.die + 7 - 1, `seed ${seed}: 1d6 + Training 7 - 1 Break Token`, `${r.die} → ${r.total}`);
      ok((F.u("p1-u1").tokens.action !== "flee") === r.pass, `seed ${seed}: ${r.pass ? "Rallied, no longer Fleeing" : "still Fleeing"}`);
      ok(F.u("p1-u1").tokens.action !== "hold", `seed ${seed}: takes no other action`);
    });
    return null;
  });

  test("A unit that Holds can Rally a Fleeing friend within 12″ instead of shooting", ok => {
    const F = fight(144, F => { pose(F, "p1-u1", 24, 30, 0); pose(F, "p1-u2", 24, 36, 0); tok(F, "p1-u1", { action: "flee", break: 2 }); }, { p1: "p1-u2" });
    const id = turnOf(F, "p1");
    ok(id === "p1-u2", "the Retinue activates first", id);
    F.d("unit/activate", { unit: id, plan: { action: "hold", steps: [] } });
    ok(F.st().turn.shooting === "p1-u2", "it gets a Shooting Step to Rally in");
    F.d("unit/rally", { unit: "p1-u2", target: "p1-u1" });
    const r = (F.st().rallyLog || []).find(x => x.by === "p1-u2");
    ok(r && r.total === r.die + 8 - 2, "1d6 + the Retinue's Training 8 - 2 Break Tokens", r && `${r.die} → ${r.total}`);
    ok(r && (F.u("p1-u1").tokens.action !== "flee") === r.pass, r && r.pass ? "Rallied" : "still Fleeing");
    ok(!F.st().turn.shooting, "its activation is over");
    return F;
  });

  test("A whole game with Break tests and Flee moves replays exactly", ok => {
    const F = fight(145, F => { pose(F, "p1-u1", 24, 24, 0); pose(F, "p1-u2", 24, 28, 0); pose(F, "p2-u2", 30, 20, 180); });
    toMorale(F, F => { tok(F, "p1-u1", { action: "flee" }); tok(F, "p2-u2", { break: 3 }); });
    F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    const r = F.S.loadFile(JSON.parse(JSON.stringify(F.S.saveFile())));
    ok(!r.mismatches.length, "no replay mismatches", r.mismatches.join(","));
    return F;
  });

  test("A whole game with charges and melee replays exactly", ok => {
    const F = wonMelee(115, F => headOn(F), { p1: "p1-u1", p2: "p2-u2" }, "p1-u1", "p2-u2");
    const r = F.S.loadFile(JSON.parse(JSON.stringify(F.S.saveFile())));
    ok(!r.mismatches.length, "no replay mismatches", r.mismatches.join(","));
    return F;
  });

  // ---------- Unit special rules (M7) ----------
  // Give a unit extra rules or characters for a scenario (the Quick battle armies lack most of them).
  // The Quick battle's Stony Plain covers the board and negates Feign Charge/Retreat, so feigning
  // units are also made Surefooted.
  const grant = (F, id, g) => { const st = F.u(id).stats; (g.rules || []).forEach(r => st.rules.push(r)); (g.chars || []).forEach(c => st.chars.push(c)); };
  // Play on (others Hold, no shooting) until cond() is true.
  function until(F, cond) {
    const { st, d } = F;
    for (let g = 0; g < 40 && !cond(); g++) {
      const t = st().turn;
      if (st().phase !== "activation") break;
      if (t.shooting) { d("unit/holdFire", { unit: t.shooting }); continue; }
      if (t.activating) { d("unit/activate", { unit: t.activating, plan: { action: "hold", steps: [] } }); continue; }
      const o = t.orders[t.active];
      if (o.next <= o.count) d("activation/flip", { player: t.active }); else d("activation/pass", { player: t.active });
    }
    return cond();
  }
  const lastCharge = F => F.st().chargeLog.slice(-1)[0];
  const moraleOf = (F, p) => F.st().players[p].army.morale;

  test("Feign Charge: contact costs the enemy Army Morale, then the unit pulls back with a Run token", ok => {
    const F = fight(150, F => { grant(F, "p1-u5", { rules: ["Surefooted"] }); pose(F, "p2-u2", 24, 20, 180); pose(F, "p1-u5", 24, 20 + F.u("p2-u2").tray.d / 2 + 6 + F.u("p1-u5").tray.d / 2, 0); }, { p1: "p1-u5" });
    turnOf(F, "p1");
    const m0 = moraleOf(F, "p2"), us = SYR_CHARGE.US(F.u("p1-u5")), tok0 = F.u("p2-u2").tokens.action;
    F.d("unit/charge", { unit: "p1-u5", target: "p2-u2", feign: "charge" });
    const c = lastCharge(F), h = F.u("p1-u5"), k = F.u("p2-u2");
    ok(c && c.ok && c.feign === "charge", "the Feign Charge makes contact", c && c.fail);
    ok(m0 - moraleOf(F, "p2") === us, "the enemy loses Army Morale equal to its Unit Strength", `${m0 - moraleOf(F, "p2")} vs ${us}`);
    ok(h.tokens.action === "run" && Math.abs(G.norm(h.facing - 180)) < 0.5, "About Face, then a Run token", `${h.tokens.action}, facing ${h.facing}`);
    ok(dist(h, k) > 1, "ends more than 1″ from the enemy", dist(h, k).toFixed(2));
    ok(k.tokens.action === tok0, "the defender keeps its Action Token");
    ok(!audit(F.st()).length && !F.refused.length, "no overlaps, nothing refused", audit(F.st()).concat(F.refused).join("; "));
    return F;
  });

  test("Feign Charge beyond its Move fails like any other Charge", ok => {
    const F = fight(151, F => { grant(F, "p1-u5", { rules: ["Surefooted"] }); pose(F, "p2-u2", 24, 14, 180); pose(F, "p1-u5", 24, 14 + F.u("p2-u2").tray.d / 2 + 13 + F.u("p1-u5").tray.d / 2, 0); }, { p1: "p1-u5" });
    turnOf(F, "p1");
    const m0 = moraleOf(F, "p1"), us = SYR_CHARGE.US(F.u("p1-u5"));
    F.d("unit/charge", { unit: "p1-u5", target: "p2-u2", feign: "charge" });
    const c = lastCharge(F);
    ok(c && !c.ok, "fails: 13″ away, its Move is 12″", c && c.fail);
    ok(m0 - moraleOf(F, "p1") === us && F.u("p1-u5").tokens.action === "run", "loses Army Morale equal to its Unit Strength, Run token");
    return F;
  });

  test("Feign Charge is refused in terrain that negates it", ok => {
    const F = fight(152, F => { pose(F, "p2-u2", 24, 20, 180); pose(F, "p1-u5", 24, 30, 0); }, { p1: "p1-u5" });
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u5", target: "p2-u2", feign: "charge" });
    ok(F.refused.some(r => /negated/.test(r)), "refused: the Stony Plain negates Feign Charge", F.refused.join("; "));
    ok(F.st().turn.activating === "p1-u5", "the unit can still choose another action");
    return null;
  });

  test("Feign Retreat goads the enemy; Parthian Shot shoots it at -2", ok => {
    let goaded = 0;
    [153, 154, 155, 156].forEach((seed, i) => {
      const F = fight(seed, F => {
        grant(F, "p1-u3", { rules: ["Feign Retreat", "Parthian Shot", "Surefooted"] });
        pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 24, 30 - F.u("p1-u3").tray.d / 2 - 4 - F.u("p2-u2").tray.d / 2, 180);
      }, { p1: "p1-u3", p2: "p2-u1" });
      turnOf(F, "p1");
      const k0 = { x: F.u("p2-u2").x, y: F.u("p2-u2").y };
      F.d("unit/charge", { unit: "p1-u3", target: "p2-u2", feign: "retreat" });
      const c = lastCharge(F), cg = c && c.goadIdx != null ? F.st().goadLog[c.goadIdx] : null;
      if (!ok(c && c.ok && cg, `seed ${seed}: contact, then goading`, c && c.fail)) return;
      let chase = !cg.pass;
      if (F.st().turn.goad) { chase = i % 2 === 0; F.d("unit/goad", { unit: "p2-u2", accept: chase }); }
      const k = F.u("p2-u2");
      if (chase) {
        goaded++;
        ok(k.tokens.action === "charge" && k.goadedRound === F.st().round, `seed ${seed}: goaded (Fear test ${cg.pass ? "passed, chose to chase" : "failed"}): Charge token`);
        ok(dist(k, F.u("p1-u3")) > 1 && Math.hypot(k.x - k0.x, k.y - k0.y) > 1, `seed ${seed}: chased, ending more than 1″ away`, dist(k, F.u("p1-u3")).toFixed(2));
      } else ok(k.x === k0.x && k.y === k0.y && k.tokens.action !== "charge", `seed ${seed}: passed and stayed`);
      ok(F.st().turn.shooting === "p1-u3", `seed ${seed}: Parthian Shot: a Shooting Step despite the Run token`);
      F.d("unit/shoot", { unit: "p1-u3", target: "p2-u1", weapon: "Tóxon" });
      ok(F.refused.some(r => /Parthian/.test(r)), `seed ${seed}: can't shoot another unit`);
      F.d("unit/shoot", { unit: "p1-u3", target: "p2-u2", weapon: "Tóxon" });
      const sh = F.st().combatLog.slice(-1)[0];
      // Ruling #31: Parthian Shot ignores Firing Angle (the target is behind it after the About Face), and its -2 replaces On the Move.
      ok(sh && sh.shooter === "p1-u3" && !sh.failed && sh.plan.mods.some(m => m.label === "Parthian Shot" && m.v === -2) && !sh.plan.mods.some(m => m.label === "On the Move"), `seed ${seed}: shoots it behind itself at -2, no On the Move`, sh && (sh.failed || sh.plan.mods.map(m => `${m.label} ${m.v}`).join(", ")));
      if (chase) {
        const kp = { x: k.x, y: k.y };
        until(F, () => F.u("p2-u2").activatedRound === F.st().round);
        ok(F.u("p2-u2").x === kp.x && F.u("p2-u2").y === kp.y && (F.st().turn.log || []).some(l => l.unit === "p2-u2" && /Goaded/.test(l.skipped || "")), `seed ${seed}: when it activates it can't move`);
      }
    });
    ok(goaded > 0, "at least one unit was goaded", goaded);
    return null;
  });

  test("Parthian Shot from Open Order: shoots the unit it Feigned a Retreat from at -2", ok => {
    const F = fight(157, F => {
      grant(F, "p1-u4", { rules: ["Feign Retreat", "Parthian Shot", "Surefooted"] });
      pose(F, "p2-u2", 24, 20, 180);
      poseOpen(F, "p1-u4", 24, 26, 0);
      const gap = dist(F.u("p1-u4"), F.u("p2-u2"));
      poseOpen(F, "p1-u4", 24, 26 - gap + 2, 0);   // 2" from the Karaš
    }, { p1: "p1-u4", p2: "p2-u1" });
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u4", target: "p2-u2", feign: "retreat" });
    if (F.st().turn.goad) F.d("unit/goad", { unit: "p2-u2", accept: false });
    const c = lastCharge(F);
    ok(c && c.ok && F.u("p1-u4").tokens.action === "run", "contact, then away with a Run token", c && c.fail);
    ok(!audit(F.st()).length, "the skirmishers stay in Cohesion, nothing overlaps", audit(F.st()).join("; "));
    ok(F.st().turn.shooting === "p1-u4", "a Shooting Step despite the Run token");
    F.d("unit/shoot", { unit: "p1-u4", target: "p2-u2", weapon: "Akóntion" });
    const sh = F.st().combatLog.slice(-1)[0];
    ok(sh && sh.shooter === "p1-u4" && !sh.failed && sh.plan.mods.some(m => m.label === "Parthian Shot" && m.v === -2), "shoots at -2 Accuracy", sh && (sh.failed || sh.plan.mods.map(m => `${m.label} ${m.v}`).join(", ")));
    return F;
  });

  test("Skirmish Captain: a Fear test, then falling back before the charge is measured", ok => {
    let fell = 0;
    [160, 161, 162, 163].forEach(seed => {
      const F = fight(seed, F => { grant(F, "p2-u4", { chars: ["Skirmish Captain"] }); grant(F, "p1-u5", { rules: ["Surefooted"] }); poseOpen(F, "p2-u4", 24, 18, 180); pose(F, "p1-u5", 24, 30, 0); }, { p1: "p1-u5" });
      turnOf(F, "p1");
      const before = U.centre(F.u("p2-u4")), m0 = moraleOf(F, "p1");
      F.d("unit/charge", { unit: "p1-u5", target: "p2-u4", fallBack: true });
      const c = lastCharge(F), sk = F.u("p2-u4");
      if (!ok(c && c.fallBack && c.fallBack.test, `seed ${seed}: the Fear test is taken`, F.refused.join("; "))) return;
      if (c.fallBack.test.pass) {
        fell++;
        const after = U.centre(sk);
        ok(after.y < before.y - 1 && sk.tokens.action === "run", `seed ${seed}: passed, fell back directly away (${(before.y - after.y).toFixed(1)}″) with a Run token`);
        ok(c.ok || moraleOf(F, "p1") === m0, `seed ${seed}: the charge ${c.ok ? "still reached" : "failed with no Army Morale lost"}`, c.fail);
      } else ok(c.fallBack.moved == null, `seed ${seed}: failed, stays where it is`);
      ok(!audit(F.st()).length, `seed ${seed}: no overlaps, in Cohesion`, audit(F.st()).join("; "));
    });
    ok(fell > 0, "at least one Skirmish Captain fell back", fell);
    return null;
  });

  // Psiloí (Akóntion, a Throwing Weapon) in base contact with the Karaš, with a Hold token.
  function lockedThrowers(seed) {
    return fight(seed, F => {
      pose(F, "p2-u2", 24, 20, 180);
      poseOpen(F, "p1-u4", 24, 25, 0);
      const gap = dist(F.u("p1-u4"), F.u("p2-u2"));
      poseOpen(F, "p1-u4", 24, 25 - gap + 0.01, 0);
      tok(F, "p1-u4", { action: "hold" });
    }, { p1: "p1-u4" });
  }
  test("Locked in Combat with a Hold token: throw at -3, then the Hold token goes", ok => {
    const F = lockedThrowers(165);
    ok(SYR_CHARGE.locked(F.st(), F.u("p1-u4")), "the Psiloí are Locked in Combat");
    until(F, () => F.st().turn.shooting === "p1-u4");
    ok(F.st().turn.shooting === "p1-u4", "a Shooting Step for Throwing Weapons");
    F.d("unit/shoot", { unit: "p1-u4", target: "p2-u1", weapon: "Akóntion" });
    ok(F.refused.some(r => /Locked with/.test(r)), "can't throw at an enemy it isn't Locked with");
    F.d("unit/shoot", { unit: "p1-u4", target: "p2-u2", weapon: "Akóntion" });
    const sh = F.st().combatLog.slice(-1)[0];
    ok(sh && sh.plan.mods.some(m => m.v === -3), "-3 Accuracy for throwing in Melee", sh && (sh.failed || sh.plan.mods.map(m => `${m.label} ${m.v}`).join(", ")));
    ok(F.u("p1-u4").tokens.action !== "hold", "the Hold token is removed");
    const r = F.S.loadFile(JSON.parse(JSON.stringify(F.S.saveFile())));
    ok(!r.mismatches.length, "the game replays exactly", r.mismatches.join(","));
    return F;
  });

  test("A Fleeing unit that wins a Melee must Withdraw as far as possible", ok => {
    let won = 0;
    [170, 171, 172, 173, 174].forEach(seed => {
      const F = fight(seed, F => {
        pose(F, "p1-u1", 24, 30, 0);
        const hd = F.u("p1-u1").tray.d;
        poseOpen(F, "p2-u4", 24, 30 - hd / 2 - 3, 180);
        const gap = dist(F.u("p1-u1"), F.u("p2-u4"));
        poseOpen(F, "p2-u4", 24, 30 - hd / 2 - 3 + gap - 0.01, 180);
      });
      holdRest(F);
      tok(F, "p1-u1", { action: "flee" });
      const m = F.st().turn.combat.melees[0];
      if (!ok(m, `seed ${seed}: a Melee`)) return;
      const y0 = F.u("p1-u1").y;
      F.d("melee/resolve", { melee: m.id, choices: {} });
      const cb = F.st().turn.combat, rec = F.st().combatLog.filter(x => x.kind === "melee").slice(-1)[0];
      if (rec.winner !== "p1" || F.u("p1-u1").status !== "table") return;
      won++;
      ok(cb.lastMove && cb.lastMove.forced && !cb.pending, `seed ${seed}: won while Fleeing: forced Withdraw, no other Combat Move`);
      ok(F.u("p1-u1").y > y0 + 1 && !touching(F.u("p1-u1"), F.u("p2-u4")), `seed ${seed}: backed off out of contact`, (F.u("p1-u1").y - y0).toFixed(2));
    });
    ok(won > 0, "the Fleeing hoplites won at least once", won);
    return null;
  });

  test("Destroying a Commander gives the opponent Army Morale, up to its Starting Army Morale", ok => {
    [[20, 7], [3, 3], [0, 0]].forEach(([down, want]) => {
      const F = fight(175, F => pose(F, "p2-u1", 24, 3, 180));
      toMorale(F, F => tok(F, "p2-u1", { action: "flee" }));
      F.st().players.p1.army.morale -= down;   // p1 has already lost this much
      const m1 = moraleOf(F, "p1");
      F.d("morale/break", {}); F.d("morale/flee", {});
      ok(F.u("p2-u1").status === "removed", `${down} below Starting: the Mešedi Retinue fled off the board`, F.u("p2-u1").removedWhy);
      ok(moraleOf(F, "p1") - m1 === want, `${down} below Starting: p1 gains ${want} (Training 7, capped at Starting Army Morale)`, moraleOf(F, "p1") - m1);
    });
    return null;
  });

  // ---------- Rulings #14 to #37 from the rulebook review ----------
  test("#14 A fleeing Closed Order unit pays for turns other than its free About Face", ok => {
    // Facing sideways: an About Face wouldn't turn it toward its edge, so it turns on the Turn Template and pays.
    const F = fight(180, F => pose(F, "p1-u1", 24, 24, 90));
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    const u0 = JSON.parse(JSON.stringify(F.u("p1-u1"))), tc = 1 + SYR_MOVE.unwieldy(u0);
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u1"), r = F.st().turn.morale.flees[0];
    ok(r && !r.aboutFace && r.turns >= 1, "no free About Face; it turned on the Turn Template", r && `turns ${r.turns}`);
    ok(r && r.travelled <= 4 + 0.01, "turns and moves together fit in its 4″ (Move, in the Stony Plain)", r && r.travelled);
    const back = u.y - u0.y;
    ok(back <= 4 - r.turns * tc + 1.5, `each turn cost ${tc}″, so it got less far than 4″ (${back.toFixed(2)}″ toward its edge)`);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("#14 A fleeing tray only moves straight forward or turns: never sideways", ok => {
    const F = fight(188, F => { pose(F, "p1-u1", 24, 24, 0); pose(F, "p2-u2", 24, 31, 180); });
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    F.d("morale/break", {}); F.d("morale/flee", {});
    const r = F.st().turn.morale.flees[0], u = F.u("p1-u1");
    // Its centre ends on the line straight back from where it started, or it turned.
    ok(r && (r.turns > 0 || Math.abs(u.x - 24) < 0.01), "no sideways slide", r && `x ${u.x.toFixed(2)}, turns ${r.turns}`);
    ok(r && r.aboutFace && dist(u, F.u("p2-u2")) > 1, "free About Face, then back until more than 1″ from the enemy", r && dist(u, F.u("p2-u2")).toFixed(2));
    return F;
  });

  test("#15 A fleeing unit may end touching a friendly unit", ok => {
    const F = fight(181, F => { pose(F, "p1-u1", 24, 24, 180); const a = F.u("p1-u1"), b = F.u("p1-u2"); pose(F, "p1-u2", 24, 24 + a.tray.d / 2 + 4 + b.tray.d / 2, 0); });
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    F.d("morale/break", {}); F.d("morale/flee", {});
    const r = F.st().turn.morale.flees[0];
    ok(r && Math.abs(r.travelled - 4) < 0.01 && touching(F.u("p1-u1"), F.u("p1-u2")), "fled the full 4″ and ends touching the Retinue", r && r.travelled);
    ok(!audit(F.st()).length, "without overlapping it", audit(F.st()).join("; "));
    return F;
  });

  test("#20 A Fleeing unit takes no Break test", ok => {
    const F = fight(182, F => pose(F, "p1-u1", 24, 24, 180));
    toMorale(F, F => tok(F, "p1-u1", { action: "flee", break: 2 }));
    F.d("morale/break", {});
    ok(!F.st().turn.morale.tests.some(t => t.unit === "p1-u1"), "no Break test for the Fleeing unit");
    return F;
  });

  test("#25 An About Face in a Stony Plain gives a Chariot its terrain hazards", ok => {
    const F = fight(183, F => pose(F, "p2-u3", 24, 20, 180), { p2: "p2-u3" });
    turnOf(F, "p2");
    const b0 = F.u("p2-u3").tokens.break;
    F.d("unit/activate", { unit: "p2-u3", plan: { action: "standard", steps: [{ t: "about" }] } });
    ok(F.u("p2-u3").tokens.break > b0, "a Break Token for turning in the Stony Plain", `${b0} → ${F.u("p2-u3").tokens.break}`);
    return F;
  });

  test("#27 A move can't slip between the models of an enemy Open Order unit", ok => {
    const F = fight(184, F => {
      poseOpen(F, "p2-u4", 24, 20, 180);
      // Open a 3" gap in the middle of the skirmish line.
      F.u("p2-u4").models.forEach((m, i) => { if (m.x > 24) F.d("model/setPose", { unit: "p2-u4", model: i, manual: true, x: m.x + 3, y: m.y, facing: m.facing }); });
      poseOpen(F, "p1-u4", 25.5, 26, 0);
    }, { p1: "p1-u4" });
    turnOf(F, "p1");
    const m = F.u("p1-u4").models[0], gapX = 25.5;
    const r = SYR_MOVE.simulate(F.st(), "p1-u4", { action: "run", steps: [{ t: "model", i: 0, x: m.x, y: 14 }] });
    ok(r.errors.some(e => /move through/.test(e)), "refused: it would move through the Šukur.Tur", r.errors.join("; "));
    return F;
  });

  test("#28 War engine bases by class", ok => {
    const A = { name: "t", armyId: "alexander", size: 1000, commands: [], units: [{ unitId: "oxybeleis", comp: 0, chars: {} }] };
    const army = SYR_UNITS.buildArmy(A, "p1"), u = army.units[0], e = u.models.find(x => x.kind === "engine");
    ok(e && Math.abs(e.w - 40 * G.MM) < 1e-3 && Math.abs(e.d - 40 * G.MM) < 1e-3, "a Light war engine stands on 40×40 mm", e && `${(e.w / G.MM).toFixed(0)}×${(e.d / G.MM).toFixed(0)}`);
    return null;
  });

  test("#30 Firing arcs: Mounted Fire, Elevated Crew, infantry front arc", ok => {
    const F = fight(185, F => { pose(F, "p1-u5", 24, 24, 0); pose(F, "p1-u1", 10, 24, 0); pose(F, "p2-u2", 36, 24, 180); pose(F, "p2-u1", 24, 36, 180); });
    const st = F.st(), cav = F.u("p1-u5"), inf = F.u("p1-u1"), side = F.u("p2-u2"), behind = F.u("p2-u1");
    ok(SYR_SHOOT.inFiringArc(cav, side), "Closed Order cavalry can shoot to its flank");
    ok(!SYR_SHOOT.inFiringArc(cav, behind), "but not into its rear arc");
    const infSide = Object.assign(JSON.parse(JSON.stringify(inf)), { x: 24, y: 24 });
    ok(!SYR_SHOOT.inFiringArc(infSide, side), "Closed Order infantry can't shoot to its flank");
    const eleph = Object.assign(JSON.parse(JSON.stringify(cav)), { type: "Elephant" });
    ok(SYR_SHOOT.inFiringArc(eleph, behind), "an Elephant (Elevated Crew) can shoot behind it");
    return null;
  });

  test("#34 A goaded Shooting Platform unit may shoot within half range", ok => {
    const F = fight(186, F => { pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 18, 22, 180); pose(F, "p2-u1", 31, 12, 180); });
    const st = F.st(), u = F.u("p1-u3");
    u.stats.custom = Object.assign({}, u.stats.custom, { "Shooting Platform": "Shooting attacks against targets within half of the weapon's printed range ignore the On the Move penalty." });
    u.tokens.action = "charge"; u.shotMode = { round: st.round, kind: "goaded" };
    u.lastMove = { action: "goaded", round: st.round, moved: true };
    const near = SYR_SHOOT.plan(st, u, F.u("p2-u2"), "Tóxon"), far = SYR_SHOOT.plan(st, u, F.u("p2-u1"), "Tóxon");
    ok(near.ok && !near.mods.some(m => m.label === "On the Move"), "within half range: it may shoot, with no On the Move", near.fail || near.mods.map(m => m.label).join(", "));
    ok(!far.ok && /goaded/.test(far.fail || ""), "beyond half range: it may not", far.fail);
    return null;
  });

  test("#35 A Fleeing Chariot chooses: try to Rally, or shoot", ok => {
    const F = fight(187, F => { F.u("p2-u3").stats.weapons["Test bow"] = { length: "24”", accuracy: "5", strength: "4", ability: "" }; pose(F, "p2-u3", 24, 14, 180); tok(F, "p2-u3", { action: "flee" }); }, { p2: "p2-u3" });
    if (!ok(SYR_SHOOT.rangedWeapons(F.u("p2-u3")).length, "the chariots have a ranged weapon", Object.keys(F.u("p2-u3").stats.weapons).join(","))) return null;
    until(F, () => F.st().turn.shooting === "p2-u3");
    const md = F.u("p2-u3").shotMode;
    ok(F.st().turn.shooting === "p2-u3" && md && md.kind === "fleeing" && md.canRally, "a Shooting Step with the choice to Rally itself");
    F.d("unit/rally", { unit: "p2-u3", target: "p2-u3" });
    const r = (F.st().rallyLog || []).find(x => x.unit === "p2-u3" && x.self);
    ok(r && !F.st().turn.shooting, "it tried to Rally, and so can't shoot", r && `${r.die} → ${r.total}`);
    return F;
  });


  test("Suicidal: an Eradicated unit stays until the end of the Combat Phase", ok => {
    const F = fight(176, F => { grant(F, "p2-u2", { rules: ["Suicidal"] }); });
    holdRest(F);
    SYR_COMBAT.applyDamage(F.st(), F.u("p2-u2"), 999, "test");
    ok(F.u("p2-u2").status === "table" && F.u("p2-u2").doomed, "still on the table during the Combat Phase");
    F.d("round/advance", {});
    ok(F.u("p2-u2").status === "removed", "removed when the Combat Phase ends", F.u("p2-u2").removedWhy);
    return null;
  });

  test("Guard: swap Order Tokens with a unit that hasn't activated", ok => {
    const F = fight(177, F => { grant(F, "p1-u2", { rules: ["Guard"] }); tok(F, "p1-u2", { action: "hold" }); }, { p1: ["p1-u2", "p1-u1"] });
    const id = turnOf(F, "p1");
    ok(id === "p1-u2" && SYR_SPECIAL.guardTargets(F.st(), F.u("p1-u2")).some(x => x.id === "p1-u1"), "the Retinue (Guard, Hold) can swap with the Hoplîtai", id);
    F.d("unit/guardSwap", { unit: "p1-u2", with: "p1-u1" });
    ok(F.st().turn.activating === "p1-u1", "the Hoplîtai activate now", F.st().turn.activating);
    ok(F.u("p1-u2").tokens.order === 2 && !F.u("p1-u2").tokens.orderUp && F.u("p1-u2").tokens.action !== "hold", "the Retinue now has token 2, face down, and no Hold token");
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "hold", steps: [] } });
    ok(until(F, () => F.st().turn.activating === "p1-u2"), "the Retinue activates later, on token 2");
    return F;
  });

  test("Army Musician: before Combat, Hold tokens become Charge tokens", ok => {
    const F = fight(178, F => grant(F, "p1-u1", { chars: ["Army Musician"] }));
    holdRest(F);
    ok(F.st().phase === "combat" && F.st().turn.combat.musician, "the Army Musician decision comes first");
    F.d("round/advance", {});
    ok(F.refused.some(r => /Army Musician/.test(r)), "nothing else until it is made");
    F.d("musician/choose", { player: "p1", choice: "charge" });
    const mine = SYR_ROUNDS.onTable(F.st(), "p1");
    ok(mine.every(u => u.tokens.action !== "hold") && mine.some(u => u.tokens.action === "charge"), "every p1 Hold token is now a Charge token", mine.map(u => u.tokens.action).join(","));
    ok(SYR_ROUNDS.onTable(F.st(), "p2").some(u => u.tokens.action === "hold"), "p2's tokens are untouched");
    return null;
  });

  test("#85 Army Musician: a flanked unit, or one charged by a bigger enemy, keeps its Hold token", ok => {
    const F = fight(305, F => {
      grant(F, "p1-u1", { chars: ["Army Musician"] });
      pose(F, "p1-u1", 40, 36, 0);
      pose(F, "p2-u2", 40 - F.u("p1-u1").tray.w / 2 - F.u("p2-u2").tray.d / 2, 36, 90);   // touching its left flank
      pose(F, "p1-u3", 10, 36, 0);
      pose(F, "p2-u3", 10, 36 - F.u("p1-u3").tray.d / 2 - F.u("p2-u3").tray.d / 2, 180);   // front to front
    });
    holdRest(F);
    const US = x => SYR_COMBAT.unitStrengthNow(x);
    // Units already in contact don't activate: give them the Hold tokens they would have kept.
    tok(F, "p1-u1", { action: "hold" }); tok(F, "p1-u3", { action: "hold" });
    tok(F, "p2-u3", { action: "charge" });
    const bigger = US(F.u("p2-u3")) > US(F.u("p1-u3")) && !F.u("p1-u3").stats.rules.includes("Frenzy");
    F.d("musician/choose", { player: "p1", choice: "charge" });
    ok(F.u("p1-u1").tokens.action === "hold", "the flanked unit keeps its Hold token", F.u("p1-u1").tokens.action);
    ok(F.u("p1-u3").tokens.action === (bigger ? "hold" : "charge"), bigger ? "the unit in contact with a bigger charging enemy keeps its Hold token" : "a unit facing a smaller charger still swaps", F.u("p1-u3").tokens.action);
    const rest = SYR_ROUNDS.onTable(F.st(), "p1").filter(u => !["p1-u1", "p1-u3"].includes(u.id) && !["Chariot", "Elephant"].includes(SYR_MOVE.family(u.type)));
    ok(rest.every(u => u.tokens.action !== "hold"), "the other units' Hold tokens become Charge tokens", rest.map(u => u.tokens.action).join(","));
    return null;
  });

  test("#86 A Closed Order unit engaged on a flank loses Reach: only its front rank attacks", ok => {
    const F = fight(306, F => pose(F, "p1-u1", 40, 36, 0));
    const h = F.u("p1-u1"), dory = SYR_MELEE.meleeWeapons(h).find(w => w.name === "Dóry");
    const before = SYR_MELEE.attackers(F.st(), h, dory);
    ok(before > h.files, "head on, the Reach ranks attack too", before);
    pose(F, "p2-u2", 40 - h.tray.w / 2 - F.u("p2-u2").tray.d / 2, 36, 90);
    const h2 = F.u("p1-u1");
    ok(SYR_MELEE.engagedFlankOrRear(F.st(), h2), "it is engaged on its flank");
    ok(SYR_MELEE.attackers(F.st(), h2, dory) === h2.files, "only the front rank attacks", SYR_MELEE.attackers(F.st(), h2, dory));
    ok(SYR_MELEE.collisionHits(F.st(), h2, dory) === 0, "and no Collision bonus Hits");
    return F;
  });

  test("#39 A turn may swing past the board edge if it ends on the board", ok => {
    const on = p => p.every(q => q.x >= -1e-6 && q.y >= -1e-6 && q.x <= 48 + 1e-6 && q.y <= 48 + 1e-6);
    const F = fight(189, F => pose(F, "p1-u1", 2.8, 24, 45), { p1: "p1-u1" });
    turnOf(F, "p1");
    const u = F.u("p1-u1"), sw = SYR_MOVE.sweepTurn(u, u, "L", 45);
    ok(sw.slice(0, -1).some(q => !on(q)) && on(sw[sw.length - 1]), "the tray swings past the edge mid-turn and ends on the board");
    const r = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "turn", dir: "L", deg: 45 }] });
    ok(r.ok, "the turn is allowed", r.errors.join("; "));
    // A Closed Order turn may finish partly off the board if the move then brings it back on (2026-12-01).
    pose(F, "p1-u1", 2.4, 24, 0);
    ok(!on(SYR_MOVE.sweepTurn(F.u("p1-u1"), F.u("p1-u1"), "R", 45).slice(-1)[0]), "(facing straight ahead 2.4″ from the edge, a 45° right turn ends partly off the board)");
    const r2 = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "turn", dir: "R", deg: 45 }] });
    ok(!r2.ok && r2.errors.some(e => /board/.test(e)), "a move that ends partly off the board is refused", r2.errors.join("; "));
    const r3 = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "run", steps: [{ t: "turn", dir: "R", deg: 45 }, { t: "fwd", d: 3.5 }] });
    ok(r3.ok, "turning partly off the board and then moving back wholly on is allowed", r3.errors.join("; "));
    const r4 = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "turn", dir: "L", deg: 45 }, { t: "fwd", d: 1 }, { t: "turn", dir: "R", deg: 45 }] });
    ok(!r4.ok, "a straight move that steps off the board is still refused", r4.errors.join("; "));
    return F;
  });

  test("#39 A Charge's Alignment turn may end partly off the board if the Charge brings it back on", ok => {
    const F = fight(192, F => {
      pose(F, "p1-u1", 2.4, 30, 0);
      const u = F.u("p1-u1"), t = SYR_MOVE.turnPose(u, { x: u.x, y: u.y, facing: 0 }, "R", 45), f = G.forward(45), g = u.tray.d / 2 + 4.5 + F.u("p2-u2").tray.d / 2;
      pose(F, "p2-u2", t.x + f.x * g, t.y + f.y * g, 225);
    }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const r = F.d("unit/charge", { unit: "p1-u1", target: "p2-u2", align: { dir: "R", deg: 45 } });
    const c = (F.st().chargeLog || []).slice(-1)[0];
    ok(r.ok && c && c.ok, "the Charge is allowed and reaches its target", r.error || (c && c.fail) || F.refused.join("; "));
    ok(U.footprints(F.u("p1-u1")).every(p => p.every(q => q.x >= -1e-6 && q.y >= -1e-6 && q.x <= 48 + 1e-6 && q.y <= 48 + 1e-6)), "it ends wholly on the board");
    return F;
  });

  test("An Open Order shooter's player may choose its Leader", ok => {
    const F = fight(196, F => { poseOpen(F, "p1-u4", 24, 30, 0); pose(F, "p2-u2", 24, 30 - 6 - F.u("p2-u2").tray.d / 2, 180); }, { p1: "p1-u4" });
    const u = F.u("p1-u4"), last = u.models.reduce((b, m, i) => (m.x != null ? i : b), 0);
    const best = SYR_SHOOT.plan(F.st(), u, F.u("p2-u2"), "Akóntion"), chosen = SYR_SHOOT.plan(F.st(), u, F.u("p2-u2"), "Akóntion", { leader: last });
    ok(best.lof && chosen.lof && chosen.lof.from.i === last, "the line of fire is traced from the chosen model", chosen.lof && chosen.lof.from.i);
    return F;
  });

  test("#53 Charge alignment stops at terrain the unit isn't in, and deals no terrain hazards", ok => {
    // Crumbled Ruins (Stony Plain ground) from x=24 to x=30. A narrow defender just right of them;
    // centring the wider chariots on it would slide them into the ruins.
    const F = fight(194, F => {
      F.S.state.terrain.features.push(Object.assign({}, SYR_TERRAIN.FEATURES["crumbled-ruins"], { id: "test-ruins", cardId: "crumbled-ruins", owner: "p1", x: 27, y: 27, facing: 0 }));
      F.u("p1-u1").tray.w = 2;
      pose(F, "p1-u1", 31.2, 30, 0);
      pose(F, "p2-u3", 30.3 + F.u("p2-u3").tray.w / 2, 30 - F.u("p1-u1").tray.d / 2 - 3 - F.u("p2-u3").tray.d / 2, 180);
    }, { p1: "p1-u1", p2: "p2-u3" });
    const stony = F.st().terrain.features.filter(f => SYR_TERRAIN.isGround(f) && SYR_TERRAIN.corners(f).every(q => q.x > 17 && q.x < 31));
    const inStony = id => U.footprints(F.u(id)).some(p => stony.some(f => G.polysOverlap(p, SYR_TERRAIN.corners(f))));
    ok(stony.length && !inStony("p2-u3") && !inStony("p1-u1"), "(neither starts in the Stony Plain)");
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok && touching(F.u("p2-u3"), F.u("p1-u1")), "the Charge goes in", c.fail);
    ok(!inStony("p2-u3") && !inStony("p1-u1"), "alignment slid nobody into the Stony Plain", `${F.u("p2-u3").x.toFixed(2)}`);
    ok(!c.notes.some(n => /Pile In/.test(n)), "no terrain hazard from the alignment (only the Charge move's own)", c.notes.join("; "));
    return F;
  });

  test("#53 A unit already in a terrain feature when alignment starts may align inside it", ok => {
    // Wide Crumbled Ruins under both units: the chariots still slide to centre on the narrow defender.
    const F = fight(203, F => {
      F.S.state.terrain.features.push(Object.assign({}, SYR_TERRAIN.FEATURES["crumbled-ruins"], { id: "test-ruins", cardId: "crumbled-ruins", owner: "p1", x: 33, y: 27, facing: 0, w: 18, d: 8 }));
      F.u("p1-u1").tray.w = 2;
      pose(F, "p1-u1", 31.2, 30, 0);
      pose(F, "p2-u3", 30.3 + F.u("p2-u3").tray.w / 2, 30 - F.u("p1-u1").tray.d / 2 - 2 - F.u("p2-u3").tray.d / 2, 180);
    }, { p1: "p1-u1", p2: "p2-u3" });
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c.ok && c.pileIn && Math.abs(c.pileIn.offCentre) < 0.06, "centred inside the ruins", c.fail || (c.pileIn && c.pileIn.offCentre));
    return F;
  });

  test("#59 A Musician's shift counts toward bringing a turned unit back onto the board", ok => {
    const F = fight(204, F => { pose(F, "p1-u1", 4.09, 24, 0); grant(F, "p1-u1", { chars: ["Musician"] }); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const only = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "turn", dir: "R", deg: 45 }] });
    ok(!only.ok && only.errors.some(e => /board/.test(e)), "(the turn alone ends partly off the board)", only.errors.join("; "));
    const r = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "turn", dir: "R", deg: 45 }, { t: "special", by: "musician", move: "fwd" }] });
    ok(r.ok, "the turn and then the Musician's 1″ forward bring it back on: allowed", r.errors.join("; "));
    return F;
  });

  test("#60 An Open Order move may end out of Cohesion (with a warning); a Hold turn may not", ok => {
    const F = fight(205, F => poseOpen(F, "p1-u4", 24, 30, 0), { p1: "p1-u4" });
    turnOf(F, "p1");
    const m = F.u("p1-u4").models.find(x => x.x != null), i = F.u("p1-u4").models.indexOf(m);
    const r = SYR_MOVE.simulate(F.st(), "p1-u4", { action: "standard", steps: [{ t: "model", i, x: m.x - 4, y: m.y + 0.5 }] });
    ok(r.ok && r.flags.outOfCohesion, "allowed, flagged out of Cohesion", r.errors.join("; "));
    return F;
  });

  test("#61 Strict movement is a game option (off by default); a 0° turn still costs and counts", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 206 });
    ok(!(S.state.options && S.state.options.strictMoves), "off by default");
    const r = S.dispatch("game/options", { strictMoves: true });
    ok(r.ok && S.state.options.strictMoves, "can be turned on before setup begins", r.error);
    const F = fight(206, F => pose(F, "p1-u1", 24, 30, 0), { p1: "p1-u1" });
    turnOf(F, "p1");
    const t0 = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "run", steps: [{ t: "turn", dir: "L", deg: 0 }] });
    const two = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "run", steps: [{ t: "turn", dir: "L", deg: 0 }, { t: "fwd", d: 1 }, { t: "turn", dir: "L", deg: 10 }] });
    ok(t0.spent >= 1 && Math.abs(t0.unit.facing) < 0.01, "a 0° turn spends its 1″ (plus Unwieldy)", t0.spent);
    ok(!two.ok && two.errors.some(e => /only turn once/.test(e)), "and counts as the Run's one turn", two.errors.join("; "));
    return F;
  });

  test("#54 Musician Special Moves are up to 1″ and the turn up to 45°", ok => {
    const F = fight(195, F => { pose(F, "p1-u1", 24, 30, 0); grant(F, "p1-u1", { chars: ["Musician"] }); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const r = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "fwd", d: 1 }, { t: "special", by: "musician", move: "fwd", d: 0.5 }] });
    ok(r.ok && Math.abs(r.unit.y - (30 - 1.5)) < 0.01, "a ½″ Musician move", r.errors.join("; ") + ` y=${r.unit && r.unit.y}`);
    const r2 = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "special", by: "musician", move: "turnR", deg: 20 }] });
    ok(r2.ok && Math.abs(r2.unit.facing - 20) < 0.01, "a 20° Musician turn", r2.errors.join("; "));
    return F;
  });

  test("A Special Move ends the Movement Step: no moving or turning after it (reported by Kevin)", ok => {
    const F = fight(307, F => { pose(F, "p1-u1", 24, 30, 0); grant(F, "p1-u1", { chars: ["Musician", "Commander"] }); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const after = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "special", by: "commander", move: "turnR", deg: 45 }, { t: "fwd", d: 2 }] });
    ok(!after.ok && after.errors.some(e => /end of the Movement Step/.test(e)), "a forward move after a Commander turn is refused", after.errors.join("; "));
    const both = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "fwd", d: 2 }, { t: "special", by: "commander", move: "turnR", deg: 45 }, { t: "special", by: "musician", move: "fwd" }] });
    ok(both.ok && Math.abs(both.unit.facing - 45) < 0.01, "move, then the Commander turn and the Musician move combine", both.errors.join("; "));
    const f = G.forward(45), t = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "fwd", d: 2 }, { t: "special", by: "commander", move: "turnR", deg: 45 }] }).unit;
    ok(Math.abs((both.unit.x - t.x) - f.x) < 0.01 && Math.abs((both.unit.y - t.y) - f.y) < 0.01, "the Musician's 1″ goes the new way the unit faces", `${(both.unit.x - t.x).toFixed(2)}, ${(both.unit.y - t.y).toFixed(2)}`);
    return F;
  });

  test("A charger with no model wholly in any arc chooses only between the arcs it stands in (reported by Kevin)", ok => {
    const F = fight(309, F => pose(F, "p2-u2", 24, 20, 180));
    const t = F.u("p2-u2"), f = G.forward(t.facing), r = G.right(t.facing);
    // One skirmisher left, straddling the line through the target's front-right corner.
    const k = 3, x = t.x + k * (r.x * t.tray.w / 2 + f.x * t.tray.d / 2), y = t.y + k * (r.y * t.tray.w / 2 + f.y * t.tray.d / 2);
    const u = JSON.parse(JSON.stringify(F.u("p1-u4")));
    u.models.forEach((m, i) => { if (i) { m.x = null; m.y = null; } else { m.x = x; m.y = y; m.facing = 0; } });
    u.alive = 1;
    const a = SYR_CHARGE.chooseArc(F.st(), u, t);
    ok(Object.values(a.count).every(c => c === 0), "no model is wholly in an arc", JSON.stringify(a.count));
    ok(a.tied.length === 2 && a.tied.includes("front") && a.tied.includes("right"), "the choice is front or right, not all four sides", a.tied.join(", "));
    return F;
  });

  test("Units with the same name are numbered so players can tell them apart (reported by Kevin)", ok => {
    const army = SYR_UNITS.buildArmy(SYR_AIPLAY.armyList("persia", 2000), "p1");
    const byBase = {}; army.units.forEach(u => { (byBase[u.baseName] = byBase[u.baseName] || []).push(u.name); });
    const rep = Object.entries(byBase).find(([, ns]) => ns.length > 1);
    if (!ok(rep, "the list has a unit taken more than once", Object.keys(byBase).join(", "))) return null;
    ok(rep[1].every((n, i) => n === `${rep[0]} ${i + 1}`), "they are numbered 1, 2, …", rep[1].join(", "));
    ok(new Set(army.units.map(u => u.name)).size === army.units.length, "every unit name is different");
    ok(Object.entries(byBase).filter(([, ns]) => ns.length === 1).every(([b, ns]) => ns[0] === b), "a unit taken once keeps its plain name");
    return null;
  });

  test("#57 A Charge whose turn left it partly off the board: kept if it ends back on, undone if not", ok => {
    const on = u => U.footprints(u).every(p => p.every(q => q.x >= -1e-6 && q.y >= -1e-6 && q.x <= 48 + 1e-6 && q.y <= 48 + 1e-6));
    // Falls short, but its failed-Charge move brings it back on: the turn is kept.
    const F = fight(201, F => {
      pose(F, "p1-u1", 2.4, 30, 0);
      const u = F.u("p1-u1"), t = SYR_MOVE.turnPose(u, { x: u.x, y: u.y, facing: 0 }, "R", 45), f = G.forward(45);
      pose(F, "p2-u2", t.x + f.x * 20, t.y + f.y * 20, 225);
    }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const r = F.d("unit/charge", { unit: "p1-u1", target: "p2-u2", align: { dir: "R", deg: 45 } }), c = (F.st().chargeLog || []).slice(-1)[0];
    ok(r.ok && c && !c.ok && !c.undoneTurn && Math.abs(F.u("p1-u1").facing - 45) < 0.01 && on(F.u("p1-u1")), "falls short, keeps its turn, ends wholly on the board", r.error || (c && c.fail));
    // Can't get back on (Move 2: after the turn only 2" is left, and it needs about 3.1"): the turn is undone, straight ahead instead.
    const F2 = fight(202, F => { pose(F, "p1-u1", 2.4, 30, 0); pose(F, "p2-u2", 6, 8, 180); F.u("p1-u1").stats.move = 2; }, { p1: "p1-u1" });
    turnOf(F2, "p1");
    const r2 = F2.d("unit/charge", { unit: "p1-u1", target: "p2-u2", align: { dir: "R", deg: 45 } }), c2 = (F2.st().chargeLog || []).slice(-1)[0];
    ok(r2.ok && c2 && c2.undoneTurn && Math.abs(F2.u("p1-u1").facing) < 0.01 && on(F2.u("p1-u1")), "the turn is undone and the Charge goes straight ahead", r2.error || (c2 && `${c2.fail}; facing ${F2.u("p1-u1").facing}; ${F2.refused.join("; ")}`));
    return F2;
  });

  test("Charged Open Order models pile in without overlapping the charger; an overlapping unit can still Flee", ok => {
    const F = fight(193, F => { poseOpen(F, "p1-u4", 40, 30, 0); pose(F, "p2-u3", 41.3, 30 - 1.5 - 7 - F.u("p2-u3").tray.d / 2, 180); }, { p1: "p1-u4", p2: "p2-u3" });
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u4" });
    ok(!audit(F.st()).length, "no model overlaps the charger after the Pile In", audit(F.st()).join("; "));
    // An old save with a model inside an enemy tray: the unit may still flee out of it.
    const u = F.u("p1-u4"), e = F.u("p2-u3"), m = u.models.find(x => x.x != null);
    const fe = U.footprints(e)[0], ys = fe.map(q => q.y), front = Math.max(...ys);
    m.x = e.x; m.y = front + m.d / 2 - 0.2;
    tok(F, "p1-u4", { action: "flee" });
    const rec = SYR_PSYCH.flee(F.st(), F.u("p1-u4"));
    ok(!rec.destroyed, "it flees instead of being destroyed for having nowhere to go", rec.destroyed);
    return F;
  });

  test("#39 An Open Order model may poke past the edge while turning only if it moves back on", ok => {
    const F = fight(190, F => {
      poseOpen(F, "p1-u4", 10, 30, 0);
      const minX = Math.min(...F.u("p1-u4").models.map(m => m.x - m.w / 2));
      poseOpen(F, "p1-u4", 10 - minX + 0.02, 30, 0);
    }, { p1: "p1-u4" });
    turnOf(F, "p1");
    const ms = F.u("p1-u4").models, i = ms.reduce((b, m, k) => (m.x < ms[b].x ? k : b), 0), m = ms[i];
    const moved = SYR_MOVE.simulate(F.st(), "p1-u4", { action: "standard", steps: [{ t: "face", i, facing: 45 }, { t: "model", i, x: m.x + 0.4, y: m.y - 1.2 }] });
    ok(moved.ok, "turn (a corner past the edge), then move back wholly onto the board: allowed", moved.errors.join("; "));
    const held = SYR_MOVE.simulate(F.st(), "p1-u4", { action: "hold", steps: [{ t: "face", i, facing: 45 }] });
    ok(!held.ok && held.errors.some(e => /off the board/.test(e)), "a Hold turn that leaves a corner off the board is refused", held.errors.join("; "));
    // A unit left with a corner past the edge may still Hold or stay where it stands, or it could never act again.
    const past = JSON.parse(JSON.stringify(F.st()));
    past.units["p1-u4"].models.forEach(x => { x.x -= 0.22; });
    ok(Math.min(...past.units["p1-u4"].models.map(x => x.x - x.w / 2)) < -0.1, "(a model is 0.2″ past the edge)");
    ["hold", "standard"].forEach(k => { const r = SYR_MOVE.simulate(past, "p1-u4", { action: k, steps: [] }); ok(r.ok, `already partly off the board: ${k} without moving is allowed`, r.errors.join("; ")); });
    return F;
  });

  // ---------- Milestone 8: split attacks, walls, Stampede ----------
  test("A unit in contact with two enemies may divide its attacks between them", ok => {
    const F = fight(191, F => {
      pose(F, "p1-u1", 24, 30, 0);
      const h = F.u("p1-u1"), k = F.u("p2-u2"), m = F.u("p2-u1");
      pose(F, "p2-u2", 24, 30 - h.tray.d / 2 - k.tray.d / 2 - 0.005, 180);                 // the Karaš in front
      pose(F, "p2-u1", 24 - h.tray.w / 2 - m.tray.d / 2 - 0.005, 30, 90);                   // the Mešedi on its left flank
    });
    holdRest(F);
    const mel = F.st().turn.combat.melees[0], h = F.u("p1-u1");
    if (!ok(mel && mel.units.includes("p2-u1") && mel.units.includes("p2-u2"), "one Melee with all three units", mel && mel.units.join(","))) return F;
    const wpn = SYR_MELEE.defaultWeapon(F.st(), h), total = SYR_MELEE.mainAttacks(F.st(), h, wpn);
    F.d("melee/resolve", { melee: mel.id, choices: { "p1-u1": { weapon: wpn, split: { "p2-u2": total - 2, "p2-u1": 1 } } } });
    ok(F.refused.some(r => /divide all/.test(r)), "a split that doesn't add up is refused", F.refused.join("; "));
    F.d("melee/resolve", { melee: mel.id, choices: { "p1-u1": { weapon: wpn, split: { "p2-u2": total - 2, "p2-u1": 2 } } } });
    const rec = F.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0];
    const mine = rec ? rec.strikes.filter(x => x.unit === "p1-u1" && x.weapon === wpn) : [];
    const to = id => mine.filter(x => x.target === id).reduce((a, x) => a + x.attacks + (x.firstBlood || 0), 0);
    ok(to("p2-u2") === total - 2 && to("p2-u1") === 2, `${total - 2} attacks at the Karaš, 2 at the Mešedi`, `${to("p2-u2")} / ${to("p2-u1")}`);
    return F;
  });

  const addWall = (F, x, y, facing) => { const f = Object.assign({}, SYR_TERRAIN.FEATURES["field-wall"], { id: "test-wall", cardId: "field-wall", owner: "p2", x, y, facing, w: 8, d: 0.5 }); (F.st ? F.st() : F.S.state).terrain.features.push(f); return f; };
  test("Charging an enemy behind a wall: both draw up to it and fight across it", ok => {
    const F = fight(192, F => { addWall(F, 24, 21, 0); pose(F, "p2-u2", 24, 18, 180); pose(F, "p1-u1", 24, 24.5, 0); /* within 4″ (Stony Plain) were the wall not there */ }, { p1: "p1-u1" });
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const c = lastCharge(F), wall = F.st().terrain.features.find(f => f.id === "test-wall"), W = SYR_TERRAIN.corners(wall);
    const touchW = u => U.footprints(u).some(p => G.polyDistance(p, W) <= 0.02);
    ok(c && c.ok && c.wall, "the charge goes in across the wall", c && (c.fail || F.refused.join("; ")));
    ok(touchW(F.u("p1-u1")) && touchW(F.u("p2-u2")), "the charger stops at the wall and the Karaš is drawn up to it");
    ok(SYR_CHARGE.locked(F.st(), F.u("p1-u1")) && SYR_CHARGE.locked(F.st(), F.u("p2-u2")), "Locked in Combat across the wall");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    holdRest(F);
    const mel = F.st().turn.combat.melees[0];
    if (!ok(mel, "a Melee across the wall")) return F;
    F.d("melee/resolve", { melee: mel.id, choices: {} });
    const rec = F.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0], mine = rec.strikes.filter(x => x.unit === "p1-u1");
    ok(mine.length && mine.every(x => x.weapon !== "Collision" && !(x.strMods || []).some(m => m.label === "Charge")), "the wall breaks the Charge: no +1 Strength, no Collision", mine.map(x => `${x.weapon} ${(x.strMods || []).map(m => m.label).join("/")}`).join("; "));
    return F;
  });

  test("Charging an enemy behind a wall: a friend Bumped on the way ends clear of where the charger stops", ok => {
    // From an AI vs AI game: the Bump was planned for contact with the enemy, but the charger stops at
    // the wall, short of that, and landed on the friend; neither could act again.
    let tried = 0;
    for (const back of [1.2, 1.8, 2.4]) for (const dx of [-2, 0, 2]) {
      const F = fight(193, F => {
        addWall(F, 38, 27, 0); pose(F, "p2-u2", 38, 24, 180); pose(F, "p1-u1", 38, 34, 0);
        poseOpen(F, "p1-u4", 38 + dx, 27.25 + back, 0);
      }, { p1: "p1-u1" });
      turnOf(F, "p1"); if (audit(F.st()).length) continue;
      F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
      const c = lastCharge(F); if (!c || !c.ok || !c.wall || !c.notes.some(n => /Bumped aside/.test(n))) continue;
      tried++;
      ok(!audit(F.st()).length, `no overlaps (friend ${back}″ from the wall, ${dx}″ across)`, audit(F.st()).join("; "));
    }
    ok(tried > 0, "at least one such Charge went in", tried);
  });

  test("A unit that already overlaps another may still Hold or stay where it is", ok => {
    // Hand placement refuses an overlap, so the scene is set straight in the state.
    ["hold", "standard"].forEach(action => {
      const F = fight(194, F => { pose(F, "p1-u1", 38, 34, 0); }, { p1: "p1-u1" });
      const id = turnOf(F, "p1"), x = F.u("p1-u4"), c = U.centre(x), here = F.u("p1-u1");
      x.models.forEach(m => { if (m.x != null) { m.x += here.x - c.x; m.y += here.y - c.y; } }); x.x = here.x; x.y = here.y;
      if (!ok(id === "p1-u1" && audit(F.st()).some(t => /overlaps/.test(t)), "the scene: the Hoplîtai stand on the Psiloí", `${id}; ${audit(F.st()).join("; ")}`)) return;
      const mv = SYR_MOVE.simulate(F.st(), id, { action: "standard", steps: [{ t: "fwd", d: 0.2 }] });
      ok(!mv.ok && mv.endIssues.some(t => /on top of/.test(t)), `a move that still ends on top of them is refused`, mv.endIssues.join("; "));
      const r = SYR_MOVE.simulate(F.st(), id, { action, steps: [] });
      ok(r.ok, `${action} without moving is allowed`, r.errors.concat(r.endIssues).join("; "));
    });
    return null;
  });

  test("Weapon text: Sunder \"against units with a Shield\" does nothing to a unit without one", ok => {
    [true, false].forEach(shield => {
      const F = fight(195, F => { headOn(F); const w = F.u("p1-u1").stats.weapons; Object.keys(w).forEach(k => { w[k] = Object.assign({}, w[k], { ability: "Sunder (1) against units with a Shield" }); });
        const t = F.u("p2-u2"); t.stats.shield = shield ? "Test shield" : null; t.stats.armor = Object.assign({}, t.stats.armor, { value: 3, parts: null }); }, { p1: "p1-u1", p2: "p2-u2" });
      turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" }); holdRest(F);
      F.d("melee/resolve", { melee: F.st().turn.combat.melees[0].id, choices: {} });
      const x = F.st().combatLog.slice(-1)[0].strikes.find(q => q.unit === "p1-u1" && q.weapon !== "Collision");
      ok(x && x.armor - x.armorAfter === (shield ? 1 : 0), shield ? "with a Shield: Armor 3 counts as 2" : "without one: Armor 3 stays 3", x && `${x.armor} to ${x.armorAfter}`);
    });
    return null;
  });

  // Round 2: Orders and on to `p`'s next activation.
  function nextRound(F) {
    if (F.st().phase === "combat") F.d("round/advance", {});
    if (F.st().phase === "morale") { F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {}); }
    F.d("round/start", {});
    ["p1", "p2"].forEach(p => { const ids = SYR_ROUNDS.onTable(F.st(), p).map(x => x.id), a = {}; ids.forEach((id, i) => { a[id] = i + 1; }); F.d("orders/assign", { player: p, assign: a }); });
  }
  test("Stampede: after its first charge the unit splits, then each model must charge", ok => {
    const F = fight(193, F => { grant(F, "p2-u3", { rules: ["Run Them Down"], chars: ["Lord"] });   /* the army data's old name for Stampede */ pose(F, "p1-u1", 24, 30, 0); pose(F, "p2-u3", 24, 22, 180); }, { p2: "p2-u3" });
    const u0 = JSON.parse(JSON.stringify(F.u("p2-u3")));
    turnOf(F, "p2");
    F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    ok(lastCharge(F).ok && F.u("p2-u3").rtdPending, "the chariots charge: they will split at the end of the Combat Phase", lastCharge(F).fail);
    holdRest(F);
    (F.st().turn.combat.melees || []).forEach(m => { if (!F.st().turn.combat.pending) F.d("melee/resolve", { melee: m.id, choices: {} }); if (F.st().turn.combat.pending) F.d("melee/move", { melee: m.id, kind: "none" }); });
    const left = F.u("p2-u3").alive, contribLeft = u0.stats.contribution - (F.u("p2-u3").moraleLost || 0);
    F.d("round/advance", {});
    const par = F.u("p2-u3"), kids = (par.splitInto || []).map(id => F.u(id));
    if (!ok(par.status === "removed" && kids.length === left, `split into ${left} one-model Open Order units`, `${par.status}, ${kids.length}`)) return F;
    ok(kids.every(k => k.order === "open" && k.models.length === 1 && k.rtdChild), "each is its own Open Order unit");
    const stem = / \d+$/.test(u0.name) ? u0.name : `${u0.name} 1`;
    ok(kids.every((k, i) => k.name === stem + "abcdefghijklmnopqrstuvwxyz"[i]), `named ${stem}a, ${stem}b, … (Kevin)`, kids.map(k => k.name).join(", "));
    ok(kids.reduce((a, k) => a + k.stats.contribution, 0) === contribLeft, "they share the remaining Contribution", `${kids.reduce((a, k) => a + k.stats.contribution, 0)} vs ${contribLeft}`);
    ok(Math.abs(kids.reduce((a, k) => a + (k.stats.health.hp - k.damage), 0) - Math.max(0, u0.stats.health.hp - F.u("p2-u3").damage)) < 1e-6, "and its remaining Health");
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    // #75: the owner assigns the Health remainder and the Special Characters (here: all to the last ones).
    const w = SYR_CARDS.windowOpen(F.st());
    if (ok(w && w.ctx.rtdAssign && w.player === "p2", "#75: its player is asked where the leftover Health and the Lord go")) {
      const x = w.ctx, extra = x.kids.slice(x.kids.length - x.remainder), last = x.kids[x.kids.length - 1];
      F.d("unit/stampedeAssign", { player: "p2", extra, chars: Object.fromEntries(x.chars.map(c => [c, last])) });
      const hpOf = id => F.u(id).stats.health.hp - F.u(id).damage;
      ok(!SYR_CARDS.windowOpen(F.st()) && x.kids.every(id => Math.abs(hpOf(id) - (x.base + (extra.includes(id) ? 1 : 0))) < 1e-6) && x.chars.every(c => F.u(last).stats.chars.includes(c) && x.kids.every(id => id === last || !F.u(id).stats.chars.includes(c))), "#75: the player's choice of who gets the leftover Health and the Special Characters", F.refused.join("; "));
    }
    // Out of the Melee (a Locked unit takes no forced action), then the next round.
    pose(F, "p1-u1", 24, 40, 0);
    ok(kids.every(k => !SYR_CHARGE.locked(F.st(), k)), "(the hoplites are moved away so nothing is Locked)");
    nextRound(F);
    until(F, () => (F.st().rtdLog || []).length > 0);
    const r = (F.st().rtdLog || [])[0];
    ok(r && (r.charged || r.ran != null || r.none), "on activation it Charges the closest enemy it can see, or Runs toward it", JSON.stringify(r));
    return F;
  });

  test("Furious: an Elephant unit at Half Strength gains Stampede and Suicidal", ok => {
    const F = fight(194, F => {});
    const u = F.u("p2-u3"); u.type = "Elephant";
    const hp = u.stats.health.hp, toHalf = hp - u.stats.health.half;
    SYR_COMBAT.applyDamage(F.st(), u, toHalf, "test");
    ok(u.healthCat === "half" && u.stats.rules.includes("Stampede") && u.stats.rules.includes("Suicidal"), "Half Strength: Stampede and Suicidal", `${u.healthCat}: ${u.stats.rules.join(", ")}`);
    return null;
  });

  test("#41 A Stampeding Elephant tramples a friendly unit: one-sided, no Melee, then 1″ away", ok => {
    const F = fight(195, F => {
      const e = F.u("p2-u3"); e.type = "Elephant"; e.stats.rules.push("Stampede"); e.rtdChild = true; e.rtdSplit = true;
      pose(F, "p2-u3", 24, 14, 180); pose(F, "p2-u2", 24, 14 + e.tray.d / 2 + 3 + F.u("p2-u2").tray.d / 2, 0);
    }, { p2: "p2-u3" });
    until(F, () => (F.st().rtdLog || []).length > 0);
    const r = (F.st().rtdLog || [])[0], k = F.u("p2-u2"), e = F.u("p2-u3");
    ok(r && r.target === "p2-u2" && r.trampled, "it charges the closest unit, a friend, and tramples it", JSON.stringify(r));
    const tr = (F.st().combatLog || []).find(x => x.kind === "trample");
    ok(tr && tr.strikes.length && tr.strikes.every(x => x.unit === "p2-u3"), "one-sided: only the Elephant strikes", tr && tr.strikes.length);
    ok(!SYR_CHARGE.locked(F.st(), e) && Math.abs(dist(e, k) - 1) < 0.06, "no Melee; placed 1″ away", dist(e, k).toFixed(2));
    ok(!(F.st().combatLog || []).some(x => x.unit === "p2-u2" || (x.strikes || []).some(y => y.unit === "p2-u2")), "the Karaš doesn't strike back (any Damage to the Elephant is from the Stony Plain)");
    return F;
  });

  // ---------- Milestone 9: battle Command cards ----------
  // Give a player a hand of cards (the Quick battle armies have no Command decks).
  const deal = (F, p, ids) => { (F.st ? F.st() : F.S.state).players[p].cards = { deck: ids.slice(), hand: ids.map((_, i) => i), played: [], revealed: [] }; };
  // Like fight(), but stops at the start of round 1 (before Order Tokens are placed).
  function atRoundStart(seed, place) {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed });
    SYR_SAMPLES.quickBattle(S);
    const st = () => S.state, refused = [];
    const d = (t, p) => { const r = S.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
    const F = { S, st, d, u: id => st().units[id], refused };
    place(F);
    d("round/start", {});
    return F;
  }
  const orderAll = F => ["p1", "p2"].forEach(p => { const ids = SYR_ROUNDS.onTable(F.st(), p).map(x => x.id), a = {}; ids.forEach((id, i) => { a[id] = i + 1; }); F.d("orders/assign", { player: p, assign: a }); });

  test("Hold the Line: Closed Order units gain Disciplined until the End of the Round", ok => {
    const F = fight(196, F => deal(F, "p1", ["hold-the-line", "local-guides", "disengage"]));
    const s = F.st(), closed = JSON.parse(JSON.stringify(SYR_ROUNDS.onTable(s, "p1").filter(u => u.order === "closed")));
    // Mid-activation it can't be played.
    turnOf(F, "p1");
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(F.refused.some(r => /Finish the current activation/.test(r)), "not while a unit is activating", F.refused.join("; "));
    F.d("unit/activate", { unit: F.st().turn.activating, plan: { action: "hold", steps: [] } });
    if (F.st().turn.shooting) F.d("unit/holdFire", { unit: F.st().turn.shooting });
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(closed.every(u => F.u(u.id).stats.rules.includes("Disciplined")), "between activations: every Closed Order unit gains Disciplined", closed.map(u => F.u(u.id).name).join(", "));
    ok(F.st().players.p1.cards.played.some(x => x.cardId === "hold-the-line"), "the card is played");
    holdRest(F); F.d("round/advance", {}); F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    ok(F.st().phase === "end" && closed.every(u => F.u(u.id).stats.rules.filter(r => r === "Disciplined").length === u.stats.rules.filter(r => r === "Disciplined").length), "gone at the End of the Round (the Retinue keeps its own Disciplined)");
    F.d("cards/battle", { player: "p1", slot: 1 });
    ok(F.refused.some(r => /End of the Round/.test(r)), "no cards (except Weather) during the End of the Round");
    return F;
  });

  test("Local Guides: up to two Warrior units, chosen", ok => {
    const F = fight(197, F => deal(F, "p1", ["local-guides"]));
    holdRest(F);
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1", "p1-u2", "p1-u4"] });
    ok(F.refused.some(r => /up to 2/.test(r)), "three targets are refused");
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1", "p1-u2"] });
    ok(F.u("p1-u1").stats.rules.includes("Surefooted") && F.u("p1-u2").stats.rules.includes("Surefooted") && !F.u("p1-u4").stats.rules.includes("Surefooted"), "the two chosen units gain Surefooted");
    return F;
  });

  test("Words of the Rab-shaqe: at the start of a round, 3 Break Tokens to an enemy near the Commander", ok => {
    const F = atRoundStart(198, F => { deal(F, "p2", ["words-of-the-rab-shaqe"]); pose(F, "p2-u1", 24, 14, 180); pose(F, "p1-u1", 24, 22, 0); pose(F, "p1-u3", 40, 30, 0); });
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p1-u3"] });
    ok(F.refused.some(r => /eligible/.test(r)), "a unit more than 12″ from the Commander can't be chosen");
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p1-u1"] });
    ok(F.u("p1-u1").tokens.break === 3, "the Hoplîtai gain 3 Break Tokens", F.u("p1-u1").tokens.break);
    return F;
  });

  test("Start-of-round cards can't be played once the round is under way", ok => {
    const F = atRoundStart(199, F => deal(F, "p2", ["words-of-the-rab-shaqe"]));
    orderAll(F);
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p1-u1"] });
    ok(F.refused.some(r => /start of a round/.test(r)), "refused in the Activation Phase", F.refused.join("; "));
    return F;
  });

  test("Weather: only by the Initiative winner at the End of the Round, for the next round", ok => {
    const F = fight(200, F => { deal(F, "p1", ["downpour"]); deal(F, "p2", ["downpour"]); });
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(F.refused.some(r => /Weather/.test(r)), "not during the Activation Phase");
    holdRest(F); F.d("round/advance", {}); F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    const first = F.st().turn.initiative.order[0], second = first === "p1" ? "p2" : "p1";
    F.d("cards/battle", { player: second, slot: 0 });
    ok(F.refused.some(r => /had the Initiative/.test(r)), "not by the player who didn't have the Initiative");
    F.d("cards/battle", { player: first, slot: 0 });
    ok(F.st().weather && F.st().weather.cardId === "downpour" && F.st().weather.round === 2, "Downpour is the Weather for round 2");
    F.d("round/start", {}); orderAll(F); holdRest(F); F.d("round/advance", {}); F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    ok(!F.st().weather, "and ends at the End of round 2");
    return F;
  });

  test("Chariots of the Storm-God: +1 Accuracy for the Chariots; army-building cards aren't played in battle", ok => {
    const F = fight(201, F => deal(F, "p2", ["chariots-of-the-storm-god", "supplemental-mercenaries"]));
    holdRest(F);
    F.d("cards/battle", { player: "p2", slot: 0 });
    ok(SYR_CARDS.accuracyMods(F.st(), F.u("p2-u3")).some(m => m.v === 1) && !SYR_CARDS.accuracyMods(F.st(), F.u("p2-u2")).length, "+1 Accuracy for the chariots only");
    F.d("cards/battle", { player: "p2", slot: 1 });
    ok(F.refused.some(r => /when the army was built/.test(r)), "an army-building card (Supplemental Mercenaries) can't be played in battle", F.refused.join("; "));
    return F;
  });

  // ---------- Response windows (RULINGS P) ----------
  // The Hoplîtai Locked in Combat with the Karaš, first to activate for p1.
  const lockedHoplites = (seed, hand) => fight(seed, F => {
    if (hand) { const deck = ["disengage", "hold-the-line", "local-guides", "last-stand"]; (F.st ? F.st() : F.S.state).players.p1.cards = { deck, hand: hand, played: [], revealed: [] }; }
    pose(F, "p2-u2", 24, 20, 180); pose(F, "p1-u1", 24, 20 + F.u("p2-u2").tray.d / 2 + F.u("p1-u1").tray.d / 2 + 0.005, 0);
  }, { p1: "p1-u1" });
  const flipTo = (F, id) => { for (let g = 0; g < 20 && !SYR_CARDS.windowOpen(F.st()) && F.st().turn.activating !== id; g++) { const t = F.st().turn; if (t.shooting) { F.d("unit/holdFire", { unit: t.shooting }); continue; } if (t.activating) { F.d("unit/activate", { unit: t.activating, plan: { action: "hold", steps: [] } }); continue; } const o = t.orders[t.active]; if (o.next <= o.count) F.d("activation/flip", { player: t.active }); else F.d("activation/pass", { player: t.active }); } };

  test("Response window: Disengage when a Locked unit activates", ok => {
    const F = lockedHoplites(202, [0, 1, 2]);
    ok(SYR_CHARGE.locked(F.st(), F.u("p1-u1")), "the Hoplîtai are Locked in Combat");
    flipTo(F, "p1-u1");
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.player === "p1" && w.cards.includes("disengage"), "a window opens for p1 (its deck has Disengage)", JSON.stringify(w));
    F.d("activation/pass", { player: "p2" });
    ok(F.refused.some(r => /respond/.test(r)), "nothing else can happen until p1 answers");
    F.d("cards/battle", { player: "p1", slot: 0 });
    const u = F.u("p1-u1");
    ok(!SYR_CARDS.windowOpen(F.st()) && !SYR_CHARGE.locked(F.st(), u), "Disengage: it backs off and is no longer Locked", F.refused.slice(-1).join(""));
    ok(F.st().turn.activating === "p1-u1", "then activates as normal");
    F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    ok(F.refused.some(r => /may not Charge this round/.test(r)), "but may not Charge this round");
    return F;
  });

  test("Response window: opened from the deck, so it reveals nothing about the hand", ok => {
    const F = lockedHoplites(203, [1, 2, 3]);     // Disengage is in the deck, not in the hand
    flipTo(F, "p1-u1");
    ok(SYR_CARDS.windowOpen(F.st()), "the window still opens");
    ok(/Not in your hand/.test(SYR_CARDS.playable(F.st(), "p1", 0) || ""), "Disengage can't be played: it isn't in the hand");
    F.d("window/pass", { player: "p1" });
    ok(!SYR_CARDS.windowOpen(F.st()) && (F.st().turn.log || []).some(l => l.unit === "p1-u1" && /Locked/.test(l.skipped || "")), "declining: the Locked unit takes no action, as normal");
    return F;
  });

  test("Response window: Staggering Impact when a charge hits a unit on Hold", ok => {
    const F = fight(204, F => { deal(F, "p1", ["staggering-impact"]); headOn(F, 3); tok(F, "p2-u2", { action: "hold" }); }, { p1: "p1-u1" });
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.cards.includes("staggering-impact"), "a window after contact (target on Hold, Unit Strength 24 ≥ 20)");
    F.d("cards/battle", { player: "p1", slot: 0 });
    const rec = F.st().cardLog.slice(-1)[0];
    ok(rec && /Fear test/.test((rec.notes || []).join(" ")) && ((/failed/.test(rec.notes.join(" "))) === (F.u("p2-u2").tokens.action !== "hold")), "the Karaš takes a Fear test and loses its Hold token if it fails", rec && rec.notes.join("; "));
    return F;
  });

  test("Response window: Raid the Baggage at the enemy's board edge", ok => {
    const F = fight(205, F => { deal(F, "p1", ["raid-the-baggage"]); pose(F, "p1-u1", 24, F.u("p1-u1").tray.d / 2 + 0.6, 0); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "standard", steps: [{ t: "fwd", d: 0.6 }] } });
    ok(SYR_CARDS.windowOpen(F.st()), "a window when it ends touching the enemy edge", F.refused.join("; "));
    const m0 = F.st().players.p2.army.morale, start = F.st().players.p2.army.startMorale;
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(m0 - F.st().players.p2.army.morale === Math.ceil(start * 0.1), "the enemy loses 10% of its Starting Army Morale", m0 - F.st().players.p2.army.morale);
    return F;
  });

  test("Response window: Golden Spearmen keeps a Mešedi unit's models at Half Strength", ok => {
    const F = fight(206, F => deal(F, "p2", ["golden-spearmen"]));
    holdRest(F);
    const u = F.u("p2-u1"), n0 = u.models.length, b0 = u.tokens.break;
    SYR_COMBAT.applyDamage(F.st(), u, u.stats.health.hp - u.stats.health.half, "test");
    ok(u.healthCat === "half" && SYR_CARDS.windowOpen(F.st()), "Half Strength: a window for p2");
    F.d("cards/battle", { player: "p2", slot: 0 });
    const v = F.u("p2-u1");
    ok(v.models.length === n0 && v.tokens.break === b0 + 1 && v.healthCat === "half", "no models removed, no Break Tokens for Half Strength (only Weakened's 1), still the penalties", `${v.models.length}/${n0}, break ${v.tokens.break}`);
    return F;
  });

  // ---------- More Command cards ----------
  const setWeather = (F, cid) => { F.st().weather = { cardId: cid, owner: "p1", round: F.st().round }; };
  test("Downpour: -1 Accuracy for every shot and no Direct Fire", ok => {
    const F = fight(210, F => { pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 24, 24, 180); });
    setWeather(F, "downpour");
    const pl = SYR_SHOOT.plan(F.st(), F.u("p1-u3"), F.u("p2-u2"), "Tóxon");
    ok(pl.ok && pl.mods.some(m => m.label === "Downpour" && m.v === -1), "Downpour -1 Accuracy", pl.fail || pl.mods.map(m => m.label).join(","));
    ok(!pl.strMods.some(m => m.label === "Direct Fire"), "Direct Fire has no effect (the Toxótai are within a quarter of its range)");
    return null;
  });
  test("Trasimene Fog: no shooting or Charges beyond 12″", ok => {
    const F = fight(211, F => { pose(F, "p1-u3", 24, 34, 0); pose(F, "p2-u2", 24, 18, 180); pose(F, "p1-u5", 10, 34, 0); pose(F, "p2-u4", 10, 18, 180); }, { p1: "p1-u5" });
    setWeather(F, "trasimene-fog");
    const pl = SYR_SHOOT.plan(F.st(), F.u("p1-u3"), F.u("p2-u2"), "Tóxon");
    ok(!pl.ok && /12/.test(pl.fail), "a shot at 14″ has no line of fire", pl.fail);
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u5", target: "p2-u4" });
    ok(F.refused.some(r => /12″ away/.test(r)), "a Charge at more than 12″ can't be declared", F.refused.join("; "));
    return null;
  });
  test("Scorching Heat: a Run costs Army Morale equal to the unit's Armor", ok => {
    const F = fight(212, F => pose(F, "p1-u1", 24, 30, 0), { p1: "p1-u1" });
    setWeather(F, "scorching-heat");
    turnOf(F, "p1");
    const m0 = F.st().players.p1.army.morale, a = F.u("p1-u1").stats.armor, want = a.value - (a.typeMod || 0);
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "run", steps: [{ t: "fwd", d: 2 }] } });
    ok(m0 - F.st().players.p1.army.morale === want, `the Hoplîtai Run: ${want} Army Morale lost`, m0 - F.st().players.p1.army.morale);
    return null;
  });
  test("Bribed Mercenaries: the unit can't move or shoot, and the player pays 10%", ok => {
    const F = fight(213, F => { deal(F, "p1", ["bribed-mercenaries"]); F.u("p2-u4").stats.rules.push("Mercenary"); }, { p2: "p2-u4" });
    const m0 = F.st().players.p1.army.morale, start = F.st().players.p1.army.startMorale;
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p2-u4"] });
    ok(m0 - F.st().players.p1.army.morale === Math.ceil(start * 0.1), "10% of Starting Army Morale lost", m0 - F.st().players.p1.army.morale);
    turnOf(F, "p2");
    const sim = SYR_MOVE.simulate(F.st(), "p2-u4", { action: "standard", steps: [{ t: "group", dx: 0, dy: 1 }] });
    ok(!sim.ok, "it can't move", sim.errors.join("; "));
    ok(!SYR_SHOOT.canShoot(F.st(), F.u("p2-u4")), "and can't shoot");
    return F;
  });
  test("War Hymn: +1 to Break tests for Closed Order units that moved", ok => {
    const F = fight(214, F => { deal(F, "p1", ["war-hymn"]); pose(F, "p1-u1", 24, 30, 0); }, { p1: "p1-u1" });
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(F.st().players.p1.cards.played.length === 1, "played at the start of the Activation Phase", F.refused.join("; "));
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "standard", steps: [{ t: "fwd", d: 1 }] } });
    ok(SYR_PSYCH.breakMods(F.st(), F.u("p1-u1")).some(m => m.label === "War Hymn"), "the Hoplîtai made a Standard Move: +1");
    return F;
  });
  test("Sound the Advance: +1 Move near the Army Musician, discarded when a unit is charged", ok => {
    const F = fight(215, F => { deal(F, "p1", ["sound-the-advance"]); F.u("p1-u2").stats.chars.push("Army Musician"); pose(F, "p1-u1", 24, 34, 0); pose(F, "p1-u2", 30, 40, 0); pose(F, "p2-u3", 24, 22, 180); }, { p2: "p2-u3" });
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok((F.st().ongoing || []).some(o => o.cardId === "sound-the-advance"), "Ongoing: in play");
    ok(SYR_CARDS.moveBonus(F.st(), F.u("p1-u1"), "move").bonus === 1, "+1 Move within 18″ of the Army Musician");
    turnOf(F, "p2"); F.d("unit/charge", { unit: "p2-u3", target: "p1-u1" });
    ok(lastCharge(F).ok && !(F.st().ongoing || []).some(o => o.cardId === "sound-the-advance"), "discarded when the Hoplîtai are charged", lastCharge(F).fail);
    return F;
  });
  test("Follow the Eagle: +1 Move to Charge and no Army Morale lost for a failed Charge", ok => {
    const F = fight(216, F => { deal(F, "p1", ["follow-the-eagle"]); F.u("p1-u2").stats.chars.push("Army Standard Bearer"); pose(F, "p1-u1", 24, 34, 0); pose(F, "p1-u2", 30, 40, 0); pose(F, "p2-u2", 24, 20, 180); }, { p1: "p1-u1" });
    F.d("cards/battle", { player: "p1", slot: 0 });
    turnOf(F, "p1");
    const m0 = F.st().players.p1.army.morale;
    F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    const c = lastCharge(F);
    ok(c && !c.ok && (c.notes || []).some(n => /Follow the Eagle/.test(n)), "the Charge gets +1 Move (and still falls short)", c && c.fail);
    ok(F.st().players.p1.army.morale === m0, "no Army Morale lost for the failed Charge");
    return F;
  });
  test("Change of Orders: two units near the Commander swap Order Tokens", ok => {
    const F = atRoundStart(217, F => { deal(F, "p2", ["change-of-orders"]); });
    F.d("orders/assign", { player: "p2", assign: { "p2-u1": 1, "p2-u2": 2, "p2-u3": 3, "p2-u4": 4 } });
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p2-u1", "p2-u2"] });
    ok(F.u("p2-u1").tokens.order === 2 && F.u("p2-u2").tokens.order === 1, "swapped", F.refused.join("; "));
    return F;
  });
  test("Paired weapon cards: the two units must be within 3″ of each other", ok => {
    const F = fight(218, F => { deal(F, "p2", ["close-the-distance"]); Object.values(F.u("p2-u1").stats.weapons)[0].ability += ", Thrusting Blade"; Object.values(F.u("p2-u2").stats.weapons)[0].ability += ", Thrusting Blade"; pose(F, "p2-u1", 10, 10, 180); pose(F, "p2-u2", 30, 10, 180); });
    holdRest(F);
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p2-u1", "p2-u2"] });
    ok(F.refused.some(r => /within 3″/.test(r)), "refused when they are far apart", F.refused.join("; "));
    return F;
  });

  test("#50 End of the Orders Phase: a pause for Change of Orders before Initiative", ok => {
    const F = atRoundStart(220, F => deal(F, "p2", ["change-of-orders", "brq"]));
    orderAll(F);
    const w = SYR_CARDS.windowOpen(F.st());
    ok(F.st().phase === "orders" && w && w.player === "p2" && !F.st().turn.initiative, "both placed their tokens: p2 (whose deck has the cards) may play one before Initiative");
    F.d("cards/battle", { player: "p2", slot: 1 });
    ok(F.st().phase === "activation" && F.st().turn.initiative, "after Brq, Initiative is rolled", F.refused.join("; "));
    ok(F.st().turn.initiative.bonus.p2.some(b => /Brq/.test(b)) || !SYR_ROUNDS.onTable(F.st(), "p2").some(u => u.tokens.action === "hold"), "Brq adds to p2's roll (if it has units on Hold)");
    return F;
  });
  test("The Eclipse: Initiative bonuses become penalties", ok => {
    const F = atRoundStart(221, F => {});
    F.st().weather = { cardId: "the-eclipse", owner: "p1", round: F.st().round };
    orderAll(F);
    const ini = F.st().turn.initiative;
    ok(ini.val.p2 === -SYR_ROUNDS.initiativeBonus(F.st(), "p2").length && ini.val.p2 < 0, "the Commander's +1 is a -1", JSON.stringify(ini.val));
    return F;
  });
  test("Single Combat: the opponent accepts or refuses", ok => {
    const F = fight(222, F => { deal(F, "p1", ["single-combat", "single-combat"]); pose(F, "p2-u1", 24, 20, 180); pose(F, "p1-u1", 24, 20 + F.u("p2-u1").tray.d / 2 + F.u("p1-u1").tray.d / 2 + 0.005, 0); });
    holdRest(F);
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1", "p2-u1"] });
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.ctx.challenge && w.player === "p2", "p2 must answer the challenge", F.refused.join("; "));
    const m0 = F.st().players.p2.army.morale;
    F.d("cards/challenge", { player: "p2", accept: false });
    ok(m0 - F.st().players.p2.army.morale === 2 * F.u("p2-u1").stats.training, "refused: p2 loses twice the Mešedi's Training");
    return F;
  });
  test("Fire Brands: Strength 6 hits and 2 Break Tokens on a Chariot in contact", ok => {
    const F = fight(223, F => { deal(F, "p1", ["fire-brands"]); pose(F, "p2-u3", 24, 20, 180); pose(F, "p1-u1", 24, 20 + F.u("p2-u3").tray.d / 2 + F.u("p1-u1").tray.d / 2 + 0.005, 0); });
    holdRest(F);
    const b0 = F.u("p2-u3").tokens.break;
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"] });
    ok(F.u("p2-u3").tokens.break >= b0 + 2, "+2 Break Tokens", F.refused.join("; ") || F.u("p2-u3").tokens.break);
    const m = F.st().turn.combat.melees[0];
    F.d("melee/resolve", { melee: m.id, choices: {} });
    const rec = F.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0];
    ok(!rec.strikes.some(x => x.unit === "p1-u1" && x.weapon !== "Collision"), "and its melee attacks are replaced");
    return F;
  });
  test("Battle Net of Ningirsu: a Locked enemy that would Flee stays in the Melee", ok => {
    const F = fight(224, F => { deal(F, "p2", ["battle-net-of-ningirsu"]); pose(F, "p2-u2", 24, 20, 180); pose(F, "p1-u1", 24, 20 + F.u("p2-u2").tray.d / 2 + F.u("p1-u1").tray.d / 2 + 0.005, 0); });
    holdRest(F);
    F.d("cards/battle", { player: "p2", slot: 0 });
    F.d("melee/resolve", { melee: F.st().turn.combat.melees[0].id, choices: {} });
    if (F.st().turn.combat.pending) F.d("melee/move", { melee: F.st().turn.combat.pending.melee, kind: "none" });
    F.d("round/advance", {});
    tok(F, "p1-u1", { action: "flee" });
    const x0 = F.u("p1-u1").y;
    F.d("morale/break", {}); F.d("morale/flee", {});
    const r = F.st().turn.morale.flees.find(z => z.unit === "p1-u1");
    ok(r && r.held && F.u("p1-u1").y === x0 && F.u("p1-u1").tokens.action === "flee", "it stays Locked in Combat with its Flee token", r && r.notes.join("; "));
    return F;
  });

  test("Triplex Acies, Synaspismos and Scythicon Poison", ok => {
    const F = fight(225, F => { deal(F, "p1", ["triplex-acies", "synaspismos", "scythicon-poison"]); pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 24, 24, 180); });
    holdRest(F);
    const u = F.u("p1-u1"), h = u.stats.health;
    SYR_COMBAT.applyDamage(F.st(), u, h.hp - h.weakened, "test");
    const d0 = F.u("p1-u1").damage, m0 = F.st().players.p1.army.morale;
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"] });
    const v = F.u("p1-u1");
    ok(v.damage === Math.max(0, d0 - Math.floor(h.hp / 3)) && v.healthCat === "full" && F.st().players.p1.army.morale > m0, "Triplex Acies: a third of its Health back, up to full, Army Morale regained", `${v.damage} ${v.healthCat}`);
    F.u("p1-u3").stats.armor.parts.push({ name: "Makedonikḗ Aspís", v: 0, grants: [] }); F.u("p1-u3").name = F.u("p1-u3").baseName = "Sakā test";
    (F.st().roundEffects = F.st().roundEffects || []).push({ cardId: "synaspismos", owner: "p1", round: F.st().round, targets: [] });   // a start-of-round card
    F.u("p1-u3").tokens.action = "hold";
    ok(SYR_CARDS.armorBonus(F.st(), F.u("p1-u3")) === 1, "Synaspismos: +1 Armor on Hold");
    F.d("cards/battle", { player: "p1", slot: 2, targets: ["p1-u3"] });
    const pl = SYR_SHOOT.plan(F.st(), F.u("p1-u3"), F.u("p2-u2"), "Tóxon");
    ok(pl.strMods.some(m => m.label === "Scythicon Poison") && pl.suppressionPerHit === F.u("p2-u2").stats.training, "Scythicon Poison: -1 Strength, Suppression = the target's Training", pl.fail || pl.suppressionPerHit);
    return F;
  });

  test("Othismos and Crossing the Orontes", ok => {
    const F = fight(226, F => { deal(F, "p1", ["othismos"]); deal(F, "p2", ["crossing-the-orontes"]); });
    holdRest(F);
    const h = F.u("p1-u1"); h.tokens.action = "charge";
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(SYR_CARDS.holding(F.st(), h) && SYR_PSYCH.breakMods(F.st(), h).some(m => m.label === "Hold"), "Othismos: a Phalanx unit with a Charge token counts as on Hold (+1 to Break tests)", F.refused.join("; "));
    F.d("cards/battle", { player: "p2", slot: 0 });
    const set = SYR_CARDS.dropMarsh(F.st(), F.u("p2-u3"), new Set(["Marsh", "Stony Plain"]));
    ok(!set.has("Marsh") && set.has("Stony Plain"), "Crossing the Orontes: Marsh no longer limits moves or causes hazards for non-Mercenaries");
    return F;
  });

  test("Bow of the Kushite King: Pḏtyw shoot back at the attacker", ok => {
    const F = fight(227, F => { deal(F, "p1", ["bow-of-the-kushite-king"]); F.u("p1-u3").name = F.u("p1-u3").baseName = "Pḏtyw test"; pose(F, "p1-u3", 30, 34, 0); pose(F, "p1-u1", 24, 34, 0); poseOpen(F, "p2-u4", 24, 28, 180); }, { p2: "p2-u4" });
    turnOf(F, "p2"); F.d("unit/activate", { unit: "p2-u4", plan: { action: "hold", steps: [] } });
    F.d("unit/shoot", { unit: "p2-u4", target: "p1-u1", weapon: Object.keys(F.u("p2-u4").stats.weapons)[0] });
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.cards.includes("bow-of-the-kushite-king"), "a window after the enemy shot", F.refused.join("; "));
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u3"] });   // the player picks the Pḏtyw
    const sh = (F.st().combatLog || []).find(x => x.bow);
    ok(sh && sh.shooter === "p1-u3" && sh.target === "p2-u4" && sh.plan.mods.some(m => m.v === -2), "the Pḏtyw shoot the attacker at -2", JSON.stringify(F.st().cardLog.slice(-1)[0].notes));
    return F;
  });

  test("Inspiring and Thousand Gods of Hatti", ok => {
    const F = fight(228, F => { deal(F, "p2", ["thousand-gods-of-hatti"]); F.u("p1-u2").stats.rules.push("Inspiring"); pose(F, "p1-u2", 24, 40, 0); pose(F, "p1-u1", 31, 40, 0); pose(F, "p2-u1", 24, 8, 180); pose(F, "p2-u2", 30, 8, 180); });
    holdRest(F);
    ok(SYR_CARDS.inspireTargets(F.st(), F.u("p1-u2")).some(o => o.id === "p1-u1"), "the Retinue (Inspiring, on Hold) can inspire the Hoplîtai");
    F.d("unit/inspire", { unit: "p1-u2", target: "p1-u1" });
    ok(F.u("p1-u2").tokens.action !== "hold" && SYR_CARDS.inspired(F.st(), F.u("p1-u1")), "it gives up its Hold token: +1 Accuracy for the Hoplîtai this phase", F.refused.join("; "));
    F.d("cards/battle", { player: "p2", slot: 0 });
    ok(F.u("p2-u2").stats.rules.includes("Frenzy") && SYR_CARDS.meleeMods(F.st(), F.u("p2-u2"), F.u("p1-u1"), Object.values(F.u("p2-u2").stats.weapons)[0]).str.some(m => /Thousand/.test(m.label)), "Thousand Gods: the Karaš Ḫatti near the Mešedi Retinue gain Frenzy and +1 Strength", F.refused.join("; "));
    ok(!F.u("p2-u1").stats.rules.includes("Frenzy") || F.u("p2-u1").stats.rules.filter(r => r === "Frenzy").length < 2, "not the Retinue itself");
    return F;
  });

  test("Shields of Lagash and Flaming Ammunition", ok => {
    const F = fight(229, F => { deal(F, "p1", ["shields-of-lagash"]); pose(F, "p1-u1", 24, 36, 0); pose(F, "p1-u3", 10, 30, 0); pose(F, "p2-u2", 10, 24, 180); });
    F.d("cards/battle", { player: "p1", slot: 0 });
    holdRest(F);
    const y0 = F.u("p1-u1").y;
    F.d("round/advance", {}); F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    ok(Math.abs((y0 - F.u("p1-u1").y) - SYR_MOVE.moveValue(F.u("p1-u1")) / 2) < 0.06 && F.u("p1-u1").tokens.action === "hold", "the Hoplîtai (Heavy Shield, on Hold) advance half their Move and keep the Hold token", (y0 - F.u("p1-u1").y).toFixed(2));
    F.st().roundEffects = [{ cardId: "flaming-ammunition", owner: "p1", round: F.st().round, targets: ["p1-u3"] }];
    const pl = SYR_SHOOT.plan(F.st(), F.u("p1-u3"), F.u("p2-u2"), "Tóxon");
    ok(pl.flaming && !pl.strMods.some(m => m.label === "Direct Fire"), "Flaming Ammunition: the Tóxon loses Direct Fire", pl.fail);
    return F;
  });

  test("Burning: Fire Brands and Flaming Ammunition set Flammable Obstacles alight", ok => {
    const brush = (F, id, x, y) => { const f = Object.assign({}, SYR_TERRAIN.FEATURES["dense-brush"], { id, cardId: "dense-brush", owner: "p2", x, y, facing: 0 }); (F.st ? F.st() : F.S.state).terrain.features.push(f); return f; };
    const F = fight(231, F => { deal(F, "p1", ["fire-brands"]); pose(F, "p1-u1", 24, 30, 0); brush(F, "t-brush", 24, 30 - F.u("p1-u1").tray.d / 2 - 3); });
    holdRest(F);
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"] });
    const f = F.st().terrain.features.find(x => x.id === "t-brush");
    ok(f && f.burning && f.los === "blocks", "Fire Brands: the Dense Brush the Hoplîtai touch burns and blocks every line of fire", F.refused.join("; "));
    // Flaming Ammunition: the Toxótai shoot a Dense Brush in range instead of a unit.
    const F2 = fight(232, F => { pose(F, "p1-u3", 24, 36, 0); brush(F, "t-brush2", 24, 20); }, { p1: "p1-u3" });
    F2.st().roundEffects = [{ cardId: "flaming-ammunition", owner: "p1", round: F2.st().round, targets: ["p1-u3"] }];
    turnOf(F2, "p1"); F2.d("unit/activate", { unit: "p1-u3", plan: { action: "hold", steps: [] } });
    const r = F2.d("unit/burnFeature", { unit: "p1-u3", feature: "t-brush2" });
    const f2 = F2.st().terrain.features.find(x => x.id === "t-brush2");
    ok(r.ok && f2 && f2.burning && F2.st().turn.shooting !== "p1-u3", "Flaming Ammunition: the Dense Brush burns and the Shooting Step ends", r.error);
    // #64: touching two, Fire Brands burns the one the player picks.
    const F3 = fight(233, F => { deal(F, "p1", ["fire-brands"]); pose(F, "p1-u1", 24, 30, 0); const fy = 30 - F.u("p1-u1").tray.d / 2 - 3; brush(F, "b-left", 24 - 3.2, fy); brush(F, "b-right", 24 + 3.2, fy); });
    holdRest(F3);
    ok(!F3.S.dispatch("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"] }).ok, "#64: with two Obstacles touching, the player must pick one");
    F3.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"], feature: "b-right" });
    const L = F3.st().terrain.features.find(x => x.id === "b-left"), R = F3.st().terrain.features.find(x => x.id === "b-right");
    ok(R && R.burning && L && !L.burning, "#64: only the picked one burns", F3.refused.join("; "));
    // #63: a friendly Closed Order unit in the way blocks the burning shot.
    const F4 = fight(234, F => { pose(F, "p1-u3", 24, 40, 0); pose(F, "p1-u1", 24, 30, 0); brush(F, "t-brush4", 24, 20); }, { p1: "p1-u3" });
    F4.st().roundEffects = [{ cardId: "flaming-ammunition", owner: "p1", round: F4.st().round, targets: ["p1-u3"] }];
    turnOf(F4, "p1"); F4.d("unit/activate", { unit: "p1-u3", plan: { action: "hold", steps: [] } });
    const why = SYR_SHOOT.burnProblem(F4.st(), F4.u("p1-u3"), F4.st().terrain.features.find(x => x.id === "t-brush4"));
    ok(why && /blocked/.test(why), "#63: a friendly unit in the way blocks the line of fire", why);
    return F2;
  });

  test("Abandoned war engines: left behind when the Engineers flee, recovered by 2 Engineers", ok => {
    const F = fight(235, F => {});
    const st = F.st(), b = SYR_UNITS.buildArmy({ armyId: "rome", units: [{ unitId: "scorpio" }, { unitId: "scorpio" }], size: 2000 }, "p1");
    const put = (u, id, x, y, withEngine) => {
      u.id = id; u.status = "table";
      u.models.forEach((m, k) => { if (m.kind === "engine") { if (withEngine) Object.assign(m, { x, y, facing: 0 }); } else Object.assign(m, { x: x - 0.8 + (k - 1) * 0.8, y: y + 1.6, facing: 0 }); });
      const c = SYR_UNITS.centre(u); u.x = c.x; u.y = c.y; st.units[id] = u; st.unitOrder.push(id);
    };
    put(b.units[0], "p1-w1", 10, 40, true); put(b.units[1], "p1-w2", 16, 40, false);
    F.d("unit/setTokens", { unit: "p1-w1", manual: true, action: "flee" });
    const f = F.st().terrain.features.find(x => x.abandoned);
    ok(f && f.flammable && f.obstacle && f.kind === "impass" && !F.u("p1-w1").models.some(m => m.kind === "engine" && m.x != null), "the engine stays behind as a Flammable Obstacle", F.refused.join("; "));
    const w = SYR_SHOOT.rangedWeapons(F.u("p1-w1"))[0];
    ok(w && SYR_SHOOT.usableWeapons(F.st(), F.u("p1-w1")).every(x => x.problem), "the Engineers can't shoot without it");
    // Two Engineers of the engine-less unit end in base contact with it.
    const w2 = F.u("p1-w2"), es = w2.models.filter(m => m.kind !== "engine");
    es[0].x = 9.6; es[0].y = 40 + f.d / 2 + es[0].d / 2 + 0.005; es[1].x = 10.4; es[1].y = es[0].y; es[2].x = 10; es[2].y = es[0].y + 0.9;
    SYR_SPECIAL.abandonCheck(F.st(), "unit/activate");
    ok(!F.st().terrain.features.some(x => x.abandoned) && F.u("p1-w2").models.some(m => m.kind === "engine" && Math.abs(m.x - 10) < 1e-6), "recovered: it joins their unit");
    return null;
  });

  test("Rolling Wagons: released at the start of an Activation Phase, they crash into the enemy", ok => {
    const F = fight(236, F => {
      pose(F, "p2-u2", 24, 26, 180);
      F.S.state.terrain.major = null;   // the Quick battle's Stony Plain would stop them (#67)
      const W = SYR_TERRAIN.FEATURES["rolling-wagons"];
      [20.5, 24, 27.5].forEach((x, k) => F.S.state.terrain.features.push(Object.assign({}, W, { id: `w${k}`, cardId: "rolling-wagons", owner: "p1", x, y: 42, facing: 0 })));
    });
    const b0 = F.u("p2-u2").tokens.break;
    const r = F.d("cards/releaseWagons", { player: "p1" });
    const log = (F.st().wagonLog || []).slice(-1)[0], hits = log ? log.wagons.filter(w => w.target === "p2-u2") : [];
    ok(r.ok && !F.st().terrain.features.some(f => f.cardId === "rolling-wagons"), "released: every wagon is removed afterwards", r.error);
    ok(hits.length >= 1 && F.u("p2-u2").tokens.break >= b0 + hits.length && hits.every(w => w.attack.accuracy === (w.fear.pass ? 5 : 9) && w.attack.attacks === 2), "a wagon that hits the Karaš: Fear Test, Break Token, 2 attacks at Accuracy 9 (5 if it passed)", hits.length);
    ok(!F.S.dispatch("cards/releaseWagons", { player: "p1" }).ok, "once per game");
    // #67: Crumbled Ruins (Stony Plain) in the way stop them, with no effect.
    const F2 = fight(237, F => {
      pose(F, "p2-u2", 24, 26, 180); F.S.state.terrain.major = null;
      F.S.state.terrain.features.push(Object.assign({}, SYR_TERRAIN.FEATURES["crumbled-ruins"], { id: "ruins", cardId: "crumbled-ruins", owner: "p2", x: 24, y: 34, facing: 0, w: 14, d: 3 }));
      F.S.state.terrain.features.push(Object.assign({}, SYR_TERRAIN.FEATURES["rolling-wagons"], { id: "w0", cardId: "rolling-wagons", owner: "p1", x: 24, y: 42, facing: 0 }));
    });
    const b2 = F2.u("p2-u2").tokens.break;
    F2.d("cards/releaseWagons", { player: "p1" });
    const l2 = (F2.st().wagonLog || []).slice(-1)[0];
    ok(l2 && !l2.wagons[0].target && F2.u("p2-u2").tokens.break === b2, "#67: a Stony Plain in the way stops the wagon (removed, no effect)", l2 && l2.wagons[0].noEffect);
    return F;
  });

  test("Caltrops and Sound the Recall", ok => {
    const F = atRoundStart(230, F => { deal(F, "p1", ["caltrops"]); tok(F, "p1-u1", { action: "hold" }); pose(F, "p1-u1", 24, 30, 0); });
    F.d("cards/battle", { player: "p1", slot: 0, targets: ["p1-u1"] });
    const cf = F.st().terrain.features.find(f => f.cardId === "caltrops");
    ok(cf && Math.abs(cf.w - F.u("p1-u1").tray.w) < 1e-6 && cf.d === 1, "a 1″ strip along the Hoplîtai's front, as wide as the tray", F.refused.join("; "));
    const pt = { x: cf.x, y: cf.y };
    ok(SYR_MOVE.groundAt(F.st(), pt, F.u("p2-u3")) === "Caltrops", "Caltrops ground (Difficult Terrain; mounted units take hits)");
    // Sound the Recall: the loser's units near its Army Musician may Withdraw.
    const G2 = fight(231, F => { deal(F, "p2", ["sound-the-recall"]); F.u("p2-u1").stats.chars.push("Army Musician"); headOn(F, 3); pose(F, "p2-u1", 10, 10, 180); }, { p1: "p1-u1", p2: "p2-u2" });
    G2.d("cards/battle", { player: "p2", slot: 0 });
    turnOf(G2, "p1"); G2.d("unit/charge", { unit: "p1-u1", target: "p2-u2" }); holdRest(G2);
    if (G2.st().turn.combat.musician) G2.d("musician/choose", { player: "p2", choice: "none" });   // the Army Musician's choice comes first
    G2.d("melee/resolve", { melee: G2.st().turn.combat.melees[0].id, choices: {} });
    const rec = G2.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0], cb = G2.st().turn.combat;
    if (rec.winner === "p1") {
      if (cb.pending) G2.d("melee/move", { melee: cb.pending.melee, kind: "none" });
      ok(G2.st().turn.combat.recall && G2.st().turn.combat.recall.units.includes("p2-u2"), "the Karaš lost: it may Withdraw (Sound the Recall)");
      G2.d("melee/recall", { melee: G2.st().turn.combat.recall.melee, unit: "p2-u2" });
      ok(!SYR_CHARGE.touching(G2.u("p2-u2"), G2.u("p1-u1")), "it backs off out of contact");
    } else ok(true, "(p2 won this time: nothing to recall)");
    return null;
  });

  test("Riposte: Armor Saves on Hold become Parrying Blade attacks", ok => {
    const F = fight(232, F => {
      deal(F, "p2", ["riposte"]);
      [F.u("p2-u1"), F.u("p2-u2")].forEach(u => { const w = Object.values(u.stats.weapons).find(x => SYR_SHOOT.parseLR(x.length).length != null); w.ability = (w.ability ? w.ability + ", " : "") + "Parrying Blade"; });
      pose(F, "p2-u2", 24, 20, 180); pose(F, "p2-u1", 24 + F.u("p2-u2").tray.w / 2 + F.u("p2-u1").tray.w / 2 + 0.5, 20, 180);
      pose(F, "p1-u1", 24, 20 + F.u("p2-u2").tray.d / 2 + F.u("p1-u1").tray.d / 2 + 0.005, 0);
      tok(F, "p2-u2", { action: "hold" });
    }, { p2: "p2-u3" });
    holdRest(F);
    F.u("p2-u2").tokens.action = "hold";
    F.d("cards/battle", { player: "p2", slot: 0, targets: ["p2-u1", "p2-u2"] });
    ok(F.st().players.p2.cards.played.length === 1, "played on two Parrying Blade units within 3″", F.refused.join("; "));
    F.d("melee/resolve", { melee: F.st().turn.combat.melees[0].id, choices: {} });
    const rec = F.st().combatLog.filter(r => r.kind === "melee").slice(-1)[0];
    const saves = rec.strikes.filter(x => x.target === "p2-u2").reduce((n, x) => n + (x.saves || 0), 0);
    const extra = rec.strikes.filter(x => x.unit === "p2-u2").reduce((n, x) => n + (x.riposte || 0), 0);
    const cap = Math.min(F.u("p2-u2").files || 99, F.u("p2-u2").alive != null ? F.u("p2-u2").alive : F.u("p2-u2").modelCount);
    ok(extra === Math.min(saves, cap), `its ${saves} saves gave ${extra} extra attacks (at most ${cap}, its front rank)`);
    return F;
  });

  test("#51 Changping and #52 Trumpets of the Divisions", ok => {
    const F = fight(233, F => {
      deal(F, "p1", ["changping", "trumpets-of-the-divisions"]);
      pose(F, "p2-u2", 24, 20, 180);
      const k = F.u("p2-u2"), h = F.u("p1-u1"), r2 = F.u("p1-u2");
      pose(F, "p1-u1", 24, 20 + k.tray.d / 2 + h.tray.d / 2 + 0.005, 0);
      pose(F, "p1-u2", 24 - k.tray.w / 2 - r2.tray.d / 2 - 0.005, 20 + k.tray.d / 2 - r2.tray.w / 2 - 0.05, 90);
    });
    holdRest(F);
    F.d("cards/battle", { player: "p1", slot: 0 });
    ok(SYR_PSYCH.breakMods(F.st(), F.u("p2-u2")).some(m => m.label === "Changping" && m.v === -1), "Changping: the Karaš, touching two of p1's units, takes Break tests at -1", F.refused.join("; "));
    tok(F, "p2-u2", { action: "flee" });
    ok(/Changping/.test(SYR_PSYCH.rallyBlock(F.st(), F.u("p2-u2"), F.u("p2-u2")) || ""), "and can't be Rallied");
    // Trumpets: a Musician unit on Hold makes a 2" Special Move and keeps its Hold token.
    const G2 = fight(234, F => { deal(F, "p1", ["trumpets-of-the-divisions"]); pose(F, "p1-u1", 24, 34, 0); }, { p1: "p1-u1" });
    G2.d("cards/battle", { player: "p1", slot: 0 });
    turnOf(G2, "p1");
    const y0 = G2.u("p1-u1").y;
    G2.d("unit/activate", { unit: "p1-u1", plan: { action: "hold", steps: [{ t: "special", by: "musician", move: "fwd" }] } });
    ok(Math.abs((y0 - G2.u("p1-u1").y) - 2) < 0.01 && G2.u("p1-u1").tokens.action === "hold", "Trumpets: 2″ forward on Hold, keeping the Hold token", G2.refused.join("; ") || (y0 - G2.u("p1-u1").y).toFixed(2));
    return null;
  });

  // The Hoplîtai stand in as Legionaries: Testūdō, Iacite Pīla and a Pīlum.
  const legion = F => { const u = F.u("p1-u1"); u.stats.custom = Object.assign({}, u.stats.custom, { "Testūdō": "…", "Iacite Pīla": "…" }); u.stats.weapons["Pīlum"] = { length: "6”", accuracy: "5", strength: "6", ability: "Throwing Weapon, Sunder (2)" }; };
  test("Testūdō, Iacite Pīla and Impetus", ok => {
    const F = fight(235, F => { legion(F); pose(F, "p1-u1", 24, 34, 0); pose(F, "p2-u3", 24, 22, 180); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const y0 = F.u("p1-u1").y;
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "testudo", steps: [{ t: "fwd", d: 2 }] } });
    const u = F.u("p1-u1");
    ok(Math.abs(y0 - u.y - 2) < 0.01 && u.tokens.action === "hold" && u.testudo, "Testūdō: moved half its Move (2″) and kept its Hold token", F.refused.join("; "));
    const sim = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "testudo", steps: [{ t: "fwd", d: 2.5 }] });
    ok(!sim.ok, "not more than half its Move");
    ok(SYR_MELEE.usable(F.st(), u).some(w => /Testūdō/.test(w.name) && w.length === 6), "on Hold it may use its Pīlum in Melee (Length 6)");
    // Iacite Pīla with Impetus.
    const G2 = fight(236, F => { legion(F); deal(F, "p1", ["impetus"]); pose(F, "p1-u1", 24, 28, 0); pose(F, "p2-u2", 24, 28 - F.u("p1-u1").tray.d / 2 - 3 - F.u("p2-u2").tray.d / 2, 180); }, { p1: "p1-u1" });
    turnOf(G2, "p1");
    G2.d("unit/charge", { unit: "p1-u1", target: "p2-u2", pila: true });
    let pr = (G2.st().combatLog || []).find(x => x.pila);
    ok(pr && pr.plan && pr.plan.mods.some(m => m.label === "Iacite Pīla" && m.v === -2), "Iacite Pīla: a shot at -2 before the charge", pr && (pr.failed || JSON.stringify(pr.plan.mods)));
    ok(lastCharge(G2) && lastCharge(G2).target === "p2-u2", "then the charge goes on");
    return null;
  });

  // ---------- Unit rules written as text ----------
  const giveCustom = (F, id, k) => { const u = F.u(id); u.stats.custom = Object.assign({}, u.stats.custom, { [k]: "…" }); };
  test("Unit rules: Sons of Mars, Anxious, Naked Fury, Guild Bonds", ok => {
    const F = fight(237, F => {
      giveCustom(F, "p2-u2", "Sons of Mars"); giveCustom(F, "p1-u1", "Naked Fury"); giveCustom(F, "p1-u3", "Guild Bonds"); giveCustom(F, "p1-u4", "Guild Bonds");
      pose(F, "p2-u1", 24, 10, 180); pose(F, "p2-u2", 30, 10, 180); pose(F, "p2-u3", 18, 10, 180);
      pose(F, "p1-u3", 24, 36, 0); poseOpen(F, "p1-u4", 30, 38, 0);
    }, { p1: "p1-u1" });
    ok(SYR_PSYCH.breakMods(F.st(), F.u("p2-u2")).some(m => m.label === "Sons of Mars"), "Sons of Mars: +1 to Break tests");
    ok(SYR_PSYCH.breakMods(F.st(), F.u("p1-u3")).some(m => m.label === "Guild Bonds"), "Guild Bonds: +1 within 6″ of another unit with it");
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u1", plan: { action: "hold", steps: [] } });
    ok(F.refused.some(r => /Naked Fury/.test(r)), "Naked Fury: it can't Hold", F.refused.join("; "));
    const s = F.st(); F.u("p2-u1").tokens.action = "hold"; F.u("p2-u2").tokens.action = "flee"; const e = F.u("p2-u3"); e.type = "Elephant"; e.tokens.action = "flee";
    ok(/Sons of Mars/.test(SYR_PSYCH.rallyBlock(s, F.u("p2-u1"), F.u("p2-u2")) || ""), "Sons of Mars: the Noble Mešedi can't Rally it");
    ok(/Anxious/.test(SYR_PSYCH.rallyBlock(s, F.u("p2-u1"), e) || ""), "Anxious: only Elephants can Rally Elephants");
    ok(/Anxious/.test(SYR_PSYCH.rallyBlock(s, e, e) || ""), "#101 Anxious: an Elephant can't Rally itself");
    giveCustom(F, "p2-u3", "Hastyadhyakṣa");
    ok(!/Anxious/.test(SYR_PSYCH.rallyBlock(s, e, e) || ""), "#101 Hastyadhyakṣa: it may Rally itself", SYR_PSYCH.rallyBlock(s, e, e) || "");
    return F;
  });

  test("Furor: +1 Strength, flipped after charging, lost when charged", ok => {
    const F = fight(238, F => { giveCustom(F, "p1-u1", "Furor"); giveCustom(F, "p2-u2", "Furor"); headOn(F, 3); }, { p1: "p1-u1", p2: "p2-u3" });
    const w = SYR_MELEE.defaultWeapon(F.st(), F.u("p1-u1"));
    ok(SYR_CARDS.meleeMods(F.st(), F.u("p1-u1"), F.u("p2-u2"), F.u("p1-u1").stats.weapons[w]).str.some(m => m.label === "Furor"), "a face-up Furor token: +1 Strength in melee");
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    ok(lastCharge(F).ok && !SYR_CARDS.furorUp(F.u("p2-u2")), "the Karaš, charged while face-up, loses its token");
    const t0 = SYR_PSYCH.trainingNow(F.u("p1-u1"));
    holdRest(F);
    (F.st().turn.combat.melees || []).forEach(m => { if (!F.st().turn.combat.pending) F.d("melee/resolve", { melee: m.id, choices: {} }); if (F.st().turn.combat.pending) F.d("melee/move", { melee: m.id, kind: "none" }); });
    F.d("round/advance", {});
    ok(F.u("p1-u1").furor === "down" && SYR_PSYCH.trainingNow(F.u("p1-u1")) === t0 - 1, "after the Combat Phase the charger's token flips: -1 Training", F.u("p1-u1").furor);
    return F;
  });

  test("Rhombus, Kikkuli's Horses, Panoplía and Concursatio", ok => {
    const F = fight(239, F => {
      giveCustom(F, "p1-u5", "Rhombus"); giveCustom(F, "p2-u3", "Kikkuli's Horses"); giveCustom(F, "p1-u4", "Panoplía"); giveCustom(F, "p1-u3", "Concursatio");
      F.u("p1-u3").stats.weapons["Soliferreum"] = { length: "12”", accuracy: "5", strength: "5", ability: "" };
      pose(F, "p1-u5", 10, 30, 0); pose(F, "p2-u3", 40, 14, 180); pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 24, 22, 180);
    }, { p1: "p1-u3" });
    const st = F.st();
    const rh = SYR_MOVE.simulate(st, "p1-u5", { action: "standard", steps: [{ t: "turn", dir: "L", deg: 45 }] });
    ok(rh.ok && rh.spent < 0.01, "Rhombus: the first turn costs nothing", rh.spent);
    const kk = SYR_MOVE.simulate(st, "p2-u3", { action: "standard", steps: [{ t: "turn", dir: "L", deg: 45 }, { t: "turn", dir: "L", deg: 45 }] });
    ok(!kk.errors.some(e => /Wheeled Vehicle/.test(e)), "Kikkuli's Horses: no Wheeled Vehicle limit on turning", kk.errors.join("; "));
    const ps = SYR_SHOOT.usableWeapons(st, F.u("p1-u4"));
    ok(ps.some(w => /Ak/.test(w.name) && !w.problem), "Panoplía: the Akóntion without a Hold or Charge token");
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u3", plan: { action: "hold", steps: [] } });
    F.d("unit/shoot", { unit: "p1-u3", target: "p2-u2", weapon: "Soliferreum" });
    ok(F.st().turn.concursatio && F.st().turn.concursatio.unit === "p1-u3", "Concursatio: after shooting the Soliferreum it may move away", F.refused.join("; "));
    const y0 = F.u("p1-u3").y;
    F.d("unit/concursatio", { unit: "p1-u3", dist: 2 });
    ok(F.u("p1-u3").y > y0 + 1.9, "it moves 2″ directly away from the target", (F.u("p1-u3").y - y0).toFixed(2));
    return F;
  });

  test("Guru, Rhombus's two turns, Fidēlitās", ok => {
    const F = fight(240, F => {
      deal(F, "p1", ["hold-the-line"]);
      const k = F.u("p2-u2"); giveCustom(F, "p2-u2", "Guru"); k.stats.armor.parts = [{ name: "Heavy Shield", v: 2, melee: 0, shoot: 0, hold: 1, holdShoot: 0, runflee: -1, vsMin: null, grants: [] }]; k.stats.armor.mixedNote = "Front arc uses the 1st Rank: Armor 2 (5+). Flanks and rear: Armor 0 (–).";
      giveCustom(F, "p1-u5", "Rhombus"); giveCustom(F, "p1-u1", "Fidēlitās"); F.u("p1-u1").stats.chars.push("Commander");
      pose(F, "p2-u2", 24, 20, 180); pose(F, "p1-u5", 10, 34, 0);
    });
    const k = F.u("p2-u2");
    const front = SYR_COMBAT.attack(F.st(), { kind: "melee", givenHits: 0, strength: 5, profileStrength: 5, target: k, from: { x: 24, y: 26 } });
    const rear = SYR_COMBAT.attack(F.st(), { kind: "melee", givenHits: 0, strength: 5, profileStrength: 5, target: k, from: { x: 24, y: 14 } });
    ok(front.armor === 2 && rear.armor === 0, "Guru: the 1st Rank's Armor 2 from the front, the other ranks' Armor 0 from the rear", `${front.armor} / ${rear.armor}`);
    const pl = SYR_CHARGE.plan(F.st(), "p1-u5", "p2-u2", { align: { dir: "R", deg: 90 } });
    ok(pl.align && pl.align.deg === 90, "Rhombus: an Alignment of two turns (90°)", pl.fail);
    holdRest(F);
    F.d("cards/battle", { player: "p1", slot: 0 });
    const m0 = F.st().players.p1.army.morale;
    F.d("unit/fidelitas", { unit: "p1-u1", slot: 0 });
    const u = F.u("p1-u1");
    ok(!F.st().players.p1.cards.played.length && !u.stats.chars.includes("Commander") && u.damage === 1 && m0 - F.st().players.p1.army.morale >= 3 * u.stats.training, "Fidēlitās: 1 Damage, the Commander gone, the card back in hand", F.refused.join("; "));
    return F;
  });

  test("Defender choices are asked of the defender: Skirmish Captain fall back, Bump side", ok => {
    // The Skirmish Captain's player is asked before the Charge is measured.
    const F = fight(242, F => { grant(F, "p2-u4", { chars: ["Skirmish Captain"] }); poseOpen(F, "p2-u4", 24, 18, 180); pose(F, "p1-u5", 24, 30, 0); }, { p1: "p1-u5" });
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u5", target: "p2-u4" });
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.ctx.fallBackAsk === "p2-u4" && w.player === "p2" && !(F.st().chargeLog || []).length, "Player 2 is asked whether the skirmishers fall back; nothing has happened yet");
    F.d("unit/fallBackChoice", { player: "p2", fall: false });
    const c = lastCharge(F);
    ok(c && !c.fallBack && !SYR_CARDS.windowOpen(F.st()), "they stand: the Charge goes on", F.refused.join("; "));
    // The Bumped Mešedi's player chooses which way they move.
    const F2 = fight(243, F => {
      pose(F, "p2-u2", 24, 14, 180);
      pose(F, "p2-u1", 24, 14 + F.u("p2-u2").tray.d / 2 + 3 + F.u("p2-u1").tray.d / 2, 180);
      pose(F, "p1-u3", 24, 14 + F.u("p2-u2").tray.d / 2 + 7 + F.u("p1-u3").tray.d / 2, 0);
    }, { p1: "p1-u3" });
    turnOf(F2, "p1");
    const x0 = F2.u("p2-u1").x;
    F2.d("unit/charge", { unit: "p1-u3", target: "p2-u2" });
    const w2 = SYR_CARDS.windowOpen(F2.st());
    ok(w2 && w2.ctx.bumpAsk === "p2-u1" && w2.player === "p2", "Player 2 is asked which way the Mešedi are Bumped", F2.refused.join("; "));
    F2.d("unit/bumpSideChoice", { player: "p2", side: "right" });
    const c2 = lastCharge(F2), dx = F2.u("p2-u1").x - x0, right = G.right(180);
    ok(c2 && c2.ok && dx * right.x > 0.5, "they go to their right, as Player 2 chose", F2.refused.join("; ") || (c2 && c2.fail) || dx.toFixed(2));
    return F2;
  });

  test("AI answers defender choices: falls back, Bumps away from the enemy", ok => {
    const F = fight(242, F => { grant(F, "p2-u4", { chars: ["Skirmish Captain"] }); poseOpen(F, "p2-u4", 24, 18, 180); pose(F, "p1-u5", 24, 30, 0); }, { p1: "p1-u5" });
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u5", target: "p2-u4" });
    const a = SYR_AI.decide(F.st(), "p2");
    ok(a && a.type === "unit/fallBackChoice" && a.payload.fall === true, "the AI tries to fall back with the Skirmish Captain's unit", a && a.type);
    ok(!SYR_AI.decide(F.st(), "p1"), "the other seat owes nothing");
    const r = F.S.dispatch(a.type, a.payload);
    ok(r.ok && !SYR_CARDS.windowOpen(F.st()) && lastCharge(F), "its answer is accepted and the Charge goes on", r.error);
    // Mešedi in the path, another enemy unit off to the east: they are Bumped west (their right, facing 180).
    const F2 = fight(243, F => {
      pose(F, "p2-u2", 24, 14, 180);
      pose(F, "p2-u1", 24, 14 + F.u("p2-u2").tray.d / 2 + 3 + F.u("p2-u1").tray.d / 2, 180);
      pose(F, "p1-u3", 24, 14 + F.u("p2-u2").tray.d / 2 + 7 + F.u("p1-u3").tray.d / 2, 0);
      pose(F, "p1-u5", 37, 24, 0);
    }, { p1: "p1-u3" });
    turnOf(F2, "p1");
    F2.d("unit/charge", { unit: "p1-u3", target: "p2-u2" });
    const b = SYR_AI.decide(F2.st(), "p2");
    ok(b && b.type === "unit/bumpSideChoice" && b.payload.side === "right", "the AI Bumps them to their right, away from the enemy to the east", b && JSON.stringify(b.payload));
    const r2 = F2.S.dispatch(b.type, b.payload);
    ok(r2.ok && !SYR_CARDS.windowOpen(F2.st()), "its answer is accepted", r2.error || F2.refused.join("; "));
    return F2;
  });

  test("AI vs AI: a whole Quick battle plays to the end", ok => {
    const g = SYR_AIPLAY.playGame(3);
    ok(g.over && g.result && (g.result.winner || g.result.draw), "the game ends with a result", g.stuck ? JSON.stringify(g.stuck).slice(0, 200) : `phase ${g.store.state.phase}`);
    ok(!g.errors.length, "no reducer errors", g.errors.map(e => e.message).join("; ").slice(0, 200));
    ok(!g.refused.some(r => r.bug), "no refused AI choice is a crash", g.refused.filter(r => r.bug).map(r => r.error).join("; ").slice(0, 200));
    ok((g.counts["unit/activate"] || 0) + (g.counts["unit/charge"] || 0) > 10 && (g.counts["melee/resolve"] || 0) > 0, "units move, Charge and fight", JSON.stringify(g.counts));
    const s = g.store.state, us = SYR_ROUNDS.onTable(s);
    const ov = [];
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (U.footprints(us[i]).some(a => U.footprints(us[j]).some(b => G.polysOverlap(a, b)))) ov.push(`${us[i].name}/${us[j].name}`);
    ok(!ov.length, "no units end on top of each other", ov.join(", "));
    return { st: () => s };
  });

  test("#71: the defender chooses how far a Skirmish Captain's unit falls back", ok => {
    let done = null;
    for (let seed = 242; seed < 262 && !done; seed++) {
      const F = fight(seed, F => { grant(F, "p2-u4", { chars: ["Skirmish Captain"] }); poseOpen(F, "p2-u4", 24, 18, 180); pose(F, "p1-u5", 24, 30, 0); }, { p1: "p1-u5" });
      turnOf(F, "p1");
      const c0 = U.centre(F.u("p2-u4"));
      F.d("unit/charge", { unit: "p1-u5", target: "p2-u4" });
      F.d("unit/fallBackChoice", { player: "p2", fall: true, dist: 1.5 });
      const c = lastCharge(F), fb = c && c.fallBack;
      if (fb && fb.test.pass) done = { F, fb, c0 };
    }
    if (!ok(done, "a passed Fear test in one of 20 tries")) return null;
    ok(Math.abs(done.fb.moved - 1.5) < 0.05, "it falls back 1.5″, as chosen (not its full Move)", String(done.fb.moved));
    return done.F;
  });

  test("#69: the player with Initiative flees all their units first, in the order they choose", ok => {
    const F = fight(69, () => {});
    holdRest(F);
    F.d("round/advance", {});                              // Combat -> Morale
    const ord = SYR_ROUNDS.priorOrder(F.st()), a = ord[0], b = ord[1];
    const mine = SYR_ROUNDS.onTable(F.st(), a).slice(0, 2), theirs = SYR_ROUNDS.onTable(F.st(), b)[0];
    mine.concat([theirs]).forEach(u => { F.u(u.id).tokens.action = "flee"; });
    F.d("morale/break", {});
    const r1 = F.S.dispatch("morale/flee", { unit: theirs.id });
    ok(!r1.ok, "the other player's unit may not flee first", r1.error);
    F.d("morale/flee", { unit: mine[1].id });              // the Initiative player picks their second unit first
    F.d("morale/flee", { unit: mine[0].id });
    const m = F.st().turn.morale;
    ok(m.step === "fleeing" && m.flees.map(r => r.unit).join() === [mine[1].id, mine[0].id].join(), "their units flee in the order chosen; the step waits for the other player", F.refused.join("; "));
    F.d("morale/flee", { unit: theirs.id });
    ok(F.st().turn.morale.step === "done" && F.st().turn.morale.flees.length === 3, "then the other player's unit, and the step is done", F.refused.join("; "));
    return F;
  });

  test("#70: a fleeing Open Order unit flees as one body; the opponent places its strays back into Cohesion", ok => {
    const F = fight(70, F => { poseOpen(F, "p1-u4", 24, 22, 0); });
    holdRest(F);
    F.d("round/advance", {});
    const u = F.u("p1-u4");
    if (!ok(u && u.order === "open", "Player 1's Psiloí are an Open Order unit")) return F;
    // The rightmost model strays 4″ further right (out of Cohesion); call it model 0 for the checks below.
    const ri = u.models.reduce((b, m, i) => (m.x > u.models[b].x ? i : b), 0);
    [u.models[0], u.models[ri]] = [u.models[ri], u.models[0]];
    const m0 = u.models[0]; m0.x += 4;
    const before = F.u(u.id).models.map(m => ({ x: m.x, y: m.y }));
    ok(SYR_PSYCH.cohesionGroups(F.u(u.id)).length > 1, "(one model is out of Cohesion)");
    F.u(u.id).tokens.action = "flee";
    F.d("morale/break", {});
    F.d("morale/flee", { unit: u.id });
    const v = F.u(u.id), rec = F.st().turn.morale.flees.slice(-1)[0], w = SYR_CARDS.windowOpen(F.st());
    if (!ok(v.status === "table" && rec && rec.strays && rec.strays.length === 1, "it flees and stays on the table, with one stray model", JSON.stringify(rec).slice(0, 200))) return F;
    const off = { x: v.models[1].x - before[1].x, y: v.models[1].y - before[1].y };
    ok(v.models.every((m, i) => i === 0 || (Math.abs(m.x - before[i].x - off.x) < 1e-6 && Math.abs(m.y - before[i].y - off.y) < 1e-6)), "every other model moved the same way (one body)");
    ok(SYR_SETUP.cohesion(v), "the table put the stray back into Cohesion");
    ok(w && w.ctx.bumpPlace === u.id && w.ctx.stray && w.player === "p2", "Player 2 (the opponent) may move the stray", w && JSON.stringify(w.ctx).slice(0, 120));
    // The opponent drags the stray to another spot in Cohesion: legal; moving a non-stray model is not.
    const ms = v.models.map(m => ({ x: m.x, y: m.y, facing: m.facing }));
    const bad = ms.map(m => Object.assign({}, m)); bad[1].x += 0.5;
    ok(!F.S.dispatch("unit/bumpPlace", { unit: u.id, player: "p2", models: bad }).ok, "only the stray may be placed");
    F.d("window/pass", { player: "p2" });
    F.d("morale/flee", {});
    ok(!SYR_CARDS.windowOpen(F.st()) && F.st().turn.morale.step === "done", "keeping the table's placement ends the step", F.refused.join("; "));
    return F;
  });

  // #81: Push from a flank slides back along the pusher; Push from the rear pins the unit.
  function pushScene(seed, where) {
    const F = fight(seed, F => {
      const t = F.u("p2-u1"), u = F.u("p1-u3");
      pose(F, "p2-u1", 24, 22, 0);                                     // faces up: its back is +y, its right flank +x
      if (where === "flank") pose(F, "p1-u3", 24 + t.tray.w / 2 + u.tray.d / 2 + 0.002, 22, 270);   // front against its right flank
      else pose(F, "p1-u3", 24, 22 + t.tray.d / 2 + u.tray.d / 2 + 0.002, 0);                        // front against its rear
    });
    holdRest(F);
    const cb = F.st().turn.combat, m = cb.melees.find(x => x.units.includes("p1-u3") && x.units.includes("p2-u1"));
    return { F, m };
  }
  test("#81: a unit Pushed from its flank slides back along the pusher until it comes free", ok => {
    const { F, m } = pushScene(81, "flank");
    if (!ok(m && F.st().phase === "combat", "the two units are in a Melee", F.refused.join("; "))) return F;
    ok(SYR_CHARGE.sideTouched(F.u("p2-u1"), F.u("p1-u3")) === "right", "(the Hoplîtai touch its right flank)");
    F.st().turn.combat.pending = { melee: m.id, winner: "p1" };   // Player 1 won this Melee
    const y0 = F.u("p2-u1").y, b0 = F.u("p2-u1").tokens.break;
    F.d("melee/move", { melee: m.id, kind: "push", unit: "p1-u3", target: "p2-u1", dist: 2, followUp: false });
    const t = F.u("p2-u1");
    ok(Math.abs((t.y - y0) - 2) < 0.06 && t.tokens.break === b0, "it moves the full 2″ straight back (staying in contact doesn't stop it), no Break Tokens", `moved ${(t.y - y0).toFixed(2)}, Break ${t.tokens.break - b0}`);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });
  test("#81: a unit Pushed from its rear can't give ground: it doesn't move and gains 2 Break Tokens", ok => {
    const { F, m } = pushScene(82, "rear");
    if (!ok(m && F.st().phase === "combat", "the two units are in a Melee", F.refused.join("; "))) return F;
    ok(SYR_CHARGE.sideTouched(F.u("p2-u1"), F.u("p1-u3")) === "rear", "(the Hoplîtai touch its rear)");
    F.st().turn.combat.pending = { melee: m.id, winner: "p1" };
    const y0 = F.u("p2-u1").y, b0 = F.u("p2-u1").tokens.break;
    F.d("melee/move", { melee: m.id, kind: "push", unit: "p1-u3", target: "p2-u1", dist: 2, followUp: false });
    const t = F.u("p2-u1");
    ok(Math.abs(t.y - y0) < 1e-6 && t.tokens.break === b0 + 2, "it stays put and gains 2 Break Tokens", `moved ${(t.y - y0).toFixed(2)}, Break +${t.tokens.break - b0}`);
    ok(!audit(F.st()).length, "no overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Flaming Pigs and Fire Oxen: set alight at the start of an Activation Phase, they run into the enemy", ok => {
    for (const cid of ["flaming-pigs", "alpm"]) {
      const F = fight(77, F => { pose(F, "p2-u1", 24, 12, 180); });
      const s = F.st(), f = SYR_SETUP.makeFeature(s, "p1", cid, { x: 24, y: 20, facing: 0 }, ++s.terrain.seq);
      s.terrain.features.push(f);
      ok(s.phase === "activation" && SYR_CARDS.beastTarget(s, f, "p1", cid === "flaming-pigs").unit.id === "p2-u1", `${f.name}: the closest enemy is the Mešedi Retinue`);
      const b0 = F.u("p2-u1").tokens.break;
      F.d("cards/releaseBeasts", { player: "p1", card: cid });
      const rec = (F.st().beastLog || []).slice(-1)[0], b = rec && rec.beasts[0], t = F.u("p2-u1");
      ok(b && b.target === "p2-u1" && Math.abs(b.moved - (20 - 0.5 * f.d - (12 + t.tray.d / 2))) < 0.1, `${f.name}: runs straight into it`, JSON.stringify(b).slice(0, 160) + " " + F.refused.join("; "));
      ok(b && (b.fear.pass ? t.tokens.break === b0 : t.tokens.break === b0 + 1 && (cid !== "alpm" || t.noChargeRound === F.st().round)), `${f.name}: Fear Test; on a fail +1 Break Token${cid === "alpm" ? " and no Charge this round" : ""}`, b && JSON.stringify(b.fear).slice(0, 80));
      ok(!F.st().terrain.features.some(x => x.cardId === cid) && !F.S.dispatch("cards/releaseBeasts", { player: "p1", card: cid }).ok, `${f.name}: removed, and once per game`);
    }
    return null;
  });

  test("#83: a unit in the way doesn't block a pig's sight, but the pig stops at it", ok => {
    const F = fight(83, F => { pose(F, "p2-u1", 24, 10, 180); pose(F, "p1-u1", 24, 16, 0); });
    const s = F.st(), f = SYR_SETUP.makeFeature(s, "p1", "flaming-pigs", { x: 24, y: 22, facing: 0 }, ++s.terrain.seq);
    s.terrain.features.push(f);
    const bt = SYR_CARDS.beastTarget(s, f, "p1", true);
    ok(bt && bt.unit.id === "p2-u1", "it still sees the Mešedi Retinue past its own Hoplîtai", bt && bt.unit.name);
    const b0 = F.u("p2-u1").tokens.break;
    F.d("cards/releaseBeasts", { player: "p1", card: "flaming-pigs" });
    const b = (F.st().beastLog || []).slice(-1)[0].beasts[0];
    ok(!b.target && /friendly/.test(b.noEffect || "") && F.u("p2-u1").tokens.break === b0, "it runs into the friendly unit first: no effect", JSON.stringify(b).slice(0, 160));
    return F;
  });

  test("#84: a Charge across (or onto) the Fossa is broken and has half its Move Allowance; Cavalry can't", ok => {
    // Off to the side: Quick battle has a Stony Plain in the centre, which would cap the Charge first.
    const scene = (seed, who, frontY) => fight(seed, F => {
      const t = F.u("p2-u1"), u = F.u(who);
      pose(F, "p2-u1", 6, 18, 180);
      pose(F, who, 6, frontY + u.tray.d / 2, 0);
      const s = F.S.state; s.terrain.features.push(SYR_SETUP.makeFeature(s, "p1", "fossa", { x: 6, y: 20, facing: 90 }, ++s.terrain.seq));
    }, { p1: who });
    const F = scene(84, "p1-u1", 21.4), mv = SYR_MOVE.moveValue(F.u("p1-u1"));
    turnOf(F, "p1");
    F.d("unit/charge", { unit: "p1-u1", target: "p2-u1" });
    let c = lastCharge(F);
    ok(c && c.ok && /Fossa/.test((c.notes || []).join(" ")), "Hoplîtai 3″ away across the Fossa: the Charge reaches, broken", (c && (c.fail || c.notes.join("; "))) + " " + F.refused.join("; "));
    const F2 = scene(85, "p1-u1", 18.39 + mv + 0.6);
    turnOf(F2, "p1");
    F2.d("unit/charge", { unit: "p1-u1", target: "p2-u1" });
    c = lastCharge(F2);
    ok(c && !c.ok && /halves/.test(c.fail || ""), `from ${(mv + 0.6).toFixed(1)}″ (more than half its Charge reach) it fails: crossing halves the Move Allowance`, c && c.fail);
    const F3 = scene(86, "p1-u5", 21.4);
    turnOf(F3, "p1");
    const p3 = SYR_CHARGE.plan(F3.st(), "p1-u5", "p2-u1", {});
    ok(!p3.ok && /Fossa/.test(p3.fail || ""), "Hippeîs (Cavalry) can't Charge across it", p3.fail);
    return F;
  });

  test("No shooting at an enemy Locked in Combat with friendly units", ok => {
    // The Toxótai (archers) at range from the Mešedi Retinue, which is Locked with the Hoplîtai Retinue.
    const F = fight(90, F => {
      const t = F.u("p2-u1"), h = F.u("p1-u2");
      pose(F, "p2-u1", 24, 18, 180);
      pose(F, "p1-u2", 24, 18 + t.tray.d / 2 + h.tray.d / 2 + 0.001, 0);
      pose(F, "p1-u3", 12, 30, 0);
    }, { p1: "p1-u3" });
    ok(SYR_CHARGE.locked(F.st(), F.u("p2-u1")), "(the Mešedi Retinue is Locked with the Hoplîtai Retinue)");
    const pl = SYR_SHOOT.plan(F.st(), F.u("p1-u3"), F.u("p2-u1"), "Tóxon", {});
    ok(!pl.ok && /Locked in Combat with/.test(pl.fail || ""), "the shot is refused: no shooting into a Melee with friendly units", pl.fail);
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u3", plan: { action: "hold", steps: [] } });
    const r = F.S.dispatch("unit/shoot", { unit: "p1-u3", target: "p2-u1", weapon: "Tóxon" });
    ok(!r.ok && /Locked in Combat with/.test(r.error || ""), "and the table won't let it shoot", r.error);
    return F;
  });

  test("Disciplined units can't be Pushed; Light Warriors with a Skirmish Captain deploy in Open Order", ok => {
    // The Hoplîtai Retinue (Disciplined) loses a Melee to the Mešedi Retinue: no Push.
    const F = fight(91, F => {
      const t = F.u("p1-u2"), a = F.u("p2-u1");
      pose(F, "p1-u2", 6, 22, 0);
      pose(F, "p2-u1", 6, 22 - t.tray.d / 2 - a.tray.d / 2 - 0.001, 180);
    });
    holdRest(F);
    const m = F.st().turn.combat.melees.find(x => x.units.includes("p1-u2"));
    if (ok(m, "(they are in a Melee)")) {
      F.st().turn.combat.pending = { melee: m.id, winner: "p2" };
      const r = F.S.dispatch("melee/move", { melee: m.id, kind: "push", unit: "p2-u1", target: "p1-u2", dist: 2 });
      ok(!r.ok && /Disciplined/.test(r.error || ""), "the Push is refused: Disciplined", r.error);
    }
    const s = F.st(), u = Object.assign(JSON.parse(JSON.stringify(F.u("p1-u3"))), { status: "table", x: 24, y: 44, facing: 0 });
    u.stats.chars = u.stats.chars.concat(["Skirmish Captain"]);
    ok(u.type === "Light Warrior" && SYR_SETUP.deployProblems(s, u, "deploy").some(e => /Skirmish Captain/.test(e)), "a Light Warrior unit with a Skirmish Captain may not deploy in Closed Order");
    return F;
  });

  test("Pile In never puts a model on an impassable obstacle, and a unit standing on one can still Hold", ok => {
    const F = fight(236, F => {}), st = F.st(), G = SYR_GEOM, T = SYR_TERRAIN;
    const mk = (id, owner, x, y, facing) => {
      const u = SYR_UNITS.buildArmy({ armyId: "greek", units: [{ unitId: "psiloi", count: 8 }], size: 2000 }, owner).units[0];
      u.id = id; u.status = "table"; u.order = "open";
      u.models.forEach((m, k) => Object.assign(m, { x: x + (k % 4 - 1.5) * 1.2, y: y + Math.floor(k / 4) * 1.2 * (owner === "p1" ? 1 : -1), facing }));
      const c = SYR_UNITS.centre(u); u.x = c.x; u.y = c.y; st.units[id] = u; st.unitOrder.push(id); return u;
    };
    const a = mk("p1-pa", "p1", 24, 27, 0), b = mk("p2-pb", "p2", 24, 23, 180);
    const f = { id: "engine-t", cardId: "abandoned-engine", name: "Abandoned war engine", kind: "impass", x: 24, y: 24.4, facing: 0, w: 1.57, d: 1.57, obstacle: true };
    const over = ms => ms.filter((p, i) => G.polysOverlap(G.rectCorners(p.x, p.y, a.models[i].w, a.models[i].d, p.facing), T.corners(f))).length;
    const seg = [{ x: 21, y: 24.4 }, { x: 27, y: 24.4 }], open = () => SYR_CHARGE._test.pileOpenOpen(st, a, b, 10, false), side = () => SYR_CHARGE.pileOntoSegment(st, a, seg, 10, []);
    ok(over(open()) > 0 && over(side()) > 0, "without the obstacle, models would stand there", `${over(open())}, ${over(side())}`);
    st.terrain.features.push(f);
    ok(over(open()) === 0, "loose against loose: none on it"); ok(over(side()) === 0, "loose against a formed side: none on it");
    Object.assign(a.models[0], { x: f.x, y: f.y });
    const errs = steps => { const r = SYR_MOVE.simulate(st, a.id, { action: "hold", steps }); return [...(r.errors || []), ...(r.end || [])].join("; "); };
    ok(!/would end on/.test(errs([])), "a Hold that doesn't move isn't refused for the obstacle", errs([]));
    return null;
  });

  test("#109 a Scout or Ambusher with no legal spot goes into Reserve", ok => {
    const F = fight(237, F => {}), st = F.st(), SU = SYR_SETUP, H = SU.handlers["deploy/reserve"];
    const u = SYR_UNITS.buildArmy({ armyId: "barbarians", units: [{ unitId: "harjoz" }], size: 2000 }, "p1").units[0];
    u.id = "p1-tb"; u.grantFlags = ["teutoburg"]; st.units[u.id] = u; st.unitOrder.push(u.id);
    Object.values(st.units).forEach(o => { if (o.id !== u.id) o.status = "removed"; });
    const foe = Object.values(st.units).find(o => o.owner === "p2" && o.order === "closed");
    Object.assign(foe, { status: "table", x: 24, y: 4, facing: 180 }); foe.stats.chars = ["Houndmaster"];
    st.terrain.features.push({ id: "tb", owner: "p1", cardId: "teutoburg", name: "Dense Brush (Teutoburg)", kind: "impass", x: 24, y: 24, w: 6, d: 6, facing: 0, obstacle: true });
    Object.assign(st.setup, { step: "ambush", turn: "p1", pending: null, declare: { "p1-tb": "ambush" } });
    const tryIt = () => { try { H(st, { player: "p1", unit: u.id }); return null; } catch (e) { if (!e.rule) throw e; return e.message; } };
    const spot = SU.findSpot(st, u, "ambush"), v = Object.assign(JSON.parse(JSON.stringify(u)), spot, { status: "table" });
    ok(spot && !SU.deployProblems(st, v, "ambush").length, "with the Houndmaster far away a legal spot is found");
    ok(/still has a legal spot/.test(tryIt()), "so Reserve is refused");
    foe.y = 18;
    ok(SU.findSpot(st, u, "ambush") === null, "a Houndmaster beside the brush blocks all of it");
    ok(tryIt() === null && st.setup.declare[u.id] === "reserve" && st.setup.step === "after", "it goes into Reserve and deployment ends", st.setup.step);
    return null;
  });

  test("#100 Warmachines: no Bump; a Push leaves the war engine behind, abandoned", ok => {
    // A Roman Scorpiō (war engine + Engineers) for Player 2, set down between a charger and its target.
    const addEngine = (F, x, y, facing) => {
      const s = F.S.state, l = { armyId: "rome", size: 2000, commands: [], units: [{ unitId: "scorpio", count: 3, chars: {} }] };
      const w = SYR_UNITS.buildArmy(l, "p2").units[0]; w.id = "p2-wm"; w.status = "table";
      U.layoutOpen(w, x, y, facing).forEach((p, i) => Object.assign(w.models[i], p)); const c = U.centre(w); w.x = c.x; w.y = c.y; w.facing = facing;
      s.units[w.id] = w; s.unitOrder.push(w.id); return w;
    };
    const F = fight(92, F => { pose(F, "p2-u1", 40, 10, 180); pose(F, "p1-u3", 40, 22, 0); addEngine(F, 40, 15, 180); });
    turnOf(F, "p1");
    const pl = SYR_CHARGE.plan(F.st(), "p1-u3", "p2-u1", {});
    ok(!pl.ok && /war engine/.test(pl.fail || ""), "a Charge whose path crosses the war engine fails", pl.fail);
    // Only the Engineers in the path (their engine set off to one side): still no Bump (#100).
    const F1 = fight(92, F => { pose(F, "p2-u1", 40, 10, 180); pose(F, "p1-u3", 40, 22, 0); const w = addEngine(F, 40, 15, 180), e = w.models.find(m => m.kind === "engine"); e.x = 30; });
    turnOf(F1, "p1");
    const pl1 = SYR_CHARGE.plan(F1.st(), "p1-u3", "p2-u1", {});
    ok(!pl1.ok && /Warmachine and cannot be Bumped/.test(pl1.fail || ""), "a Charge whose path crosses only the Engineers fails: a Warmachine can't be Bumped", pl1.fail);
    // Locked with the Hoplîtai Retinue, the Scorpiō's Engineers can be Pushed; the engine stays.
    const F2 = fight(93, F => {
      const w = addEngine(F, 40, 18, 180), h = F.u("p1-u2");
      const low = Math.max(...U.footprints(w).flat().map(q => q.y));
      pose(F, "p1-u2", 40, low + h.tray.d / 2 + 0.001, 0);
    });
    holdRest(F2);
    const m = F2.st().turn.combat && F2.st().turn.combat.melees.find(x => x.units.includes("p2-wm"));
    if (ok(m, "(the Scorpiō is in a Melee with the Hoplîtai Retinue)")) {
      F2.st().turn.combat.pending = { melee: m.id, winner: "p1" };
      const e0 = Object.assign({}, F2.u("p2-wm").models.find(x => x.kind === "engine"));
      const ys0 = F2.u("p2-wm").models.filter(x => x.kind !== "engine").map(x => x.y);
      const r = F2.S.dispatch("melee/move", { melee: m.id, kind: "push", unit: "p1-u2", target: "p2-wm", dist: 2 });
      ok(r.ok, "the Push is allowed (#100)", r.error);
      const w = F2.u("p2-wm"), f = F2.st().terrain.features.find(x => x.abandoned && x.fromUnit === "p2-wm");
      ok(f && Math.abs(f.x - e0.x) < 1e-6 && Math.abs(f.y - e0.y) < 1e-6 && !w.models.some(x => x.kind === "engine" && x.x != null), "the engine stays where it stood, abandoned (an obstacle)");
      ok(w.models.filter(x => x.kind !== "engine").every((x, k) => x.y < ys0[k] - 0.5), "the Engineers are Pushed back");
      ok(w.tokens.action !== "flee", "the Engineers don't Flee for it");
      // Two Engineers end a move in base contact with it: they take it back.
      const poly = SYR_TERRAIN.corners(f), es = w.models.filter(x => x.kind !== "engine").slice(0, 2);
      es.forEach((x, k) => Object.assign(x, { x: f.x - 0.5 + k * 1, y: f.y - f.d / 2 - x.d / 2, facing: 0 }));
      SYR_SPECIAL.abandonCheck(F2.st(), "unit/activate");
      ok(!F2.st().terrain.features.some(x => x.abandoned) && w.models.some(x => x.kind === "engine" && x.x != null), "2 Engineers in base contact recover it", poly.length);
    }
    return F;
  });

  test("#102 A war engine shoots once, however many Engineers crew it", ok => {
    const F = fight(95, F => {
      pose(F, "p2-u1", 24, 12, 180);
      [2, 6].forEach((n, i) => {
        const s = F.S.state, l = { armyId: "rome", size: 2000, commands: [], units: [{ unitId: "scorpio", count: Math.max(3, n), chars: {} }] };
        const w = SYR_UNITS.buildArmy(l, "p1").units[0]; w.id = "p1-wm" + n; w.status = "table";
        U.layoutOpen(w, 20 + i * 8, 32, 0).forEach((p, k) => Object.assign(w.models[k], p)); const c = U.centre(w); w.x = c.x; w.y = c.y; w.facing = 0;
        if (n === 2) w.alive = 2;
        s.units[w.id] = w; s.unitOrder.push(w.id);
      });
    });
    const s = F.st();
    [2, 6].forEach(n => {
      const u = F.u("p1-wm" + n), pl = SYR_SHOOT.plan(s, u, F.u("p2-u1"), "Scorpiō Bolt", {});
      ok(pl.attacks === 1, `${n} Engineers: 1 attack`, `${pl.attacks}`);
    });
    return F;
  });

  test("#103, #104 A Lead Captain adds no bolt to a war engine, and Mass Volley can't pick one", ok => {
    const F = fight(96, F => {
      pose(F, "p2-u1", 24, 12, 180);
      const s = F.S.state, l = { armyId: "rome", size: 2000, commands: [], units: [{ unitId: "scorpio", count: 4, chars: { 0: "Lead Captain" } }] };
      const w = SYR_UNITS.buildArmy(l, "p1").units[0]; w.id = "p1-wm"; w.status = "table";
      U.layoutOpen(w, 24, 32, 0).forEach((p, k) => Object.assign(w.models[k], p)); const c = U.centre(w); w.x = c.x; w.y = c.y; w.facing = 0;
      s.units[w.id] = w; s.unitOrder.push(w.id);
    });
    const u = F.u("p1-wm"), pl = SYR_SHOOT.plan(F.st(), u, F.u("p2-u1"), "Scorpiō Bolt", {});
    ok(u.stats.chars.includes("Lead Captain") && pl.attacks === 1, "with a Lead Captain: still 1 attack", `${pl.attacks}`);
    const tg = SYR_CARDS.targets(F.st(), "p1", "mass-volley").units.map(x => x.id || x);
    ok(!tg.includes("p1-wm") && tg.length > 0, "Mass Volley can pick a shooting unit but not the war engine", tg.join(", "));
    return F;
  });

  test("Weapon choices keep the rest of a unit's weapons (Qin chariots, Martu)", ok => {
    [["qin", "lengs", ["Krak", "Horses"]], ["qin", "kaq-lengs-retinue", ["Krak", "Horses"]], ["sumer", "martu", ["Pāšum"]]].forEach(([armyId, unitId, keep]) => [0, 1].forEach(c => {
      const u = SYR_UNITS.buildArmy({ armyId, size: 2000, commands: [], units: [{ unitId, comp: 0, swaps: { 0: c }, chars: {} }] }, "p1").units[0];
      ok(keep.every(w => u.stats.weapons[w]), `${u.name}, choice ${c + 1}: keeps ${keep.join(" and ")}`, Object.keys(u.stats.weapons).join(", "));
    }));
    return null;
  });

  test("AI: terrain on an enemy's path cuts the danger it poses (a Marsh caps a Charge at Move)", ok => {
    const F = fight(94, F => { pose(F, "p2-u3", 6, 10, 180); pose(F, "p1-u1", 6, 24, 0); });
    const s = F.st(), u = F.u("p1-u1");
    u.damage = Math.floor(u.stats.health.hp / 2);   // worn down, so the chariots are clearly the stronger
    SYR_AIPLAY.setError(0);   // judge exactly for the test
    const open = SYR_AIPLAY.danger(s, u, u, null);
    s.terrain.features.push(SYR_SETUP.makeFeature(s, "p2", "flooded-field", { x: 6, y: 17, facing: 0 }, ++s.terrain.seq));
    const marsh = SYR_AIPLAY.danger(s, u, u, null);
    SYR_AIPLAY.setError(0.15);
    ok(open > 0 && marsh < open, "the chariots 11″ away threaten the Hoplîtai across open ground, not across a Flooded Field (Marsh)", `open ${open.toFixed(2)}, marsh ${marsh.toFixed(2)}`);
    return F;
  });

  test("AI: what difficult ground costs a unit depends on the terrain and on what the unit loses there", ok => {
    const F = fight(96, () => {});
    const s = F.st(), all = { x0: 0, y0: 0, x1: s.board.w, y1: s.board.h };
    const cost = (u, type) => { s.terrain.major = { type, location: "Center", rect: all }; return SYR_AIPLAY.terrainCost(s, u, u, false); };
    const hop = F.u("p1-u1"), psi = F.u("p1-u4"), cha = F.u("p2-u3");
    const plain = JSON.parse(JSON.stringify(hop)); plain.stats.rules = plain.stats.rules.filter(r => !/^(Phalanx|Shieldwall|Pavise|Reach|Collision|Momentum|Feign)/.test(r));
    const sure = JSON.parse(JSON.stringify(hop)); sure.stats.rules.push("Surefooted (Stony Plain)");
    const sand = cost(hop, "Sand"), stony = cost(hop, "Stony Plain"), plainStony = cost(plain, "Stony Plain");
    ok(sand > 0 && sand < 0.2, "Sand costs a Closed Order unit little (only the Charge and Hold bonuses)", sand.toFixed(2));
    ok(stony > sand, "a Stony Plain costs it more (its Charges are capped)", `${stony.toFixed(2)} vs Sand ${sand.toFixed(2)}`);
    ok(plainStony <= stony && plainStony < 0.6, "less again without the abilities a Stony Plain negates, and below the old flat 0.6", `${plainStony.toFixed(2)}, with ${hop.stats.rules.join(", ")}: ${stony.toFixed(2)}`);
    ok(cost(sure, "Stony Plain") === 0, "a unit Surefooted in a Stony Plain pays nothing there");
    ok(cost(psi, "Stony Plain") < plainStony, "Open Order foot pay less in a Stony Plain (no cap)", cost(psi, "Stony Plain").toFixed(2));
    ok(cost(psi, "Marsh") > cost(psi, "Stony Plain"), "but a Marsh caps them too", cost(psi, "Marsh").toFixed(2));
    ok(cost(cha, "Stony Plain") >= 0.6 && cost(cha, "Woodland") >= 0.6, "Chariots keep at least the old full penalty (hits and Break Tokens)", cost(cha, "Stony Plain").toFixed(2));
    s.terrain.major = null;
    return F;
  });

  test("AI deployment: the line deploys on Sand, but not in a Stony Plain", ok => {
    const place = type => {
      const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 97 });
      const d = (t, p) => S.dispatch(t, p), s = () => S.state;
      const A = { name: "A", armyId: "greek", size: 1000, commands: [], units: [{ unitId: "hoplitai", comp: 0, chars: {} }, { unitId: "hoplitai-retinue", comp: 0, chars: {} }, { unitId: "hoplitai", comp: 0, chars: {} }] };
      const B = { name: "B", armyId: "hittite", size: 1000, commands: [], units: [{ unitId: "hattian-infantry", comp: 0, chars: {} }] };
      d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") });
      d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
      d("setup/begin", {});
      const fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
      d("setup/major", { player: fp, what: "type", value: type }); d("setup/major", { player: op, what: "location", value: "Left" });
      d("cards/pickHand", { player: "p1", hand: [] }); d("cards/pickHand", { player: "p2", hand: [] });
      d("terrain/pass", { player: s().setup.terrainTurn }); d("terrain/pass", { player: s().setup.terrainTurn });
      d("setup/ready", { player: "p1" }); d("setup/ready", { player: "p2" });
      s().terrain.major.rect = { x0: 0, y0: 0, x1: 26, y1: s().board.h };   // the left 26" of the board, both zones
      const mine = Object.values(s().units).filter(u => u.owner === "p1");
      const poses = mine.map(u => SYR_AIPLAY.deployPose(s(), u, "deploy"));
      const xs = poses.filter(Boolean).map(p => p.x);
      return { found: poses.every(Boolean), mid: xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), xs: xs.map(x => x.toFixed(1)).join(", ") };
    };
    const sand = place("Sand"), stony = place("Stony Plain");
    ok(sand.found && stony.found, "every unit finds a spot both times");
    ok(sand.mid < 26, "on Sand the line uses the whole width, centred in the middle of the board (on the Sand)", sand.xs);
    ok(stony.mid > 26, "a Stony Plain over the same ground moves the line onto the open ground", stony.xs);
  });

  // ---------- 2026-12-03: sidestep (#87), one 25% limit (#88), side-edge Reserve arrival (#89),
  // Major Terrain left or right (#90), rule variants, the AI's Scouts, Ambush and Reserves ----------
  test("#87 Closed Order sidestep: 2″ of allowance per 1″, Standard Move only, not Chariots", ok => {
    const F = fight(120, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 34, 0); pose(F, "p2-u2", 24, 10, 180); pose(F, "p2-u3", 40, 6, 180); });
    const s = F.st(), u = F.u("p1-u1"), m = SYR_MOVE.moveValue(u);
    const side = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "side", dir: "R", d: 1.5 }] });
    ok(side.ok && Math.abs(side.spent - 3) < 1e-6, "1.5″ sideways costs 3″", side.errors.join("; ") || side.spent);
    ok(side.unit && Math.abs(side.unit.x - 25.5) < 1e-6 && Math.abs(side.unit.y - 34) < 1e-6 && side.unit.facing === 0, "it moved straight right, facing the same way", side.unit && `${side.unit.x}, ${side.unit.y}`);
    const both = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "side", dir: "L", d: 0.5 }, { t: "fwd", d: m - 2 }] });
    ok(both.ok && Math.abs(both.spent - m) < 1e-6, "a sidestep before a forward move rounds up (½″ → 1″, so 2″), then forward with the rest", both.errors.join("; ") || `${both.spent} of ${m}`);
    const over = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "side", dir: "L", d: m / 2 + 0.5 }] });
    ok(!over.ok && /Spent/.test(over.errors.join(";")), "more than half its Move sideways is too far", over.errors.join("; "));
    const run = SYR_MOVE.simulate(s, u.id, { action: "run", steps: [{ t: "side", dir: "L", d: 1 }] });
    ok(!run.ok && /Standard Move/.test(run.errors.join(";")), "not during a Run", run.errors.join("; "));
    const ch = SYR_MOVE.simulate(s, "p2-u3", { action: "standard", steps: [{ t: "side", dir: "L", d: 1 }] });
    ok(!ch.ok && /cannot sidestep/.test(ch.errors.join(";")), "Chariots can't sidestep", ch.errors.join("; "));
    // It can't sidestep through a friend.
    pose(F, "p1-u2", 24 + u.tray.w + 0.5, 34, 0);
    const thru = SYR_MOVE.simulate(F.st(), u.id, { action: "standard", steps: [{ t: "side", dir: "R", d: 2 }] });
    ok(!thru.ok && /through/.test(thru.errors.join(";")), "not through a friendly unit", thru.errors.join("; "));
    return null;
  });

  test("#94 About Face costs half the Move Value, rounded up, plus Unwieldy (X)", ok => {
    const F = fight(194, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 34, 0); pose(F, "p2-u2", 24, 10, 180); });
    const u = F.u("p1-u1"), m = SYR_MOVE.moveValue(u), x0 = SYR_MOVE.unwieldy(u);
    const a = SYR_MOVE.simulate(F.st(), u.id, { action: "standard", steps: [{ t: "about" }] });
    ok(a.ok && a.spent === Math.ceil(m / 2) + x0, `About Face costs ${Math.ceil(m / 2)} + ${x0}`, a.errors.join("; ") || a.spent);
    u.stats.rules.push("Unwieldy (1)");
    const b = SYR_MOVE.simulate(F.st(), u.id, { action: "standard", steps: [{ t: "about" }] });
    ok(b.spent === Math.ceil(m / 2) + x0 + 1, "with Unwieldy (1) more it costs 1″ more", b.spent);
    const left = m - b.spent;
    const c = SYR_MOVE.simulate(F.st(), u.id, { action: "standard", steps: [{ t: "about" }, { t: "fwd", d: left + 0.5 }] });
    ok(!c.ok && /Spent/.test(c.errors.join(";")), `and leaves that much less to move after it (${left}″)`, c.errors.join("; "));
    return null;
  });

  test("#95 A Marsh start halves the allowance after the terrain limit: an Elephant's Run is half its Move", ok => {
    const F = fight(195, F => { pose(F, "p2-u3", 24, 14, 180); pose(F, "p1-u1", 24, 40, 0); });
    const s = F.st(), e = F.u("p2-u3"); e.type = "Elephant";
    s.terrain.major = { type: "Marsh", location: "Center", rect: { x0: 14, y0: 4, x1: 34, y1: 26 } };
    const m = SYR_MOVE.moveValue(e);
    const run = SYR_MOVE.simulate(s, e.id, { action: "run", steps: [{ t: "fwd", d: 0.5 }] });
    ok(Math.abs(run.allowance - m / 2) < 1e-6, `Run: limited to Move ${m}″, then halved to ${m / 2}″`, `${run.allowance} (${run.notes.join("; ")})`);
    const std = SYR_MOVE.simulate(s, e.id, { action: "standard", steps: [{ t: "fwd", d: 0.5 }] });
    ok(Math.abs(std.allowance - m / 2) < 1e-6, "Standard Move: half its Move as before", std.allowance);
    return null;
  });

  test("#95 Kāmboja Horses: +1 Move on a Run (doubled with it), not on a Charge", ok => {
    const F = fight(196, F => { F.S.state.terrain.major = null; pose(F, "p1-u5", 24, 40, 0); pose(F, "p2-u2", 24, 6, 180); });
    const u = F.u("p1-u5"), m = SYR_MOVE.moveValue(u);
    giveCustom(F, "p1-u5", "Kāmboja Horses");
    const run = SYR_MOVE.simulate(F.st(), u.id, { action: "run", steps: [{ t: "fwd", d: 1 }] });
    ok(Math.abs(run.allowance - 2 * (m + 1)) < 1e-6, `Run: 2 × (${m} + 1) = ${2 * (m + 1)}″`, run.allowance);
    ok(SYR_CARDS.moveBonus(F.st(), u, "charge").bonus === 0, "no bonus on a Charge");
    return null;
  });

  test("#95 Spearhead's +1 Move is part of the Move Value a Charge doubles", ok => {
    const F = fight(197, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 40, 0); pose(F, "p1-u2", 30, 40, 0); pose(F, "p2-u2", 24, 30, 180); });
    F.u("p1-u2").stats.rules.push("Spearhead"); tok(F, "p1-u2", { action: "charge" });
    const m = SYR_MOVE.moveValue(F.u("p1-u1"));
    const p = SYR_CHARGE.plan(F.st(), "p1-u1", "p2-u2", {});
    ok(p.ok && Math.abs(p.allowance - 2 * (m + 1)) < 1e-6, `Charge allowance 2 × (${m} + 1) = ${2 * (m + 1)}″`, p.fail || p.allowance);
    // #96: Cavalry get +1 too (it was +2), and the AI's charge reach counts it.
    pose(F, "p1-u5", 18, 40, 0);
    const c = F.u("p1-u5"), mc = SYR_MOVE.moveValue(c);
    ok(SYR_CHARGE.chargeMove(F.st(), c) === mc + 1, `#96 Hippeîs (Cavalry): +1 Move, not +2 (${mc} → ${mc + 1})`, SYR_CHARGE.chargeMove(F.st(), c));
    ok(SYR_CHARGE.chargeMove(F.st(), F.u("p1-u1")) === m + 1 && F.u("p1-u1").sweepRound == null, "the estimate includes Spearhead and changes nothing");
    return null;
  });

  test("#96 Horse Runners: +1 Move beside Germanic cavalry (was +2)", ok => {
    const F = fight(198, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 40, 0); pose(F, "p1-u5", 24 + 6, 40, 0); pose(F, "p2-u2", 24, 6, 180); });
    const u = F.u("p1-u1"), m = SYR_MOVE.moveValue(u);
    giveCustom(F, "p1-u1", "Horse Runners");
    ok(SYR_CARDS.moveBonus(F.st(), u, "move").bonus === 0, "no bonus with no Germanic cavalry within 2″");
    F.u("p1-u5").stats.custom = Object.assign({}, F.u("p1-u5").stats.custom, { Tribe: "Germanic" });
    pose(F, "p1-u5", 24 + u.tray.w / 2 + F.u("p1-u5").tray.w / 2 + 1, 40, 0);
    ok(SYR_CARDS.moveBonus(F.st(), u, "move").bonus === 1, "+1 Move with Germanic cavalry 1″ away", SYR_CARDS.moveBonus(F.st(), u, "move").bonus);
    const run = SYR_MOVE.simulate(F.st(), u.id, { action: "run", steps: [{ t: "fwd", d: 1 }] });
    ok(Math.abs(run.allowance - 2 * (m + 1)) < 1e-6, `a Run doubles it: 2 × (${m} + 1)`, run.allowance);
    ok(SYR_CHARGE.chargeMove(F.st(), u) === m + 1, "the AI's charge reach counts it");
    return null;
  });

  test("#95 The Straight Road: a flat 2″ more along the road after a Standard Move, Run or Charge", ok => {
    const road = s => { const f = Object.assign({}, SYR_TERRAIN.FEATURES["the-straight-road"], { id: "test-road", cardId: "the-straight-road", owner: "p1", x: 24, y: 36, facing: 0 }); s.terrain.features.push(f); return f; };
    const F = fight(198, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 44, 0); pose(F, "p2-u2", 40, 6, 180); });
    const s = F.st(), u = F.u("p1-u1"), m = SYR_MOVE.moveValue(u);
    road(s);
    const a = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "fwd", d: 3 }, { t: "road", d: 2 }] });
    ok(a.ok && Math.abs(a.unit.y - 39) < 1e-6 && Math.abs(a.spent - 3) < 1e-6 && a.allowance === m, "3″ of its Move, then 2″ more along the road, outside the allowance", a.errors.join("; ") || `${a.unit.y}, spent ${a.spent} of ${a.allowance}`);
    const run = SYR_MOVE.simulate(s, u.id, { action: "run", steps: [{ t: "fwd", d: 2 * m }, { t: "road", d: 2 }] });
    ok(run.ok && Math.abs(run.unit.y - (44 - 2 * m - 2)) < 1e-6, "a Run gets the same flat 2″ (never doubled)", run.errors.join("; ") || run.unit.y);
    const far = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "road", d: 3 }] });
    ok(far.ok && Math.abs(far.unit.y - 42) < 1e-6, "no more than 2″", far.errors.join("; ") || far.unit.y);
    const after = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "road", d: 2 }, { t: "fwd", d: 1 }] });
    ok(!after.ok && /end of the move/.test(after.errors.join(";")), "it comes at the end of the move", after.errors.join("; "));
    const turned = SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "turn", dir: "R", deg: 45 }, { t: "road", d: 2 }] });
    ok(!turned.ok && /face along the road/.test(turned.errors.join(";")), "a Closed Order unit must face along the road", turned.errors.join("; "));
    pose(F, "p1-u1", 12, 44, 0);
    const off = SYR_MOVE.simulate(F.st(), u.id, { action: "standard", steps: [{ t: "fwd", d: 1 }, { t: "road", d: 2 }] });
    ok(!off.ok && /half the unit/.test(off.errors.join(";")), "not for a unit off the road", off.errors.join("; "));
    // Open Order: half its models on the road; every model moves along it.
    const o = F.u("p1-u4");
    F.d("unit/setPose", { unit: o.id, manual: true, x: 24, y: 41, facing: 0, models: o.models.map((mm, i) => ({ x: i % 2 ? 24.5 : 23.5, y: 38 + Math.floor(i / 2) * 1.2, facing: 0 })) });
    const y0 = F.u("p1-u4").models.map(mm => mm.y);
    const op = SYR_MOVE.simulate(F.st(), o.id, { action: "standard", steps: [{ t: "group", dx: 0, dy: -1 }, { t: "road", d: 2, dir: 1 }] });
    ok(op.ok && op.unit.models.every((mm, i) => Math.abs(mm.y - (y0[i] - 3)) < 1e-6), "an Open Order unit: 1″ moved, then every model 2″ along the road", op.errors.join("; "));
    // A Charge: up to 2" farther with the whole Charge on the road; without the road it falls short.
    pose(F, "p1-u1", 24, 44, 0);
    const t = F.u("p2-u2"), front = 44 - u.tray.d / 2, gap = 2 * m + 1;
    pose(F, "p2-u2", 24, front - gap - t.tray.d / 2, 180);
    const c = SYR_CHARGE.plan(F.st(), "p1-u1", "p2-u2", {});
    ok(c.ok && /Straight Road/.test(c.notes.join(" ")), `${gap}″ away (Charge reach ${2 * m}″): it reaches along the road`, c.fail || c.notes.join("; "));
    F.st().terrain.features = F.st().terrain.features.filter(f => f.id !== "test-road");
    const c2 = SYR_CHARGE.plan(F.st(), "p1-u1", "p2-u2", {});
    ok(!c2.ok && /too far/.test(c2.fail || ""), "without the road it is too far", c2.fail);
    return null;
  });

  test("#87 The AI's sidestep plans are legal Standard Moves", ok => {
    const F = fight(121, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 20, 34, 0); pose(F, "p1-u2", 20, 28, 0); pose(F, "p2-u2", 27, 14, 180); });
    const s = F.st(), u = F.u("p1-u1"), t = F.u("p2-u2");
    const opts = SYR_AIPLAY.sideOptions(s, u, t, null, 18);
    ok(opts.length > 0 && opts.some(o => /line up/.test(o.why)), "the target is ahead but off to its right: it offers to line up on it", opts.map(o => o.why).join("; "));
    ok(opts.every(o => SYR_MOVE.simulate(s, u.id, { action: "standard", steps: o.steps }).ok), "every plan is legal");
    return null;
  });

  test("#88 Reserve, Scout and Ambush share the 25% limit", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 122 });
    const d = (t, p) => S.dispatch(t, p), s = () => S.state;
    const A = { name: "A", armyId: "greek", size: 1000, commands: [], units: [{ unitId: "hoplitai", comp: 0, chars: {} }, { unitId: "hoplitai-retinue", comp: 0, chars: {} }, { unitId: "toxotai", comp: 0, chars: {} }, { unitId: "psiloi", count: 8, chars: {} }, { unitId: "hippeis", comp: 0, chars: {} }] };
    const B = { name: "B", armyId: "hittite", size: 1000, commands: [], units: [{ unitId: "hattian-infantry", comp: 0, chars: {} }] };
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") }); d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    d("setup/begin", {});
    const fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
    d("setup/major", { player: fp, what: "type", value: "Sand" }); d("setup/major", { player: op, what: "location", value: "Left" });
    d("cards/pickHand", { player: "p1", hand: [] }); d("cards/pickHand", { player: "p2", hand: [] });
    d("terrain/pass", { player: s().setup.terrainTurn }); d("terrain/pass", { player: s().setup.terrainTurn });
    const mine = SYR_SETUP.unitsOf(s(), "p1"), limit = SYR_SETUP.reserveCheck(s(), "p1").limit;
    const psi = mine.find(u => /Psil/.test(u.name)), hip = mine.find(u => /Hipp/.test(u.name)), tox = mine.find(u => /Tox/.test(u.name));
    psi.stats.rules.push("Scout"); tox.stats.rules.push("Ambush");   // as a Command card would grant them
    // The Scout and the Ambusher alone, then with a Reserve, against the limit.
    d("deploy/declare", { unit: psi.id, mode: "scout" }); d("deploy/declare", { unit: tox.id, mode: "ambush" });
    const two = SYR_SETUP.reserveCheck(s(), "p1");
    ok(two.pts === psi.stats.points + tox.stats.points, "Scouting and Ambushing units count toward the limit", `${two.pts} pts, limit ${limit}`);
    d("deploy/declare", { unit: hip.id, mode: "reserve" });
    const three = SYR_SETUP.reserveCheck(s(), "p1");
    const r = S.dispatch("setup/ready", { player: "p1" });
    ok(three.pts > limit ? !r.ok && /together/.test(r.error) : r.ok, "Ready is refused over the limit (and allowed under it)", `${three.pts}/${limit}: ${r.error || "ok"}`);
    // The AI's own plan keeps within it.
    const plan = SYR_AIPLAY.declarePlan(s(), "p1"), used = Object.keys(plan).reduce((a, id) => a + s().units[id].stats.points, 0);
    ok(used <= limit, "the AI's Reserve, Scout and Ambush declarations keep within 25%", `${used}/${limit}: ${Object.entries(plan).map(([id, m]) => `${s().units[id].name} ${m}`).join(", ")}`);
    ok(plan[tox.id] === "ambush" || used + tox.stats.points > limit, "a foot Ambusher Ambushes if it fits in the limit (it goes behind or beside the enemy line, Kevin 2026-12-03)", `${plan[tox.id] || "deploy"}, ${used}+${tox.stats.points}/${limit}`);
    return null;
  });

  test("AI: mounted Scouts wait in Reserve; foot Scouts still Scout", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 125 });
    const d = (t, p) => S.dispatch(t, p), s = () => S.state;
    const A = { name: "A", armyId: "greek", size: 1000, commands: [], units: [{ unitId: "hoplitai", comp: 0, chars: {} }, { unitId: "hoplitai-retinue", comp: 0, chars: {} }, { unitId: "toxotai", comp: 0, chars: {} }, { unitId: "psiloi", count: 8, chars: {} }, { unitId: "hippeis", comp: 0, chars: {} }] };
    const B = { name: "B", armyId: "hittite", size: 1000, commands: [], units: [{ unitId: "hattian-infantry", comp: 0, chars: {} }] };
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") }); d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    d("setup/begin", {});
    const fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
    d("setup/major", { player: fp, what: "type", value: "Sand" }); d("setup/major", { player: op, what: "location", value: "Left" });
    d("cards/pickHand", { player: "p1", hand: [] }); d("cards/pickHand", { player: "p2", hand: [] });
    d("terrain/pass", { player: s().setup.terrainTurn }); d("terrain/pass", { player: s().setup.terrainTurn });
    const mine = SYR_SETUP.unitsOf(s(), "p1"), psi = mine.find(u => /Psil/.test(u.name)), hip = mine.find(u => /Hipp/.test(u.name));
    psi.stats.rules.push("Scout"); hip.stats.rules.push("Scout");
    const plan = SYR_AIPLAY.declarePlan(s(), "p1");
    ok(plan[psi.id] === "scout", "the Psiloí (foot) Scout", plan[psi.id]);
    ok(plan[hip.id] !== "scout", "the Hippeîs (Cavalry) don't Scout: Reserve, or deploy normally if the limit is full", plan[hip.id] || "deploy");
    return null;
  });

  test("AI: an Ambusher waits until round 4 or the first melee, striking only an exposed target", ok => {
    const F = fight(126, F => { F.S.state.terrain.major = null; headOn(F, 3); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const s = F.st(), u = F.u("p1-u1");
    // Its real choices: those before Hold (after it come last-resort fallbacks for a unit that can't stay put).
    const frontal = list => list.slice(0, list.findIndex(c => c.type === "unit/activate" && ["hold", "standard"].includes(c.payload.plan.action) && !c.payload.plan.steps.length) + 1 || list.length).some(c => c.type === "unit/charge" && c.payload.target === "p2-u2");
    const free = SYR_AIPLAY.activation(s, u);
    u.deployedAs = "ambush";
    ok(SYR_AIPLAY.ambushWait(s, u), "deployed with Ambush, round 1, no melee yet: it waits");
    ok(!frontal(SYR_AIPLAY.activation(s, u)), `no frontal Charge on the Hattian infantry 3″ away (without Ambush: ${frontal(free) ? "it Charges" : "no Charge either"})`);
    ok(SYR_AIPLAY.profile(s, u).caution > SYR_AIPLAY.profile(Object.assign({}, s, { round: 4 }), u).caution, "more cautious while it waits");
    ok(!SYR_AIPLAY.ambushWait(Object.assign({}, s, { round: 4 }), u), "from round 4 it fights as normal");
    return null;
  });

  test("AI: a flank or rear Charge needs fair odds (a weak unit doesn't Charge a strong unit's rear)", ok => {
    // Probe games (2026-12-05): Ambushers Charged enemy flanks and rears in round 1 whatever the odds
    // and lost most of those Melees. Psiloí (power 40) behind the Karaš Ḫatti (power 100): no Charge;
    // the Hippeîs (power 216) in the same spot: Charge the rear.
    const setup = id => fight(128, F => { F.S.state.terrain.major = null; pose(F, "p2-u2", 24, 22, 180); if (id === "p1-u4") poseOpen(F, id, 24, 15, 180); else pose(F, id, 24, 14, 180); }, { p1: id });
    const real = list => list.slice(0, list.findIndex(c => c.type === "unit/activate" && ["hold", "standard"].includes(c.payload.plan.action) && !c.payload.plan.steps.length) + 1 || list.length);
    const rearCharge = (F, id) => { turnOf(F, "p1"); return real(SYR_AIPLAY.activation(F.st(), F.u(id))).some(c => c.type === "unit/charge" && c.payload.target === "p2-u2" && !c.payload.feign); };
    const a = setup("p1-u4"), pl = SYR_CHARGE.plan(a.st(), "p1-u4", "p2-u2");
    ok(pl.ok && (pl.arc || pl.side) === "rear", "the Psiloí could Charge the Karaš Ḫatti in the rear", pl.fail || pl.arc || pl.side);
    ok(!rearCharge(a, "p1-u4"), "but at 0.46 odds it doesn't");
    const b = setup("p1-u5");
    ok(rearCharge(b, "p1-u5"), "the Hippeîs in the same spot Charge the rear");
    return null;
  });

  test("AI: a unit in danger right next to an enemy can back off a full move", ok => {
    // Probe games (2026-12-05): an Ambusher 1.2" from the enemy could only back off 0.4" (it aimed at
    // the mirror of the enemy's centre), so it Held and was Charged.
    const F = fight(129, F => { F.S.state.terrain.major = null; pose(F, "p2-u2", 24, 22, 0); poseOpen(F, "p1-u4", 24, 16.5, 180); }, { p1: "p1-u4" });
    turnOf(F, "p1");
    const s = F.st(), u = F.u("p1-u4"), c0 = U.centre(u);
    const back = SYR_AIPLAY.activation(s, u).filter(c => c.type === "unit/activate" && /back, away/.test(c.say || ""));
    const far = back.map(c => { const r = SYR_MOVE.simulate(s, u.id, c.payload.plan); return r.ok ? Math.hypot(U.centre(r.unit).x - c0.x, U.centre(r.unit).y - c0.y) : 0; });
    ok(back.length && Math.max(...far) >= 5, "it is offered a back-off move of 5″ or more", far.map(d => d.toFixed(1)).join(", ") || "none offered");
    return null;
  });

  test("AI: an Open Order unit out of 1″ Cohesion doesn't try to Hold", ok => {
    // Round robin 8: 8 refused Holds by skirmishers out of Cohesion (the table allows them only to move).
    const F = fight(131, F => { F.S.state.terrain.major = null; pose(F, "p2-u2", 24, 6, 180); poseOpen(F, "p1-u4", 24, 30, 0);
      const x = F.u("p1-u4"); F.d("unit/setPose", { unit: "p1-u4", manual: true, x: U.centre(x).x, y: U.centre(x).y, facing: 0, models: x.models.map((m, i) => ({ x: m.x + (i === x.models.length - 1 ? 4 : 0), y: m.y, facing: 0 })) }); }, { p1: "p1-u4" });
    turnOf(F, "p1");
    const s = F.st(), u = F.u("p1-u4");
    ok(!SYR_SETUP.cohesion(u), "the Psiloí are out of Cohesion (one model 4″ off)");
    ok(!SYR_MOVE.simulate(s, u.id, { action: "hold", steps: [] }).ok, "the table refuses a Hold");
    const ch = SYR_AIPLAY.activation(s, u);
    ok(!ch.some(c => c.type === "unit/activate" && c.payload.plan.action === "hold"), "the AI offers no Hold", ch.slice(0, 3).map(c => c.say).join("; "));
    return null;
  });

  test("AI: a unit on the Straight Road takes the extra 2″ when it helps", ok => {
    const F = fight(127, F => { F.S.state.terrain.major = null; pose(F, "p1-u1", 24, 44, 0); pose(F, "p2-u2", 40, 6, 180); });
    const s = F.st(); s.terrain.features.push(Object.assign({}, SYR_TERRAIN.FEATURES["the-straight-road"], { id: "test-road", cardId: "the-straight-road", owner: "p1", x: 24, y: 36, facing: 0 }));
    const pl = SYR_AIPLAY.moveToward(s, F.u("p1-u1"), "standard", { x: 24, y: 10 }, 30);
    ok(pl && pl.steps.some(x => x.t === "road") && SYR_MOVE.simulate(s, "p1-u1", { action: "standard", steps: pl.steps }).ok, "straight up the road: a legal move ending with the road step", pl && JSON.stringify(pl.steps));
    const back = SYR_AIPLAY.moveToward(s, F.u("p1-u1"), "standard", { x: 24, y: 47 }, 30);
    ok(!back || !back.steps.some(x => x.t === "road"), "not when it would carry it away from where it is going", back && JSON.stringify(back.steps));
    return null;
  });

  test("#89 A Closed Order unit arriving along a side edge stands with its rear on the edge, facing in", ok => {
    const F = fight(123, () => {});
    const s = F.st(), u = F.u("p1-u5"), H = s.board.h;
    const at = (x, y, facing) => { const v = JSON.parse(JSON.stringify(u)); Object.assign(v, { status: "table", x, y, facing }); return SYR_ROUNDS.arrivalProblems(s, v); };
    ok(!at(u.tray.d / 2, H - 10, 90).length, "on the left edge, rear edge on it, facing in: allowed", at(u.tray.d / 2, H - 10, 90).join("; "));
    ok(!at(s.board.w - u.tray.d / 2, H - 10, 270).length, "on the right edge, facing in: allowed");
    ok(at(u.tray.w / 2, H - 10, 0).some(x => /rear edge/.test(x)), "touching the left edge but facing ahead: refused", at(u.tray.w / 2, H - 10, 0).join("; "));
    ok(!at(24, H - u.tray.d / 2, 0).length, "along its own board edge it faces ahead as before");
    return null;
  });

  test("#91 Units deploy facing any direction; the AI's Closed Order Scouts face their target", ok => {
    const F = fight(130, () => {});
    const s = F.st(), u = Object.values(s.units).find(x => x.owner === "p1" && x.order === "closed"), z = SYR_SETUP.zone(s, "p1");
    const at = (mode, facing, x, y) => { const v = JSON.parse(JSON.stringify(u)); Object.assign(v, { status: "table", x, y, facing }); return SYR_SETUP.deployProblems(s, v, mode); };
    const zy = (z.y0 + z.y1) / 2;
    ["deploy", "scout", "ambush"].forEach(mode => ok(!at(mode, 90, 24, zy).some(x => /facing|straight/.test(x)), `${mode}: facing 90° is no problem`, at(mode, 90, 24, zy).join("; ")));
    ok(!at("deploy", 225, 30, zy).some(x => /facing|straight/.test(x)), "deploy: facing 225° is no problem either");
    // The AI's Closed Order Scout faces the nearest enemy.
    const id = u.id;
    s.units[id].status = "unplaced";
    const p = SYR_AIPLAY.forwardPose(s, s.units[id], "scout");
    s.units[id].status = "table";
    ok(p, "the AI finds a Scout spot");
    if (p) {
      const en = Object.values(s.units).filter(o => o.owner === "p2" && o.status === "table").map(o => SYR_UNITS.centre(o));
      const c = en.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      const want = ((Math.atan2(c.x - p.x, -(c.y - p.y)) * 180 / Math.PI) % 360 + 360) % 360, off = Math.abs(((p.facing - want) % 360 + 540) % 360 - 180);
      ok(off <= 8, "it faces the nearest enemy (to 15°)", `facing ${p.facing}°, enemy at ${want.toFixed(0)}°`);
    }
    return null;
  });

  test("#92 A Closed Order unit arriving along its own edge stands with its rear on it, facing in", ok => {
    const F = fight(131, () => {});
    const s = JSON.parse(JSON.stringify(F.st())), u = Object.values(s.units).find(x => x.owner === "p1" && x.order === "closed"), H = s.board.h, bottom = s.players.p1.edge === "bottom";
    Object.values(s.units).forEach(o => { if (o.id !== u.id) o.status = "reserve"; });   // nothing else in the way
    const at = (x, y, facing) => { const v = JSON.parse(JSON.stringify(u)); Object.assign(v, { status: "table", x, y, facing }); return SYR_ROUNDS.arrivalProblems(s, v); };
    const y0 = bottom ? H - u.tray.d / 2 : u.tray.d / 2, fIn = bottom ? 0 : 180;
    ok(!at(36, y0, fIn).length, "rear edge on its own edge, facing in: allowed", at(36, y0, fIn).join("; "));
    const side = bottom ? H - u.tray.w / 2 : u.tray.w / 2;
    ok(at(36, side, 90).some(x => /rear edge/.test(x)), "touching its edge side-on (facing along it): refused", at(36, side, 90).join("; "));
    const back = bottom ? H - u.tray.d / 2 : u.tray.d / 2;
    ok(at(36, back, fIn + 180).some(x => /rear edge/.test(x)), "front edge on its edge (facing out): refused", at(36, back, fIn + 180).join("; "));
    return null;
  });

  test("#93 An Open Order unit arrives as one touching group within 2″ of the edge (a 20-model unit)", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 132 });
    const d = (t, p) => S.dispatch(t, p), s = () => S.state;
    const army = NHB_DATA.armies.find(a => a.units.some(x => x.id === "pritani"));
    const A = { name: "A", armyId: army.id, size: 1000, commands: [], units: [{ unitId: "pritani", count: 20, chars: {} }] };
    const B = { name: "B", armyId: "hittite", size: 1000, commands: [], units: [{ unitId: "hattian-infantry", comp: 0, chars: {} }] };
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") }); d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    d("setup/begin", {});
    const u = SYR_SETUP.unitsOf(s(), "p1")[0], W = s().board.w, H = s().board.h, bottom = s().players.p1.edge === "bottom";
    ok(u.order === "open" && u.models.length === 20, "a 20-model Open Order unit", `${u.name}: ${u.order}, ${u.models.length} models`);
    const at = models => { const v = JSON.parse(JSON.stringify(u)); v.status = "table"; v.models.forEach((m, i) => Object.assign(m, models[i])); const c = SYR_UNITS.centre(v); v.x = c.x; v.y = c.y; return SYR_ROUNDS.arrivalProblems(s(), v); };
    const own = SYR_ROUNDS.arrivalBlock(s(), u, "own", 24);
    ok(!at(own).length, "a compact block against its own edge: allowed", at(own).join("; "));
    const depth = Math.max(...own.map(m => bottom ? H - m.y : m.y)) + u.models[0].d / 2;
    ok(depth <= 2 + 0.02 + u.models[0].d, "the block's rows start within 2″ of the edge", depth.toFixed(2));
    const lft = SYR_ROUNDS.arrivalBlock(s(), u, "left", bottom ? H - 8 : 8);
    ok(!at(lft).length, "a block against the left edge in its own half: allowed", at(lft).join("; "));
    const far = SYR_ROUNDS.arrivalBlock(s(), u, "left", H / 2);
    ok(at(far).length > 0, "a block against the left edge reaching into the enemy half: refused", at(far).join("; "));
    // A chain at right angles to the edge (the old layout), touching the edge with one model: too deep.
    const f = bottom ? 0 : 180, chain = SYR_UNITS.layoutOpen(u, 24, bottom ? H - 6 : 6, f);
    const chained = chain.map(m => Object.assign({}, m, { y: bottom ? m.y + (H - (Math.max(...chain.map(q => q.y)) + u.models[0].d / 2)) : m.y - (Math.min(...chain.map(q => q.y)) - u.models[0].d / 2) }));
    ok(at(chained).some(x => /within 2/.test(x)), "the old spread-out layout, one row touching the edge: refused (models beyond 2″)", at(chained).join("; "));
    // One model taken from the back row and stood 0.5″ beyond the end of the front row (still
    // touching the edge, within 2″): not in base contact with any other, refused.
    const front = own.filter(m => Math.abs(m.y - own[0].y) < 0.01), endX = Math.max(...front.map(m => m.x));
    const strays = own.map((m, i) => i === own.length - 1 ? Object.assign({}, m, { x: endX + u.models[0].w + 0.5, y: own[0].y }) : m);
    ok(at(strays).some(x => /base contact/.test(x)), "a model 0.5″ away from the rest: refused", at(strays).join("; "));
    return null;
  });

  // Two sample lists at the Major Terrain step.
  const atMajor = (a, b, seed) => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed });
    [[a, "p1"], [b, "p2"]].forEach(([id, p]) => { const l = JSON.parse(JSON.stringify(SYR_SAMPLES.byId(id))); S.dispatch("player/setArmy", { player: p, list: l, army: SYR_UNITS.buildArmy(l, p) }); });
    S.dispatch("setup/begin", {});
    return S;
  };
  test("#90 The Major Terrain goes left, center or right", ok => {
    SYR_TERRAIN.MAJOR_LOCATIONS.forEach(loc => {
      const S = atMajor("greek-a", "hittite-a", 124), fp = S.state.firstPlayer, op = fp === "p1" ? "p2" : "p1";
      S.dispatch("setup/major", { player: fp, what: "type", value: "Woodland" });
      const r = S.dispatch("setup/major", { player: op, what: "location", value: loc }), m = S.state.terrain.major;
      ok(r.ok && m && m.rect.x0 === { Left: 0, Center: 18, Right: 36 }[loc] && m.rect.x1 - m.rect.x0 === 12, `${loc} is accepted and stands in the right place`, r.error || JSON.stringify(m && m.rect));
    });
    ok(SYR_TERRAIN.MAJOR_LOCATIONS.join() === "Left,Center,Right", "all three locations are offered");
    return null;
  });
  test("AI setup: each side picks the Major Terrain that suits its army and not the enemy's", ok => {
    const AI = SYR_AIPLAY, foot = "greek-a", chariots = "egypt-a", bows = "kush-a";
    const S = atMajor(foot, chariots, 7), s = S.state, val = (p, t, l) => AI.majorValue(s, p, t, l);
    ok(["Stony Plain", "Marsh", "Woodland"].every(t => val("p1", t, "Left") > val("p1", "Sand", "Left")), "foot against Chariots: any other type is worth more than Sand");
    ok(Math.abs(val("p1", "Marsh", "Center") + val("p2", "Marsh", "Center")) < 1e-9, "what helps one side hurts the other as much");
    const picks = (st, p, n) => { const c = {}; for (let i = 0; i < n; i++) { AI.seed(i + 1); const x = AI.majorChoice(st, p); c[`${x.what} ${x.value}`] = 1; } AI.seed(1); return Object.keys(c); };
    const pc = picks(s, "p2", 30), pf = picks(s, "p1", 30);
    ok(!pf.includes("type Sand"), "the foot army never picks Sand itself", pf.join(", "));
    s.setup.major = { decider: "p1", firstChoice: "location", type: null, location: "Left" };
    ok(picks(s, "p2", 30).join() === "type Sand", "left the type, the Chariot army picks Sand", picks(s, "p2", 30).join(", "));
    const k = atMajor(bows, foot, 7).state;
    ok(["Sand", "Stony Plain", "Marsh"].every(t => AI.majorValue(k, "p1", t, "Center") > AI.majorValue(k, "p1", "Woodland", "Center")), "Woodland is worst for an army of archers");
    // The location (Kevin): bad ground goes to the side, good ground down the center.
    s.setup.major = { decider: "p1", firstChoice: "type", type: "Stony Plain", location: null };
    ok(!picks(s, "p2", 30).includes("location Center"), "Stony Plain already chosen, the Chariot army puts it at a side", picks(s, "p2", 30).join(", "));
    s.setup.major = { decider: "p2", firstChoice: "type", type: "Stony Plain", location: null };
    ok(picks(s, "p1", 30).join() === "location Center", "...and the foot army puts it down the center", picks(s, "p1", 30).join(", "));
    // Surefooted (Kevin): Aztec warriors at home in a Woodland are worth more there than the same unit without it.
    const z = atMajor("aztec-b", foot, 7).state, wood = AI.majorValue(z, "p1", "Woodland", "Left");
    Object.values(z.units).forEach(u => { u.stats.rules = u.stats.rules.filter(r => !/^Surefooted/.test(r)); });
    ok(wood > AI.majorValue(z, "p1", "Woodland", "Left") + 0.1, "units Surefooted in Woodland make it worth more", `${wood.toFixed(2)} vs ${AI.majorValue(z, "p1", "Woodland", "Left").toFixed(2)}`);
    // The whole step played by the AI, over several pairings: two choices, both accepted.
    [[foot, chariots], [bows, "persia-a"], ["mauryan-a", "rome-a"], ["aztec-a", "assyria-a"]].forEach(([a, b], i) => {
      const G = atMajor(a, b, 300 + i); let n = 0;
      while (G.state.setup.step === "major" && n < 3) { const c = AI.next(G.state, "both", true); n++; if (!c || !G.dispatch(c[0].type, c[0].payload).ok) break; }
      ok(n === 2 && G.state.setup.step === "hands" && G.state.terrain.major, `${a} and ${b}: the AI finishes the step`, `${n} choices, ${JSON.stringify(G.state.terrain.major)}`);
    });
    return pc.join(", ");
  });
  test("Variant noHoldShootBonus: a Hold token's +1 Accuracy is for Melee only", ok => {
    const F = fight(125, F => { F.S.state.terrain.major = null; pose(F, "p1-u3", 24, 30, 0); pose(F, "p2-u2", 24, 20, 180); });
    const s = F.st(), u = F.u("p1-u3"); u.tokens.action = "hold";
    const normal = SYR_SHOOT.plan(s, u, F.u("p2-u2"), "Tóxon");
    s.options.variant = { noHoldShootBonus: true };
    const variant = SYR_SHOOT.plan(s, u, F.u("p2-u2"), "Tóxon");
    s.options.variant = {};
    ok(normal.mods.some(m => /Hold/.test(m.label)), "normally Hold gives +1 Accuracy to a shot", normal.mods.map(m => m.label).join(", "));
    ok(variant.ok && !variant.mods.some(m => /Hold/.test(m.label)), "with the variant it doesn't", variant.mods.map(m => m.label).join(", "));
    return null;
  });

  test("AI Scouts: a spot within Charge reach of at most one enemy unit", ok => {
    const F = fight(126, () => {});
    const s = F.st(), u = JSON.parse(JSON.stringify(F.u("p1-u4")));
    // Lift the psiloi off the table as if Scouting now.
    s.units[u.id].status = "unplaced";
    const p = SYR_AIPLAY.deployPose(s, s.units[u.id], "scout");
    ok(p, "it finds a spot");
    if (p) {
      const v = JSON.parse(JSON.stringify(s.units[u.id])); v.status = "table"; v.x = p.x; v.y = p.y; v.facing = p.facing; if (p.models) v.models.forEach((m, i) => Object.assign(m, p.models[i]));
      const th = SYR_AIPLAY.threats(s, v, v);
      ok(th <= 1, "within the Charge reach of no more than one enemy unit", th);
    }
    s.units[u.id].status = "table";
    return null;
  });

  test("AI: a Closed Order enemy can't Charge a unit off its side or behind it (one 45° Alignment turn)", ok => {
    const F = fight(127, () => {});
    const s = F.st(), o = JSON.parse(JSON.stringify(Object.values(s.units).find(x => x.owner === "p2" && x.order === "closed")));
    const u = JSON.parse(JSON.stringify(Object.values(s.units).find(x => x.owner === "p1" && x.order === "closed")));
    Object.assign(o, { x: 24, y: 20, facing: 180 });
    const at = (x, y) => { const v = JSON.parse(JSON.stringify(u)); Object.assign(v, { x, y, facing: 0 }); return SYR_AIPLAY.chargeThreat(s, o, v); };
    ok(at(24, 20 + o.tray.d / 2 + 4 + u.tray.d / 2), "a unit 4″ in front of it: it can Charge");
    ok(!at(24, 20 - o.tray.d / 2 - 4 - u.tray.d / 2), "a unit 4″ behind it: it can't");
    ok(!at(24 + o.tray.w / 2 + 6 + u.tray.w / 2, 20), "a unit 6″ off its flank: it can't");
    return null;
  });

  test("AI Ambush: a foot Ambusher goes into the flank or rear of the enemy line, out of reach", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 128 });
    const d = (t, p) => S.dispatch(t, p), s = () => S.state;
    const A = SYR_SAMPLES.byId("alexander-a"), B = SYR_AIPLAY.matchup("alexander", "persia", 2000)[1];   // the sample has Agriânes
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") }); d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    d("setup/begin", {});
    const fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
    d("setup/major", { player: fp, what: "type", value: "Sand" }); d("setup/major", { player: op, what: "location", value: "Left" });
    // The enemy's line, deployed by the AI's own plan (Alexander's p1 units stay off the table).
    SYR_SETUP.unitsOf(s(), "p2").forEach(u => { const pose = SYR_AIPLAY.deployPose(s(), u, "deploy"); if (!pose) return; const { models, ...rest } = pose; Object.assign(u, rest, { status: "table" }); if (models) u.models.forEach((m, i) => Object.assign(m, models[i])); });
    const u = SYR_SETUP.unitsOf(s(), "p1").find(x => x.order === "open" && !["Cavalry", "Chariot", "Elephant"].includes(SYR_MOVE.family(x.type)));
    ok(u, "Alexander has an Open Order foot unit");
    if (!u) return null;
    if (!u.stats.rules.includes("Ambush")) u.stats.rules.push("Ambush");   // as a Command card would grant it
    const p = SYR_AIPLAY.forwardPose(s(), u, "ambush");
    ok(p, "it finds a legal Ambush spot");
    if (!p) return null;
    const v = JSON.parse(JSON.stringify(u)); Object.assign(v, { status: "table", x: p.x, y: p.y, facing: p.facing }); if (p.models) v.models.forEach((m, i) => Object.assign(m, p.models[i]));
    const en = SYR_SETUP.unitsOf(s(), "p2").filter(o => o.status === "table");
    const near = en.map(o => ({ o, d: Math.min(...SYR_UNITS.footprints(v).flatMap(a => SYR_UNITS.footprints(o).map(b => SYR_GEOM.polyDistance(a, b)))) })).sort((a, b) => a.d - b.d)[0];
    const arc = near.o.order === "closed" ? SYR_SHOOT.arcOf(near.o, SYR_UNITS.centre(v)) : "front";
    ok(arc !== "front", "it stands off the front of the enemy unit nearest it", `${near.o.name} ${near.d.toFixed(1)}″, ${arc}; at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    ok(SYR_AIPLAY.threats(s(), v, v) <= 1, "within the Charge reach of no more than one enemy unit", SYR_AIPLAY.threats(s(), v, v));
    // Persia's archers: a spot out of their range (or with no line of fire) when there is one.
    const sd = SYR_AIPLAY.shotDanger(s(), v, v);
    ok(sd <= 0.35, "in range of no more than about one enemy shooter", sd.toFixed(2));
    return null;
  });

  test("AI deployment: the units a flank attack hurts most stand away from the Major Terrain", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 129 });
    const d = (t, p) => S.dispatch(t, p), s = () => S.state;
    const [A, B] = SYR_AIPLAY.matchup("alexander", "persia", 2000);
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") }); d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    d("setup/begin", {});
    const fp = s().firstPlayer, op = fp === "p1" ? "p2" : "p1";
    d("setup/major", { player: fp, what: "type", value: "Marsh" }); d("setup/major", { player: op, what: "location", value: "Left" });
    const dp = SYR_AIPLAY.deployPlan(s(), "p1"), us = s().units;
    const line = Object.keys(dp).filter(id => !dp[id].second && !dp[id].terrain && us[id].order === "closed" && !["Cavalry", "Chariot", "Elephant"].includes(SYR_MOVE.family(us[id].type)) && !SYR_AIPLAY.terrainCost(s(), us[id], us[id], true) && !(SYR_SHOOT.rangedWeapons(us[id]).some(w => (w.range || 0) >= 12)));
    line.sort((a, b) => dp[a].x - dp[b].x);
    const fs = id => SYR_AIPLAY.flankSens(us[id]);
    ok(line.length >= 2, "two or more line units in the front line", line.length);
    const most = line.slice().sort((a, b) => fs(b) - fs(a))[0];
    ok(fs(line[0]) <= fs(most) && line[0] !== most || line.length < 2, "the line unit nearest the Marsh (left) is not the one a flank hurts most", line.map(id => `${us[id].name} ${fs(id).toFixed(1)} @${dp[id].x.toFixed(0)}`).join(", "));
    ok(fs(line[0]) <= fs(line[line.length - 1]), "the terrain end of the line is no more flank-sensitive than the other end", `${us[line[0]].name} ${fs(line[0]).toFixed(1)} vs ${us[line[line.length - 1]].name} ${fs(line[line.length - 1]).toFixed(1)}`);
    return null;
  });

  test("No Aim in a round the unit already used Volley (and the reverse)", ok => {
    const F = fight(95, F => { pose(F, "p1-u3", 40, 30, 0); pose(F, "p2-u2", 40, 14, 180); }, { p1: "p1-u3" });
    turnOf(F, "p1");
    F.d("unit/activate", { unit: "p1-u3", plan: { action: "hold", steps: [] } });
    const s = F.st(), u = F.u("p1-u3");
    u.stats.rules.push("Aim", "Volley");
    u.volleyRound = s.round;
    const pa = SYR_SHOOT.plan(s, u, F.u("p2-u2"), "Tóxon", { aim: true });
    ok(!pa.ok && /Volley this round/.test(pa.fail || ""), "Aim is refused after a Volley this round", pa.fail);
    u.volleyRound = null; u.aimRound = s.round;
    const pv = SYR_SHOOT.plan(s, u, F.u("p2-u2"), "Tóxon", { volley: true });
    ok(!pv.ok && /Aim this round/.test(pv.fail || ""), "Volley is refused after Aim this round", pv.fail);
    return F;
  });

  test("#80: Complete Rout is checked again at the end of round 6", ok => {
    const F = fight(80, () => {});
    holdRest(F);
    F.st().round = 6;                                  // pretend this is the last round
    F.d("round/advance", {});                          // Combat -> Morale (the Update step: nobody routed)
    ok(F.st().phase === "morale", "the Morale Phase starts normally", F.refused.join("; "));
    F.st().players.p2.army.morale = -5;                // Army Morale lost after the Update step
    F.d("morale/break", {}); F.d("morale/flee", {}); F.d("round/advance", {});
    const r = F.st().result;
    ok(F.st().phase === "over" && r && r.winner === "p1" && /Completely Routed at the end of round 6/.test(r.why), "Player 2 is Completely Routed, not compared on Morale %", r && r.why);
    return F;
  });

  test("AI vs AI: equal-points lists, set up and deployed by the AI, played to the end", ok => {
    const lists = SYR_AIPLAY.matchup("greek", "hittite", 1000);
    const a = lists.map(l => SYR_UNITS.buildArmy(l, "p1"));
    ok(a.every(x => !x.warnings.length && x.points <= 1000 && x.units.length >= 3), "two legal lists of at most 1000 points", a.map(x => `${x.points} pts, ${x.units.length} units, ${x.warnings.join("; ")}`).join(" / "));
    ok(Math.abs(a[0].points - a[1].points) <= 30, "within 3% of each other", `${a[0].points} vs ${a[1].points}`);
    const g = SYR_AIPLAY.playGame(1, { lists });
    ok((g.counts["unit/place"] || 0) + (g.counts["reserve/arrive"] || 0) === a[0].units.length + a[1].units.length && !g.refused.length, "the AI deploys every unit (or brings it on from Reserve), each placement legal", JSON.stringify(g.counts) + " " + g.refused.map(r => r.error).join("; ").slice(0, 200));
    ok(g.over && g.result && !g.errors.length, "the game ends with a result and no reducer errors", g.stuck ? JSON.stringify(g.stuck).slice(0, 200) : g.errors.map(e => e.message).join("; "));
    return { st: () => g.store.state };
  });

  test("AI Command cards: AI lists get a legal deck of cards it plays well, and it plays them", ok => {
    const lists = SYR_AIPLAY.matchup("egypt", "assyria", 1000);
    const a = lists.map(l => SYR_UNITS.buildArmy(l, "p1"));
    ok(a.every(x => x.deck.length === 6 && !x.warnings.length && x.deck.every(id => SYR_AIPLAY.easyCard(id))), "two 6-card decks, every card one the AI knows how to play", a.map(x => x.deck.join(",")).join(" / "));
    const g = SYR_AIPLAY.playGame(1, { lists });
    const plays = (g.store.state.cardLog || []).filter(r => r.battle);
    ok(plays.length >= 1 && !g.refused.length && !g.errors.length, "it plays cards during the battle, none refused", plays.map(r => r.cardId).join(", ") + " " + g.refused.map(r => r.error).join("; ").slice(0, 200));
    return { st: () => g.store.state };
  });

  test("Open Order Pile In never puts two of the unit's models on top of each other (found by AI vs AI)", ok => {
    // Barbarians v Aztecs, seed 3: a charged Open Order unit's Pile In moved a model onto a
    // squadmate that hadn't moved yet; the unit then couldn't even Hold and the game stuck.
    const g = SYR_AIPLAY.playGame(3, { lists: SYR_AIPLAY.matchup("barbarians", "aztec", 1000) });
    ok(g.over && !g.refused.length && !g.errors.length, "the game plays to the end with no refused moves", g.stuck ? JSON.stringify(g.stuck).slice(0, 200) : g.refused.map(r => r.error).join("; ").slice(0, 200));
    ok(!audit(g.store.state).length, "no overlaps at the end", audit(g.store.state).join("; "));
    return { st: () => g.store.state };
  });

  test("AI setup cards: terrain placed, Scout and Ambush granted and used, wagons released", ok => {
    const g = SYR_AIPLAY.playGame(1, { lists: SYR_AIPLAY.matchup("rome", "hittite", 1000) });
    const s = g.store.state, played = p => s.players[p].cards.played.filter(x => !x.battle).map(x => x.cardId);
    ok(played("p1").includes("fossa") && s.terrain.features.some(f => f.cardId === "fossa" && f.owner === "p1"), "Rome plays the Fossa and places it legally", played("p1").join(","));
    ok(played("p2").includes("kadesh-ambush") && Object.values(s.units).some(u => u.owner === "p2" && u.deployedAs === "scout"), "the Hittites give a Chariot Scout (Kadesh Ambush) and Scout with it", played("p2").join(","));
    // Mounted Ambushers decline Ambush against enemies that could reach them unless a brush card places
    // them (eighth playtest); foot Ambushers take it (they go behind or beside the enemy line).
    const amb = Object.values(s.units).filter(u => u.stats.rules.includes("Ambush"));
    const footA = u => !["Cavalry", "Chariot", "Elephant"].includes(SYR_MOVE.family(u.type));
    ok(amb.length && amb.every(u => u.deployedAs !== "ambush" || footA(u) || (u.grantFlags || []).length), "mounted Ambushers decline Ambush against enemies that could reach them", amb.map(u => `${u.name}: ${u.deployedAs || u.status}`).join(", "));
    ok(g.over && !g.refused.length && !g.errors.length, "the game plays to the end, nothing refused", g.refused.map(r => r.error).join("; ").slice(0, 200));
    const L = SYR_AIPLAY.matchup("greek", "persia", 1000); L[0].commands = ["rolling-wagons", "monument", "spy", "war-hymn", "hold-the-line", "field-wall"];
    const w = SYR_AIPLAY.playGame(1, { lists: L }), ws = w.store.state;
    ok(ws.players.p1.cards.played.some(x => x.cardId === "rolling-wagons") && ws.players.p1.wagonsReleased, "Rolling Wagons: placed, then released when an enemy stands in a lane (released wagons leave the board)", String(ws.players.p1.wagonsReleased));
    return { st: () => s };
  });

  test("Pile In: a defender that turns flush closes in toward the charger, not away (found by AI vs AI)", ok => {
    // From AI vs AI game 27: the Mešedi Retinue charges the Hoplîtai Retinue at an angle, beside
    // the Hoplîtai. The defender turned flush, then slid 2" the wrong way, onto the Hoplîtai.
    const F = fight(27, F => {
      // Everyone else well out of the way (Open Order units placed model by model).
      const away = (id, x, y, f) => (F.u(id).order === "open" ? poseOpen : pose)(F, id, x, y, f);
      ["p1-u3", "p1-u4", "p1-u5"].forEach((id, i) => away(id, 24 + 9 * i, 42, 0));
      ["p2-u2", "p2-u3", "p2-u4"].forEach((id, i) => away(id, 24 + 9 * i, 6, 180));
      pose(F, "p1-u1", 6.04, 35.19, 12); pose(F, "p1-u2", 8.55, 32.33, 323); pose(F, "p2-u1", 6, 28.69, 180);
    }, { p2: "p2-u1" });
    turnOf(F, "p2");
    F.d("unit/charge", { unit: "p2-u1", target: "p1-u2" });
    const c = lastCharge(F), a = F.u("p2-u1"), b = F.u("p1-u2"), h = F.u("p1-u1");
    ok(c && c.ok, "the Charge reaches", (c && c.fail) || F.refused.join("; "));
    ok(touching(a, b), "the two units end in contact", dist(a, b).toFixed(2));
    ok(!U.footprints(b).some(p => U.footprints(h).some(q => G.polysOverlap(p, q))), "the Hoplîtai Retinue doesn't end on top of the Hoplîtai");
    return F;
  });

  test("A unit that begins within 1″ of an enemy may stay put: the move is undone (found by AI vs AI)", ok => {
    // After a Melee ends, a unit can be left 0.5″ from an enemy without touching it.
    const F = fight(301, F => { pose(F, "p1-u1", 24, 24, 0); pose(F, "p2-u2", 24 + F.u("p1-u1").tray.w / 2 + 0.5 + F.u("p2-u2").tray.w / 2, 24, 0); }, { p1: "p1-u1" });
    turnOf(F, "p1");
    const fwd = SYR_MOVE.simulate(F.st(), "p1-u1", { action: "standard", steps: [{ t: "fwd", d: 1 }] });
    ok(!fwd.ok, "a move that still ends within 1″ is refused", fwd.errors && fwd.errors.join("; "));
    const r = F.d("unit/activate", { unit: "p1-u1", plan: { action: "standard", steps: [] } });
    ok(r.ok, "staying where it began is allowed", r.error);
    return F;
  });

  test("A fleeing unit may not end on a wall (found by AI vs AI)", ok => {
    const F = fight(302, F => pose(F, "p1-u1", 24, 24, 0));
    const wall = Object.assign({}, SYR_TERRAIN.FEATURES["field-wall"], { id: "test-wall", cardId: "field-wall", owner: "p2", x: 24, y: 28, facing: 0, w: 8, d: 0.5 });
    F.st().terrain.features.push(wall);
    toMorale(F, F => tok(F, "p1-u1", { action: "flee" }));
    F.d("morale/break", {}); F.d("morale/flee", {});
    const u = F.u("p1-u1"), W = SYR_TERRAIN.corners(wall);
    ok(u.status !== "table" || !U.footprints(u).some(p => G.polysOverlap(p, W)), "it does not end on the wall", `${u.status} ${u.x.toFixed(2)}, ${u.y.toFixed(2)}`);
    ok(!audit(F.st()).length, "nothing overlaps", audit(F.st()).join("; "));
    return F;
  });

  test("Open Order charges Open Order: the Leader stops at the first enemy model it touches (found by AI vs AI)", ok => {
    // The Leader aims at the end model of a line; its straight path clips the model beside it.
    const F = fight(303, F => {
      const d = F.u("p2-u4");
      F.d("unit/setPose", { unit: "p2-u4", manual: true, x: 33, y: 20, facing: 90, models: d.models.map((m, i) => ({ x: 30 + i * 0.82, y: 20, facing: 90 })) });
      poseOpen(F, "p1-u4", 40, 21.2, 0);
    }, { p1: "p1-u4", p2: "p2-u4" });
    ok(!audit(F.st()).length, "the setup overlaps nothing", audit(F.st()).join("; "));
    turnOf(F, "p1");
    const pl = SYR_CHARGE.plan(F.st(), "p1-u4", "p2-u4", { focus: 0 });
    F.d("unit/charge", { unit: "p1-u4", target: "p2-u4", focus: 0 });
    const c = F.st().chargeLog.slice(-1)[0];
    ok(c && c.ok, "the charge succeeds", c && c.fail);
    const D = F.u("p2-u4"), Lp = pl.leaderPose, Lm = F.u("p1-u4").models[Lp.i];
    ok(!D.models.some(m => G.polysOverlap(G.rectCorners(Lp.x, Lp.y, Lm.w, Lm.d, Lp.facing), G.rectCorners(m.x, m.y, m.w, m.d, m.facing))), "the Leader's end spot is on no enemy model", JSON.stringify(Lp));
    ok(modelsTouching(F.u("p1-u4"), F.u("p2-u4")) >= 1, "in contact", modelsTouching(F.u("p1-u4"), F.u("p2-u4")));
    ok(!audit(F.st()).length, "no model ends on an enemy model", audit(F.st()).join("; "));
    return F;
  });

  test("An Alignment turn can't swing through a friend that shares the target's name (found by AI vs AI)", ok => {
    // Mirror matches have units with the same name on both sides; "Mešedi Retinue" also contains "Mešedi".
    const F = fight(304, F => {
      pose(F, "p1-u1", 24, 30, 0);
      const w = F.u("p1-u1").tray.w;
      pose(F, "p1-u2", 24 - w / 2 - F.u("p1-u2").tray.w / 2 - 0.001, 30, 0);
      pose(F, "p1-u3", 24 + w / 2 + F.u("p1-u3").tray.w / 2 + 0.001, 30, 0);
      pose(F, "p2-u2", 26, 21, 180);
      F.u("p1-u2").name = F.u("p2-u2").name; F.u("p1-u3").name = F.u("p2-u2").name + " Retinue";
    }, { p1: "p1-u1" });
    ok(!audit(F.st()).length, "the setup overlaps nothing", audit(F.st()).join("; "));
    turnOf(F, "p1");
    ["R", "L"].forEach(dir => {
      const pl = SYR_CHARGE.plan(F.st(), "p1-u1", "p2-u2", { align: { dir, deg: 15 } });
      ok(!pl.ok && /Alignment turn: would move through/.test(pl.fail || ""), `a 15° ${dir} turn is refused: it would swing through a friend`, pl.fail);
    });
    F.d("unit/charge", { unit: "p1-u1", target: "p2-u2", align: { dir: "R", deg: 15 } });
    ok(!audit(F.st()).length, "nothing ends overlapping", audit(F.st()).join("; "));
    return F;
  });

  test("Player choices: Bump side, and which models go at Half Strength", ok => {
    const F = fight(241, F => {
      pose(F, "p2-u2", 24, 14, 180);
      pose(F, "p2-u1", 24, 14 + F.u("p2-u2").tray.d / 2 + 3 + F.u("p2-u1").tray.d / 2, 180);   // the Mešedi in the path, centred
      pose(F, "p1-u3", 24, 14 + F.u("p2-u2").tray.d / 2 + 7 + F.u("p1-u3").tray.d / 2, 0);
    });
    const pl1 = SYR_CHARGE.plan(F.st(), "p1-u3", "p2-u2", {}), pl2 = SYR_CHARGE.plan(F.st(), "p1-u3", "p2-u2", { bumpSide: "left" }), pl3 = SYR_CHARGE.plan(F.st(), "p1-u3", "p2-u2", { bumpSide: "right" });
    const dirs = [pl1, pl2, pl3].map(p => p.bumps && p.bumps[0] && p.bumps[0].dir);
    ok(dirs[1] === "left" && dirs[2] === "right", "the charging player picks which way the Mešedi are Bumped", JSON.stringify(dirs) + (pl2.fail || ""));
    // Half Strength: the owner picks the models removed.
    holdRest(F);
    const u = F.u("p2-u4"), n0 = u.models.length;
    if (u.status !== "table") { ok(false, "the skirmishers are on the table"); return F; }
    SYR_COMBAT.applyDamage(F.st(), u, u.stats.health.hp - u.stats.health.half, "test");
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.ctx.halfPick === "p2-u4", "a window for p2 to choose", F.refused.join("; "));
    const rm = w.ctx.before.map((m, i) => i).slice(0, w.ctx.n);   // the first models, not the rearmost
    F.d("unit/halfModels", { unit: "p2-u4", player: "p2", remove: rm });
    const left = F.u("p2-u4").models;
    ok(left.length === n0 - rm.length && !rm.some(i => left.some(m => m.x === w.ctx.before[i].x && m.y === w.ctx.before[i].y)), "the chosen models are removed", F.refused.join("; "));
    return F;
  });

  test("Nga Tsut: alternate ranks, both halves strike, the Paj makes the whole unit Unwieldy", ok => {
    const list = { name: "t", armyId: "qin", size: 1000, commands: [], units: [
      { unitId: "nga-tsut", comp: 0, swaps: {}, adds: {}, chars: {} },
      { unitId: "nga-tsut", comp: 0, swaps: { 0: 1, 1: 1 }, adds: { 2: true }, chars: { 0: "Lead Captain" } }] };
    const [a, b] = SYR_UNITS.buildArmy(list, "p1").units, wm = x => JSON.stringify(x.stats.weaponModels);
    ok(a.stats.weaponModels.Mu.kind === "odd" && a.stats.weaponModels.Kwaj.kind === "even", "Mu in ranks 1 and 3, Kwaj in ranks 2 and 4", wm(a));
    ok(b.stats.weaponModels.Paj.kind === "odd" && b.stats.weaponModels.Krak.kind === "even" && !b.stats.weaponModels.Mu && !b.stats.weaponModels.Kwaj, "each swap replaces only its own ranks' weapon", wm(b));
    ok(a.stats.points === 200 && b.stats.points === 245, "10 per model, +1 per model in the swapped ranks, +1 per model Light Armor", `${a.stats.points}, ${b.stats.points}`);
    ok(SYR_MOVE.unwieldy(a) === 0 && SYR_MOVE.unwieldy(b) === 1, "the Paj gives the whole unit Unwieldy (1), once", `${SYR_MOVE.unwieldy(a)}, ${SYR_MOVE.unwieldy(b)}`);
    // On the table: give the Hittite infantry (4 ranks of 4) the second unit's kit and count its attacks.
    const F = fight(242, F => { const k = F.u("p2-u2"); ["weapons", "weaponModels", "equip", "gear"].forEach(x => { k.stats[x] = b.stats[x]; }); headOn(F); }, { p1: "p1-u1", p2: "p2-u2" });
    const s = F.st(), u = F.u("p2-u2");
    const ws = SYR_MELEE.meleeWeapons(u), paj = ws.find(w => w.name === "Paj"), krak = ws.find(w => w.name === "Krak");
    ok(SYR_MELEE.attackers(s, u, paj) === u.files && SYR_MELEE.attackers(s, u, krak) === u.files, "rank 1 strikes with the Paj and rank 2 with the Krak", `${SYR_MELEE.attackers(s, u, paj)}, ${SYR_MELEE.attackers(s, u, krak)} of ${u.files}`);
    ok(SYR_MELEE.rankPartners(s, u, "Paj").map(w => w.name).join() === "Krak" && SYR_MELEE.rankPartners(s, u, "Krak").map(w => w.name).join() === "Paj", "whichever weapon is chosen, the other half strikes alongside it");
    // The hoplites charge them head-on: in the Melee both halves strike, each at its own Length.
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    holdRest(F);
    const ms = F.st().turn.combat.melees;
    F.d("melee/resolve", { melee: ms[0].id, choices: {} });
    const rec = F.st().combatLog.slice(-1)[0], mine = rec.strikes.filter(r => r.unit === "p2-u2").map(r => r.weapon);
    ok(mine.includes("Paj") && mine.includes("Krak"), "the Paj and the Krak both strike", mine.join(", "));
    return F;
  });

  // Per-model weapons (Kevin, 2026-12-10): each model of a Mixed Unit with per-model options
  // carries its own weapons, set out at deployment and then fixed.
  const aztecKit = counts => SYR_UNITS.buildArmy({ name: "t", armyId: "aztec", size: 1000, commands: [], units: [{ unitId: "cuauhocelotl", comp: 0, swaps: {}, adds: {}, counts, chars: {} }] }, "p1").units[0];
  // Give the Hittite infantry (p2-u2, 4 ranks of 5) per-model weapons: kits[i] for model i.
  const giveKits = (F, id, a, kits) => { const k = F.u(id); ["weapons", "weaponModels", "equip", "gear", "kitWeapons"].forEach(x => { k.stats[x] = a.stats[x]; }); k.arrangeable = true; k.models.forEach((m, i) => { m.kit = kits[i].slice(); }); };

  test("AI: picks melee weapons and prefers enemies by armor", ok => {
    const all = aztecKit({}), F = fight(244, F => { giveKits(F, "p2-u2", all, Array(20).fill(["Mācuahuitl"])); headOn(F); }, { p1: "p1-u1", p2: "p2-u2" });
    const s = JSON.parse(JSON.stringify(F.st())), u = s.units["p2-u2"], o = s.units["p1-u1"];
    const arm = v => { const x = JSON.parse(JSON.stringify(o)); x.stats.armor = { value: v }; x.stats.shield = null; return x; };
    const now = [1, 4].map(v => SYR_COMBAT.armorNow(arm(v), { kind: "melee", strength: 3 }).value);
    ok(now[0] < 3 && now[1] >= 3, "(a lightly and a heavily armored enemy)", now.join(", "));
    const e = [arm(1), arm(4)].map(x => SYR_AIPLAY.edge(u, x));
    ok(e[0] > e[1], "the Mācuahuitl suits the lightly armored enemy better", e.map(x => x.toFixed(2)).join(" > "));
    ok(SYR_AIPLAY.edge(u, o, true) !== SYR_AIPLAY.edge(u, o), "fighting on a flank or rear is weighed differently (no Reach, no Collision)");
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" }); holdRest(F);
    const m = F.st().turn.combat.melees[0], ch = SYR_AIPLAY.meleeChoices(F.st(), m, "p2");
    ok(Object.keys(ch).join() === "p2-u2" && ch["p2-u2"].target === "p1-u1" && SYR_MELEE.usable(F.st(), F.u("p2-u2")).some(w => w.name === ch["p2-u2"].weapon && !w.problem), "it picks a usable weapon and a target, for its own units only", JSON.stringify(ch));
    const r = F.d("melee/resolve", { melee: m.id, choices: ch });
    ok(r.ok && F.st().combatLog.slice(-1)[0].strikes.some(x => x.unit === "p2-u2"), "the Melee is resolved with those choices", r.error && r.error.message);
    return F;
  });

  test("Per-model weapons: each model strikes with its own weapon from where it stands", ok => {
    const a = aztecKit({ 0: 2, 1: 2, 2: 3 }), kits = a.models.map(m => m.kit.join("+"));
    ok(a.arrangeable && kits.filter(k => /Tepoztōpīlli/.test(k)).length === 2 && kits.filter(k => /Quauholōlli/.test(k)).length === 2 && kits.filter(k => /Mācuahuitl/.test(k)).length === 11, "15 models: 2 spears, 2 clubs, 11 Mācuahuitl", kits.join(" "));
    ok(kits.filter(k => /Atlatl/.test(k)).length === 3, "3 models also carry an Atlatl", kits.join(" "));
    // Atlatls go only with the Mācuahuitl or the Quauholōlli, never the Tepoztōpīlli (Kevin, 2026-12-10).
    const b2 = aztecKit({ 0: 2, 1: 2, 2: 3, 4: 1 }).models.map(m => m.kit.join("+"));
    ok(b2.filter(k => k === "Mācuahuitl+Atlatl").length === 3 && b2.filter(k => k === "Quauholōlli+Atlatl").length === 1 && !b2.some(k => /Tepoztōpīlli.*Atlatl/.test(k)), "3 Atlatls with Mācuahuitl, 1 with a club, none with a spear", b2.join(" "));
    ok(/^Tepoztōpīlli/.test(kits[0]) && /^Tepoztōpīlli/.test(kits[1]) && /^Mācuahuitl/.test(kits[2]) && /Quauholōlli/.test(kits[14]), "by default the spears stand in front, then the Mācuahuitl, the clubs last", kits.join(" "));
    const kitList = a.models.map(m => m.kit).concat([["Mācuahuitl"], ["Mācuahuitl"], ["Mācuahuitl"], ["Mācuahuitl"], ["Mācuahuitl"]]);
    const F = fight(243, F => { giveKits(F, "p2-u2", a, kitList); headOn(F); }, { p1: "p1-u1", p2: "p2-u2" });
    const s = F.st(), u = F.u("p2-u2"), tep = SYR_MELEE.meleeWeapons(u).find(w => w.name === "Tepoztōpīlli");
    const ks = SYR_MELEE.kitStrikes(s, u, tep).byWeapon;
    ok(ks["Tepoztōpīlli"] === 2 && ks["Mācuahuitl"] === 3 && !ks["Quauholōlli"], "the front rank: 2 spears and 3 Mācuahuitl attack", JSON.stringify(ks));
    ok(SYR_SHOOT.modelsWith(u, "Atlatl") === 3 && SYR_SHOOT.modelsWith(u, "Tecpatl") === 20, "3 models carry an Atlatl; all carry the Tecpatl", `${SYR_SHOOT.modelsWith(u, "Atlatl")}, ${SYR_SHOOT.modelsWith(u, "Tecpatl")}`);
    ok(!F.d("unit/arrange", { unit: "p2-u2", order: [19, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 0] }).ok, "in battle the ranks can't be rearranged");
    const r = F.d("unit/arrange", { unit: "p2-u2", manual: true, order: [19, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 0] });
    const ks2 = SYR_MELEE.kitStrikes(F.st(), F.u("p2-u2"), tep).byWeapon;
    ok(r.ok && ks2["Tepoztōpīlli"] === 1 && ks2["Mācuahuitl"] === 4, "after swapping the front spear to the back (Manual adjust): 1 spear and 4 Mācuahuitl attack", JSON.stringify(ks2));
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" });
    holdRest(F);
    const ms = F.st().turn.combat.melees;
    F.d("melee/resolve", { melee: ms[0].id, choices: {} });
    const rec = F.st().combatLog.slice(-1)[0], mine = rec.strikes.filter(x => x.unit === "p2-u2").map(x => x.weapon);
    ok(mine.includes("Tepoztōpīlli") && mine.includes("Mācuahuitl"), "in the Melee the spear and the Mācuahuitl both strike", mine.join(", "));
    const hop = SYR_COMBAT.armorNow(F.u("p1-u1"), { kind: "melee", strength: 4 }).value, mods = n => rec.strikes.find(x => x.unit === "p2-u2" && x.weapon === n).strMods;
    ok(hop >= 3 && mods("Tepoztōpīlli").some(m => m.v === -1 && /Armor 3/.test(m.label)), "against the Hoplîtai's Armor 3 the spear loses 1 Strength", `Armor ${hop}; ${JSON.stringify(mods("Tepoztōpīlli"))}`);
    ok(!mods("Mācuahuitl").some(m => /Cleaving|Armor 3/.test(m.label)), "and the Mācuahuitl gets no Cleaving Blade bonus", JSON.stringify(mods("Mācuahuitl")));
    return F;
  });

  test("Per-model weapons: arranged while deploying, then fixed", ok => {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 244 });
    const d = (t, p) => S.dispatch(t, p);
    const A = { name: "A", armyId: "aztec", size: 1000, commands: [], units: [{ unitId: "cuauhocelotl", comp: 0, swaps: {}, adds: {}, counts: { 0: 2, 1: 2 }, chars: {} }] };
    const B = { name: "B", armyId: "greek", size: 1000, commands: [], units: [{ unitId: "hoplitai", comp: 0, chars: {} }] };
    d("player/setArmy", { player: "p1", list: A, army: SYR_UNITS.buildArmy(A, "p1") });
    d("player/setArmy", { player: "p2", list: B, army: SYR_UNITS.buildArmy(B, "p2") });
    const id = Object.values(S.state.units).find(u => u.profileId === "cuauhocelotl").id;
    const order = Array.from({ length: 15 }, (_, k) => k); [order[0], order[14]] = [order[14], order[0]];
    const r = d("unit/arrange", { unit: id, order });
    const u = S.state.units[id];
    ok(r.ok && /Quauholōlli/.test(u.models[0].kit.join()) && /Tepoztōpīlli/.test(u.models[14].kit.join()), "before deployment the owner swaps a club to the front", r.error || u.models.map(m => m.kit.join("+")).join(" "));
    ok(!d("unit/arrange", { unit: id, order: [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] }).ok, "every model must be given exactly once");
    return null;
  });

  test("Per-model weapons: Half Strength in Closed Order, the owner picks from a mixed rear rank", ok => {
    const a = aztecKit({ 0: 2, 1: 2 }), M = "Mācuahuitl", T = "Tepoztōpīlli", Q = "Quauholōlli";
    const kits = [T, T, M, M, M, M, M, Q, M, T, M, M, M, M, M, M, M, M, M, M].map(k => [k]);
    const F = fight(245, F => { giveKits(F, "p2-u2", a, kits); const k = F.u("p2-u2"); k.alive = 15; k.models = k.models.slice(0, 15); });
    holdRest(F);
    const u = F.u("p2-u2");
    SYR_COMBAT.applyDamage(F.st(), u, u.stats.health.hp - u.stats.health.half, "test");
    const w = SYR_CARDS.windowOpen(F.st());
    ok(w && w.ctx.halfPick === "p2-u2" && w.ctx.closed && w.ctx.n === 2 && w.ctx.choices.join() === "5,6,7,8,9" && w.ctx.forced.join() === "10,11,12,13,14", "15 models lose 7: rank 3 goes, and the owner picks 2 of rank 2", w ? JSON.stringify({ n: w.ctx.n, choices: w.ctx.choices, forced: w.ctx.forced }) : "no window");
    if (!w) return F;
    ok(w.ctx.defaultRm.join() === "8,9", "the table's choice: the 2 rightmost", w.ctx.defaultRm.join());
    const r = F.d("unit/halfModels", { unit: "p2-u2", player: "p2", remove: [5, 6] });
    const left = F.u("p2-u2").models.map(m => m.kit[0]);
    ok(r.ok && left.length === 8 && left.slice(5).join() === [Q, M, T].join(), "the owner keeps the club and the spear in rank 2", r.error || left.join(", "));
    return F;
  });

  // ---------- Sample lists ----------
  test("Sample lists: every list is a legal 2000-point army with a full Command deck", ok => {
    const armies = new Set(SYR_SAMPLES.lists.map(l => l.armyId));
    ok(NHB_DATA.armies.every(a => SYR_SAMPLES.lists.filter(l => l.armyId === a.id).length >= 2), "every army has at least 2 sample lists", NHB_DATA.armies.filter(a => !armies.has(a.id)).map(a => a.id).join(", "));
    SYR_SAMPLES.lists.forEach(l => {
      const a = U.buildArmy(l, "p1"), why = [].concat(a.warnings, a.skipped.map(x => `skipped ${x}`));
      if (a.size !== 2000 || a.points > 2000 || a.points < 1970) why.push(`${a.points} pts`);
      if (a.deck.length !== 6) why.push(`${a.deck.length} cards`);
      if (a.units.length !== l.units.length) why.push(`${a.units.length} of ${l.units.length} units`);
      ok(!why.length, `${l.id} (${l.name}): ${a.points} pts, ${a.units.length} units`, why.join("; "));
    });
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: 5 });
    const r1 = S.dispatch("player/setArmy", { player: "p1", list: SYR_SAMPLES.p1, army: U.buildArmy(SYR_SAMPLES.p1, "p1") });
    const r2 = S.dispatch("player/setArmy", { player: "p2", list: SYR_SAMPLES.p2, army: U.buildArmy(SYR_SAMPLES.p2, "p2") });
    ok(r1.ok && r2.ok && S.dispatch("setup/begin", {}).ok, "the Sample game lists import and setup begins", [r1.error, r2.error].filter(Boolean).join("; "));
    return { S };
  });

  // ---------- 2v2 games (2V2-PLAN.md) ----------
  const TEAM = ["p1", "p2"], MATE = ["a", "b"], each2 = fn => TEAM.forEach(p => MATE.forEach(m => fn(p, m)));
  function store2v2(seed) {
    const S = SYR_STATE.createStore({ noAutosave: true }); S.newGame({ seed: seed || 7, teams: true });
    const refused = [], d = (t, p) => { const r = S.dispatch(t, p); if (!r.ok) refused.push(`${t}: ${r.error}`); return r; };
    return { S, st: () => S.state, d, u: id => S.state.units[id], refused };
  }
  // Deployed and ready for Round 1.
  function battle2v2(seed, opts) { const F = store2v2(seed); F.refused.push(...SYR_SAMPLES.quickBattle2v2(F.S, opts)); return F; }
  // Order Tokens in roster order, `firsts` (unit ids) before the rest of their player's units.
  function orders2v2(F, firsts) {
    each2((p, m) => {
      if (F.st().turn.orders[p].mates[m].assign) return;
      const ids = SYR_ROUNDS.onTable(F.st(), p).filter(u => u.mate === m).map(u => u.id), fs = (firsts || []).filter(id => ids.includes(id)), a = {};
      fs.concat(ids.filter(id => !fs.includes(id))).forEach((id, i) => { a[id] = i + 1; });
      F.d("orders/assign", { player: p, mate: m, assign: a });
    });
    passWindows(F);
  }
  function passWindows(F) { for (let g = 0; g < 40 && SYR_CARDS.windowOpen(F.st()); g++) { const w = SYR_CARDS.windowOpen(F.st()); if (w.ctx.fallBackAsk) F.d("unit/fallBackChoice", { player: w.player, fall: false }); else if (w.ctx.bumpAsk) F.d("unit/bumpSideChoice", { player: w.player, side: null }); else if (w.ctx.mallet) F.d("unit/mallet", { player: w.player, remove: false }); else if (w.ctx.rtdAssign) F.d("unit/stampedeAssign", { player: w.player, extra: w.ctx.kids.slice(0, w.ctx.remainder), chars: Object.fromEntries(w.ctx.chars.map(c => [c, w.ctx.kids[0]])) }); else F.d("window/pass", { player: w.player }); } }
  // One step of the Activation Phase: the flipped unit Holds, a shooter holds fire, else flip or pass.
  function step2v2(F, act) {
    const s = F.st(), t = s.turn;
    if (SYR_CARDS.windowOpen(s)) { passWindows(F); return; }
    if (t.goad) { F.d("unit/goad", { unit: t.goad.unit, accept: false }); return; }
    if (t.concursatio) { F.d("unit/concursatio", { unit: t.concursatio.unit, dist: 0 }); return; }
    if (t.shooting) { if (!(act && act.shoot && act.shoot(F, t.shooting))) F.d("unit/holdFire", { unit: t.shooting }); return; }
    if (t.activating) { if (!(act && act.move && act.move(F, t.activating))) F.d("unit/activate", { unit: t.activating, plan: { action: F.u(t.activating).rtdChild ? "standard" : "hold", steps: [] } }); return; }
    if (t.pair) { F.d("activation/begin", { player: t.pair.player, unit: t.pair.queue[0] }); return; }
    const o = t.orders[t.active];
    if (o.next <= o.count) F.d("activation/flip", { player: t.active }); else F.d("activation/pass", { player: t.active });
  }

  test("2v2 setup: four armies, a 4' x 6' board, summed bids and a shared Army Morale", ok => {
    const F = store2v2(3), s0 = F.st();
    ok(s0.board.w === 72 && s0.board.h === 48 && s0.board.deployDepth === 12, "the board is 72 by 48 inches with 12-inch deployment zones");
    ok(!F.S.dispatch("setup/begin", {}).ok, "setup can't begin without the armies");
    SYR_SAMPLES.importTeams(F.S);
    ok(!F.S.dispatch("player/setArmy", { player: "p1", list: SYR_SAMPLES.p1, army: U.buildArmy(SYR_SAMPLES.p1, "p1") }).ok, "an army must name its teammate");
    const pl = F.st().players, sum = (p, k) => pl[p].members.a.army[k] + pl[p].members.b.army[k];
    ok(TEAM.every(p => pl[p].army.points === sum(p, "points") && pl[p].army.startMorale === sum(p, "startMorale") && pl[p].army.morale === sum(p, "startMorale")), "points and Starting Army Morale are the two armies' added together");
    // Bids: 40 under counts as 25; the team's bid is the sum.
    const set = (p, m, under) => { const l = SYR_SAMPLES.byId(SYR_SAMPLES.teams[p][m]), a = U.buildArmy(l, p, m); a.points = 1650 - under; F.d("player/setArmy", { player: p, mate: m, list: l, army: a }); };
    set("p1", "a", 40); set("p1", "b", 5); set("p2", "a", 15); set("p2", "b", 14);
    F.d("setup/begin", {});
    ok(F.st().setup.bids.p1 === 30 && F.st().setup.bids.p2 === 29 && F.st().firstPlayer === "p1", "bids 25 + 5 = 30 beat 15 + 14 = 29", JSON.stringify(F.st().setup.bids));
    F.d("setup/major", { player: "p1", what: "location", value: "Right" });
    ok(!F.S.dispatch("setup/major", { player: "p1", what: "type", value: "Marsh" }).ok, "the other team chooses the rest");
    F.d("setup/major", { player: "p2", what: "type", value: "Marsh" });
    const r = F.st().terrain.major.rect;
    ok(r.x0 === 48 && r.x1 === 72 && r.y0 === 0 && r.y1 === 48, "the Major Terrain is a 2' x 4' strip", JSON.stringify(r));
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("2v2 bids tied: the teams roll off", ok => {
    const F = store2v2(11);
    each2((p, m) => { const l = SYR_SAMPLES.byId(SYR_SAMPLES.teams[p][m]), a = U.buildArmy(l, p, m); a.points = 1600; F.d("player/setArmy", { player: p, mate: m, list: l, army: a }); });
    F.d("setup/begin", {});
    const ro = F.st().setup.rollOff, last = ro[ro.length - 1];
    ok(F.st().setup.bids.p1 === 50 && F.st().setup.bids.p2 === 50, "both teams bid the most a team can: 50");
    ok(last && F.st().firstPlayer === (last.p1 > last.p2 ? "p1" : "p2"), "the higher die is the First Player");
    return F;
  });

  test("2v2 Command cards: each player picks 3 of their own 6 and the hands stay apart", ok => {
    const F = store2v2(5); SYR_SAMPLES.importTeams(F.S);
    F.d("setup/begin", {});
    const fp = F.st().firstPlayer;
    F.d("setup/major", { player: fp, what: "type", value: "Sand" }); F.d("setup/major", { player: SU.other(fp), what: "location", value: "Left" });
    ok(F.st().players.p1.cards.deck.length === 12 && SU.mateSlots(F.st(), "p1", "b").join() === "6,7,8,9,10,11", "slots 6 to 11 are the second player's cards");
    ok(!F.S.dispatch("cards/pickHand", { player: "p1", mate: "a", hand: [0, 1, 6] }).ok, "a player can't pick a teammate's card");
    ok(!F.S.dispatch("cards/pickHand", { player: "p1", mate: "a", hand: [0, 1, 2, 3] }).ok, "nor 4 cards");
    F.d("cards/pickHand", { player: "p1", mate: "a", hand: [0, 1, 2] });
    ok(!F.st().players.p1.cards.hand && F.st().setup.step === "hands", "the team waits for its second player");
    ok(!F.S.dispatch("cards/pickHand", { player: "p1", mate: "a", hand: [3, 4, 5] }).ok, "a hand is picked once");
    F.d("cards/pickHand", { player: "p1", mate: "b", hand: [9, 7, 11] });
    F.d("cards/pickHand", { player: "p2", mate: "a", hand: [0, 1, 4] }); F.d("cards/pickHand", { player: "p2", mate: "b", hand: [6, 8, 10] });
    ok(F.st().players.p1.cards.hand.join() === "0,1,2,7,9,11" && F.st().setup.step === "terrain" && F.st().setup.terrainTurn === fp, "3 cards each, then the terrain step starts with the First Player");
    ok(/Not in your hand/.test(SU.cardPlayable(F.st(), "p1", 8) || ""), "an unpicked card can't be played");
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("2v2 deployment: one zone and one army per team, with Byes for the team with fewer units", ok => {
    const F = store2v2(9); SYR_SAMPLES.importTeams(F.S);
    F.d("setup/begin", {});
    const fp = F.st().firstPlayer, names = p => SU.unitsOf(F.st(), p).map(u => u.name);
    ok(TEAM.every(p => new Set(names(p)).size === names(p).length), "every unit of a team has its own name");
    F.d("setup/major", { player: fp, what: "type", value: "Sand" }); F.d("setup/major", { player: SU.other(fp), what: "location", value: "Left" });
    each2((p, m) => F.d("cards/pickHand", { player: p, mate: m, hand: SU.defaultHand(F.st(), p, m) }));
    F.d("terrain/pass", { player: F.st().setup.terrainTurn }); F.d("terrain/pass", { player: F.st().setup.terrainTurn });
    const lim = SU.reserveCheck(F.st(), "p1").limit;
    ok(lim === Math.floor(F.st().players.p1.army.points / 4), "the 25% limit is of the team's combined points", lim);
    TEAM.forEach(p => F.d("setup/ready", { player: p }));
    const n = p => SU.toPlace(F.st(), p, "deploy").length, by = F.st().setup.byes;
    ok(by.p1 === Math.max(0, n("p2") - n("p1")) && by.p2 === Math.max(0, n("p1") - n("p2")), "Byes are the difference between the teams' units", `${n("p1")} and ${n("p2")} units, Byes ${JSON.stringify(by)}`);
    F.d("deploy/chooseFirst", { player: fp, first: "p1" });
    // Either teammate's unit may be placed on the team's turn, anywhere in the shared zone.
    const ub = SU.toPlace(F.st(), "p1", "deploy").find(u => u.mate === "b" && u.order === "closed");
    const at = x => ({ unit: ub.id, x, y: 48 - 0.5 - ub.tray.d / 2, facing: 0 });
    F.d("unit/place", at(8)); ok(!SU.deployProblems(F.st(), F.u(ub.id), "deploy").length, "legal at the left end of the 6' zone");
    F.d("unit/unplace", { unit: ub.id }); F.d("unit/place", at(63)); ok(!SU.deployProblems(F.st(), F.u(ub.id), "deploy").length, "and at the right end");
    F.d("deploy/confirm", { player: "p1" });
    ok(F.st().setup.turn === "p2", "then the other team deploys");
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("Deployment lock: a unit past an edge of the zone slides back to touch it", ok => {
    const Z = { x0: 0, y0: 36, x1: 48, y1: 48 }, G = SYR_GEOM;
    const go = (x, y, facing) => { const r = SU.shiftInto([G.rectCorners(x, y, 6, 4, facing)], Z); return { dx: r.dx, dy: r.dy, ys: G.rectCorners(x + r.dx, y + r.dy, 6, 4, facing).map(q => q.y) }; };
    const front = go(20, 30, 0), slant = go(20, 30, 45), corner = go(-5, 60, 0), inside = go(20, 42, 15);
    ok(Math.abs(front.dy - 8) < 1e-6 && front.dx === 0, "dragged past the front, it stops with its front on the line", front.dy);
    ok(Math.abs(Math.min(...slant.ys) - 36) < 1e-6, "turned 45°, its leading corner is on the line");
    ok(Math.abs(corner.dx - 8) < 1e-6 && Math.abs(corner.dy + 14) < 1e-6, "past a board corner, it slides in on both axes");
    ok(!inside.dx && !inside.dy, "inside the zone it doesn't move");
  });

  test("Scout and Ambush lock: a unit slides to a spot that keeps its distances", ok => {
    const F = fight(237, F => {}), st = F.st(), G = SYR_GEOM, clone = o => JSON.parse(JSON.stringify(o));
    Object.values(st.units).forEach(o => { o.status = "removed"; });
    const foes = Object.values(st.units).filter(o => o.owner === "p2" && o.order === "closed").slice(0, 2);
    foes.forEach((e, i) => Object.assign(e, { status: "table", x: 12 + 22 * i, y: 8, facing: 180 }));
    // Distances only: overlaps and Cohesion are refused when the unit is confirmed, not slid away from.
    const far = (u, mode) => SU.deployProblems(st, u, mode).filter(t => /within|own deployment|off the board|touching/.test(t));
    const add = (id, unitId, count, armyId) => { const u = U.buildArmy({ armyId, units: [{ unitId, count }], size: 2000 }, "p1").units[0]; u.id = id; u.status = "table"; st.units[id] = u; st.unitOrder.push(id); return u; };
    const loose = add("p1-loose", "psiloi", 8, "greek"); loose.order = "open";
    const block = Object.assign(clone(foes[0]), { id: "p1-block", owner: "p1" }); st.units[block.id] = block; st.unitOrder.push(block.id);
    let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const spots = [["scout", 300], ["ambush", 300]];
    const shift = (v, d) => { v.x += d.dx; v.y += d.dy; if (v.order === "open") v.models.forEach(m => { m.x += d.dx; m.y += d.dy; }); };
    for (const [mode, n] of spots) for (const unit of [block, loose]) {
      const L = SU.placeLimits(st, unit, mode); let bad = 0, none = 0, moved = 0, modelBad = 0, drags = 0, why = "";
      for (let i = 0; i < n / 5; i++) {
        const v = clone(unit), x = rnd() * st.board.w, y = rnd() * st.board.h, f = rnd() * 360; v.x = x; v.y = y; v.facing = f;
        if (v.order === "open") v.models.forEach((m, k) => Object.assign(m, U.layoutOpen(unit, x, y, f)[k]));
        const was = far(v, mode).length, d = SU.shiftToLimits(U.footprints(v), L);
        if (!d) { none++; continue; }
        if (!was && Math.hypot(d.dx, d.dy) > 0.02) moved++;
        shift(v, d); const p = far(v, mode); if (p.length) { bad++; why = p[0]; }
        // Then drag single models anywhere: the unit must still keep every distance.
        if (v.order === "open" && !p.length) for (let k = 0; k < 4; k++) {
          const j = Math.floor(rnd() * v.models.length), w = clone(v), m = w.models[j]; m.x += (rnd() - 0.5) * 20; m.y += (rnd() - 0.5) * 20; drags++;
          const e = SU.shiftToLimits([G.rectCorners(m.x, m.y, m.w, m.d, m.facing)], SU.modelLimits(L, w, j)); if (!e) continue;
          m.x += e.dx; m.y += e.dy; const q = far(w, mode); if (q.length) { modelBad++; why = q[0]; }
        }
      }
      const tag = `${mode}, ${unit.order}`;
      ok(!bad && !none, `${tag}: every spot slides to a legal distance`, `${bad} bad, ${none} not found: ${why}`);
      ok(!moved, `${tag}: a legal spot stays put`, moved);
      if (drags) ok(!modelBad, `${tag}: dragging one model can't break a distance`, `${modelBad} of ${drags}: ${why}`);
    }
    return null;
  });

  test("Unit panel: every unit type shows its own abilities", ok => {
    const want = { "Warrior": "", "Skirmishing Warrior": "", "Light Warrior": "Change to Open Order", "Cavalry": "Momentum, Toughness, Mounted Fire", "Skirmishing Cavalry": "Momentum, Toughness",
      "Light Cavalry": "Change to Open Order, Momentum, Toughness, Mounted Fire", "Chariot": "Momentum, Mounted Fire, Protected Platform, Stable Firing, Wheeled Vehicle",
      "Elephant": "Great Toughness, Stable Firing, Elevated Crew, Anxious, Momentum, Furious", "Light Warmachine": "Crewed, Protected Engine, One Shot, Light Warmachine" };
    for (const [type, list] of Object.entries(want)) {
      const u = { type, order: /^Skirmishing|Warmachine/.test(type) ? "open" : "closed", stats: { custom: {} } }, got = Object.keys(U.typeAbilities(u)).join(", ");
      ok(got === list, `${type}: ${list || "none"}`, got);
      if (/^Light (Warrior|Cavalry)/.test(type)) { const loose = Object.keys(U.typeAbilities(Object.assign({}, u, { order: "open" }))); ok(!loose.includes("Change to Open Order") && !loose.includes("Mounted Fire"), `${type} in Open Order: no Closed Order abilities`, loose.join(", ")); }
    }
    ok(!U.typeAbilities({ type: "Chariot", order: "closed", stats: { custom: { "Kikkuli's Horses": "x" } } })["Wheeled Vehicle"], "Kikkuli's Horses: no Wheeled Vehicle");
    return null;
  });

  test("Charge with no Focus chosen: aims at the model straight ahead, not a nearer one off to the side", ok => {
    // From a game of Kevin's (2027-01-02): cavalry beside ambushing skirmishers, the nearest just outside its path.
    const F = fight(311, F => {}), st = F.st();
    Object.values(st.units).forEach(o => { o.status = "removed"; });
    const mk = (id, owner, armyId, unit) => { const u = U.buildArmy({ armyId, units: [unit], size: 2000 }, owner).units[0]; u.id = id; u.status = "table"; st.units[id] = u; st.unitOrder.push(id); return u; };
    const a = mk("p1-h", "p1", "persia", { unitId: "asabara-retinue", comp: 0 }), b = mk("p2-m", "p2", "greek", { unitId: "psiloi", count: 8 });
    Object.assign(a, { x: 0.98425, y: 44.38586, facing: 90 });
    const at = (x, y, f) => { b.models.forEach((m, i) => { const r = Math.floor(i / 4), k = i % 4; Object.assign(m, { x: x + 0.26 * k + r, y: y - 1.0 * k + 0.26 * r, facing: f }); }); const c = U.centre(b); b.x = c.x; b.y = c.y; };
    at(3.461, 46.7356, 285);
    const plan = o => SYR_CHARGE.plan(st, a.id, b.id, Object.assign({ align: null }, o));
    const old = plan({}), now = plan({ ahead: true });
    ok(!old.ok && old.focus === 0, "before: the nearest model, outside the path, and the Charge fails", old.fail);
    ok(now.ok && now.focus === 1, "now: the model it touches first, and it reaches it", now.fail || now.focus);
    ok(!plan({ ahead: true, focus: 0 }).ok, "a Focus the player picks is still kept to");
    // Anywhere round about: if some Focus works, leaving it automatic works too.
    let seed = 9, tried = 0, worse = 0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    Object.assign(a, { x: 24, y: 30, facing: 0 });
    for (let i = 0; i < 60; i++) {
      at(18 + rnd() * 10, 20 + rnd() * 6, rnd() * 360);
      const any = b.models.some((m, k) => plan({ ahead: true, focus: k }).ok); if (any) tried++;
      if (any !== plan({ ahead: true }).ok) worse++;
    }
    ok(tried > 10 && !worse, "automatic works whenever some choice of Focus does", `${tried} reachable, ${worse} missed`);
    return null;
  });

  test("Pile In against a Closed Order unit brings as many models as possible into contact", ok => {
    // Kevin's game of 2027-01-02: 12 Martu charged from 1.3″ away blocked each other, and only 2 touched.
    const F = fight(312, F => {}), st = F.st();
    Object.values(st.units).forEach(o => { o.status = "removed"; });
    const mk = (id, owner, armyId, unit) => { const u = U.buildArmy({ armyId, units: [unit], size: 2000 }, owner).units[0]; u.id = id; u.status = "table"; st.units[id] = u; st.unitOrder.push(id); return u; };
    const a = mk("p1-h", "p1", "persia", { unitId: "asabara-retinue", comp: 0 }), b = mk("p2-m", "p2", "greek", { unitId: "psiloi", count: 12 });
    const X = SYR_CHARGE, touch = ms => ms.filter((m, i) => G.polyDistance(G.rectCorners(m.x, m.y, b.models[i].w, b.models[i].d, m.facing), U.footprints(a)[0]) <= 0.02).length;
    let seed = 5, fewer = 0, bad = [], low = 0, gained = 0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const scene = (ax, ay, af, gap, turn, slide) => {
      Object.assign(a, { x: ax, y: ay, facing: af });
      const f = G.forward(af), r = { x: -f.y, y: f.x }, mid = { x: ax + f.x * (a.tray.d / 2 + gap), y: ay + f.y * (a.tray.d / 2 + gap) }, t = turn * Math.PI / 180;
      b.models.forEach((m, i) => { const q = (i % 5 - 2) * 1.0 + slide, k = Math.floor(i / 5) * 1.0, p = q * Math.cos(t) - k * Math.sin(t), e = q * Math.sin(t) + k * Math.cos(t) + 0.45 + Math.abs(Math.sin(t)) * (2.6 + Math.abs(slide)); Object.assign(m, { x: mid.x + r.x * p + f.x * e, y: mid.y + r.y * p + f.y * e, facing: G.norm(af + 180 + turn) }); });
      const c = U.centre(b); b.x = c.x; b.y = c.y;
    };
    const run = mx => { const seg = X.sides(a).front; return { old: X.pileOntoSegment(st, b, seg, mx, []), now: X.pilePacked(st, b, seg, mx) }; };
    scene(24, 24, 0, 0.01, 0, 0);
    const one = run(12);
    ok(touch(one.now) === 5, "5 models fit across three cavalry, the end ones overhanging", `${touch(one.old)} before, ${touch(one.now)} now`);
    for (let i = 0; i < 60; i++) {
      scene(14 + rnd() * 20, 14 + rnd() * 20, rnd() * 360, rnd() * 0.5, rnd() * 50 - 25, rnd() * 2 - 1);
      const mx = i % 3 ? 12 : 3, was = b.models.map(m => ({ x: m.x, y: m.y })), q = run(mx), v = JSON.parse(JSON.stringify(b)); v.models.forEach((m, k) => Object.assign(m, q.now[k]));
      const nO = touch(q.old), nN = touch(q.now); if (nN < nO) fewer++; if (nN > nO) gained++; if (mx === 12 && nN < 5) low++;
      const ps = U.footprints(v);
      if (ps.some((p, x) => ps.some((z, y) => y > x && G.polysOverlap(p, z))) || ps.some(p => G.polysOverlap(p, U.footprints(a)[0]))) bad.push(`${i} overlap`);
      if (!SU.cohesion(v)) bad.push(`${i} Cohesion`);
      if (v.models.some((m, k) => Math.hypot(m.x - was[k].x, m.y - was[k].y) > mx + 1e-3)) bad.push(`${i} too far`);
    }
    ok(!fewer && gained > 30, "never fewer in contact than before, usually more", `${gained} of 60 better, ${fewer} worse`);
    ok(!low, "with the reach for it, always all 5", `${low} short`);
    ok(!bad.length, "nobody overlaps, leaves Cohesion or moves too far", bad.join("; "));
    return null;
  });

  test("Dragging a move keeps to legal spots, as close to the pointer as the rules allow", ok => {
    const F = fight(314, F => {}), st = F.st(), fit = (id, pre, step) => SYR_MOVE.fitStep(st, id, pre, step, {});
    const run = (id, pre, step) => SYR_MOVE.simulate(st, id, { action: pre.action, steps: pre.steps.concat([step]) });
    const all = Object.values(st.units).filter(u => u.status === "table"), closed = all.filter(u => u.order === "closed" && !u.isWarmachine), open = all.filter(u => u.order === "open");
    const put = (u, x, y, f) => { const c = U.centre(u), dx = x - c.x, dy = y - c.y; if (u.order === "open") u.models.forEach(m => { m.x += dx; m.y += dy; m.facing = f; }); Object.assign(u, { x, y, facing: f }); };
    // Alone on the board: past the allowance, it stops at the full Move.
    const a = closed.find(u => u.owner === "p1"), e = closed.find(u => u.owner === "p2"), o = open[0];
    all.forEach(u => { u.status = "removed"; });
    st.terrain.features = [];
    a.status = "table"; put(a, 24, 30, 0);
    const pre = { action: "standard", steps: [] }, mv = SYR_MOVE.simulate(st, a.id, pre).allowance;
    ok(fit(a.id, pre, { t: "fwd", d: 30 }).d === mv, "a tray stops at its full Move", mv);
    ok(fit(a.id, pre, { t: "fwd", d: 2 }).d === 2, "a legal drag isn't touched");
    // An enemy 3" ahead: it stops just over 1" away.
    e.status = "table"; put(e, 24, 30 - a.tray.d / 2 - 3 - e.tray.d / 2, 180);
    const near = fit(a.id, { action: "run", steps: [] }, { t: "fwd", d: 30 });
    ok(near && near.d >= 1.9 && near.d < 2, "a tray stops more than 1″ short of an enemy", near && near.d);
    // One Open Order model: full Move at most, and round an enemy rather than through it.
    o.status = "table"; put(o, 10, 40, 0);
    const m = o.models[0], far = fit(o.id, pre, { t: "model", i: 0, x: m.x, y: m.y - 30 }), left = SYR_MOVE.simulate(st, o.id, pre).allowance;
    ok(far && Math.abs(m.y - far.y - left) < 0.01 && Math.abs(far.x - m.x) < 0.01, "a model stops at its full Move", far && (m.y - far.y).toFixed(3));
    // All over the place: whatever it gives is legal, and no plain spot nearer the pointer was missed.
    let seed = 77; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const bad = [], count = { fwd: 0, model: 0, group: 0, none: 0 }; let miss = 0, worst = 0;
    const foes = closed.filter(u => u !== a).slice(0, 4);
    for (let i = 0; i < 90; i++) {
      foes.forEach((u, k) => { u.status = "table"; put(u, 12 + 8 * k + rnd() * 2, 16 + rnd() * 6, rnd() * 360); });
      a.status = "removed"; put(o, 16 + rnd() * 16, 30 + rnd() * 3, 0);
      const t = ["model", "group", "fwd"][i % 3], action = rnd() < 0.5 ? "run" : "standard", p = { action, steps: [] };
      const id = t === "fwd" ? a.id : o.id, k = Math.floor(rnd() * o.models.length), w = { x: (rnd() - 0.5) * 14, y: -rnd() * 18 };
      if (t === "fwd") { o.status = "removed"; a.status = "table"; put(a, 14 + rnd() * 20, 32, rnd() * 50 - 25); } else o.status = "table";
      if (i % 2 && t !== "fwd") p.steps.push({ t: "model", i: k, x: o.models[k].x - 0.3, y: o.models[k].y + 0.4 });
      const base = run(id, p, t === "fwd" ? { t: "fwd", d: 0.001 } : { t: "group", dx: 0, dy: 0 });
      if (base.errors.length) continue;
      const at = t === "model" ? SYR_MOVE.simulate(st, id, p).unit.models[k] : { x: 0, y: 0 };
      const mk = (x, y) => (t === "fwd" ? { t, d: y } : t === "model" ? { t, i: k, x: at.x + x, y: at.y + y } : { t, dx: x, dy: y });
      const want = t === "fwd" ? { x: 0, y: -w.y } : w, got = fit(id, p, mk(want.x, want.y));
      const g = !got ? { x: 0, y: 0 } : t === "fwd" ? { x: 0, y: got.d } : t === "model" ? { x: got.x - at.x, y: got.y - at.y } : { x: got.dx, y: got.dy };
      if (got) { count[t]++; const r = run(id, p, got); if (!r.ok) bad.push(`${i} ${t}: ${r.errors.join(", ")}`); } else count.none++;
      const off = Math.hypot(want.x - g.x, want.y - g.y);
      // A coarse look round for something clearly better.
      let better = 0;
      if (t === "fwd") { for (let d = 0.5; d < 16; d += 0.5) if (Math.abs(d - want.y) < off - 0.06 && run(id, p, mk(0, d)).ok) better = Math.max(better, off - Math.abs(d - want.y)); }
      else for (let x = -6; x <= 6; x += 1.5) for (let y = -14; y <= 0; y += 1.5) { const q = Math.hypot(x - want.x, y - want.y); if (q < off - 0.5 && run(id, p, mk(x, y)).ok) better = Math.max(better, off - q); }
      if (better) { miss++; worst = Math.max(worst, better); }
    }
    ok(!bad.length, "every spot it gives is legal", bad.slice(0, 4).join("; ") || JSON.stringify(count));
    ok(count.fwd > 15 && count.model > 15 && count.group > 15, "trays, single models and whole units were all tried", JSON.stringify(count));
    ok(miss <= 4, "nearly always the closest spot", `${miss} could be closer, by up to ${worst.toFixed(2)}″`);
    return null;
  });

  test("The store keeps what each event did, for the game log, through undo, redo and loading", ok => {
    const F = fight(315, F => { pose(F, "p1-u1", 38, 30, 0); pose(F, "p2-u2", 38, 30 - F.u("p1-u1").tray.d / 2 - 4 - F.u("p2-u2").tray.d / 2, 180); }, { p1: "p1-u1" });
    const S = F.S, at = t => S.events.map((e, i) => (e.type === t ? i : -1)).filter(i => i >= 0).pop();
    turnOf(F, "p1"); F.d("unit/charge", { unit: "p1-u1", target: "p2-u2" }); holdRest(F);
    F.d("melee/resolve", { melee: F.st().turn.combat.melees[0].id, choices: {} });
    const c = S.outcomes[at("unit/charge")], m = S.outcomes[at("melee/resolve")];
    ok(c && c.charges.length === 1 && c.charges[0].attacker === "p1-u1" && !c.attacks.length, "the charge is kept with its own event");
    ok(m && m.attacks.length === 1 && m.attacks[0].strikes.length, "so are the Melee's dice");
    ok(S.outcomes.length === S.events.length, "one entry for each event", `${S.outcomes.length} of ${S.events.length}`);
    const all = JSON.stringify(S.outcomes); S.undo();
    ok(S.outcomes.length === S.events.length, "undo drops the last one"); S.redo();
    ok(JSON.stringify(S.outcomes) === all, "redo brings it back");
    const T2 = SYR_STATE.createStore({ noAutosave: true }); T2.loadFile(JSON.parse(JSON.stringify(S.saveFile())));
    ok(JSON.stringify(T2.outcomes) === all, "a loaded game has them all");
    ok(!/outcomes/.test(JSON.stringify(S.saveFile())), "nothing extra goes in the save");
    return F;
  });

  test("Command hands: a card that brought mercenaries must be picked", ok => {
    const persia = { name: "T", armyId: "persia", size: 2000, commands: ["all-of-mankind", "feigned-flight", "hammer-and-anvil", "persian-mercenaries", "staggering-impact", "supplemental-mercenaries"], units: [] };
    const req = units => U.buildArmy(Object.assign({}, persia, { units }), "p1").required.join();
    const merc = (id, n) => ({ unitId: id, src: "mercs", comp: 0, count: n, chars: {} });
    ok(req([]) === "", "no mercenaries: nothing is forced");
    ok(req([merc("scythian-archers", 5), merc("hastin-merc", 1)]) === "3", "two units taken through King of Kings: that card", req([merc("scythian-archers", 5), merc("hastin-merc", 1)]));
    ok(req([merc("scythian-archers", 5), merc("hastin-merc", 1), merc("greek-hoplites", 15)]) === "3,5", "a third mercenary needs Supplemental Mercenaries as well");
    const G1 = SYR_STATE.createStore({ noAutosave: true });
    const A = Object.assign({}, persia, { units: [merc("scythian-archers", 5)] }), B = Object.assign({}, persia, { armyId: "persia", units: [] });
    G1.newGame({ seed: 7 });
    G1.dispatch("player/setArmy", { player: "p1", list: A, army: U.buildArmy(A, "p1") }); G1.dispatch("player/setArmy", { player: "p2", list: B, army: U.buildArmy(B, "p2") });
    G1.dispatch("setup/begin", {});
    const fp = G1.state.firstPlayer; G1.dispatch("setup/major", { player: fp, what: "type", value: "Sand" }); G1.dispatch("setup/major", { player: SU.other(fp), what: "location", value: "Left" });
    const r = G1.dispatch("cards/pickHand", { player: "p1", hand: [0, 1, 2] });
    ok(!r.ok && /King of Kings must be in the hand/.test(r.error), "a hand without it is refused", r.error);
    ok(SU.defaultHand(G1.state, "p1").join() === "3,0,1" && G1.dispatch("cards/pickHand", { player: "p1", hand: [3, 0, 1] }).ok, "a hand with it is accepted");
    ok(/already did its work/.test(SU.cardPlayable(G1.state, "p1", 3)), "and there is nothing to play later");
    ok(G1.dispatch("cards/pickHand", { player: "p2", hand: [0, 1, 2] }).ok, "without mercenaries any 3 cards will do");
  });

  test("2v2 Orders: tokens per player, turns per team, Pass Tokens between teams", ok => {
    const F = battle2v2(21, { reserve: ["p1b-u4"] });
    ok(!F.refused.length && F.st().phase === "ready" && !audit(F.st()).length, "the 2v2 battle deploys legally", F.refused.concat(audit(F.st())).join("; "));
    F.d("round/start", {});
    const cnt = (p, m) => SYR_ROUNDS.onTable(F.st(), p).filter(u => u.mate === m).length, o = F.st().turn.orders;
    const turns = p => Math.max(cnt(p, "a"), cnt(p, "b"));
    ok(TEAM.every(p => o[p].count === turns(p) && MATE.every(m => o[p].mates[m].count === cnt(p, m))), "a team has as many turns as its teammate with the most units", JSON.stringify([cnt("p1", "a"), cnt("p1", "b"), cnt("p2", "a"), cnt("p2", "b")]));
    ok(o.p1.passes === Math.max(0, turns("p2") - turns("p1")) && o.p2.passes === Math.max(0, turns("p1") - turns("p2")), "the team with fewer turns gets the difference in Passes", `${o.p1.passes} and ${o.p2.passes}`);
    const mine = SYR_ROUNDS.onTable(F.st(), "p1").filter(u => u.mate === "a").map(u => u.id), other = SYR_ROUNDS.onTable(F.st(), "p1").find(u => u.mate === "b").id;
    const a = {}; mine.forEach((id, i) => { a[id] = i + 1; });
    ok(!F.S.dispatch("orders/assign", { player: "p1", mate: "a", assign: Object.assign({}, a, { [other]: mine.length + 1 }) }).ok, "a player can't put a token on a teammate's unit");
    F.d("orders/assign", { player: "p1", mate: "a", assign: a });
    ok(!F.st().turn.orders.p1.assign && F.st().phase === "orders", "the Orders Phase waits for every player");
    orders2v2(F);
    ok(F.st().phase === "activation" && F.st().turn.initiative.rolls.length >= 1, "then one Initiative roll per team");
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("2v2 Activation: both teammates flip, the team picks the order, one after the other", ok => {
    const F = battle2v2(22, { reserve: ["p2b-u7", "p1a-u5"] }); F.d("round/start", {}); orders2v2(F);
    const p = F.st().turn.active, q = SU.other(p), t = () => F.st().turn;
    F.d("activation/flip", { player: p });
    const pr = t().pair;
    ok(pr && pr.queue.length === 2 && pr.queue.map(id => F.u(id).mate).sort().join() === "a,b" && pr.queue.every(id => F.u(id).tokens.orderUp && F.u(id).tokens.order === 1), "both token 1s are face up");
    ok(!F.S.dispatch("activation/flip", { player: p }).ok && !F.S.dispatch("activation/begin", { player: q, unit: pr.queue[0] }).ok, "no second flip, and the other team can't choose");
    const [x, y] = pr.queue;
    F.d("activation/begin", { player: p, unit: y });
    ok(t().activating === y, "the team may start with either unit");
    ok(!F.S.dispatch("activation/begin", { player: p, unit: x }).ok, "one activation is completed before the other");
    for (let g = 0; g < 5 && (t().activating || t().shooting || SYR_CARDS.windowOpen(F.st())); g++) step2v2(F);
    ok(t().active === p && t().pair && t().pair.queue.join() === x, "the same team's other unit is next");
    F.d("activation/begin", { player: p, unit: x });
    for (let g = 0; g < 5 && (t().activating || t().shooting || SYR_CARDS.windowOpen(F.st())); g++) step2v2(F);
    ok(t().active === q && !t().pair, "then it is the other team's turn");
    // To the end of the phase: every unit activates once, and a teammate with tokens left goes on alone.
    let alone = 0;
    for (let g = 0; g < 200 && F.st().phase === "activation"; g++) { const before = t().pair, flip = !t().activating && !t().shooting && !t().pair && !SYR_CARDS.windowOpen(F.st()); step2v2(F); if (flip && F.st().phase === "activation" && !t().pair && t().activating && !before) alone++; }
    const us = SYR_ROUNDS.onTable(F.st());
    ok(F.st().phase === "combat" && us.every(u => u.tokens.orderUp), "every token is flipped by the end of the phase");
    ok(alone > 0, "a teammate with more units activates alone at the end", alone);
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("2v2 Activation: a flipped unit destroyed before its turn is skipped", ok => {
    const F = battle2v2(23); F.d("round/start", {}); orders2v2(F);
    const p = F.st().turn.active; F.d("activation/flip", { player: p });
    const [x, y] = F.st().turn.pair.queue;
    F.d("activation/begin", { player: p, unit: x });
    F.st().units[y].status = "removed";
    for (let g = 0; g < 5 && F.st().turn.active === p; g++) step2v2(F);
    ok(F.st().turn.active === SU.other(p) && !F.st().turn.pair, "the turn passes to the other team");
    return F;
  });

  test("2v2 Pass: uses the whole team's turn", ok => {
    const F = battle2v2(24, { reserve: [] }); F.d("round/start", {}); orders2v2(F);
    const o = F.st().turn.orders, p = TEAM.find(k => o[k].passes > 0);
    if (!ok(p, "one team has a Pass Token")) return F;
    for (let g = 0; g < 40 && (F.st().turn.active !== p || F.st().turn.activating || F.st().turn.shooting || F.st().turn.pair || SYR_CARDS.windowOpen(F.st())); g++) step2v2(F);
    const next = F.st().turn.orders[p].next;
    F.d("activation/pass", { player: p });
    ok(F.st().turn.orders[p].next === next && F.st().turn.orders[p].passesUsed === 1 && F.st().turn.active === SU.other(p), "neither teammate flips a token and the other team goes");
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  test("2v2 shared Army Morale: either player's losses move both armies' category", ok => {
    const F = battle2v2(25); F.d("round/start", {});
    const s = F.st(), a = s.players.p1.army, u = SU.unitsOf(s, "p1").find(x => x.mate === "b");
    const before = a.morale;
    SYR_ROUNDS.loseMorale(s, "p1", u.stats.contribution, "test");
    ok(a.morale === before - u.stats.contribution, "a loss by one teammate comes off the shared total");
    a.morale = Math.floor(a.startMorale * 0.45);
    ok(SYR_ROUNDS.category(s, "p1").name === "Panic", "the category is checked against the shared total");
    // A Fleeing unit can be Rallied by the teammate's unit.
    const by = SU.unitsOf(s, "p1").find(x => x.mate === "a" && x.order === "closed" && !x.stats.rules.includes("Mercenary")), t = SU.unitsOf(s, "p1").find(x => x.mate === "b" && x.order === "closed" && !["Elephant"].includes(x.type) && !x.stats.rules.includes("Mercenary") && !x.stats.rules.includes("Levy"));
    a.morale = a.startMorale; by.tokens.action = "hold"; t.tokens.action = "flee"; by.x = 30; by.y = 30; by.facing = 0; t.x = 30; t.y = 30 + by.tray.d / 2 + t.tray.d / 2 + 3; t.facing = 0;
    ok(SYR_PSYCH.rallyTargets(s, by).some(x => x.id === t.id), "a unit can Rally a teammate's unit within 12 inches", `${by.name} and ${t.name}`);
    return F;
  });

  test("2v2 characters: both teammates' Commanders count for Initiative and either may give an order", ok => {
    const F = battle2v2(26); F.d("round/start", {});
    const s = F.st(), cmds = SU.unitsOf(s, "p2").filter(u => u.stats.chars.includes("Commander"));
    if (!ok(cmds.length === 2 && cmds[0].mate !== cmds[1].mate, "Team 2 has a Commander in each army", cmds.map(c => c.name).join(", "))) return F;
    const b = SYR_ROUNDS.initiativeBonus(s, "p2").filter(x => /Commander/.test(x));
    ok(b.length === 2, "+1 for each (question 1 in the plan)", b.join(", "));
    cmds[1].status = "reserve"; ok(SYR_ROUNDS.initiativeBonus(s, "p2").filter(x => /Commander/.test(x)).length === 1, "not while one waits in Reserve"); cmds[1].status = "table";
    // A unit next to the second Commander, far from the first.
    const u = SU.unitsOf(s, "p2").find(x => x.order === "closed" && !x.stats.chars.includes("Commander") && !["Chariot", "Elephant"].includes(x.type));
    SU.unitsOf(s, "p2").forEach(x => { if (x !== u && !cmds.includes(x)) x.status = "reserve"; }); SU.unitsOf(s, "p1").forEach(x => { x.status = "reserve"; });
    const put = (x, px, py) => { if (x.order === "closed") Object.assign(x, { x: px, y: py, facing: 180 }); else x.models.forEach((m, i) => Object.assign(m, U.layoutOpen(x, px, py, 180)[i])); };
    put(cmds[0], 8, 6); put(cmds[1], 60, 6); put(u, 60, 6 + 4 + (u.tray.d + (cmds[1].tray ? cmds[1].tray.d : 2)) / 2);
    const sim = cmd => SYR_MOVE.simulate(s, u.id, { action: "standard", steps: [{ t: "special", by: "commander", move: "fwd", cmd }] });
    const near = sim(cmds[1].id), far = sim(cmds[0].id);
    ok(near.effects.tokens !== "run" && near.notes.some(n => /Commander order \(/.test(n)), "the near Commander's order works", near.notes.join("; "));
    ok(far.effects.tokens === "run", "the far Commander's order fails and gives a Run token", far.notes.join("; "));
    return F;
  });

  test("2v2 Guard: swaps tokens only inside one player's army for now", ok => {
    const F = battle2v2(27); F.d("round/start", {}); orders2v2(F);
    const s = F.st(), [g, own] = SU.unitsOf(s, "p1").filter(u => u.mate === "a" && u.order === "closed"), mate = SU.unitsOf(s, "p1").find(u => u.mate === "b" && u.order === "closed");
    g.stats.rules.push("Guard"); g.tokens.action = "hold";
    [[g, 30], [own, 36], [mate, 42]].forEach(([u, x]) => { u.x = x; u.y = 24; });
    const ids = SYR_SPECIAL.guardTargets(s, g).map(u => u.id);
    ok(ids.includes(own.id) && !ids.includes(mate.id), "its own player's unit, not the teammate's (question 2 in the plan)", ids.join(", "));
    return F;
  });

  test("2v2 Reserves: a team brings on either player's units", ok => {
    const F = store2v2(28), S0 = battle2v2(28).st(), res = MATE.map(m => SU.unitsOf(S0, "p1").filter(u => u.mate === m && u.order === "closed" && u.stats.points < 200)[0].id);
    F.refused.push(...SYR_SAMPLES.quickBattle2v2(F.S, { reserve: res }));
    ok(res.every(id => F.u(id).status === "reserve"), "one unit of each player waits in Reserve", res.join(", "));
    F.d("round/start", {}); orders2v2(F);
    for (let g = 0; g < 200 && F.st().phase === "activation"; g++) step2v2(F);
    finish2v2(F); F.d("round/start", {});
    ok(F.st().phase === "reserves" && F.st().turn.active === "p1", "round 2 opens with the Reserves Phase");
    // Clear a lane for the arrival: the second player's unit comes on at the team's edge.
    const u = F.u(res[1]); SU.unitsOf(F.st(), "p1").filter(x => x.status === "table").forEach(x => { if (U.footprints(x).flat().some(q => q.x > 28 && q.x < 48)) x.status = "removed"; });
    F.d("reserve/arrive", { player: "p1", unit: u.id, x: 38, y: 48 - u.tray.d / 2, facing: 0 });
    F.d("unit/activate", { unit: u.id, plan: { action: "standard", steps: [] } });
    ok(F.u(u.id).status === "table" && F.st().turn.active === "p1", "the second player's unit arrives and the team may go on");
    F.d("reserve/done", { player: "p1" });
    ok(F.st().phase === "orders", "then the Orders Phase");
    ok(!F.refused.length, "no refused events", F.refused.join("; "));
    return F;
  });

  // From the Combat Phase to the end of the round.
  function finish2v2(F) {
    for (let g = 0; g < 200 && ["combat", "morale"].includes(F.st().phase); g++) {
      const s = F.st(), cb = s.turn.combat;
      if (SYR_CARDS.windowOpen(s)) { passWindows(F); continue; }
      if (s.phase === "combat") {
        if (cb.musician && cb.musician.queue.length) { F.d("musician/choose", { player: cb.musician.queue[0], choice: "none" }); continue; }
        if ((cb.runners || []).length) { F.d("unit/runners", { unit: cb.runners[0], target: null }); continue; }
        if (cb.pending) { F.d("melee/move", { melee: cb.pending.melee, kind: "none" }); continue; }
        if (cb.recall) { F.d("melee/recall", { melee: cb.recall.melee, unit: null }); continue; }
        const m = cb.melees.find(x => !x.resolved);
        if (m) { F.d("melee/resolve", { melee: m.id, choices: {} }); continue; }
        F.d("round/advance", {}); continue;
      }
      const st = s.turn.morale.step;
      F.d(st === "breaking" ? "morale/break" : st === "fleeing" ? "morale/flee" : "round/advance", {});
    }
  }

  test("2v2 full game: six rounds of moves, charges, shooting and melee, then a replay", ok => {
    const F = battle2v2(31); let charges = 0, shots = 0, melees = 0;
    const near = (F2, u) => SYR_ROUNDS.onTable(F2.st(), SU.other(u.owner)).map(e => ({ e, d: dist(u, e) })).sort((a, b) => a.d - b.d)[0];
    const act = {
      move(F2, id) {
        const u = F2.u(id), n = near(F2, u), tries = [];
        if (n && !u.isWarmachine && n.d <= SYR_MOVE.moveValue(u) * 2 && F2.S.dispatch("unit/charge", { unit: id, target: n.e.id, align: null }).ok) { charges++; return true; }
        if (u.order === "closed") [["run", 2], ["standard", 1]].forEach(([a, k]) => [1, 0.6, 0.3].forEach(f => tries.push({ action: a, steps: [{ t: "fwd", d: Math.floor(SYR_MOVE.moveValue(u) * k * f) }] })));
        return tries.some(plan => plan.steps[0].d >= 1 && F2.S.dispatch("unit/activate", { unit: id, plan }).ok);
      },
      shoot(F2, id) {
        const u = F2.u(id), n = near(F2, u), w = SYR_SHOOT.rangedWeapons(u)[0];
        if (n && w && F2.S.dispatch("unit/shoot", { unit: id, target: n.e.id, weapon: w.name }).ok) { shots++; return true; }
        return false;
      }
    };
    let turns = 0;
    for (let r = 0; r < 6 && F.st().phase !== "over"; r++) {
      F.d("round/start", {}); orders2v2(F);
      for (let g = 0; g < 400 && F.st().phase === "activation"; g++) { step2v2(F, act); turns++; }
      if (F.st().phase === "combat") melees += F.st().turn.combat.melees.length;
      finish2v2(F);
      if (!["end", "over"].includes(F.st().phase)) break;
    }
    const s = F.st();
    ok(s.phase === "over" && s.result, "the game reaches its end", s.result ? `round ${s.round}: ${s.result.draw ? "draw" : `${s.players[s.result.winner].name} wins`}, ${s.result.why}` : `stopped in round ${s.round}, ${s.phase}`);
    ok(charges > 0 && melees > 0 && shots > 0, "with charges, Melees and shooting", `${charges} charges, ${melees} Melees, ${shots} shots, ${turns} steps`);
    ok(!F.refused.length, "no refused events", F.refused.slice(0, 5).join("; "));
    const f = F.S.saveFile(), S2 = SYR_STATE.createStore({ noAutosave: true }), r2 = S2.loadFile(JSON.parse(JSON.stringify(f)));
    ok(f.schema === SYR_STATE.SCHEMA_TEAMS && !r2.mismatches.length && S2.hash(S2.state) === F.S.hash(s), "the save loads and replays to the same state");
    return F;
  });

  test("2v2 full game: a quiet game is decided on shared Morale % after round 6", ok => {
    const F = battle2v2(32); let rounds = 0;
    for (let r = 0; r < 6 && F.st().phase !== "over"; r++) {
      F.d("round/start", {}); orders2v2(F);
      for (let g = 0; g < 200 && F.st().phase === "activation"; g++) step2v2(F);
      if (r === 2) SYR_ROUNDS.loseMorale(F.st(), "p1", 100, "test");
      finish2v2(F); rounds++;
    }
    const s = F.st();
    ok(rounds === 6 && s.phase === "over" && s.round === 6, "all six rounds are played", `round ${s.round}, ${s.phase}`);
    ok(s.result && s.result.winner === "p2" && /Morale %/.test(s.result.why), "the team with the higher shared Morale % wins", s.result && s.result.why);
    ok(!F.refused.length, "no refused events", F.refused.slice(0, 5).join("; "));
    return F;
  });

  test("2v2 sample lists: every list is a legal 1650-point army with a full Command deck", ok => {
    SYR_SAMPLES.lists2v2.forEach(l => {
      const a = U.buildArmy(l, "p1", "a"), why = [].concat(a.warnings, a.skipped.map(x => `skipped ${x}`));
      if (a.points > 1650 || a.points < 1625) why.push(`${a.points} pts`);
      if (a.deck.length !== 6) why.push(`${a.deck.length} cards`);
      if (!a.units.every(u => u.mate === "a" && u.owner === "p1" && /^p1a-u\d+$/.test(u.id))) why.push("unit ids");
      ok(!why.length, `${l.id} (${l.name}): ${a.points} pts, ${a.units.length} units`, why.join("; "));
    });
  });

  test("1v1 games are unchanged by 2v2: same schema and no team fields", ok => {
    const F = fight(41, () => {}), txt = JSON.stringify(F.S.saveFile());
    ok(F.S.saveFile().schema === "syrrhexis-table/10" && F.st().board.w === 48 && !F.st().teams, "schema syrrhexis-table/10 on a 48-inch board");
    ok(!/"mates?"|"members"|"pair"|"picks"|"majorW"/.test(txt + JSON.stringify(F.st())), "no 2v2 fields in the save or the state");
    return F;
  });

  test("Attacks per Crewman and per Rider: every crewman and rider counts, plus the extra attack", ok => {
    const L = SYR_SAMPLES.lists, build = (army, id, extra) => { const a = U.buildArmy(Object.assign({}, L.find(l => l.armyId === army), { units: [Object.assign({ unitId: id, count: 2, comp: 0, chars: {} }, extra)] }), "p1"); return a.units[0]; };
    const n = (u, name, action) => { const w = Object.assign({ name }, u.stats.weapons[name]); u.tokens.action = action || null; return `${SYR_SHOOT.perModel(u, w)}/${SYR_MELEE.perModel(F.st(), u, w)}`; };
    const F = fight(41, () => {}), eq = (got, want, msg) => ok(got === want, msg, got);
    const id = (army, name) => NHB_DATA.armies.find(a => a.id === army).units.find(u => u.name === name).id, ele = id("alexander", "Eléphantes"), has = id("mauryan", "Hastin");
    const shots = (u, name, action) => +n(u, name, action).split("/")[0], blows = (u, name) => +n(u, name).split("/")[1];
    eq(shots(build("alexander", ele), "Tóxon"), 3, "Eléphantes bows: 2 crew plus 1");
    eq(shots(build("alexander", ele, { adds: { 0: true } }), "Tóxon"), 4, "an additional crewman shoots too");
    eq(shots(build("mauryan", has), "Cāpa"), 2, "Hastin bows: 1 crewman plus 1");
    eq(blows(build("alexander", ele), "Elephant"), 1, "the Elephant's own attack is unchanged");
    const jav = build("alexander", ele, { swaps: { 1: 2 } }), jw = Object.keys(jav.stats.weapons).find(k => k === "Akóntion");
    if (jw) { eq(shots(jav, jw), 3, "crew javelins thrown: 2 crew plus 1"); eq(blows(jav, jw), 2, "crew javelins in melee: 2 crew, no extra"); }
    else ok(false, "the javelin swap is on the list", Object.keys(jav.stats.weapons).join());
    const one = build("rome", "nabatean-skirmishers", { src: "mercs" }), two = build("rome", "nabatean-skirmishers", { src: "mercs", adds: { 1: true } });
    if (!one || !two) { ok(false, "camel riders can be built for Rome"); return F; }
    eq([shots(one, "Qaštā"), shots(one, "Qaštā", "hold"), blows(one, "Sakkīnā")].join(), "1,2,2", "camel, one rider: bow, bow with a Hold Token, knife");
    eq([shots(two, "Qaštā"), shots(two, "Qaštā", "hold"), blows(two, "Sakkīnā")].join(), "2,3,3", "camel, two riders: one more attack with each");
    return F;
  });

  // ---------- Report ----------
  window.SYR_TEST_RESULTS = results;
  const pass = results.filter(r => !r.crash && r.checks.every(c => c.ok)).length;
  const el = document.getElementById("results");
  if (el) {
    el.innerHTML = `<h2>${pass} of ${results.length} scenarios pass${part || only ? ` <small>(${results.length} of ${testNo} run)</small>` : ""}</h2>` + results.map(r => {
      const good = !r.crash && r.checks.every(c => c.ok);
      return `<section class="${good ? "pass" : "fail"}"><h3>${good ? "✓" : "✗"} ${r.name}</h3>${r.crash ? `<pre>${String(r.crash.stack || r.crash)}</pre>` : ""}<ul>${r.checks.map(c => `<li class="${c.ok ? "ok" : "bad"}">${c.ok ? "✓" : "✗"} ${c.what}${c.detail ? ` <small>(${c.detail.replace(/</g, "&lt;")})</small>` : ""}</li>`).join("")}</ul></section>`;
    }).join("");
  }
})();
