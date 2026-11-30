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

  const COLORS = {
    bg: "#d9d2c2", felt: "#c8c09a", feltEdge: "#8b8160", grid: "rgba(60,50,30,0.10)", grid6: "rgba(60,50,30,0.22)",
    zone: { p1: "rgba(155,59,42,0.10)", p2: "rgba(45,90,123,0.10)" }, text: "#2b2418",
    overlap: "#e01b1b", select: "#f4c20d"
  };

  function draw(ctx, view) {
    const { state, cam, selection, ghost, hover, dpr } = view;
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
      texture(ctx, r, terr.major.type, px);
      ctx.save(); ctx.translate((r.x0 + r.x1) / 2, b.h / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "rgba(40,30,20,0.45)"; ctx.font = `600 ${16 * px}px Marcellus, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(terr.major.type.toUpperCase(), 0, 0); ctx.restore();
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
    ctx.fillStyle = COLORS.text; ctx.font = `${11 * px}px "IBM Plex Mono", monospace`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    for (let i = 0; i <= b.w; i += 6) ctx.fillText(i + "″", i, -4 * px);
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (let i = 0; i <= b.h; i += 6) ctx.fillText(i + "″", -5 * px, i);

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
      drawUnit(ctx, u, state.players[u.owner].color, px, { selected: selection === id, hover: hover === id, overlap: overlaps.has(id), drag: view.dragId === id ? view.dragPose : null });
    });
    if (ghost) drawUnit(ctx, ghost.unit, state.players[ghost.unit.owner].color, px, { ghost: true, overlap: ghost.overlap });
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
  }

  // Simple deterministic speckle so each Major Terrain type reads at a glance.
  function texture(ctx, r, type, px) {
    const marks = { "Sand": ["rgba(150,120,60,0.35)", 0.08, 0.6], "Stony Plain": ["rgba(70,65,55,0.55)", 0.22, 1.1], "Marsh": ["rgba(40,80,70,0.5)", 0.1, 0.9], "Woodland": ["rgba(30,60,25,0.6)", 0.45, 1.6] }[type];
    if (!marks) return;
    const [col, size, step] = marks;
    ctx.fillStyle = col;
    let k = 7;
    for (let y = r.y0 + step / 2; y < r.y1; y += step) for (let x = r.x0 + step / 2; x < r.x1; x += step) {
      k = (k * 9301 + 49297) % 233280; const j = k / 233280;
      const cx = x + (j - 0.5) * step * 0.7, cy = y + (((k * 7) % 100) / 100 - 0.5) * step * 0.7;
      ctx.beginPath();
      if (type === "Marsh") ctx.fillRect(cx - size * 2, cy, size * 4, size * 0.6);
      else { ctx.arc(cx, cy, size * (0.6 + j * 0.8), 0, Math.PI * 2); ctx.fill(); }
    }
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
    if (f.kind === "ground" && f.ground) texture(ctx, G.bounds(c), f.ground === "Prepared" || f.ground === "Road" ? null : f.ground, px);
    poly(ctx, c); ctx.strokeStyle = o.bad ? COLORS.overlap : "rgba(30,20,10,0.8)"; ctx.lineWidth = (o.bad ? 2.5 : 1) * px; ctx.setLineDash(f.kind === "ground" ? [px * 4, px * 3] : []); ctx.stroke(); ctx.setLineDash([]);
    if (f.facingEnemy) { ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke(); }
    if (Math.max(f.w, f.d) >= 1.5) {
      ctx.fillStyle = f.kind === "ground" ? "rgba(40,30,20,0.75)" : "rgba(250,246,236,0.9)";
      ctx.font = `600 ${10 * px}px "IBM Plex Sans", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const name = f.name.replace(/ \(.*\)$/, "");
      ctx.save(); ctx.translate(f.x, f.y); if (f.d > f.w * 2) ctx.rotate(-Math.PI / 2 + G.rad(f.facing)); else ctx.rotate(G.rad(f.facing));
      ctx.fillText(name, 0, 0); ctx.restore();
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
      label(ctx, u, { x: u.x, y: u.y }, px, u.tray.w, o.selected || o.hover);
    } else {
      u.models.forEach(m => {
        if (m.x == null) return;
        const c = G.rectCorners(m.x, m.y, m.w, m.d, m.facing);
        poly(ctx, c); ctx.fillStyle = m.kind === "engine" ? shade(color) : color; ctx.fill();
        ctx.strokeStyle = outline; ctx.lineWidth = lw * 0.8; ctx.stroke();
        ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke();
      });
      const ce = U.centre(u);
      if (ce) { const bb = G.bounds(u.models.filter(m => m.x != null)); label(ctx, u, ce, px, Math.max(1.5, bb.x1 - bb.x0 + u.base.w), o.selected || o.hover); }
    }
    if (!o.ghost) tokens(ctx, u, px);
    ctx.restore();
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
    const r = 7 * px;
    list.forEach(([txt, col, kind], i) => {
      const x = bb.x1 + r * 0.6, y = bb.y0 + r + i * r * 2.3;
      ctx.beginPath();
      if (kind === "break") { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
      else if (kind === "order") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
      else ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2 * px; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `700 ${9 * px}px "IBM Plex Sans", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(txt, x, kind === "break" ? y + r * 0.25 : y);
    });
  }

  function shade(hex) {
    const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * 0.6));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  // Name label, cut down to fit the unit's width unless the unit is selected or hovered.
  function label(ctx, u, at, px, maxW, full) {
    const fs = 11 * px;
    ctx.font = `600 ${fs}px "IBM Plex Sans", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let text = u.name;
    if (!full) {
      while (text.length > 1 && ctx.measureText(text).width > maxW - 4 * px) text = text.slice(0, -1);
      if (text !== u.name) text = text.length > 2 ? text.slice(0, -1) + "…" : "";
      if (!text) return;
    }
    const w = ctx.measureText(text).width;
    ctx.fillStyle = "rgba(250,246,236,0.85)"; ctx.fillRect(at.x - w / 2 - 3 * px, at.y - fs * 0.65, w + 6 * px, fs * 1.3);
    ctx.fillStyle = COLORS.text; ctx.fillText(text, at.x, at.y);
  }

  return { createCamera, toScreen, toBoard, fit, zoomAt, draw };
})();
