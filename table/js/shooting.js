// Shooting (rulebook chapter 16). Pure rules plus the Shooting Step events.
// The player picks a target and a weapon first; only then is anything measured (Golden Rules),
// and a shot that turns out to be out of range, outside the firing arc or blocked is wasted.
window.SYR_SHOOT = (function () {
  const G = SYR_GEOM, U = SYR_UNITS, T = SYR_TERRAIN, C = SYR_COMBAT, M = SYR_MOVE;
  const EPS = 1e-6;
  const need = (c, m) => { if (!c) { const e = new Error(m); e.rule = true; throw e; } };
  const family = t => M.family(t);

  // ---------- Weapons ----------
  // "24″" is a ranged weapon; "6 / 8″" is Length 6 in melee and Range 8; "10" is melee only.
  function parseLR(v) {
    const s = String(v || "").replace(/[”″"]/g, "″");
    let m = /^(\d+)\s*\/\s*(\d+)″$/.exec(s); if (m) return { length: +m[1], range: +m[2] };
    m = /^(\d+)″$/.exec(s); if (m) return { length: null, range: +m[1] };
    m = /^(\d+)$/.exec(s); if (m) return { length: +m[1], range: null };
    return { length: null, range: null };
  }
  const ability = (w, re) => re.exec(w.ability || "");
  const numRule = (w, name) => { const m = new RegExp(name.replace(/[()]/g, "\\$&") + " \\((\\d+)\\)").exec(w.ability || ""); return m ? +m[1] : 0; };

  function rangedWeapons(u) {
    return Object.entries(u.stats.weapons || {}).map(([name, w]) => Object.assign({ name }, w, parseLR(w.length))).filter(w => w.range);
  }

  // Attacks for one model (one chariot or elephant for those types) with this weapon when shooting.
  // Returns { n, note } where note explains free-text abilities the table applied.
  function perModel(u, w) {
    const a = w.ability || "";
    let n = 1, m;
    // "1 attack per Crewman" / "per Rider", with an unconditional "plus 1" if it has one (checked before the plain "1 Attack")
    if ((m = /attacks? per (Crewman|Rider)/i.exec(a))) n = (/Crew/i.test(m[1]) ? (u.crew && u.crew.crew) || 1 : 1 + ((u.crew && u.crew.riders) || 0)) + (/per (?:Crewman|Rider), plus 1(?! if)/i.test(a) ? 1 : 0);
    else if ((m = /(\d+) Attacks? Shooting/i.exec(a))) n = +m[1];
    else if ((m = /^(\d+) Attacks?(?! Melee)\b/i.exec(a))) n = +m[1];
    if (/plus 1 if Shooting/i.test(a)) n += 1;
    if (/plus 1 if (?:the )?unit has (?:a )?Hold Token/i.test(a) && u.tokens.action === "hold") n += 1;
    return n;
  }

  // Models carrying the weapon, given how many models are left.
  // ranks: Closed Order only, count just the first that many ranks (Throwing Weapons).
  function modelsWith(u, wname, ranks) {
    const alive = u.alive != null ? u.alive : u.modelCount;
    // Per-model weapons (kits): the models that carry it, by where they stand.
    if ((u.models || []).some(m => m.kit)) {
      const ms = u.models.filter(m => m.kind === "model").slice(0, alive);
      return ms.filter((m, i) => U.carries(u, m, wname) && !(ranks && u.order === "closed" && u.files && Math.floor(i / u.files) >= ranks)).length;
    }
    const spec = (u.stats.weaponModels || {})[wname] || { kind: "all" };
    const files = u.files || alive;
    if (spec.kind === "front") return Math.min(alive, files);
    if (spec.kind === "rest") return Math.max(0, alive - files);
    if (spec.kind === "odd" || spec.kind === "even") {   // alternate ranks (Nga Tsut), filled from the front
      let n = 0;
      for (let k = spec.kind === "odd" ? 0 : 1; k * files < alive; k += 2) n += Math.min(files, alive - k * files);
      return n;
    }
    if (spec.kind === "count") return Math.min(alive, spec.n);
    return alive;
  }

  // Why a weapon can't shoot right now, or null.
  // Special Shooting Steps this activation: Parthian Shot (after a Feign Retreat), a goaded unit,
  // or a unit Locked in Combat throwing Throwing Weapons from Hold.
  const shotMode = (s, u) => (u.shotMode && u.shotMode.round === s.round ? u.shotMode : null);
  function weaponProblem(s, u, w) {
    const t = u.tokens.action, md = shotMode(s, u);
    const big = ["Chariot", "Elephant"].includes(family(u.type));
    const throwing = /Throwing Weapon/.test(w.ability || "");
    const platformUnit = !!(u.stats.custom && u.stats.custom["Shooting Platform"]);
    if (u.isWarmachine && !(u.models || []).some(m => m.kind === "engine" && m.x != null)) return "its war engine was abandoned (recover one with 2 Engineers in base contact)";
    if (md && md.kind === "locked" && !throwing) return "only Throwing Weapons while Locked in Combat";
    if (md && md.kind === "goaded" && !throwing && !platformUnit) return "goaded: only weapons with no penalty for moving (Throwing Weapons)";
    if (SYR_CARDS.bribed(s, u)) return "Bribed Mercenaries: cannot shoot this round";
    const pn = SYR_CARDS.panoplia(u, w); if (pn) return pn;
    if (u.stats.custom && u.stats.custom["Mule Cart"] && u.lastMove && u.lastMove.round === s.round && u.lastMove.action === "run") return "Mule Cart: cannot shoot in a round it Runs";
    const free = md && (md.kind === "parthian" || md.kind === "bow" || md.kind === "pila");   // Bow of the Kushite King: tokens don't stop it
    if ((t === "run" || t === "flee") && !big && !free) return "cannot shoot with a Run or Flee Action Token";
    if (t === "charge" && !(md && md.kind === "goaded") && !free) return "cannot shoot with a Charge Action Token";
    if (/Wide Attack/.test(w.ability) && u.order === "closed") return "Wide Attack weapons can't be used in Closed Order";
    if (/can only be used with a Hold Action Token/i.test(w.ability) && t !== "hold") return "only with a Hold Action Token";
    if (u.isWarmachine) {
      const eng = u.models.filter(m => m.kind === "engineer"), eng0 = u.models.find(m => m.kind === "engine");
      const near = eng0 ? eng.filter(m => G.polyDistance(G.rectCorners(m.x, m.y, m.w, m.d, m.facing), G.rectCorners(eng0.x, eng0.y, eng0.w, eng0.d, eng0.facing)) <= 1 + EPS).length : 0;
      if (near < 2) return "a war engine needs 2 Engineers within 1″ to shoot";
      if (u.type === "Heavy Warmachine" && u.lastMove && u.lastMove.moved) return "a Heavy Warmachine can move or shoot, not both";
    }
    if (!modelsWith(u, w.name)) return "no models carry it";
    return null;
  }
  function usableWeapons(s, u) { return rangedWeapons(u).map(w => Object.assign(w, { problem: weaponProblem(s, u, w) })); }
  const canShoot = (s, u) => usableWeapons(s, u).some(w => !w.problem);

  // ---------- Geometry ----------
  // Model bases (closed units: the models left, front ranks first).
  function modelPolys(u) {
    if (u.order === "open") return u.models.filter(m => m.x != null).map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
    const alive = u.alive != null ? u.alive : u.modelCount, poses = U.trayModelPoses(u).slice(0, alive);
    return poses.map(p => G.rectCorners(p.x, p.y, u.base.w, u.base.d, u.facing));
  }
  const minDist = (A, B) => { let d = Infinity; A.forEach(a => B.forEach(b => { d = Math.min(d, G.polyDistance(a, b)); })); return d; };

  function segCrossesPoly(a, b, poly) {
    if (G.pointInPoly(a, poly) || G.pointInPoly(b, poly)) return true;
    for (let i = 0; i < poly.length; i++) if (segsIntersect(a, b, poly[i], poly[(i + 1) % poly.length])) return true;
    return false;
  }
  function segsIntersect(p, q, r, t) {
    const o = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const o1 = o(p, q, r), o2 = o(p, q, t), o3 = o(r, t, p), o4 = o(r, t, q);
    return o1 !== o2 && o3 !== o4;
  }
  function lengthInRect(a, b, r) {
    const n = 60; let inside = 0;
    for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) inside++; }
    return Math.hypot(b.x - a.x, b.y - a.y) * inside / (n + 1);
  }

  // Firing Angle: a Closed Order unit only shoots at targets at least partly inside the area
  // between lines at 45° out from its front corners.
  // Firing Angle. Closed Order infantry: targets at least partly inside the front arc (45° lines
  // from the front corners). Mounted Fire (#30, Closed Order Cavalry and Chariots): any target not
  // wholly inside the rear arc (the front arc mirrored). Elevated Crew (Elephants) and Parthian
  // Shot (#31) ignore Firing Angle.
  function arcRule(u) { const fm = family(u.type); return fm === "Elephant" ? "Elevated Crew" : (fm === "Cavalry" || fm === "Chariot") ? "Mounted Fire" : null; }
  function inFiringArc(u, target, ignore) {
    if (u.order !== "closed" || ignore) return true;
    const rule = arcRule(u);
    if (rule === "Elevated Crew") return true;
    const c = G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, u.facing), f = G.forward(u.facing), r = G.right(u.facing), far = 200;
    if (rule === "Mounted Fire") {
      const rear = [c[3], c[2], { x: c[2].x + (-f.x + r.x) * far, y: c[2].y + (-f.y + r.y) * far }, { x: c[3].x + (-f.x - r.x) * far, y: c[3].y + (-f.y - r.y) * far }];
      return U.footprints(target).some(p => p.some(q => !G.pointInPoly(q, rear)));
    }
    const arc = [c[0], c[1], { x: c[1].x + (f.x + r.x) * far, y: c[1].y + (f.y + r.y) * far }, { x: c[0].x + (f.x - r.x) * far, y: c[0].y + (f.y - r.y) * far }];
    return U.footprints(target).some(p => G.polysOverlap(p, arc) || p.some(q => G.pointInPoly(q, arc)));
  }

  // Which arc of a Closed Order target a point is in (lines through opposite corners).
  function arcOf(target, pt) {
    const f = G.forward(target.facing), r = G.right(target.facing), dx = pt.x - target.x, dy = pt.y - target.y;
    const a = dx * r.x + dy * r.y, b = dx * f.x + dy * f.y;
    const sa = Math.abs(a) / (target.tray.w / 2), sb = Math.abs(b) / (target.tray.d / 2);
    if (sb >= sa) return b >= 0 ? "front" : "rear";
    return a >= 0 ? "right" : "left";
  }

  const COVER = ["No Cover", "Light Cover", "Cover", "Heavy Cover"];
  const losCover = f => (f.los === "light" ? 1 : f.los === "cover" ? 2 : 0);

  // Line of fire from one point to another: blocked (with why) or the best Cover it crosses.
  function traceLine(s, shooter, target, a, b, volley, targetPt, skipFeature) {
    const out = { blocked: null, cover: 0, why: [] };
    // Terrain that blocks, Woodland deeper than 6", walls and other cover.
    s.terrain.features.forEach(f => {
      if (f === skipFeature) return;   // shooting at the feature itself (Flaming Ammunition)
      const poly = T.corners(f);
      if (!segCrossesPoly(a, b, poly)) return;
      if (f.los === "blocks") { out.blocked = `blocked by ${f.name}`; return; }
      // A unit in base contact with a wall shoots over it without giving Cover.
      if (f.kind === "wall" && U.footprints(shooter).some(p => G.polyDistance(p, poly) <= 0.02)) return;
      const c = losCover(f); if (c > out.cover) { out.cover = c; out.why.push(`${COVER[c]} from ${f.name}`); }
    });
    const maj = s.terrain.major;
    if (maj && maj.type === "Woodland" && lengthInRect(a, b, maj.rect) > 6 + EPS) out.blocked = "more than 6″ of Woodland";
    // Units in the way.
    s.unitOrder.map(id => s.units[id]).filter(o => o.status === "table" && o.id !== shooter.id && o.id !== target.id).forEach(o => {
      const crosses = U.footprints(o).some(p => segCrossesPoly(a, b, p));
      if (!crosses) return;
      const pyrgos = shooter.stats.custom && shooter.stats.custom["Pýrgos"] && o.order === "closed";   // the crew shoots over Closed Order units
      if (pyrgos) return;
      if (o.owner === shooter.owner) { if (!volley) out.blocked = `blocked by ${o.name} (friendly)`; return; }
      if (o.order === "closed") out.blocked = `blocked by ${o.name}`;
      else if (out.cover < 1) { out.cover = 1; out.why.push(`Light Cover from ${o.name}`); }
    });
    // Cover the target is standing in.
    s.terrain.features.forEach(f => {
      if (!G.pointInPoly(targetPt, T.corners(f))) return;
      const c = f.cover === "light" ? 1 : f.cover === "cover" ? 2 : 0;
      if (c > out.cover) { out.cover = c; out.why.push(`${COVER[c]}: target in ${f.name}`); }
    });
    if (maj && maj.type === "Woodland" && targetPt.x >= maj.rect.x0 && targetPt.x <= maj.rect.x1 && targetPt.y >= maj.rect.y0 && targetPt.y <= maj.rect.y1 && out.cover < 1) { out.cover = 1; out.why.push("Light Cover: target in Woodland"); }
    return out;
  }

  // Best line of fire. Closed Order shooters trace from the tray centre; an Open Order unit picks
  // its Leader (the player's choice, or the model with the best line). The line runs to a Closed
  // Order target's centre, or the closest model of an Open Order target that it can reach.
  function lineOfFire(s, u, target, volley, leader) {
    const from = u.order === "closed" ? [{ x: u.x, y: u.y, i: null }] : u.models.map((m, i) => ({ x: m.x, y: m.y, i })).filter(p => p.x != null && (leader == null || p.i === leader));
    let best = null;
    from.forEach(a => {
      const tos = target.order === "closed" ? [{ x: target.x, y: target.y }] : target.models.filter(m => m.x != null).map(m => ({ x: m.x, y: m.y })).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
      for (const b of tos) {
        const t = traceLine(s, u, target, a, b, volley, b);
        if (t.blocked) { if (!best) best = Object.assign({ from: a, to: b }, t); continue; }
        if (!best || best.blocked || t.cover < best.cover) best = Object.assign({ from: a, to: b }, t);
        break;   // the closest reachable model of the target
      }
    });
    return best;
  }

  // Difficult Terrain under the shooter's centre (no Hold bonus to Accuracy there).
  const inDifficult = (s, u) => M.inDifficult(s, u);

  // ---------- Working out a shot ----------
  // Everything about the shot before dice are rolled: problems, attacks, Accuracy, Strength and why.
  // Shooting into a Melee (Shooting rules): the units Locked together with `t`, itself included.
  function meleeGroup(s, t) {
    const seen = new Set([t.id]), stack = [t];
    while (stack.length) { const x = stack.pop(); SYR_CHARGE.enemiesInContact(s, x).forEach(o => { if (!seen.has(o.id)) { seen.add(o.id); stack.push(o); } }); }
    return [...seen].map(id => s.units[id]).filter(Boolean);
  }
  // A unit may not target an enemy Locked in Combat with friendly units.
  function meleeShotProblem(s, u, t) {
    if (!t || !SYR_CHARGE.locked(s, t)) return null;
    const f = meleeGroup(s, t).find(o => o.owner === u.owner && o.id !== u.id);
    return f ? `${t.name} is Locked in Combat with ${f.name}: no shooting into a Melee with friendly units` : null;
  }
  function plan(s, u, target, wname, opts) {
    opts = opts || {};
    const w = rangedWeapons(u).find(x => x.name === wname);
    const r = { ok: false, fail: null, mods: [], strMods: [], notes: [] };
    if (!w) { r.fail = "That unit has no such ranged weapon"; return r; }
    const prob = weaponProblem(s, u, w); if (prob) { r.fail = prob; return r; }
    if (!target || target.status !== "table" || target.owner === u.owner) { r.fail = "Choose an enemy unit on the table"; return r; }
    const volley = !!opts.volley, aim = !!opts.aim;
    const tookHold = u.tokens.action === "hold" && u.lastMove && u.lastMove.action === "hold" && u.lastMove.round === s.round;
    if (volley && !((M.hasRule(u, "Volley") || (SYR_CARDS.volleyThrow(s, u) && /Throwing Weapon/.test(w.ability))) && tookHold)) { r.fail = "Volley needs the Volley rule and the Hold action this activation"; return r; }
    if (aim && !(M.hasRule(u, "Aim") && tookHold)) { r.fail = "Aim needs the Aim rule and the Hold action this activation"; return r; }
    if (aim && volley) { r.fail = "Aim and Volley can't be used in the same round"; return r; }
    // ...nor one now and the other earlier this round (a unit may shoot more than once: a locked throw, Bow of the Kushite King).
    if (aim && u.volleyRound === s.round) { r.fail = "It used Volley this round: no Aim"; return r; }
    if (volley && u.aimRound === s.round) { r.fail = "It used Aim this round: no Volley"; return r; }
    const throwing = /Throwing Weapon/.test(w.ability);
    const md = shotMode(s, u);
    if (md && md.kind === "parthian" && target.id !== md.target) { r.fail = `Parthian Shot: only at ${s.units[md.target].name}, the unit it Feigned a Retreat from`; return r; }
    const lockedThrow = md && md.kind === "locked";
    if (lockedThrow && !SYR_CHARGE.enemiesInContact(s, u).some(e => e.id === target.id)) { r.fail = "Locked in Combat: only at an enemy unit it is Locked with"; return r; }
    if (lockedThrow && (aim || volley)) { r.fail = "No Aim or Volley while throwing in Melee"; return r; }
    if (!lockedThrow) { const mp = meleeShotProblem(s, u, target); if (mp) { r.fail = mp; return r; } }

    // Range: any model to any model, ignoring trays. Volley adds half the printed range.
    const reach = volley ? w.range * 1.5 : w.range;
    const dist = minDist(modelPolys(u), modelPolys(target));
    r.distance = dist; r.range = reach;
    if (dist > reach + EPS) { r.fail = `out of range (${fmt(dist)}″, range ${fmt(reach)}″)`; return r; }
    const lim = SYR_CARDS.rangeLimit(s);
    if (lim && dist > lim + EPS) { r.fail = `no line of fire beyond ${lim}″ (Weather)`; return r; }
    // Throwing at an enemy it is in base contact with needs no firing arc or line of fire.
    const lof = lockedThrow ? { cover: 0, why: [], from: U.centre(u), to: U.centre(target) } : lineOfFire(s, u, target, volley, u.order === "open" && opts.leader != null && u.models[opts.leader] && u.models[opts.leader].x != null ? +opts.leader : null);
    const parthian = md && md.kind === "parthian";
    if (md && md.kind === "bow" && target.id !== md.target) { r.fail = "Bow of the Kushite King: only at the attacker"; return r; }
    if (md && md.kind === "pila" && target.id !== md.target) { r.fail = "Iacite Pīla: only at the unit it charges"; return r; }
    if (!lockedThrow && !inFiringArc(u, target, parthian)) { r.fail = arcRule(u) === "Mounted Fire" ? "inside its rear arc (Mounted Fire: 45° from the tray's rear corners)" : "outside the firing arc (45° from the tray's front corners)"; return r; }
    if (parthian && u.order === "closed") r.notes.push("Parthian Shot ignores Firing Angle");
    // Shooting Platform: targets within half the printed range ignore On the Move. A goaded unit may
    // only shoot weapons with no penalty for moving: Throwing Weapons, or these at half range (#34).
    const platform = !!(u.stats.custom && u.stats.custom["Shooting Platform"]) && dist <= w.range / 2 + EPS;
    if (md && md.kind === "goaded" && !throwing && !platform) { r.fail = "goaded: only Throwing Weapons, or Shooting Platform weapons within half range"; return r; }
    r.lof = lof;
    if (!lof || lof.blocked) { r.fail = `no line of fire: ${lof ? lof.blocked : "blocked"}`; return r; }

    // Cover, then Pavise, Aim and Volley adjust it by steps.
    let cover = lof.cover;
    lof.why.forEach(x => r.notes.push(x));
    if (target.order === "closed" && SYR_CARDS.holding(s, target) && (target.stats.armor.parts || []).some(p => p.grants.includes("Pavise")) && !M.negatedIn(s, target, "Pavise") && arcOf(target, U.centre(u)) === "front") { cover = Math.min(3, cover + 1); r.notes.push("Pavise planted: one step more Cover from the front"); }
    if (aim || volley) cover = Math.max(0, cover - 1);
    r.cover = cover;

    const add = (list, label, v) => { if (v) list.push({ label, v }); };
    const moved = u.lastMove && u.lastMove.round === s.round && u.lastMove.moved;
    const turned = u.lastMove && u.lastMove.round === s.round && u.lastMove.turned;
    const cm = SYR_CARDS.shootMods(s, u, target, { weapon: w, dist, volley, aim, moved, close: dist <= w.range / 2 + EPS });
    if (SYR_CARDS.flaming(s, u, w)) { cm.noDirectFire = true; r.flaming = true; r.notes.push("Flaming Ammunition: no Direct Fire or Piercing Shot"); }
    cm.acc.forEach(m => add(r.mods, m.label, m.v));
    if (moved && !throwing && !platform && !parthian) add(r.mods, "On the Move", -1);
    else if (moved && platform && !throwing && !parthian) r.notes.push("Shooting Platform: no On the Move penalty within half range");
    if (/Braced Shot/.test(w.ability) && (moved || turned) && !cm.noBraced) add(r.mods, "Braced Shot (moved)", -1);
    const uw = numRule(w, "Unwieldy");
    if (uw && u.order === "open" && (moved || turned)) add(r.mods, `Unwieldy (${uw}) in Open Order`, -uw);
    if (dist <= w.range / 2 + EPS) add(r.mods, "Close Range", 1);
    // Variant noHoldShootBonus: a Hold token's +1 Accuracy is for Melee attacks only.
    if (SYR_CARDS.holding(s, u) && !inDifficult(s, u) && !SYR_STATE.variant(s, "noHoldShootBonus")) add(r.mods, u.tokens.action === "hold" ? "Hold Action Token" : "Othismos (counts as Hold)", 1);
    if (aim) add(r.mods, "Aim", 1);
    if (volley && !cm.noVolleyPenalty) add(r.mods, "Volley", -1);
    const big = ["Chariot", "Elephant"].includes(family(u.type));
    if (big && (u.tokens.action === "run" || u.tokens.action === "flee")) add(r.mods, "Stable Firing", -2);
    else if (md && md.kind === "parthian") add(r.mods, "Parthian Shot", -2);
    if (md && md.kind === "bow") add(r.mods, "Bow of the Kushite King", -2);
    if (lockedThrow) add(r.mods, "Throwing while Locked in Combat", -3);
    add(r.mods, COVER[cover], [0, -1, -2, -2][cover]);
    const tEvasion = target.order === "open" && M.hasRule(target, "Evasion") && target.tokens.action === "run" && !/Ignores Evasion/i.test(w.ability);
    const inMarsh = M.negatedIn(s, target, "Evasion");
    if (tEvasion && !inMarsh) { add(r.mods, "Evasion", -1); if (/Cumbersome/.test(w.ability)) add(r.mods, "Cumbersome against Evasion", -1); }
    if (SYR_CARDS.holding(s, target) && target.stats.rules.includes("Shieldwall") && !M.negatedIn(s, target, "Shieldwall")) add(r.mods, "Shieldwall", -1);
    if (/at -1 Accuracy/i.test(w.ability)) add(r.mods, "Weapon: -1 Accuracy", -1);
    add(r.mods, "Health penalty", u.tokens.accPen || 0);
    SYR_CARDS.accuracyMods(s, u).forEach(m => add(r.mods, m.label, m.v));
    r.accuracy = (+w.accuracy || 0) + r.mods.reduce((a, m) => a + m.v, 0);

    if (volley) add(r.strMods, "Volley", -1);
    add(r.strMods, "Health penalty", u.tokens.strPen || 0);
    if (target.tokens.action === "flee") add(r.strMods, "Target is Fleeing", 1);
    if (target.testudo) add(r.mods, "Testūdō", -2);
    if (md && md.kind === "pila" && md.jts) add(r.mods, "Javelins then Steel", -1);
    else if (md && md.kind === "pila" && !SYR_CARDS.impetus(s, u)) add(r.mods, "Iacite Pīla", -2);
    if (/Direct Fire/.test(w.ability) && !cm.noDirectFire && dist <= w.range * (/Recurve Bow/.test(w.ability) ? 0.5 : 0.25) + EPS) add(r.strMods, "Direct Fire", 1);
    cm.str.forEach(m => add(r.strMods, m.label, m.v));
    r.strength = (+w.strength || 0) + r.strMods.reduce((a, m) => a + m.v, 0);

    // Attacks: each model with the weapon (Throwing Weapons: front two ranks only in Closed
    // Order), plus characters, then Heavy Cover halves them.
    let models = modelsWith(u, w.name, throwing ? 2 : null);
    if (throwing && u.order === "closed") models = Math.min(models, 2 * (u.files || models));
    // A war engine shoots once, however many Engineers crew it (#102).
    const engineShot = !!u.isWarmachine;
    let attacks = (engineShot ? Math.min(models, 1) : models) * perModel(u, w);
    if (engineShot && models > 1) r.notes.push("One war engine: one shot, however many Engineers");
    // Characters' bonus attacks never add a bolt to a war engine (#103).
    const chars = engineShot ? [] : u.stats.chars.filter(c => ["Lead Captain", "Bowmaster", "Volleymaster", "Tribal Leader"].includes(c));
    attacks += chars.length;
    if (chars.length) r.notes.push(`+${chars.length} attack${chars.length > 1 ? "s" : ""} (${chars.join(", ")})`);
    if (cover === 3) { const lost = Math.floor(attacks / 2); attacks -= lost; r.notes.push(`Heavy Cover: ${lost} attacks lost`); }
    r.attacks = attacks; r.models = models;

    // Phalanx: -1 to each die to hit, unless negated.
    const phalanxOn = SYR_CHARGE.phalanxActive(s, target);
    r.hitDieMod = phalanxOn ? 1 : 0;
    if (phalanxOn) r.notes.push("Phalanx: -1 to each hit die");

    r.sunder = numRule(w, "Sunder") + cm.sunder;
    r.saveMods = (/Hooking/.test(w.ability) && ["Cavalry", "Chariot"].includes(family(target.type))) ? 1 : 0;
    r.piercing = target.order === "closed" && !r.flaming ? numRule(w, "Piercing Shot") : 0;
    let sup = numRule(w, "Massive Suppression") || 1;
    if (/Suppression from 1 to 2/i.test(w.ability)) sup = 2;
    if (/Suppression from 1 to the enemy.s Training/i.test(w.ability)) sup = target.stats.training;
    if (cm.suppSet != null) sup = cm.suppSet;   // Scythicon Poison: base Suppression = the target's Training
    if (target.type === "Elephant") { sup *= 2; r.notes.push("Anxious: double Suppression against Elephants"); }
    r.suppressionPerHit = Math.max(0, sup + cm.supp + (md && md.kind === "pila" && SYR_CARDS.impetus(s, u) ? 1 : 0));
    r.visa = !!cm.visa;
    r.noGain = !!u.isWarmachine;
    r.weapon = w;
    r.lasso = (/No Wound roll: instead, for each hit the unit makes 1 bonus Melee attack against that target with its ([^,]+), at -1 Accuracy/i.exec(w.ability || "") || [])[1] || null;
    if (r.lasso) r.notes.push(`No Wound roll: each hit gives a bonus ${r.lasso} attack at -1 Accuracy`);
    else if (/No Wound roll|bonus Melee attack|even if not in base contact|On hit(?!, increase the amount of Morale)/i.test(w.ability)) r.notes.push(`Not automated yet: "${w.ability}"`);
    r.ok = true;
    return r;
  }
  const fmt = v => (Math.round(v * 10) / 10).toString();

  // ---------- Handlers ----------
  function finishShooting(s, u, shot) {
    if (shot && u.stats.custom && u.stats.custom["Concursatio"] && /Soliferr/i.test(shot.weapon) && !SYR_CHARGE.locked(s, u) && u.status === "table") {
      s.turn.concursatio = { unit: u.id, target: shot.target };
    }
    // Throwing from Hold while Locked in Combat: the Hold token is then removed.
    const md = shotMode(s, u);
    if (md && md.kind === "locked" && u.tokens.action === "hold") u.tokens.action = null;
    u.shotMode = null;
    s.turn.shooting = null; SYR_ROUNDS.finishActivation(s, u);
  }

  // Flaming Ammunition: the weapon that burns, and why a feature can't be burnt (null if it can).
  const burnWeapon = (s, u) => usableWeapons(s, u).find(w => !w.problem && SYR_CARDS.flaming(s, u, w));
  function burnProblem(s, u, f) {
    const w = burnWeapon(s, u); if (!w) return "Needs Flaming Ammunition on a Direct Fire or Piercing Shot weapon";
    const poly = T.corners(f), range = w.range || 0;
    const d = Math.min(...U.footprints(u).map(p => G.polyDistance(p, poly)));
    if (d > range + 1e-6) return `${f.name} is out of range (${Math.round(d * 10) / 10}″, range ${range}″)`;
    // #63: the Firing Angle and the normal line-of-fire blocking (no dice, no Cover).
    const asUnit = { id: "__feature", status: "table", order: "closed", x: f.x, y: f.y, facing: f.facing || 0, tray: { w: f.w, d: f.d }, models: [] };
    if (!inFiringArc(u, asUnit, false)) return `${f.name} is outside the firing arc`;
    const tookHold = u.tokens.action === "hold" && u.lastMove && u.lastMove.action === "hold" && u.lastMove.round === s.round;
    const volley = M.hasRule(u, "Volley") && tookHold;
    const from = u.order === "closed" ? [{ x: u.x, y: u.y }] : u.models.filter(m => m.x != null).map(m => ({ x: m.x, y: m.y }));
    const c = { x: f.x, y: f.y };
    const lines = from.map(a => traceLine(s, u, asUnit, a, c, volley, c, f));
    if (lines.every(l => l.blocked)) return `No line of fire: ${lines[0].blocked}`;
    return null;
  }

  const handlers = {
    "unit/shoot"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.shooting === p.unit, "Only the unit in its Shooting Step can shoot");
      const u = s.units[p.unit]; let target = s.units[p.target];
      need(canShoot(s, u), `${u.name} cannot shoot now`);
      need(target && target.status === "table" && target.owner !== u.owner, "Choose an enemy unit on the table");
      const w = rangedWeapons(u).find(x => x.name === p.weapon); need(w, "Choose a ranged weapon");
      const wp = weaponProblem(s, u, w); need(!wp, `${w.name}: ${wp}`);
      const md = shotMode(s, u);
      if (md && md.kind === "parthian") need(target.id === md.target, `Parthian Shot: only at ${s.units[md.target].name}`);
      if (md && md.kind === "locked") need(SYR_CHARGE.enemiesInContact(s, u).some(e => e.id === target.id), "Locked in Combat: only at an enemy it is Locked with");
      // Shooting into a Melee (no friendly units in it): the target is one of its units, at random.
      let into = null;
      if (!(md && md.kind === "locked") && SYR_CHARGE.locked(s, target)) {
        const mp = meleeShotProblem(s, u, target); need(!mp, mp);
        const grp = meleeGroup(s, target);
        if (grp.length > 1) {
          const k = Math.floor(SYR_RNG.at(s.rng.seed, s.rng.draws) * grp.length); s.rng.draws += 1;
          into = { aimed: target.id, units: grp.map(o => o.id), hit: grp[Math.min(k, grp.length - 1)].id };
          target = s.units[into.hit];
        }
      }
      const pl = plan(s, u, target, p.weapon, { aim: p.aim, volley: p.volley, leader: p.leader });
      if (into) pl.notes = [`Shot into a Melee: ${target.name} was picked at random (of ${into.units.map(id => s.units[id].name).join(", ")})`].concat(pl.notes || []);
      const rec = { round: s.round, shooter: u.id, target: target.id, weapon: w.name, aim: !!p.aim, volley: !!p.volley, plan: strip(pl), intoMelee: into || undefined };
      if (pl.ok && p.aim) u.aimRound = s.round;
      if (pl.ok && p.volley) u.volleyRound = s.round;
      s.combatLog = s.combatLog || [];
      if (!pl.ok) { rec.failed = pl.fail; s.combatLog.push(rec); finishShooting(s, u); return; }
      const res = C.attack(s, { kind: "shoot", from: U.centre(u), armorBonus: SYR_CARDS.armorBonus(s, target), armorBonusWhy: "Synaspismos", attacks: pl.attacks, accuracy: pl.accuracy, strength: pl.strength, profileStrength: +w.strength,
        hitDieMod: pl.hitDieMod, sunder: pl.sunder, saveMods: pl.saveMods, extraHitsPerHit: pl.piercing, suppressionPerHit: pl.suppressionPerHit, target, noGain: pl.noGain, noWound: !!pl.lasso });
      Object.assign(rec, res);
      // Kamanda: for each hit, a bonus Melee attack with the named weapon at -1 Accuracy, even if not in base contact.
      const bw = pl.lasso && res.hits && (u.stats.weapons || {})[pl.lasso.trim()];
      if (bw) {
        // #56: normal Melee attacks (the attacker's Melee modifiers, Gain/Lose; the target saves as in Melee), not First Blood.
        const am = SYR_MELEE.meleeAccMods(s, u, target).concat({ label: "Kamanda", v: -1 }), sm = SYR_MELEE.meleeStrMods(s, u, target);
        const r2 = C.attack(s, { kind: "melee", attacks: res.hits, accuracy: (+bw.accuracy || 0) + am.reduce((a, m) => a + m.v, 0), strength: (+bw.strength || 0) + sm.reduce((a, m) => a + m.v, 0), profileStrength: +bw.strength,
          sunder: numRule(bw, "Sunder"), target, from: U.centre(u), armorBonus: SYR_CARDS.armorBonus(s, target), armorBonusWhy: "Synaspismos", noGain: !!u.isWarmachine });
        rec.bonus = Object.assign(r2, { weapon: pl.lasso.trim(), accMods: am, strMods: sm });
        res.damage += r2.damage; rec.damage = res.damage;
      }
      if (res.suppression) SYR_ROUNDS.loseMorale(s, target.owner, res.suppression, `Suppression on ${target.name}`);
      if (pl.flaming) { const fn = SYR_CARDS.afterFlamingHit(s, u, target, res); if (fn) rec.flaming = fn; }
      // Syrízousa Molybdís: +1 Army Morale lost for each pair of hits with the Sphendónē.
      if (SYR_CARDS.custom(u, "Syrízousa Molybdís") && /Sphend/i.test(w.name) && res.hits >= 2) { const x = Math.floor(res.hits / 2); SYR_ROUNDS.loseMorale(s, target.owner, x, `Syrízousa Molybdís (${u.name})`); rec.whistling = x; }
      if (pl.visa && res.damage) { target.tokens.break += res.damage; rec.visa = res.damage; }   // Visa: a Break Token per damaging Hit
      rec.result = C.applyDamage(s, target, res.damage, `shot by ${u.name}`);
      s.combatLog.push(rec);
      // Bow of the Kushite King: after an enemy resolves a Shooting attack against a friendly unit.
      SYR_CARDS.trigger(s, target.owner, ["bow-of-the-kushite-king"], { attacker: u.id, target: target.id });
      u.lastShot = { round: s.round, target: target.id, weapon: w.name };
      finishShooting(s, u, { weapon: w.name, target: target.id });
    },
    // Concursatio: move up to 2" directly away from the target (or stay).
    "unit/concursatio"(s, p) {
      const c = s.turn && s.turn.concursatio; need(c && c.unit === p.unit, "No Concursatio move to make");
      const u = s.units[c.unit], t = s.units[c.target];
      if (p.dist > 0 && t) {
        const a = U.centre(t), b = U.centre(u), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, v = { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
        const before = U.footprints(u), d = SYR_SPECIAL.furthest(s, u, v, Math.min(2, +p.dist), {});
        if (u.order === "closed") { u.x += v.x * d; u.y += v.y * d; } else { u.models.forEach(m => { if (m.x != null) { m.x += v.x * d; m.y += v.y * d; } }); const cc = U.centre(u); u.x = cc.x; u.y = cc.y; }
        M.applyHazards(s, u, before, U.footprints(u), "Concursatio");
        c.moved = d;
      }
      s.turn.concursatio = null;
    },
    // Flaming Ammunition: shoot a Flammable Obstacle within range and line of fire to burn it.
    "unit/burnFeature"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.shooting === p.unit, "Only the unit in its Shooting Step can shoot");
      const u = s.units[p.unit], f = s.terrain.features.find(x => x.id === p.feature);
      need(f && SYR_CARDS.burnable(f), "Choose a Flammable Obstacle");
      const why = burnProblem(s, u, f); need(!why, why);
      s.combatLog = s.combatLog || []; s.combatLog.push({ round: s.round, shooter: u.id, feature: f.id, weapon: why === null ? burnWeapon(s, u).name : "", burn: SYR_CARDS.burn(s, f) });
      finishShooting(s, u, null);
    },
    "unit/holdFire"(s, p) {
      need(s.phase === "activation" && s.turn && s.turn.shooting === p.unit, "Only the unit in its Shooting Step can skip it");
      finishShooting(s, s.units[p.unit]);
    }
  };
  const strip = pl => ({ fail: pl.fail, distance: pl.distance, range: pl.range, cover: pl.cover, mods: pl.mods, strMods: pl.strMods, notes: pl.notes, accuracy: pl.accuracy, strength: pl.strength, attacks: pl.attacks, models: pl.models,
    lof: pl.lof ? { from: pl.lof.from, to: pl.lof.to, blocked: pl.lof.blocked } : null });

  return { handlers, meleeGroup, meleeShotProblem, burnProblem, shotMode, arcRule, parseLR, rangedWeapons, usableWeapons, canShoot, plan, perModel, modelsWith, inFiringArc, lineOfFire, arcOf, COVER };
})();
