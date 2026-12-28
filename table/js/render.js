// Canvas drawing for the table. Reads state, never changes it.
window.SYR_RENDER = (function () {
  const G = SYR_GEOM, U = SYR_UNITS;

  // Camera: `zoom` is screen pixels per inch; (x, y) is the board point at the canvas top-left.
  function createCamera() { return { x: -2, y: -2, zoom: 14 }; }
  const toScreen = (cam, p) => ({ x: (p.x - cam.x) * cam.zoom, y: (p.y - cam.y) * cam.zoom });
  const toBoard = (cam, p) => ({ x: p.x / cam.zoom + cam.x, y: p.y / cam.zoom + cam.y });

  function fit(cam, board, w, h) {
    const pad = 3;
    cam.zoom = Math.min(w / (board.w + pad * 2), h / (board.h + pad * 2));
    cam.x = -pad - (w / cam.zoom - board.w - pad * 2) / 2;
    cam.y = -pad - (h / cam.zoom - board.h - pad * 2) / 2;
  }
  function zoomAt(cam, screenPt, factor) {
    const before = toBoard(cam, screenPt);
    cam.zoom = Math.max(4, Math.min(200, cam.zoom * factor));
    const after = toBoard(cam, screenPt);
    cam.x += before.x - after.x; cam.y += before.y - after.y;
  }

  // Text at a fixed screen size. Drawing a tiny font in board units and letting the transform
  // scale it up makes browsers drop it at some zoom levels, so draw at the real pixel size instead.
  // Text and token sizes follow the table's Text size setting (view.uiScale), set in draw().
  let SC = 1;
  function text(ctx, str, x, y, px, size, o) {
    o = o || {}; size *= SC;
    ctx.save(); ctx.translate(x, y); if (o.rotate) ctx.rotate(o.rotate); ctx.scale(px, px);
    ctx.font = `${o.weight || 600} ${size}px ${o.family || '"IBM Plex Sans", sans-serif'}`;
    ctx.textAlign = o.align || "center"; ctx.textBaseline = o.baseline || "middle";
    if (o.bg) { const w = ctx.measureText(str).width, a = o.align === "left" ? 0 : o.align === "right" ? -w : -w / 2; ctx.fillStyle = o.bg; ctx.fillRect(a - 3, -size * 0.65, w + 6, size * 1.3); }
    ctx.fillStyle = o.color || COLORS.text; ctx.fillText(str, 0, 0);
    ctx.restore();
  }
  // Width of a string at a screen size, in board inches.
  function textWidth(ctx, str, px, size, weight) { size *= SC; ctx.save(); ctx.font = `${weight || 600} ${size}px "IBM Plex Sans", sans-serif`; const w = ctx.measureText(str).width * px; ctx.restore(); return w; }

  const COLORS = {
    bg: "#d9d2c2", felt: "#c8c09a", feltEdge: "#8b8160", grid: "rgba(60,50,30,0.10)", grid6: "rgba(60,50,30,0.22)",
    zone: { p1: "rgba(155,59,42,0.10)", p2: "rgba(45,90,123,0.10)" }, text: "#2b2418",
    overlap: "#e01b1b", select: "#f4c20d"
  };

  // The side's colour, or in 2v2 the colour of the teammate who commands the unit.
  const unitColor = (state, u) => { const pl = state.players[u.owner]; return u.mate && pl.members ? pl.members[u.mate].color : pl.color; };
  function draw(ctx, view) {
    const { state, cam, selection, ghost, hover, dpr } = view;
    SC = view.uiScale || 1;
    const W = ctx.canvas.width / dpr, H = ctx.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, W, H);

    // Board space from here: 1 unit = 1 inch.
    ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, -cam.x * cam.zoom * dpr, -cam.y * cam.zoom * dpr);
    const px = 1 / cam.zoom;   // one screen pixel, in inches
    const b = state.board;

    ctx.fillStyle = COLORS.felt; ctx.fillRect(0, 0, b.w, b.h);
    // Deployment zones
    Object.values(state.players).forEach(pl => {
      ctx.fillStyle = COLORS.zone[pl.id];
      if (pl.edge === "bottom") ctx.fillRect(0, b.h - b.deployDepth, b.w, b.deployDepth);
      else ctx.fillRect(0, 0, b.w, b.deployDepth);
    });
    // Major Terrain and ground features sit under the grid; other features go on top of it.
    const T = SYR_TERRAIN, terr = state.terrain || { features: [] };
    if (terr.major) {
      const r = terr.major.rect;
      ctx.fillStyle = T.COLORS[terr.major.type]; ctx.globalAlpha = 0.85; ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); ctx.globalAlpha = 1;
      ctx.save(); ctx.beginPath(); ctx.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); ctx.clip(); texture(ctx, r, terr.major.type, px); ctx.restore();
      text(ctx, terr.major.type.toUpperCase(), (r.x0 + r.x1) / 2, b.h / 2, px, 16, { rotate: -Math.PI / 2, family: "Marcellus, serif", color: "rgba(40,30,20,0.45)" });
    }
    terr.features.filter(T.isGround).forEach(f => drawFeature(ctx, f, px));
    // Grid: 1" faint when zoomed in, 6" always
    if (cam.zoom >= 9) gridLines(ctx, b, 1, COLORS.grid, px);
    gridLines(ctx, b, 6, COLORS.grid6, px * 1.2);
    // Centre line
    ctx.strokeStyle = "rgba(60,50,30,0.35)"; ctx.lineWidth = px * 1.5; ctx.setLineDash([px * 6, px * 4]);
    ctx.beginPath(); ctx.moveTo(0, b.h / 2); ctx.lineTo(b.w, b.h / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.feltEdge; ctx.lineWidth = px * 2; ctx.strokeRect(0, 0, b.w, b.h);

    // Edge rulers every 6"
    const mono = { family: '"IBM Plex Mono", monospace', weight: 400 };
    for (let i = 0; i <= b.w; i += 6) text(ctx, i + "″", i, -4 * px, px, 11, Object.assign({ baseline: "bottom" }, mono));
    for (let i = 0; i <= b.h; i += 6) text(ctx, i + "″", -5 * px, i, px, 11, Object.assign({ align: "right" }, mono));

    terr.features.filter(f => !T.isGround(f)).forEach(f => drawFeature(ctx, f, px));
    if (view.featureGhost) drawFeature(ctx, view.featureGhost.f, px, { ghost: true, bad: view.featureGhost.bad });
    // Highlight the deployment zone of the player whose turn it is
    if (view.activeZone) { const z = view.activeZone; ctx.strokeStyle = "rgba(244,194,13,0.9)"; ctx.lineWidth = 3 * px; ctx.setLineDash([px * 8, px * 5]); ctx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); ctx.setLineDash([]); }

    // Planned move: the swept path under the units, the starting outline on top.
    const plan = view.plan;
    if (plan) {
      ctx.fillStyle = plan.bad ? "rgba(224,27,27,0.10)" : "rgba(244,194,13,0.16)";
      plan.sweeps.forEach(p => { poly(ctx, p); ctx.fill(); });
    }

    // Units
    const overlaps = view.overlaps || new Set();
    state.unitOrder.forEach(id => {
      const u = state.units[id];
      if (u.status !== "table") return;
      drawUnit(ctx, u, unitColor(state, u), px, { selected: selection === id, hover: hover === id, overlap: overlaps.has(id), drag: view.dragId === id ? view.dragPose : null });
    });
    if (ghost) drawUnit(ctx, ghost.unit, unitColor(state, ghost.unit), px, { ghost: true, overlap: ghost.overlap });
    // Line of fire of the latest shot.
    if (view.shotLine) {
      const l = view.shotLine;
      ctx.save(); ctx.strokeStyle = l.failed ? "rgba(120,120,120,0.8)" : "rgba(179,38,30,0.85)"; ctx.lineWidth = 2 * px; ctx.setLineDash([px * 6, px * 4]);
      ctx.beginPath(); ctx.moveTo(l.from.x, l.from.y); ctx.lineTo(l.to.x, l.to.y); ctx.stroke(); ctx.restore();
    }
    if (plan && plan.start) {
      ctx.save(); ctx.setLineDash([px * 5, px * 4]); ctx.strokeStyle = "rgba(30,20,10,0.75)"; ctx.lineWidth = 1.5 * px;
      U.footprints(plan.start).forEach(p => { poly(ctx, p); ctx.stroke(); });
      ctx.restore();
    }
    // The Open Order model picked to turn on its own (Q / E).
    if (plan && plan.selModel) {
      const su = state.units[plan.selModel.unit], m = su && su.models[plan.selModel.i];
      if (m && m.x != null) { ctx.save(); ctx.strokeStyle = "rgba(230,170,20,0.95)"; ctx.lineWidth = 2.5 * px; poly(ctx, G.rectCorners(m.x, m.y, m.w + 0.12, m.d + 0.12, m.facing)); ctx.stroke(); ctx.restore(); }
    }
  }

  // Simple deterministic speckle so each Major Terrain type reads at a glance. Drawn once into an
  // offscreen image per type and size (redrawing every stone each frame made the board laggy), then
  // copied in; the caller clips it to the terrain's shape.
  const TEX_RES = 24;   // texture pixels per inch
  const texCache = new Map();
  function texture(ctx, r, type, px) {
    const marks = { "Sand": ["rgba(150,120,60,0.35)", 0.08, 0.6], "Stony Plain": ["rgba(70,65,55,0.55)", 0.22, 1.1], "Marsh": ["rgba(40,80,70,0.5)", 0.1, 0.9], "Woodland": ["rgba(30,60,25,0.6)", 0.45, 1.6] }[type];
    if (!marks) return;
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (w <= 0 || h <= 0) return;
    const key = `${type}:${w.toFixed(2)}x${h.toFixed(2)}`;
    let img = texCache.get(key);
    if (!img) {
      img = document.createElement("canvas");
      img.width = Math.max(1, Math.ceil(w * TEX_RES)); img.height = Math.max(1, Math.ceil(h * TEX_RES));
      const c2 = img.getContext("2d"); c2.scale(TEX_RES, TEX_RES);
      const [col, size, step] = marks;
      c2.fillStyle = col;
      let k = 7;
      for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
        k = (k * 9301 + 49297) % 233280; const j = k / 233280;
        const cx = x + (j - 0.5) * step * 0.7, cy = y + (((k * 7) % 100) / 100 - 0.5) * step * 0.7;
        c2.beginPath();
        if (type === "Marsh") c2.fillRect(cx - size * 2, cy, size * 4, size * 0.6);
        else { c2.arc(cx, cy, size * (0.6 + j * 0.8), 0, Math.PI * 2); c2.fill(); }
      }
      if (texCache.size > 60) texCache.clear();
      texCache.set(key, img);
    }
    ctx.drawImage(img, r.x0, r.y0, w, h);
  }

  function drawFeature(ctx, f, px, o) {
    o = o || {};
    const T = SYR_TERRAIN, c = T.corners(f);
    ctx.save();
    if (o.ghost) ctx.globalAlpha = 0.6;
    let fill;
    if (f.kind === "ground") fill = T.COLORS.ground[f.ground] || "rgba(200,190,150,0.6)";
    else if (f.kind === "wall") fill = T.COLORS.wall;
    else if (f.kind === "trench") fill = T.COLORS.trench;
    else if (f.kind === "marker") fill = f.cardId === "lilia" ? T.COLORS.lilia : T.COLORS.marker;
    else fill = /Brush/.test(f.name) ? T.COLORS.brush : T.COLORS.impass;
    poly(ctx, c); ctx.fillStyle = fill; ctx.fill();
    if (f.kind === "ground" && f.ground && f.ground !== "Prepared" && f.ground !== "Road") {
      // Texture the piece in its own (unrotated) frame, clipped to its shape, so nothing spills over.
      ctx.save(); poly(ctx, c); ctx.clip();
      ctx.translate(f.x, f.y); ctx.rotate(G.rad(f.facing || 0));
      texture(ctx, { x0: -f.w / 2, y0: -f.d / 2, x1: f.w / 2, y1: f.d / 2 }, f.ground, px);
      ctx.restore();
    }
    poly(ctx, c); ctx.strokeStyle = o.bad ? COLORS.overlap : "rgba(30,20,10,0.8)"; ctx.lineWidth = (o.bad ? 2.5 : 1) * px; ctx.setLineDash(f.kind === "ground" ? [px * 4, px * 3] : []); ctx.stroke(); ctx.setLineDash([]);
    if (f.facingEnemy) { ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke(); }
    if (Math.max(f.w, f.d) >= 1.5) {
      const name = f.name.replace(/ \(.*\)$/, "");
      text(ctx, name, f.x, f.y, px, 10, { color: f.kind === "ground" ? "rgba(40,30,20,0.75)" : "rgba(250,246,236,0.9)", rotate: f.d > f.w * 2 ? -Math.PI / 2 + G.rad(f.facing) : G.rad(f.facing) });
    }
    ctx.restore();
  }

  function gridLines(ctx, b, step, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = step; x < b.w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, b.h); }
    for (let y = step; y < b.h; y += step) { ctx.moveTo(0, y); ctx.lineTo(b.w, y); }
    ctx.stroke();
  }

  function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); }

  function drawUnit(ctx, u, color, px, o) {
    ctx.save();
    if (o.ghost) ctx.globalAlpha = 0.55;
    const outline = o.overlap ? COLORS.overlap : o.selected ? COLORS.select : "rgba(20,15,10,0.85)";
    const lw = (o.selected || o.overlap ? 2.5 : 1.2) * px;

    if (u.order === "closed") {
      const c = G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, u.facing);
      // Tray body
      poly(ctx, c); ctx.fillStyle = color; ctx.fill();
      // Base grid: files across, ranks deep
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = px;
      const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      ctx.beginPath();
      for (let f = 1; f < u.files; f++) { const a = lerp(c[0], c[1], f / u.files), b = lerp(c[3], c[2], f / u.files); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      for (let r = 1; r < u.ranks; r++) { const a = lerp(c[0], c[3], r / u.ranks), b = lerp(c[1], c[2], r / u.ranks); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      poly(ctx, c); ctx.strokeStyle = outline; ctx.lineWidth = lw; ctx.stroke();
      // Front edge
      ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 3 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke();
      kitMarks(ctx, u, px, U.trayModelPoses(u));
      label(ctx, u, G.bounds(c), px, u.tray.w, o.selected || o.hover);
    } else {
      u.models.forEach(m => {
        if (m.x == null) return;
        const c = G.rectCorners(m.x, m.y, m.w, m.d, m.facing);
        poly(ctx, c); ctx.fillStyle = m.kind === "engine" ? shade(color) : color; ctx.fill();
        ctx.strokeStyle = outline; ctx.lineWidth = lw * 0.8; ctx.stroke();
        ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke();
      });
      kitMarks(ctx, u, px, u.models);
      const ce = U.centre(u);
      if (ce) { const bb = G.bounds(U.footprints(u).flat()); label(ctx, u, bb, px, Math.max(1.5, bb.x1 - bb.x0), o.selected || o.hover); }
    }
    if (!o.ghost) tokens(ctx, u, px);
    ctx.restore();
  }

  // Mixed Units with per-model weapons: a short label on each base (Te, Mā, Qua...) once the
  // bases are big enough on screen. poses: where each model stands, in the order of u.models.
  function kitMarks(ctx, u, px, poses) {
    if (!(u.models || []).some(m => m.kit) || !u.base || u.base.w / px < 16 * SC) return;
    const L = U.kitLabels(u);
    u.models.forEach((m, i) => {
      const p = poses[i], k = U.kitMain(u, m);
      if (!p || p.x == null || m.kind !== "model") return;
      text(ctx, k ? L[k] : "·", p.x, p.y, px, 9, { weight: 700, color: "#fff" });
    });
  }

  // Action Token (R / C / H / F) and Break Tokens, as small badges by the unit's front-right.
  const TOKEN = { run: ["R", "#3b6ea8"], charge: ["C", "#b3261e"], hold: ["H", "#2f7a35"], flee: ["F", "#6b4a8a"] };
  function tokens(ctx, u, px) {
    const t = u.tokens || {}, list = [];
    // Order Token: face down (no number) until it is flipped in the Activation Phase.
    if (t.order != null) list.push(t.orderUp ? [`${t.order}`, "#2b2418", "order"] : ["", "#5d5141", "order"]);
    if (t.action && TOKEN[t.action]) list.push(TOKEN[t.action]);
    if (t.break) list.push([`${t.break}`, "#7a5a1a", "break"]);
    if (!list.length) return;
    const fp = U.footprints(u); if (!fp.length) return;
    const bb = G.bounds(fp.flat());
    const r = 7 * px * SC;
    list.forEach(([txt, col, kind], i) => {
      const x = bb.x1 + r * 0.6, y = bb.y0 + r + i * r * 2.3;
      ctx.beginPath();
      if (kind === "break") { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
      else if (kind === "order") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
      else ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2 * px; ctx.stroke();
      if (txt) text(ctx, txt, x, kind === "break" ? y + r * 0.25 : y, px, 9, { weight: 700, color: "#fff" });
    });
  }

  function shade(hex) {
    const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * 0.6));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  // Name label just below the unit (not on top of its models), cut down to the unit's width
  // unless the unit is selected or hovered.
  function label(ctx, u, bb, px, maxW, full) {
    const size = full ? 11 : 10;
    let s = u.name;
    if (!full) {
      while (s.length > 1 && textWidth(ctx, s, px, size) > maxW + 6 * px) s = s.slice(0, -1);
      if (s !== u.name) s = s.length > 2 ? s.slice(0, -1) + "…" : "";
      if (!s) return;
    }
    text(ctx, s, (bb.x0 + bb.x1) / 2, bb.y1 + 9 * px * SC, px, size, { bg: full ? "rgba(250,246,236,0.92)" : "rgba(250,246,236,0.6)" });
  }

  return { createCamera, toScreen, toBoard, fit, zoomAt, draw, unitColor };
})();
