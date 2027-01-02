// Setting Up (rulebook chapter 9): First Player, Major Terrain, Command hands, terrain features,
// and deployment with Byes, Reserves, Scout and Ambush. Pure rules plus the reducer handlers
// for setup events. The UI previews with the same checks the reducer enforces.
window.SYR_SETUP = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN, RNG = SYR_RNG;
  const DATA = window.NHB_DATA;
  const EPS = 1e-6;

  // ---------- Steps ----------
  // armies -> major -> hands -> terrain -> declare -> deployFirst -> deploy -> scoutFirst -> scout
  //   -> ambushFirst -> ambush -> after -> done
  const STEP_TITLES = {
    armies: "Armies", major: "Major Terrain", hands: "Command hands", terrain: "Terrain features",
    declare: "Declare deployment", deployFirst: "Who deploys first", deploy: "Deployment",
    scoutFirst: "Scouts: who goes first", scout: "Scouting units", ambushFirst: "Ambush: who goes first",
    ambush: "Ambushing units", after: "Before the first round", done: "Ready for Round 1"
  };
  const other = p => (p === "p1" ? "p2" : "p1");
  const card = id => (DATA.commands || []).find(c => c.id === id);

  // ---------- Teams (2v2, see 2V2-PLAN.md) ----------
  // The players inside a side: ["a", "b"] in a 2v2 game, [null] in 1v1, so code can loop over both.
  const mates = s => (s.teams ? ["a", "b"] : [null]);
  // Display name: the player's (with a mate), or the side's.
  const whoName = (s, p, mate) => { const pl = s.players[p]; return mate && pl.members ? pl.members[mate].name : pl.name; };
  // Who commands a unit: the teammate in 2v2, the player in 1v1.
  const commander = (s, u) => whoName(s, u.owner, u.mate);
  // The team's deck is teammate a's cards followed by b's: the slot says whose card it is.
  const slotMate = (s, p, slot) => (s.teams ? (slot < s.players[p].members.a.army.deck.length ? "a" : "b") : null);
  const mateSlots = (s, p, mate) => { const d = s.players[p].cards ? s.players[p].cards.deck : s.players[p].army.deck; return d.map((_, i) => i).filter(i => !mate || slotMate(s, p, i) === mate); };

  // ---------- Command cards used during setup ----------
  const W_L = ["Light Warrior", "Skirmishing Warrior"], W_LC = ["Light Warrior", "Skirmishing Warrior", "Light Cavalry", "Skirmishing Cavalry"];
  const SETUP_CARDS = {
    // Terrain features, "before deployment": played in turn during the terrain step.
    "muriq-tidnim": { when: "terrain", feature: true }, "monument": { when: "terrain", feature: true },
    "field-wall": { when: "terrain", feature: true }, "watchtower": { when: "terrain", feature: true },
    "dense-brush": { when: "terrain", feature: true }, "rolling-wagons": { when: "terrain", feature: true },
    "flaming-pigs": { when: "terrain", feature: true }, "crumbled-ruins": { when: "terrain", feature: true },
    "flooded-field": { when: "terrain", feature: true }, "prepared-ground": { when: "terrain", feature: true },
    "fossa": { when: "terrain", feature: true }, "lilia": { when: "terrain", feature: true },
    "chinampas": { when: "terrain", feature: true }, "the-straight-road": { when: "terrain", feature: true },
    "phocian-wall": { when: "terrain", feature: true }, "alpm": { when: "terrain", feature: true },
    "magos-ambush": { when: "terrain", feature: true, grant: { rule: "Ambush", max: 1, types: W_LC, flag: "magos" } },
    // Before deployment, any time (does not use a terrain turn).
    "spy": { when: "before", effect: "spy" },
    "night-march": { when: "before", effect: "ongoing" },
    // During deployment, before Byes are counted.
    "hidden-ravine": { when: "declare", grant: { rule: "Ambush", max: 1, types: W_L } },
    "vanguard": { when: "declare", grant: { rule: "Scout", max: 1, types: W_LC } },
    "kadesh-ambush": { when: "declare", grant: { rule: "Scout", max: 1, types: ["Chariot"] } },
    "aruna-road": { when: "declare", grant: { rule: "Scout", max: 2, types: ["Warrior", "Light Warrior", "Skirmishing Warrior"], noMercenary: true } },
    "teutoburg": { when: "declare", feature: true, grant: { rule: "Ambush", max: 1, types: ["Warrior", "Light Warrior", "Skirmishing Warrior"], flag: "teutoburg", people: "Germanic" } },
    "wagon-laager": { when: "declare", feature: true },
    // After deployment, before the first round.
    "oblique-advance": { when: "after", effect: "oblique" },
    "vyuha": { when: "after", effect: "swap" },
    // Response to an Obstacle card.
    "sappers": { when: "response", effect: "sappers" }
  };
  const stepAllows = (when, step) => when === step || (when === "before" && (step === "terrain" || step === "declare"));

  // European Barbarians: each unit is Celtic or Germanic, as its "Tribe" rule text says
  // ("Celtic.", "Germanic.", or "None" for the Agrestēs levy). Other units are neither.
  function people(u) {
    const t = ((u.stats && u.stats.custom) || {}).Tribe || "";
    const m = /^(Celtic|Germanic)\b/.exec(t);
    return m ? m[1] : null;
  }
  // Cards for one people only: "Celtic army only: cannot be played if your army includes any
  // Germanic unit" (Essedon), and the reverse for Teutoburg.
  const PEOPLE_ONLY = { "essedon": "Celtic", "teutoburg": "Germanic" };
  function peopleProblem(state, player, cardId) {
    const only = PEOPLE_ONLY[cardId];
    if (!only) return null;
    const other = only === "Celtic" ? "Germanic" : "Celtic";
    const bad = unitsOf(state, player).find(u => people(u) === other);
    return bad ? `${only} army only: your army includes ${bad.name}, a ${other} unit` : null;
  }

  // Deck slots that must be in the hand: cards that brought mercenary units into the army. Games saved
  // before v0.11.132 have none recorded, so they replay as they were played.
  function requiredSlots(s, p, mate) {
    const pl = s.players[p], army = mate ? pl.members[mate].army : pl.army, own = mateSlots(s, p, mate);
    return ((army && army.required) || []).map(i => own[i]).slice(0, Math.min(3, own.length));
  }
  // A legal hand: the required cards, then the first others in deck order (AI vs AI and the tests).
  function defaultHand(s, p, mate) {
    const own = mateSlots(s, p, mate), req = requiredSlots(s, p, mate);
    return req.concat(own.filter(i => !req.includes(i))).slice(0, Math.min(3, own.length));
  }
  const isListCard = cid => { const k = card(cid); return !!(k && k.mercs); };
  function needRequired(s, p, mate, hand) {
    const miss = requiredSlots(s, p, mate).find(i => !hand.includes(i));
    need(miss == null, miss != null && `${card(s.players[p].cards.deck[miss]).name} must be in the hand: the army has mercenaries taken through it`);
  }

  function cardPlayable(state, player, slot) {
    const pl = state.players[player], cid = pl.cards.deck[slot], def = SETUP_CARDS[cid];
    if (!pl.cards.hand || !pl.cards.hand.includes(slot)) return "Not in your hand";
    if (pl.cards.played.some(x => x.slot === slot)) return "Already played";
    const pp = peopleProblem(state, player, cid); if (pp) return pp;
    if (isListCard(cid)) return "Nothing to play: it already did its work when the army was built";
    if (!def) return "Not a setup card; it is played during the battle";
    const s = state.setup;
    if (def.when === "response") return "Only played in response to an Obstacle card";
    if (!stepAllows(def.when, s.step)) return `Played during the ${def.when === "after" ? "step after deployment" : def.when === "declare" ? "deployment declarations" : def.when === "terrain" ? "terrain step" : "steps before deployment"}`;
    if (s.pendingPlacement || s.pendingObstacle || s.oblique) return "Finish the current card first";
    if (def.when === "terrain" && s.terrainTurn !== player) return "Wait for your terrain turn";
    if (def.when === "after" && s.ready[player]) return "You already said you are ready";
    if (def.when === "declare" && s.ready[player]) return "You already said you are ready";
    return null;
  }

  function grantTargets(state, player, grant) {
    return state.unitOrder.map(id => state.units[id]).filter(u => u.owner === player && grant.types.includes(u.type)
      && !(grant.noMercenary && u.stats.rules.includes("Mercenary")) && !(grant.people && people(u) !== grant.people) && !u.stats.rules.includes(grant.rule));
  }

  // ---------- Zones ----------
  const rectPoly = r => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }];
  function zone(state, player, extra) {
    const b = state.board, d = b.deployDepth + (extra || 0);
    return state.players[player].edge === "bottom" ? { x0: 0, y0: b.h - d, x1: b.w, y1: b.h } : { x0: 0, y0: 0, x1: b.w, y1: d };
  }
  const neutral = state => ({ x0: 0, y0: state.board.deployDepth, x1: state.board.w, y1: state.board.h - state.board.deployDepth });
  const boardRect = state => ({ x0: 0, y0: 0, x1: state.board.w, y1: state.board.h });
  const wholly = (polys, r) => polys.every(p => p.every(q => q.x >= r.x0 - EPS && q.x <= r.x1 + EPS && q.y >= r.y0 - EPS && q.y <= r.y1 + EPS));
  // How far to slide footprints so they lie wholly inside r (0 on an axis where they don't fit).
  function shiftInto(polys, r) {
    const slide = (k, lo, hi) => {
      const v = polys.flatMap(p => p.map(q => q[k])), a = Math.min(...v), b = Math.max(...v);
      return b - a > hi - lo + EPS ? 0 : a < lo ? lo - a : b > hi ? hi - b : 0;
    };
    return { dx: slide("x", r.x0, r.x1), dy: slide("y", r.y0, r.y1) };
  }
  const anyPartIn = (polys, r) => polys.some(p => G.polysOverlap(p, rectPoly(r)));
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };

  // ---------- Terrain features ----------
  // Build a feature from its card and a pose { x, y, facing, length }.
  function makeFeature(state, player, cardId, pose, n) {
    const def = T.FEATURES[cardId];
    const f = Object.assign({}, def, { id: `f${n}`, cardId, owner: player, x: pose.x, y: pose.y, facing: G.norm(pose.facing || 0) });
    if (def.adjustLength && pose.length != null) {
      const L = Math.max(def.adjustLength.min, Math.min(def.adjustLength.max, pose.length));
      if (def.adjustLength.axis === "d") f.d = L; else f.w = L;
    }
    const bottom = state.players[player].edge === "bottom";
    if (def.facingEnemy) f.facing = bottom ? 0 : 180;
    if (def.place === "road") { f.facing = 0; f.y = bottom ? state.board.h - f.d / 2 : f.d / 2; }
    if (!def.rotate && !def.facingEnemy && def.place !== "road") f.facing = 0;
    return f;
  }

  // Problems with placing feature f (empty list = legal).
  function checkFeature(state, f) {
    const out = [], poly = [T.corners(f)];
    if (!wholly(poly, boardRect(state))) out.push("off the board");
    const own = zone(state, f.owner);
    switch (f.place) {
      case "own": if (!wholly(poly, own)) out.push("must be wholly within your deployment zone"); break;
      case "neutral": case "outsideZones": if (!wholly(poly, neutral(state))) out.push("must be outside every deployment zone"); break;
      case "within6": if (!wholly(poly, zone(state, f.owner, 6))) out.push("must be wholly within 6″ of your deployment zone"); break;
      case "trenchStart": {
        const fw = G.forward(f.facing), h = f.d / 2;
        const ends = [{ x: f.x + fw.x * h, y: f.y + fw.y * h }, { x: f.x - fw.x * h, y: f.y - fw.y * h }];
        if (!ends.some(e => e.x >= own.x0 && e.x <= own.x1 && e.y >= own.y0 && e.y <= own.y1)) out.push("must start in your deployment zone");
        break;
      }
      default: break;
    }
    if (!T.isGround(f)) {
      state.terrain.features.filter(o => !T.isGround(o) && o.id !== f.id).forEach(o => {
        const d = G.polyDistance(T.corners(f), T.corners(o));
        if (d <= EPS) out.push(`touches ${o.name}`);
        else if (T.isImpassable(f) && T.isImpassable(o) && d < 1 - EPS) out.push(`within 1″ of ${o.name} (both impassable)`);
      });
    }
    return out;
  }

  // ---------- Units ----------
  const placed = state => state.unitOrder.map(id => state.units[id]).filter(u => u.status === "table");
  const blockingFeatures = state => state.terrain.features.filter(f => !T.isGround(f));

  // Hard problems block a unit from being put somewhere at all (overlap, off the board).
  function hardProblems(state, u) {
    const fp = U.footprints(u), out = [];
    if (!wholly(fp, boardRect(state))) out.push("off the board");
    const hit = placed(state).find(o => o.id !== u.id && fp.some(a => U.footprints(o).some(b => G.polysOverlap(a, b))));
    if (hit) out.push(`overlapping ${hit.name}`);
    const f = blockingFeatures(state).find(ft => fp.some(a => G.polysOverlap(a, T.corners(ft))));
    if (f) out.push(`overlapping ${f.name}`);
    return out;
  }

  // Open Order Cohesion: every model within 1" of another, all connected.
  function cohesion(u) {
    const ms = u.models.filter(m => m.x != null);
    if (ms.length <= 1) return true;
    const polys = ms.map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    const seen = new Set([0]), stack = [0];
    while (stack.length) {
      const i = stack.pop();
      for (let j = 0; j < polys.length; j++) if (!seen.has(j) && G.polyDistance(polys[i], polys[j]) <= 1 + EPS) { seen.add(j); stack.push(j); }
    }
    return seen.size === ms.length;
  }

  // Enemy units holding a Watchtower: { tower, unit }, with the lone-Skirmisher condition of the card.
  function towerHolders(state, u) {
    const out = [];
    state.terrain.features.filter(f => f.watchtower).forEach(f => {
      const tw = [T.corners(f)];
      placed(state).filter(o => o.type === "Skirmishing Warrior" && minDist(U.footprints(o), tw) <= 0.02).forEach(h => {
        const crowd = placed(state).some(o => o.id !== h.id && (minDist(U.footprints(o), tw) <= 0.02 || minDist(U.footprints(o), U.footprints(h)) <= 0.02));
        if (!crowd && h.owner !== u.owner && h.id !== u.id) out.push({ tower: f, unit: h });
      });
    });
    return out;
  }

  // ---------- Keeping Scouts and Ambushers inside their limits ----------
  // Closest points of two sets of polygons: { d, x, y }, where (x, y) points from B to A. d is 0 on overlap.
  function gapVector(A, B) {
    let best = { d: Infinity, x: 0, y: 0 };
    const box = P => { const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; P.forEach(q => { b.x0 = Math.min(b.x0, q.x); b.x1 = Math.max(b.x1, q.x); b.y0 = Math.min(b.y0, q.y); b.y1 = Math.max(b.y1, q.y); }); return b; };
    const near = (p, a, b) => { const ex = b.x - a.x, ey = b.y - a.y, l = ex * ex + ey * ey, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.y - a.y) * ey) / l)) : 0; return { x: p.x - a.x - ex * t, y: p.y - a.y - ey * t }; };
    const Bb = B.map(box);
    for (const a of A) {
      const p = box(a);
      for (let j = 0; j < B.length; j++) {
        const q = Bb[j], b = B[j];
        if (Math.hypot(Math.max(0, p.x0 - q.x1, q.x0 - p.x1), Math.max(0, p.y0 - q.y1, q.y0 - p.y1)) >= best.d) continue;
        if (G.polysOverlap(a, b)) return { d: 0, x: 0, y: 0 };
        const take = (v, s) => { const d = Math.hypot(v.x, v.y); if (d < best.d) best = { d, x: s * v.x, y: s * v.y }; };
        a.forEach(v => b.forEach((w, i) => take(near(v, w, b[(i + 1) % b.length]), 1)));
        b.forEach(v => a.forEach((w, i) => take(near(v, w, a[(i + 1) % a.length]), -1)));
      }
    }
    return best;
  }
  const middle = P => { const q = P.flat(); return { x: q.reduce((n, v) => n + v.x, 0) / q.length, y: q.reduce((n, v) => n + v.y, 0) / q.length }; };
  // What a Scouting or Ambushing unit must stay away from ({ polys, d }) and, for an Ambusher, what it
  // must be near one of. The same distances as deployProblems, which still has the last word.
  function placeLimits(state, u, mode) {
    const me = u.owner, foe = other(me), enemies = placed(state).filter(o => o.owner === foe), fp = e => U.footprints(e), feats = state.terrain.features;
    const away = enemies.map(e => ({ polys: fp(e), d: mode === "scout" || e.stats.chars.includes("Houndmaster") ? 12 : 1 }));
    feats.filter(f => f.noScoutAmbush && f.owner === foe).forEach(f => away.push({ polys: [T.corners(f)], d: f.noScoutAmbush }));
    towerHolders(state, u).forEach(h => away.push({ polys: [T.corners(h.tower)], d: h.tower.watchtower }));
    if (u.isWarmachine && state.terrain.major && state.terrain.major.type === "Woodland") away.push({ polys: [rectPoly(state.terrain.major.rect)], d: 0 });
    let near = null;
    if (mode === "ambush") {
      const flags = u.grantFlags || [], brush = id => feats.find(f => f.owner === me && f.cardId === id);
      if (flags.includes("teutoburg") && brush("teutoburg")) near = [{ polys: [T.corners(brush("teutoburg"))], d: 0.05 }];
      else {
        near = enemies.map(e => ({ polys: fp(e), d: 12 }));
        if (flags.includes("magos") && brush("magos-ambush")) near.push({ polys: [T.corners(brush("magos-ambush"))], d: 3 });
      }
    }
    return { away, near, own: zone(state, me), board: boardRect(state), up: state.players[me].edge === "bottom" ? -1 : 1 };
  }
  // The limits for one dragged model of u. It always keeps away from what the unit must avoid, but has to be
  // near an enemy itself only if none of the unit's other models is.
  function modelLimits(L, u, i) {
    const rest = u.models.filter((m, k) => k !== i && m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    return L.near && L.near.some(o => minDist(rest, o.polys) <= o.d) ? Object.assign({}, L, { near: null }) : L;
  }
  // How far to slide footprints fp so they keep to the limits L, near where they are: { dx, dy }, or null
  // if nothing was found. Pushes out of each limit in turn until all hold; if that gets stuck (say,
  // between an enemy and the board edge), tries again from further and further round about.
  function shiftToLimits(fp, L) {
    const moved = (dx, dy) => fp.map(p => p.map(q => ({ x: q.x + dx, y: q.y + dy })));
    const settle = (dx, dy) => {
      for (let n = 0; n < 30; n++) {
        let calm = true;
        const go = (x, y) => { dx += x; dy += y; calm = false; };
        const b = shiftInto(moved(dx, dy), L.board); if (b.dx || b.dy) go(b.dx, b.dy);
        const ys = moved(dx, dy).flat().map(q => q.y);
        if (anyPartIn(moved(dx, dy), L.own)) go(0, L.up < 0 ? L.own.y0 - Math.max(...ys) - 0.002 : L.own.y1 - Math.min(...ys) + 0.002);
        for (const o of L.away) {
          const P = moved(dx, dy), g = gapVector(P, o.polys);
          if (g.d > o.d + 0.002) continue;
          if (g.d > 0.0001) { const k = (o.d + 0.005 - g.d) / g.d; go(g.x * k, g.y * k); continue; }
          const a = middle(P), c = middle(o.polys), x = a.x - c.x, y = a.y - c.y, l = Math.hypot(x, y);
          go(l > 0.01 ? x / l : 0, l > 0.01 ? y / l : L.up * -1);
        }
        if (L.near && L.near.length) {
          const P = moved(dx, dy), gs = L.near.map(o => ({ o, g: gapVector(P, o.polys) })).sort((a, c) => (a.g.d - a.o.d) - (c.g.d - c.o.d))[0];
          if (gs.g.d > gs.o.d) { const k = (gs.g.d - gs.o.d * 0.999 + 0.0005) / gs.g.d; go(-gs.g.x * k, -gs.g.y * k); }
        }
        if (calm) return { dx, dy };
      }
      return null;
    };
    const first = settle(0, 0); if (first) return first;
    for (const r of [4, 8, 14, 22, 32]) {
      let best = null;
      for (let a = 0; a < 360; a += 30) { const s = settle(r * Math.sin(a * Math.PI / 180), r * Math.cos(a * Math.PI / 180)); if (s && (!best || Math.hypot(s.dx, s.dy) < Math.hypot(best.dx, best.dy))) best = s; }
      if (best) return best;
    }
    return null;
  }

  // Rule problems for deploying u where it now stands, with deployment mode `mode`.
  function deployProblems(state, u, mode) {
    const out = hardProblems(state, u).slice();
    const fp = U.footprints(u), me = u.owner, foe = other(me);
    const enemies = placed(state).filter(o => o.owner === foe);
    const own = zone(state, me);
    // Units deploy facing any direction, normally, with Scout or with Ambush (Kevin 2026-12-03, #91).
    if (u.order === "closed" && u.type === "Light Warrior" && (u.stats.chars || []).includes("Skirmish Captain")) out.push("Light Warriors with a Skirmish Captain deploy in Open Order");
    if (u.order === "open" && !cohesion(u)) out.push("models are out of 1″ Cohesion");
    if (u.order === "open") {
      const ms = u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
      if (ms.some((a, i) => ms.some((b, j) => j > i && G.polysOverlap(a, b)))) out.push("some of its models overlap each other");
    }
    if (mode === "deploy" && !wholly(fp, own)) out.push("must be wholly within your deployment zone");
    if (mode === "scout" || mode === "ambush") {
      if (anyPartIn(fp, own)) out.push("cannot be in your own deployment zone");
      state.terrain.features.filter(f => f.noScoutAmbush && f.owner === foe).forEach(f => {
        if (minDist(fp, [T.corners(f)]) <= f.noScoutAmbush + EPS) out.push(`within ${f.noScoutAmbush}″ of ${f.name}`);
      });
    }
    if (mode === "scout" && enemies.some(e => minDist(fp, U.footprints(e)) <= 12 + EPS)) out.push("within 12″ of an enemy unit");
    if (mode === "ambush") {
      if (enemies.some(e => minDist(fp, U.footprints(e)) <= 1 + EPS)) out.push("within 1″ of an enemy unit");
      const flags = u.grantFlags || [];
      const brush = flag => state.terrain.features.find(f => f.owner === me && f.cardId === (flag === "magos" ? "magos-ambush" : "teutoburg"));
      if (flags.includes("teutoburg") && brush("teutoburg")) {
        if (minDist(fp, [T.corners(brush("teutoburg"))]) > 0.05) out.push("must be touching the Teutoburg Dense Brush");
      } else {
        const near = enemies.some(e => minDist(fp, U.footprints(e)) <= 12 + EPS);
        const nearMago = flags.includes("magos") && brush("magos") && minDist(fp, [T.corners(brush("magos"))]) <= 3 + EPS;
        if (!near && !nearMago) out.push(flags.includes("magos") ? "must be within 12″ of an enemy unit or 3″ of Mago's Dense Brush" : "must be within 12″ of an enemy unit");
      }
    }
    // Houndmaster: enemy units may not be deployed within 12" of it.
    enemies.filter(e => e.stats.chars.includes("Houndmaster")).forEach(e => {
      if (minDist(fp, U.footprints(e)) <= 12 + EPS) out.push(`within 12″ of ${e.name} (Houndmaster)`);
    });
    // Watchtower held by a lone Skirmishing Warrior unit: no enemy of that unit within 18".
    towerHolders(state, u).forEach(({ tower: f, unit: h }) => {
      if (minDist(fp, [T.corners(f)]) <= f.watchtower + EPS) out.push(`within ${f.watchtower}″ of the Watchtower held by ${h.name}`);
    });
    // Warmachines cannot be deployed within a Woodland.
    if (u.isWarmachine && state.terrain.major && state.terrain.major.type === "Woodland" && anyPartIn(fp, state.terrain.major.rect)) out.push("Warmachines cannot be deployed in Woodland");
    return [...new Set(out)];
  }

  // A legal Scout or Ambush spot for u, or null (#109). Looks every 2" in four facings, and all round the
  // card's Dense Brush for a Teutoburg Ambusher, which has to touch it.
  function findSpot(state, u, mode) {
    const v = JSON.parse(JSON.stringify(u)), W = state.board.w, H = state.board.h; v.status = "table";
    const put = (x, y, facing) => {
      const pose = { x, y, facing };
      if (v.order === "closed") Object.assign(v, pose);
      else { pose.models = U.layoutOpen(u, x, y, facing); v.models.forEach((m, i) => Object.assign(m, pose.models[i])); const c = U.centre(v); v.x = c.x; v.y = c.y; v.facing = facing; }
      return pose;
    };
    const facings = [0, 90, 45, 135];
    const brush = mode === "ambush" && (u.grantFlags || []).includes("teutoburg") && state.terrain.features.find(f => f.owner === u.owner && f.cardId === "teutoburg");
    if (brush) {
      const bc = T.corners(brush), gap = () => minDist(U.footprints(v), [bc]);
      for (const fc of facings) for (let a = 0; a < 360; a += 5) {
        const dx = Math.sin(a * Math.PI / 180), dy = -Math.cos(a * Math.PI / 180);
        let lo = 0, hi = 30;
        for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; put(brush.x + dx * m, brush.y + dy * m, fc); if (gap() > 0.02) hi = m; else lo = m; }
        const pose = put(brush.x + dx * hi, brush.y + dy * hi, fc);
        if (!deployProblems(state, v, mode).length) return pose;
      }
      return null;
    }
    for (const fc of facings) for (let x = 1; x < W; x += 2) for (let y = 1; y < H; y += 2) {
      const pose = put(x, y, fc);
      if (!deployProblems(state, v, mode).length) return pose;
    }
    return null;
  }

  // ---------- Deployment bookkeeping ----------
  const unitsOf = (state, p) => state.unitOrder.map(id => state.units[id]).filter(u => u.owner === p);
  const modeOf = (state, u) => state.setup.declare[u.id] || "deploy";
  const toPlace = (state, p, mode) => unitsOf(state, p).filter(u => modeOf(state, u) === mode && u.status !== "table");

  // Units held in Reserve, deploying with Scout and deploying with Ambush share one limit: together
  // no more than 25% of the army's points (Kevin 2026-12-03, RULINGS #88; it replaces the old
  // exemption for Scout and Ambush units held in Reserve). Units given Scout or Ambush by a Command
  // card count too: the player picks which of them use it, and the rest deploy normally.
  const LIMITED = ["reserve", "scout", "ambush"];
  function reserveCheck(state, p) {
    const pts = unitsOf(state, p).filter(u => LIMITED.includes(modeOf(state, u))).reduce((s, u) => s + (u.stats.points || 0), 0);
    const limit = Math.floor((state.players[p].army.points || 0) * 0.25);
    return { pts, limit, ok: pts <= limit };
  }

  // Next player to act in a deployment stage, or null when the stage is over.
  function nextDeployer(state, stage, justActed) {
    const has = p => toPlace(state, p, stage).length > 0 || (stage === "deploy" && state.setup.byes[p] > 0 && toPlace(state, other(p), stage).length > 0);
    if (stage === "deploy") { const o = other(justActed); if (has(o)) return o; if (has(justActed)) return justActed; return null; }
    // Scouts and Ambushers: one player places all of theirs, then the other.
    if (toPlace(state, justActed, stage).length) return justActed;
    const o = other(justActed);
    return toPlace(state, o, stage).length ? o : null;
  }

  // Move to the next stage that has work, skipping empty ones.
  function advanceFromDeploy(state, from) {
    const order = ["deploy", "scout", "ambush"];
    for (let i = order.indexOf(from) + 1; i < order.length; i++) {
      const stage = order[i], a = toPlace(state, "p1", stage).length, b = toPlace(state, "p2", stage).length;
      if (!a && !b) continue;
      if (a && b) { state.setup.step = stage + "First"; return; }
      state.setup.step = stage; state.setup.turn = a ? "p1" : "p2"; return;
    }
    state.setup.step = "after"; state.setup.turn = null; state.setup.ready = { p1: false, p2: false };
  }

  // Reveal `n` random cards a player did not pick (Spy, Birdmaster). Uses the game's seeded dice.
  function revealUnpicked(state, player, n) {
    const c = state.players[player].cards;
    const pool = c.deck.map((_, i) => i).filter(i => !c.hand.includes(i) && !c.revealed.includes(i));
    const got = [];
    for (let k = 0; k < n && pool.length; k++) {
      const pick = Math.floor(RNG.at(state.rng.seed, state.rng.draws) * pool.length);
      state.rng.draws++;
      got.push(pool.splice(pick, 1)[0]);
    }
    c.revealed.push(...got);
    return got;
  }

  const loseMorale = (state, p, amount, why) => {
    const a = state.players[p].army; a.morale -= amount;
    state.moraleLog.push({ player: p, amount: -amount, why, round: state.round, step: state.setup.step });
  };

  // ---------- Reducer handlers ----------
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const inStep = (s, ...steps) => need(steps.includes(s.setup.step), `Not allowed during ${STEP_TITLES[s.setup.step] || s.setup.step}`);

  const handlers = {
    // Game options, chosen before setup begins. strictMoves: no takebacks while moving (#59-#61).
    "game/options"(s, p) {
      inStep(s, "armies");
      if (p.strictMoves !== undefined) s.options = Object.assign({}, s.options, { strictMoves: !!p.strictMoves });
      if (p.variant) s.options = Object.assign({}, s.options, { variant: Object.assign({}, s.options.variant || {}, p.variant) });
    },
    // Lock both lists and decide the First Player from the points bids (roll-off on a tie).
    "setup/begin"(s) {
      inStep(s, "armies");
      need(s.players.p1.army && s.players.p2.army, s.teams ? "All four players need an army" : "Both players need an army");
      const armyBid = a => Math.min(25, Math.max(0, a.size - a.points));
      // 2v2: each player bids up to 25 points; the team's bid is the sum.
      const bid = p => (s.teams ? mates(s).reduce((t, m) => t + armyBid(s.players[p].members[m].army), 0) : armyBid(s.players[p].army));
      const b = { p1: bid("p1"), p2: bid("p2") };
      s.setup.bids = b;
      if (s.teams) ["p1", "p2"].forEach(p => U.renumberTeam(unitsOf(s, p)));
      if (b.p1 !== b.p2) s.firstPlayer = b.p1 > b.p2 ? "p1" : "p2";
      else {
        let r;
        do { r = RNG.d6(s.rng, 2); s.rng.draws = r.draws; s.setup.rollOff.push({ p1: r.dice[0], p2: r.dice[1] }); } while (r.dice[0] === r.dice[1]);
        s.firstPlayer = r.dice[0] > r.dice[1] ? "p1" : "p2";
      }
      Object.values(s.players).forEach(pl => { pl.cards = { deck: pl.army.deck.slice(), hand: null, played: [], revealed: [] }; });
      s.setup.step = "major";
    },
    // The First Player picks either the type or the location; the other player picks the rest.
    "setup/major"(s, p) {
      inStep(s, "major");
      const m = s.setup.major;
      need(p.what === "type" || p.what === "location", "Choose type or location");
      need(p.what === "type" ? T.MAJOR_TYPES.includes(p.value) : T.MAJOR_LOCATIONS.includes(p.value), "Unknown choice");
      if (!m.decider) { need(p.player === s.firstPlayer, "The First Player chooses first"); m.decider = p.player; m.firstChoice = p.what; }
      else { need(p.player === other(m.decider), "The other player makes the remaining choice"); need(p.what !== m.firstChoice, `The ${m.firstChoice} is already chosen`); }
      m[p.what] = p.value;
      if (m.type && m.location) {
        s.terrain.major = { type: m.type, location: m.location, rect: T.majorRect(s.board, m.location) };
        s.setup.step = "hands";
      }
    },
    // Each player secretly picks 3 of their 6 cards (fewer if the deck is smaller).
    "cards/pickHand"(s, p) {
      inStep(s, "hands");
      const c = s.players[p.player].cards;
      if (s.teams) {
        // Each teammate picks 3 of their own 6; the team's hand is ready when both have.
        need(["a", "b"].includes(p.mate), "Choose which teammate picks");
        const own = mateSlots(s, p.player, p.mate), k = Math.min(3, own.length);
        c.picks = c.picks || { a: null, b: null };
        need(!c.picks[p.mate], "Hand already chosen");
        need(Array.isArray(p.hand) && p.hand.length === k && new Set(p.hand).size === k && p.hand.every(i => own.includes(i)), `Pick ${k} different cards from your own deck`);
        needRequired(s, p.player, p.mate, p.hand);
        c.picks[p.mate] = p.hand.slice().sort((a, b) => a - b);
        if (c.picks.a && c.picks.b) c.hand = c.picks.a.concat(c.picks.b);
        if (s.players.p1.cards.hand && s.players.p2.cards.hand) { s.setup.step = "terrain"; s.setup.terrainTurn = s.firstPlayer; s.setup.passes = 0; }
        return;
      }
      const n = Math.min(3, c.deck.length);
      need(!c.hand, "Hand already chosen");
      need(Array.isArray(p.hand) && p.hand.length === n && new Set(p.hand).size === n && p.hand.every(i => i >= 0 && i < c.deck.length), `Pick ${n} different cards`);
      needRequired(s, p.player, null, p.hand);
      c.hand = p.hand.slice().sort((a, b) => a - b);
      if (s.players.p1.cards.hand && s.players.p2.cards.hand) { s.setup.step = "terrain"; s.setup.terrainTurn = s.firstPlayer; s.setup.passes = 0; }
    },
    "cards/play"(s, p) {
      const why = cardPlayable(s, p.player, p.slot); need(!why, why);
      const cid = s.players[p.player].cards.deck[p.slot], def = SETUP_CARDS[cid], c = card(cid);
      const rec = { slot: p.slot, cardId: cid, step: s.setup.step, round: s.round };
      s.players[p.player].cards.played.push(rec);
      if (def.grant) {
        const ok = grantTargets(s, p.player, def.grant).map(u => u.id);
        const t = p.targets || [];
        need(t.length >= 1 && t.length <= def.grant.max && t.every(id => ok.includes(id)), `Choose up to ${def.grant.max} eligible unit${def.grant.max > 1 ? "s" : ""}`);
        t.forEach(id => { const u = s.units[id]; u.stats.rules.push(def.grant.rule); u.grants = (u.grants || []).concat({ rule: def.grant.rule, card: cid }); if (def.grant.flag) u.grantFlags = (u.grantFlags || []).concat(def.grant.flag); });
        rec.targets = t.slice();
      }
      if (def.effect === "spy") rec.revealed = revealUnpicked(s, other(p.player), 2);
      if (def.effect === "ongoing") s.ongoing.push({ cardId: cid, owner: p.player, until: "end of round 1" });
      if (def.effect === "oblique") {
        s.setup.oblique = { player: p.player, origin: {} };
        unitsOf(s, p.player).filter(u => u.status === "table" && u.order === "closed").forEach(u => { s.setup.oblique.origin[u.id] = { x: u.x, y: u.y, facing: u.facing }; });
      }
      if (def.effect === "swap") {
        const [a, b] = (p.targets || []).map(id => s.units[id]);
        need(a && b && a.id !== b.id && a.owner === p.player && b.owner === p.player && a.status === "table" && b.status === "table", "Choose two of your units on the table");
        const fam = t => t === "Light Warrior" ? ["Warrior", "Skirmishing Warrior", "Light Warrior"] : t === "Light Cavalry" ? ["Cavalry", "Skirmishing Cavalry", "Light Cavalry"] : [t];
        need(fam(a.type).some(t => fam(b.type).includes(t)), "The Serpent Array swaps units of the same unit type");
        const ca = U.centre(a), cb = U.centre(b);
        const move = (u, from, to) => {
          if (u.order === "closed") { u.x = to.x; u.y = to.y; }
          else { u.models.forEach(m => { if (m.x != null) { m.x += to.x - from.x; m.y += to.y - from.y; } }); u.x = to.x; u.y = to.y; }
        };
        move(a, ca, cb); move(b, cb, ca);
        [a, b].forEach(u => { const h = hardProblems(s, u); need(!h.length, `${u.name} would be ${h[0]}`); });
        rec.targets = [a.id, b.id];
      }
      if (def.feature) {
        const opp = other(p.player), oc = s.players[opp].cards;
        const oppMaySap = c.text.startsWith("Obstacle") && oc.deck.some((id, i) => id === "sappers" && !oc.played.some(x => x.slot === i));
        if (oppMaySap) s.setup.pendingObstacle = { player: p.player, slot: p.slot, cardId: cid };
        else s.setup.pendingPlacement = { player: p.player, slot: p.slot, cardId: cid, remaining: T.FEATURES[cid].count };
      } else if (def.when === "terrain") endTerrainTurn(s, false);
    },
    // The opponent answers an Obstacle card: play Sappers (slot) or not (slot null).
    "cards/respond"(s, p) {
      const po = s.setup.pendingObstacle; need(po, "Nothing to respond to");
      need(p.player === other(po.player), "Only the opponent can respond");
      if (p.slot != null) {
        const c = s.players[p.player].cards;
        need(c.hand.includes(p.slot) && c.deck[p.slot] === "sappers" && !c.played.some(x => x.slot === p.slot), "Sappers is not in your hand");
        c.played.push({ slot: p.slot, cardId: "sappers", step: s.setup.step, round: s.round, cancels: po.cardId });
        loseMorale(s, p.player, Math.ceil(s.players[p.player].army.startMorale * 0.1), "Sappers");
        const rec = s.players[po.player].cards.played.find(x => x.slot === po.slot); rec.cancelled = true;
        s.setup.pendingObstacle = null;
        if (s.setup.step === "terrain") endTerrainTurn(s, false);
      } else {
        s.setup.pendingObstacle = null;
        s.setup.pendingPlacement = { player: po.player, slot: po.slot, cardId: po.cardId, remaining: T.FEATURES[po.cardId].count };
      }
    },
    "terrain/place"(s, p) {
      const pp = s.setup.pendingPlacement; need(pp && pp.player === p.player, "No terrain feature to place");
      const f = makeFeature(s, p.player, pp.cardId, p, s.terrain.seq + 1);
      const bad = checkFeature(s, f); need(!bad.length, `${f.name}: ${bad.join("; ")}`);
      s.terrain.seq++; s.terrain.features.push(f);
      pp.remaining--;
      if (pp.remaining <= 0) { s.setup.pendingPlacement = null; if (s.setup.step === "terrain") endTerrainTurn(s, false); }
    },
    "terrain/pass"(s, p) {
      inStep(s, "terrain");
      need(s.setup.terrainTurn === p.player, "Not your terrain turn");
      need(!s.setup.pendingPlacement && !s.setup.pendingObstacle, "Finish the current card first");
      endTerrainTurn(s, true);
    },
    "deploy/declare"(s, p) {
      inStep(s, "declare");
      const u = s.units[p.unit]; need(u, "No such unit");
      need(!s.setup.ready[u.owner], "Already declared ready");
      const ok = ["deploy", "reserve"].concat(u.stats.rules.includes("Scout") ? ["scout"] : [], u.stats.rules.includes("Ambush") ? ["ambush"] : []);
      need(ok.includes(p.mode), `${u.name} cannot use ${p.mode}`);
      s.setup.declare[u.id] = p.mode;
    },
    "setup/ready"(s, p) {
      inStep(s, "declare", "after");
      need(!s.setup.pendingPlacement && !s.setup.pendingObstacle && !(s.setup.oblique && s.setup.oblique.player === p.player), "Finish the current card first");
      if (s.setup.step === "declare") {
        const r = reserveCheck(s, p.player); need(r.ok, `Units in Reserve, Scouting or Ambushing are ${r.pts} pts; together they may be at most ${r.limit} (25% of your army)`);
        need(unitsOf(s, p.player).some(u => modeOf(s, u) === "deploy"), "At least one unit must deploy normally");
      }
      s.setup.ready[p.player] = true;
      if (!(s.setup.ready.p1 && s.setup.ready.p2)) return;
      if (s.setup.step === "declare") {
        const n1 = toPlace(s, "p1", "deploy").length, n2 = toPlace(s, "p2", "deploy").length;
        s.setup.byes = { p1: Math.max(0, n2 - n1), p2: Math.max(0, n1 - n2) };
        s.setup.step = "deployFirst";
      } else {
        s.setup.step = "done"; s.phase = "ready";
        s.setup.oblique = null;
        Object.values(s.units).forEach(u => { if (u.status !== "table") u.status = modeOf(s, u) === "reserve" ? "reserve" : u.status; });
      }
    },
    // The First Player chooses who deploys (or scouts, or ambushes) first.
    "deploy/chooseFirst"(s, p) {
      inStep(s, "deployFirst", "scoutFirst", "ambushFirst");
      need(p.player === s.firstPlayer, "The First Player chooses");
      need(p.first === "p1" || p.first === "p2", "Choose a player");
      const stage = s.setup.step.replace("First", "");
      s.setup.step = stage; s.setup.turn = p.first;
      s.setup.firstBy[stage] = p.first;
    },
    "deploy/bye"(s, p) {
      inStep(s, "deploy"); need(s.setup.turn === p.player, "Not your turn");
      need(!s.setup.pending, "Finish placing your unit first");
      need(s.setup.byes[p.player] > 0, "No Byes left");
      s.setup.byes[p.player]--;
      const n = nextDeployer(s, "deploy", p.player);
      if (n) s.setup.turn = n; else advanceFromDeploy(s, "deploy");
    },
    // #109: a Scouting or Ambushing unit with no legal spot goes into Reserve, even past the 25% limit.
    "deploy/reserve"(s, p) {
      inStep(s, "scout", "ambush"); need(s.setup.turn === p.player, "Not your turn");
      need(!s.setup.pending, "Finish placing your unit first");
      const u = s.units[p.unit], stage = s.setup.step;
      need(u && toPlace(s, p.player, stage).includes(u), "Choose one of your units still to be deployed");
      const at = findSpot(s, u, stage);
      need(!at, at && `${u.name} still has a legal spot, for example ${Math.round(at.x)}″ from the left and ${Math.round(at.y)}″ from the top of the board`);
      s.setup.declare[u.id] = "reserve";
      const n = nextDeployer(s, stage, p.player);
      if (n) s.setup.turn = n; else advanceFromDeploy(s, stage);
    },
    "deploy/confirm"(s, p) {
      inStep(s, "deploy", "scout", "ambush");
      need(s.setup.turn === p.player, "Not your turn");
      const u = s.units[s.setup.pending]; need(u, "Place a unit first");
      const bad = deployProblems(s, u, s.setup.step); need(!bad.length, `${u.name}: ${bad.join("; ")}`);
      s.setup.pending = null;
      u.deployedAs = s.setup.step;
      if ((s.setup.step === "scout" || s.setup.step === "ambush") && u.stats.chars.includes("Birdmaster")) {
        const got = revealUnpicked(s, other(u.owner), 2);
        s.setup.birdmaster.push({ unit: u.id, player: u.owner, revealed: got });
      }
      // Little Mouse: deployed as a Scout, the opponent shows 1 card they did not pick.
      if (s.setup.step === "scout" && u.stats.custom && u.stats.custom["Little Mouse"]) {
        const got = revealUnpicked(s, other(u.owner), 1);
        s.setup.birdmaster.push({ unit: u.id, player: u.owner, revealed: got, littleMouse: true });
      }
      const n = nextDeployer(s, s.setup.step, p.player);
      if (n) s.setup.turn = n; else advanceFromDeploy(s, s.setup.step);
    },
    // Oblique Advance: slide a Closed Order unit up to 3" left or right of where it stood.
    "setup/oblique"(s, p) {
      const ob = s.setup.oblique; need(ob && ob.player === p.player, "Oblique Advance is not in play");
      if (p.done) { s.setup.oblique = null; return; }
      const u = s.units[p.unit], o = ob.origin[p.unit]; need(u && o, "Choose one of your Closed Order units");
      need(Math.abs(p.offset) <= 3 + EPS, "Up to 3″ left or right");
      const r = G.right(o.facing);
      u.x = o.x + r.x * p.offset; u.y = o.y + r.y * p.offset;
      const h = hardProblems(s, u); need(!h.length, `${u.name} would be ${h[0]}`);
    }
  };

  function endTerrainTurn(s, passed) {
    s.setup.passes = passed ? s.setup.passes + 1 : 0;
    if (s.setup.passes >= 2) { s.setup.step = "declare"; s.setup.ready = { p1: false, p2: false }; s.setup.terrainTurn = null; return; }
    s.setup.terrainTurn = other(s.setup.terrainTurn);
  }

  // Placement-related checks used by the generic unit events during setup.
  // Returns an error string, or null if the move is allowed.
  function unitMoveAllowed(s, u, kind) {
    const st = s.setup.step;
    if (st === "armies") return "Begin setup first";
    if (["deploy", "scout", "ambush"].includes(st)) {
      if (u.owner !== s.setup.turn) return "Not your deployment turn";
      if (kind === "place") {
        if (s.setup.pending && s.setup.pending !== u.id) return "Confirm or take back your current unit first";
        if (modeOf(s, u) !== st) return `${u.name} is declared to ${modeOf(s, u) === "reserve" ? "wait in Reserve" : modeOf(s, u)}`;
        return null;
      }
      if (s.setup.pending !== u.id) return "Only the unit you are deploying can move";
      return null;
    }
    return `Units cannot be moved during ${STEP_TITLES[st]}`;
  }

  // Change of Orders and Guard in 2v2, until question 2 in 2V2-PLAN.md is answered.
  const OWN_TOKENS = "In 2v2, choose units of the same player: each teammate has their own Order Tokens";

  return {
    OWN_TOKENS, STEP_TITLES, SETUP_CARDS, handlers, mates, whoName, commander, slotMate, mateSlots, other, card, cardPlayable, requiredSlots, defaultHand, isListCard, grantTargets, people, peopleProblem,
    zone, neutral, shiftInto, placeLimits, modelLimits, shiftToLimits, makeFeature, checkFeature, hardProblems, deployProblems, findSpot, cohesion,
    reserveCheck, toPlace, modeOf, unitMoveAllowed, unitsOf
  };
})();
