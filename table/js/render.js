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

  // Page colours follow the list builder's, light and dark. Ground colours are muted so units stand out.
  const LIGHT = {
    bg: "#e2e6df", frame: "#7d6238", frameHi: "#b08d57", ruler: "#5d6862", shadow: "rgba(20,24,20,0.30)",
    ground: { Field: "#c9cc9f", Sand: "#e6d5a3", "Stony Plain": "#c2bdb0", Marsh: "#a3ba9b", Woodland: "#92ab75", Prepared: "#dacca3", Road: "#d6c297", Caltrops: "#b0a893" },
    grid: "rgba(30,38,26,0.09)", grid6: "rgba(30,38,26,0.24)", centre: "rgba(30,38,26,0.5)", edge: "rgba(35,32,22,0.75)", name: "rgba(32,34,24,0.55)"
  };
  const DARK = {
    bg: "#101413", frame: "#4b3a22", frameHi: "#8a6a3c", ruler: "#9aa49e", shadow: "rgba(0,0,0,0.42)",
    ground: { Field: "#8f9670", Sand: "#b0a074", "Stony Plain": "#928e82", Marsh: "#71897a", Woodland: "#6a8156", Prepared: "#a3986f", Road: "#a29268", Caltrops: "#857f72" },
    grid: "rgba(0,0,0,0.12)", grid6: "rgba(0,0,0,0.28)", centre: "rgba(240,240,225,0.4)", edge: "rgba(12,14,10,0.85)", name: "rgba(240,240,225,0.6)"
  };
  const darkMq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : darkMq.matches; };
  let P = LIGHT;   // this frame's palette, set in draw()
  const COLORS = { zone: { p1: "rgba(155,59,42,0.13)", p2: "rgba(45,90,123,0.15)" }, text: "#1c2320", overlap: "#e01b1b", select: "#ffd21f", cream: "#fbf6ec", dark: "#1c2320" };

  // Army colours and, in colorblind mode, patterns. Teammates share warm or cool colours as well as a
  // name plate style. Display only: the colours stored in the game (state.js) are not changed.
  const ARMY = {
    p1: { color: "#9b3b2a", pattern: "solid" }, p2: { color: "#2d5a7b", pattern: "hatch" },
    p1a: { color: "#9b3b2a", pattern: "solid" }, p1b: { color: "#a87908", pattern: "speckle" },
    p2a: { color: "#2d5a7b", pattern: "hatch" }, p2b: { color: "#6d4389", pattern: "stripe" }
  };
  const army = (owner, mate) => ARMY[owner + (mate || "")] || ARMY[owner];
  const unitColor = (state, u) => army(u.owner, state.players[u.owner].members ? u.mate : "").color;
  let PATTERNS = false;   // colorblind mode, set in draw()
  function draw(ctx, view) {
    const { state, cam, selection, ghost, hover, dpr } = view;
    SC = view.uiScale || 1;
    const W = ctx.canvas.width / dpr, H = ctx.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    P = isDark() ? DARK : LIGHT;
    PATTERNS = !!view.patterns;
    // Board space from here: 1 unit = 1 inch.
    ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, -cam.x * cam.zoom * dpr, -cam.y * cam.zoom * dpr);
    const px = 1 / cam.zoom;   // one screen pixel, in inches
    const b = state.board;
    scenery(ctx, state, cam, dpr, px, W, H);
    if (view.featureGhost) drawFeature(ctx, view.featureGhost.f, px, { ghost: true, bad: view.featureGhost.bad });
    // Highlight the deployment zone of the player whose turn it is
    if (view.activeZone) { const z = view.activeZone; cased(ctx, () => ctx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0), COLORS.select, 2.5 * px, [px * 9, px * 6]); }

    // Planned move: the swept path under the units, the starting outline on top.
    const plan = view.plan;
    if (plan) {
      ctx.fillStyle = plan.bad ? "rgba(224,27,27,0.10)" : "rgba(255,210,31,0.22)";
      // One fill for the whole path (every piece wound the same way), so overlapping pieces don't build up.
      ctx.beginPath();
      plan.sweeps.forEach(p => {
        const area = p.reduce((t, q, i) => { const n = p[(i + 1) % p.length]; return t + q.x * n.y - n.x * q.y; }, 0);
        (area < 0 ? p.slice().reverse() : p).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
      });
      ctx.fill();
    }

    // Units
    const overlaps = view.overlaps || new Set();
    // Shadows first, then units, then their names and tokens, so no unit hides another's name.
    const shown = state.unitOrder.map(id => state.units[id]).filter(u => u.status === "table");
    ctx.fillStyle = P.shadow; ctx.beginPath();
    shown.forEach(u => U.footprints(u).forEach(p => { p.forEach((q, i) => (i ? ctx.lineTo(q.x + 0.1, q.y + 0.16) : ctx.moveTo(q.x + 0.1, q.y + 0.16))); ctx.closePath(); }));
    ctx.fill();
    const opt = u => ({ selected: selection === u.id, hover: hover === u.id, overlap: overlaps.has(u.id) });
    shown.forEach(u => drawUnit(ctx, u, unitColor(state, u), px, opt(u)));
    const spots = layout(ctx, shown, px, view, b);
    shown.forEach(u => tokens(ctx, u, px, spots[u.id]));
    shown.slice().sort((a, b2) => (selection === a.id || hover === a.id) - (selection === b2.id || hover === b2.id)).forEach(u => label(ctx, u, unitColor(state, u), px, spots[u.id]));
    if (ghost) {
      const g = ghost.unit; drawUnit(ctx, g, unitColor(state, g), px, { ghost: true, overlap: ghost.overlap });
      label(ctx, g, unitColor(state, g), px, layout(ctx, [g], px, {}, b)[g.id]);
    }
    // Line of fire of the latest shot.
    if (view.shotLine) {
      const l = view.shotLine;
      const line = () => { ctx.beginPath(); ctx.moveTo(l.from.x, l.from.y); ctx.lineTo(l.to.x, l.to.y); ctx.stroke(); };
      cased(ctx, line, l.failed ? "#8b8f8a" : "#c23a28", 3 * px);
      dashes(ctx, line, 1.3 * px, px);
      [l.from, l.to].forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 3 * px, 0, Math.PI * 2); ctx.fillStyle = COLORS.cream; ctx.fill(); ctx.strokeStyle = l.failed ? "#8b8f8a" : "#c23a28"; ctx.lineWidth = 1.5 * px; ctx.stroke(); });
    }
    if (plan && plan.start) {
      cased(ctx, () => U.footprints(plan.start).forEach(p => { poly(ctx, p); ctx.stroke(); }), COLORS.cream, 1.5 * px, [px * 5, px * 4]);
    }
    // The Open Order model picked to turn on its own (Q / E).
    if (plan && plan.selModel) {
      const su = state.units[plan.selModel.unit], m = su && su.models[plan.selModel.i];
      if (m && m.x != null) { ctx.save(); ctx.strokeStyle = "rgba(230,170,20,0.95)"; ctx.lineWidth = 2.5 * px; poly(ctx, G.rectCorners(m.x, m.y, m.w + 0.12, m.d + 0.12, m.facing)); ctx.stroke(); ctx.restore(); }
    }
  }

  // Everything that stands still: page, table, ground, grid and terrain. While the camera rests (hovering,
  // selecting, dragging a unit) it is kept as one picture and copied in; while it moves it is drawn directly.
  // Grid, edge rulers, zone bands and centre line all show distances, so they are drawn only until Round 1
  // starts: measuring is fine while setting up, but there is no premeasuring in the battle (Golden Rules).
  const canMeasure = state => !state.round;
  let layer = null, layerKey = "", lastKey = "";
  function scenery(ctx, state, cam, dpr, px, W, H) {
    const fonts = document.fonts && document.fonts.check ? document.fonts.check("16px Marcellus") + "" + document.fonts.check('11px "IBM Plex Mono"') : "";
    const key = [cam.x, cam.y, cam.zoom, dpr, W, H, SC, P === DARK, canMeasure(state), fonts, JSON.stringify(state.board), JSON.stringify(state.terrain || 0), state.players.p1.edge].join("|");
    const still = key === lastKey; lastKey = key;
    if (!still) { paintScenery(ctx, state, cam, px); return; }
    if (layerKey !== key) {
      if (!layer) layer = document.createElement("canvas");
      layer.width = ctx.canvas.width; layer.height = ctx.canvas.height;
      const c = layer.getContext("2d"); c.setTransform(ctx.getTransform()); paintScenery(c, state, cam, px); layerKey = key;
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.restore();
  }
  function paintScenery(ctx, state, cam, px) {
    const b = state.board, T = SYR_TERRAIN;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = P.bg; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
    // The table: a soft shadow and a wooden rim, both outside the playing edge, then the ground.
    const rim = 0.4;
    ctx.fillStyle = P.shadow; ctx.globalAlpha = 0.35;
    for (let i = 1; i <= 3; i++) ctx.fillRect(-rim - 0.1 * i, -rim + 0.12 * i, b.w + 2 * rim + 0.2 * i, b.h + 2 * rim + 0.16 * i);
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.frame; ctx.fillRect(-rim, -rim, b.w + rim * 2, b.h + rim * 2);
    ctx.strokeStyle = P.frameHi; ctx.lineWidth = px; ctx.strokeRect(-rim, -rim, b.w + rim * 2, b.h + rim * 2);
    ground(ctx, { x0: 0, y0: 0, x1: b.w, y1: b.h }, "Field");
    const measure = canMeasure(state);
    if (measure) zones(ctx, state, b);
    // Major Terrain and ground features sit under the grid; other features go on top of it.
    const terr = state.terrain || { features: [] };
    if (terr.major) {
      const r = terr.major.rect;
      ground(ctx, r, terr.major.type);
      if (measure) zones(ctx, state, b, r);
      ctx.strokeStyle = P.edge; ctx.lineWidth = 1.5 * px;
      ctx.beginPath(); [r.x0, r.x1].forEach(x => { if (x > 0 && x < b.w) { ctx.moveTo(x, 0); ctx.lineTo(x, b.h); } }); ctx.stroke();
      text(ctx, terr.major.type.toUpperCase(), (r.x0 + r.x1) / 2, b.h / 2, px, 16, { rotate: -Math.PI / 2, family: "Marcellus, serif", color: P.name });
    }
    terr.features.filter(T.isGround).forEach(f => drawFeature(ctx, f, px));
    if (measure) {
      // Grid: 1" faint when zoomed in, 6" always
      if (cam.zoom >= 9) gridLines(ctx, b, 1, P.grid, px);
      gridLines(ctx, b, 6, P.grid6, px);
      // Centre line
      ctx.strokeStyle = P.centre; ctx.lineWidth = px * 1.5; ctx.setLineDash([px * 6, px * 4]);
      ctx.beginPath(); ctx.moveTo(0, b.h / 2); ctx.lineTo(b.w, b.h / 2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.strokeStyle = P.edge; ctx.lineWidth = px * 1.5; ctx.strokeRect(0, 0, b.w, b.h);

    // Edge rulers every 6"
    if (measure) {
      const mono = { family: '"IBM Plex Mono", monospace', weight: 400, color: P.ruler };
      for (let i = 0; i <= b.w; i += 6) text(ctx, i + "″", i, -rim - 4 * px, px, 11, Object.assign({ baseline: "bottom" }, mono));
      for (let i = 0; i <= b.h; i += 6) text(ctx, cam.zoom < 9 ? `${i}` : i + "″", -rim - (cam.zoom < 9 ? 2 : 5) * px, i, px, 11, Object.assign({ align: "right" }, mono));
    }

    terr.features.filter(f => !T.isGround(f)).forEach(f => drawFeature(ctx, f, px));
  }

  // A line over a dark casing, so it reads on any ground.
  function cased(ctx, stroke, color, lw, dash) {
    ctx.save(); ctx.strokeStyle = "rgba(15,18,15,0.6)"; ctx.lineWidth = lw * 1.9; stroke();
    ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = lw; stroke(); ctx.restore();
  }
  // Light dashes along a red line, so it stands out from a red army and without relying on colour.
  function dashes(ctx, stroke, lw, px) { ctx.save(); ctx.setLineDash([px * 7, px * 6]); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = lw; stroke(); ctx.restore(); }
  // Deployment zones: a light tint of each side's colour, over the whole board or one part of it.
  function zones(ctx, state, b, r) {
    r = r || { x0: 0, x1: b.w };
    Object.values(state.players).forEach(pl => {
      ctx.fillStyle = COLORS.zone[pl.id];
      ctx.fillRect(r.x0, pl.edge === "bottom" ? b.h - b.deployDepth : 0, r.x1 - r.x0, b.deployDepth);
    });
  }

  // ---------- Ground ----------
  // Each ground type is painted once into an offscreen image per type, size and light/dark, then
  // copied in every frame (painting every stone each frame made the board laggy). The marks come from
  // their own fixed random numbers, so a board always looks the same and the game's dice aren't touched.
  const TEX_RES = 28;   // texture pixels per inch
  const texCache = new Map();
  const randoms = seed => { let k = seed; return () => (k = (k * 9301 + 49297) % 233280) / 233280; };
  // Soft light and dark patches: random dots on a tiny image, enlarged smoothly.
  function mottle(c, w, h, cell, alpha, rnd) {
    const n = document.createElement("canvas"); n.width = Math.max(2, Math.ceil(w / cell)); n.height = Math.max(2, Math.ceil(h / cell));
    const g = n.getContext("2d"), d = g.createImageData(n.width, n.height);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd() - 0.5; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 2 * alpha * 255; }
    g.putImageData(d, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(n, 0, 0, w, h);
  }
  // Marks scattered evenly: one per step x step cell, shaken off its centre.
  function scatter(w, h, step, rnd, fn) {
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) fn(x + (rnd() - 0.5) * step * 0.9, y + (rnd() - 0.5) * step * 0.9, rnd());
  }
  const LO = a => `rgba(25,28,15,${a})`, HI = a => `rgba(255,252,232,${a})`;
  const PAINT = {
    Field(c, w, h, R) {   // short grass
      c.lineWidth = 0.035; c.lineCap = "round";
      [LO(0.13), HI(0.22), LO(0.09)].forEach(col => { c.strokeStyle = col; c.beginPath(); scatter(w, h, 0.62, R, (x, y, j) => { if (j < 0.55) return; const n = 1 + Math.floor(R() * 3), lean = (R() - 0.5) * 0.16; for (let i = 0; i < n; i++) { const L = 0.08 + R() * 0.12, bx = x + (R() - 0.5) * 0.14; c.moveTo(bx, y); c.lineTo(bx + lean + (R() - 0.5) * 0.06, y - L); } }); c.stroke(); });
    },
    Sand(c, w, h, R) {   // wind ripples and grains
      c.lineWidth = 0.06; c.lineCap = "round";
      [[LO(0.13), 0], [HI(0.32), 0.09]].forEach(([col, off]) => { const Q = randoms(91); c.strokeStyle = col; c.beginPath(); scatter(w, h, 1.5, Q, (x, y, j) => { const L = 0.7 + j * 0.9; c.moveTo(x - L, y + off); c.quadraticCurveTo(x - L / 2, y - 0.28 + off, x, y + off); c.quadraticCurveTo(x + L / 2, y + 0.24 + off, x + L, y + off); }); c.stroke(); });
      c.fillStyle = LO(0.2); scatter(w, h, 0.7, R, (x, y, j) => { if (j > 0.6) c.fillRect(x, y, 0.06, 0.06); });
    },
    "Stony Plain"(c, w, h, R) {   // stones, lit from the top left
      const stone = (x, y, s, a) => { c.beginPath(); c.ellipse(x, y, s, s * 0.72, a, 0, Math.PI * 2); c.fill(); };
      scatter(w, h, 1.05, R, (x, y, j) => { const s = 0.1 + j * j * 0.3, a = j * 9; c.fillStyle = LO(0.32); stone(x + 0.05, y + 0.07, s, a); c.fillStyle = j > 0.5 ? "#8f8b80" : "#9d988b"; stone(x, y, s, a); c.fillStyle = HI(0.3); stone(x - s * 0.2, y - s * 0.22, s * 0.55, a); });
    },
    Marsh(c, w, h, R) {   // pools and reeds
      scatter(w, h, 3, R, (x, y, j) => { const s = 0.6 + j * 0.8; c.fillStyle = "rgba(48,92,98,0.4)"; c.beginPath(); c.ellipse(x, y, s, s * 0.5, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = HI(0.28); c.lineWidth = 0.05; c.beginPath(); c.ellipse(x, y - s * 0.08, s * 0.6, s * 0.2, 0, Math.PI * 1.1, Math.PI * 1.8); c.stroke(); });
      c.strokeStyle = "rgba(35,62,38,0.6)"; c.lineWidth = 0.06; c.lineCap = "round"; c.beginPath();
      scatter(w, h, 1.25, R, (x, y, j) => { if (j < 0.3) return; for (let i = -1; i < 2; i++) { c.moveTo(x + i * 0.08, y); c.lineTo(x + i * 0.2, y - 0.4 - j * 0.15); } }); c.stroke();
    },
    Woodland(c, w, h, R) { trees(c, w, h, R, 1.55, 0.5); },
    Brush(c, w, h, R) { c.fillStyle = "#33482c"; c.fillRect(0, 0, w, h); trees(c, w, h, R, 0.8, 0.42); },
    Prepared(c, w, h) { c.strokeStyle = LO(0.13); c.lineWidth = 0.06; c.beginPath(); for (let y = 0.25; y < h; y += 0.5) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); },
    Road(c, w, h, R) {   // two wheel ruts along its length
      c.strokeStyle = LO(0.17); c.lineWidth = 0.32; c.beginPath(); [0.32, 0.68].forEach(k => { c.moveTo(w * k, 0); c.lineTo(w * k, h); }); c.stroke();
      c.fillStyle = LO(0.2); scatter(w, h, 0.7, R, (x, y, j) => { if (j > 0.5) c.fillRect(x, y, 0.08, 0.07); });
    },
    Caltrops(c, w, h, R) { c.strokeStyle = LO(0.75); c.lineWidth = 0.07; c.beginPath(); scatter(w, h, 0.8, R, (x, y) => { c.moveTo(x - 0.13, y - 0.13); c.lineTo(x + 0.13, y + 0.13); c.moveTo(x + 0.13, y - 0.13); c.lineTo(x - 0.13, y + 0.13); }); c.stroke(); }
  };
  // Tree tops from above: a shadow, the crown, and a lit side.
  function trees(c, w, h, R, step, size) {
    const crown = (x, y, s) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.moveTo(x + Math.cos(a) * s * 0.45 + s * 0.6, y + Math.sin(a) * s * 0.45); c.arc(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45, s * 0.6, 0, Math.PI * 2); } c.fill(); };
    scatter(w, h, step, R, (x, y, j) => { const s = size * (0.65 + j * 0.6); c.fillStyle = "rgba(15,24,10,0.4)"; crown(x + 0.08, y + 0.13, s); c.fillStyle = j > 0.5 ? "#4d6b3c" : "#587745"; crown(x, y, s); c.fillStyle = "rgba(190,210,130,0.28)"; crown(x - s * 0.22, y - s * 0.25, s * 0.5); });
  }
  function ground(ctx, r, type) {
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (w <= 0 || h <= 0 || !PAINT[type]) return;
    const key = `${type}:${w.toFixed(2)}x${h.toFixed(2)}:${P === DARK ? "d" : "l"}`;
    let img = texCache.get(key);
    if (!img) {
      img = document.createElement("canvas");
      img.width = Math.max(1, Math.ceil(w * TEX_RES)); img.height = Math.max(1, Math.ceil(h * TEX_RES));
      const c = img.getContext("2d"), R = randoms(7); c.scale(img.width / w, img.height / h);
      c.fillStyle = P.ground[type] || "#46593a"; c.fillRect(0, 0, w, h);
      mottle(c, w, h, 5, 0.055, R); mottle(c, w, h, 1.6, 0.045, R);
      PAINT[type](c, w, h, R);
      if (P === DARK && (type === "Woodland" || type === "Brush" || type === "Stony Plain")) { c.fillStyle = "rgba(16,20,19,0.14)"; c.fillRect(0, 0, w, h); }
      if (texCache.size > 40) texCache.clear();
      texCache.set(key, img);
    }
    ctx.drawImage(img, r.x0, r.y0, w, h);
  }

  function drawFeature(ctx, f, px, o) {
    o = o || {};
    const T = SYR_TERRAIN, c = T.corners(f);
    ctx.save();
    if (o.ghost) ctx.globalAlpha = 0.6;
    const solid = !T.isGround(f) && f.kind !== "trench";
    if (solid) { ctx.save(); ctx.translate(0.1, 0.16); poly(ctx, c); ctx.fillStyle = P.shadow; ctx.fill(); ctx.restore(); }
    // Drawn in the piece's own (unrotated) frame, clipped to its shape, so nothing spills over.
    ctx.save(); poly(ctx, c); ctx.clip(); ctx.translate(f.x, f.y); ctx.rotate(G.rad(f.facing || 0));
    piece(ctx, f, { x0: -f.w / 2, y0: -f.d / 2, x1: f.w / 2, y1: f.d / 2 });
    ctx.restore();
    poly(ctx, c); ctx.strokeStyle = o.bad ? COLORS.overlap : P.edge; ctx.lineWidth = (o.bad ? 2.5 : 1.3) * px; ctx.setLineDash(f.kind === "ground" ? [px * 4, px * 3] : []); ctx.stroke(); ctx.setLineDash([]);
    if (f.facingEnemy) { ctx.strokeStyle = "#f6efe0"; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y); ctx.stroke(); }
    if (Math.max(f.w, f.d) >= 1.5) {
      const name = f.name.replace(/ \(.*\)$/, "");
      text(ctx, name, f.x, f.y, px, 10, { color: f.kind === "ground" && P === LIGHT ? "rgba(28,35,32,0.9)" : COLORS.cream, bg: f.kind === "ground" && P === LIGHT ? "rgba(251,252,249,0.45)" : "rgba(20,24,20,0.5)", rotate: f.d > f.w * 2 ? -Math.PI / 2 + G.rad(f.facing) : G.rad(f.facing) });
    }
    ctx.restore();
  }

  // What fills a terrain feature. r is its rectangle in its own frame.
  function piece(ctx, f, r) {
    const T = SYR_TERRAIN, w = f.w, d = f.d, box = (x, y, bw, bh, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, bw, bh); };
    if (f.kind === "ground") { if (PAINT[f.ground]) ground(ctx, r, f.ground); else box(r.x0, r.y0, w, d, "rgba(200,190,150,0.6)"); return; }
    if (/Brush/.test(f.name)) { ground(ctx, r, "Brush"); return; }
    if (f.kind === "wall") {   // two courses of stone
      box(r.x0, r.y0, w, d, "#5b5347");
      const n = Math.max(1, Math.round(w / 0.7)), sw = w / n, g = 0.045;
      for (let k = 0; k < 2; k++) for (let i = -k; i < n; i++) box(r.x0 + (i + k / 2) * sw + g, r.y0 + k * d / 2 + g, sw - 2 * g, d / 2 - 2 * g, (i + k) % 3 ? "#a1967f" : "#8c8169");
      return;
    }
    if (f.kind === "trench") { box(r.x0, r.y0, w, d, "#6b5539"); box(r.x0 + w * 0.2, r.y0, w * 0.6, d, "#3a2c1c"); box(r.x0 + w * 0.36, r.y0, w * 0.28, d, "#261c12"); return; }
    if (f.cardId === "lilia") { box(r.x0, r.y0, w, d, "#6b5539"); ctx.fillStyle = "#2a1f14"; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(r.x0 + (i + 0.5) * w / 3, r.y0 + (k + 0.5) * d / 3, Math.min(w, d) * 0.1, 0, Math.PI * 2); ctx.fill(); } return; }
    if (f.kind === "marker") {   // planks
      box(r.x0, r.y0, w, d, T.COLORS.marker); ctx.strokeStyle = "rgba(30,20,10,0.45)"; ctx.lineWidth = 0.05; ctx.beginPath();
      for (let x = r.x0 + w / 4; x < r.x1 - 0.01; x += w / 4) { ctx.moveTo(x, r.y0); ctx.lineTo(x, r.y1); } ctx.stroke(); return;
    }
    const wood = /Watchtower|Wagon/.test(f.name);   // towers, monuments, wagon forts: stepped blocks
    box(r.x0, r.y0, w, d, wood ? "#6d5333" : "#857f72");
    [0.12, 0.28].forEach((k, i) => { const m = Math.min(w, d) * k; box(r.x0 + m, r.y0 + m, w - 2 * m, d - 2 * m, wood ? ["#836541", "#94754d"][i] : ["#9a9485", "#aea898"][i]); });
  }

  function gridLines(ctx, b, step, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    for (let x = step; x < b.w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, b.h); }
    for (let y = step; y < b.h; y += step) { ctx.moveTo(0, y); ctx.lineTo(b.w, y); }
    ctx.stroke();
  }

  function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); }

  // Unit type symbols, one per model, all pointing to the unit's front. Angular and wider than long, so
  // they read when small. Points are [right, forward], where 1 is half the symbol's width.
  //   foot: a triangle; Skirmishers: an open chevron; Cavalry: a double chevron; Chariot: a spoked wheel
  //   under a chevron; Elephant: a wide shield with two tusks at the front; war engine: an X with an arrowhead.
  const chevron = b => [[-0.95, b - 0.62], [0, b], [0.95, b - 0.62]];
  const SYMBOL = {
    foot: { fill: [[[-0.88, -0.56], [0, 0.64], [0.88, -0.56]]] },
    skirmish: { line: [chevron(0.36)] },
    cavalry: { line: [chevron(0.72), chevron(0.02)] },
    chariot: { line: [chevron(1.12), [[-0.62, -0.42], [0.62, -0.42]], [[-0.31, -0.96], [0.31, 0.12]], [[-0.31, 0.12], [0.31, -0.96]]], ring: [0, -0.42, 0.62] },
    elephant: { fill: [[[-1, 0.26], [1, 0.26], [0.74, -0.62], [-0.74, -0.62]], [[-0.62, 0.44], [-0.3, 0.44], [-0.54, 0.9], [-0.66, 0.9]], [[0.62, 0.44], [0.3, 0.44], [0.54, 0.9], [0.66, 0.9]]], cut: [[[-0.56, 0.26], [-0.44, -0.62]], [[0.56, 0.26], [0.44, -0.62]]] },
    engine: { line: [[[-0.8, -0.8], [0.8, 0.8]], [[-0.8, 0.8], [0.8, -0.8]]], fill: [[[-0.4, 0.72], [0, 1.08], [0.4, 0.72]]] }
  };
  const symbolOf = (u, m) => (m && m.kind === "engine" ? "engine" : /Elephant/.test(u.type) ? "elephant" : /Chariot/.test(u.type) ? "chariot" : /Cavalry/.test(u.type) ? "cavalry" : /Skirmish/.test(u.type) ? "skirmish" : "foot");
  // One path for many symbols at once: list holds { x, y, facing }, s is half a symbol's width in inches.
  function symbols(ctx, kind, list, s, px, ink, edge) {
    const K = SYMBOL[kind], fills = new Path2D(), lines = new Path2D();
    list.forEach(m => {
      const f = G.forward(m.facing), r = G.right(m.facing), at = (a, b) => [m.x + (r.x * a + f.x * b) * s, m.y + (r.y * a + f.y * b) * s];
      const trace = (path, pts) => pts.forEach((q, i) => path[i ? "lineTo" : "moveTo"](...at(q[0], q[1])));
      (K.fill || []).forEach(p => { trace(fills, p); fills.closePath(); });
      (K.line || []).forEach(p => trace(lines, p));
      if (K.ring) { const c = at(K.ring[0], K.ring[1]), R = K.ring[2] * s; lines.moveTo(c[0] + R, c[1]); lines.arc(c[0], c[1], R, 0, Math.PI * 2); }
    });
    const lw = Math.max(1.2 * px, s * (kind === "chariot" ? 0.17 : 0.3)), rimW = Math.min(1.6 * px, s * 0.22);
    ctx.lineJoin = "miter"; ctx.lineCap = "butt";
    if (edge) { ctx.strokeStyle = edge; if (K.line) { ctx.lineWidth = lw + rimW * 1.6; ctx.stroke(lines); } if (K.fill) { ctx.lineWidth = rimW * 1.6; ctx.stroke(fills); } }
    if (K.line) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(lines); }
    if (K.fill) { ctx.fillStyle = ink; ctx.fill(fills); }
    if (K.cut && edge && s / px > 6) { const cuts = new Path2D(); list.forEach(m => { const f = G.forward(m.facing), r = G.right(m.facing); K.cut.forEach(p => p.forEach((q, i) => cuts[i ? "lineTo" : "moveTo"](m.x + (r.x * q[0] + f.x * q[1]) * s, m.y + (r.y * q[0] + f.y * q[1]) * s))); }); ctx.strokeStyle = edge; ctx.lineWidth = s * 0.09; ctx.stroke(cuts); }
    ctx.lineJoin = "round";
  }
  // Half a symbol's width on a base of this size.
  const symbolSize = (kind, w, d) => Math.min(w * 0.34, d * (kind === "chariot" || kind === "elephant" ? 0.36 : kind === "cavalry" ? 0.4 : 0.36));
  // Symbols for the models at these poses. A block whose bases are too small on screen gets one big symbol.
  function marks(ctx, u, kind, poses, bw, bd, px, color, dim) {
    if (!poses.length) return;
    const ink = dim ? shade(color, 0.6) : tint(color, 0.9), edge = dim ? null : shade(color, 0.3);
    if (u.order === "closed" && bw / px < 9) symbols(ctx, kind, [u], Math.min(symbolSize(kind, u.tray.w, u.tray.d), 13 * px * SC), px, ink, edge);
    else symbols(ctx, kind, poses, symbolSize(kind, bw, bd), px, ink, edge);
  }

  // Colorblind mode: a pattern over the unit's bases, in a lighter tone of its colour; the symbols are nearly
  // white with a dark edge, so they stay clear. The tiles are small cached images; they turn and move with the unit.
  const tiles = new Map();
  function patternFill(ctx, u, color, px, at) {
    const kind = army(u.owner, u.mate).pattern;
    if (!PATTERNS || kind === "solid") return;
    const step = Math.max(9 * px, 0.36), dpr = ctx.getTransform(), res = Math.hypot(dpr.a, dpr.b), n = Math.max(6, Math.min(96, Math.round(step * res))), key = kind + color + n;
    let t = tiles.get(key);
    if (!t) {
      t = document.createElement("canvas"); t.width = t.height = n;
      const c = t.getContext("2d"); c.strokeStyle = c.fillStyle = tint(color, 0.42); c.lineWidth = n * (kind === "stripe" ? 0.3 : 0.12);
      if (kind === "speckle") [[0.25, 0.25], [0.75, 0.75]].forEach(([x, y]) => { c.beginPath(); c.arc(x * n, y * n, n * 0.17, 0, Math.PI * 2); c.fill(); });
      else { c.beginPath(); for (let k = -1; k < 2; k++) { c.moveTo((k - 0.5) * n, -0.5 * n); c.lineTo((k + 1.5) * n, 1.5 * n); if (kind === "hatch") { c.moveTo((k + 1.5) * n, -0.5 * n); c.lineTo((k - 0.5) * n, 1.5 * n); } } c.stroke(); }
      if (tiles.size > 60) tiles.clear();
      tiles.set(key, t);
    }
    // The path is already set in board space; only the pattern is turned and scaled.
    ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(G.rad(at.facing || 0)); ctx.scale(step / n, step / n);
    ctx.fillStyle = ctx.createPattern(t, "repeat"); ctx.fill(); ctx.restore();
  }
  // Front edge: a light bar just inside the footprint, so the footprint itself stays exact.
  function front(ctx, c, lw) {
    const n = Math.hypot(c[3].x - c[0].x, c[3].y - c[0].y) || 1, k = Math.min(lw / 2, n * 0.12), ux = (c[3].x - c[0].x) / n * k, uy = (c[3].y - c[0].y) / n * k;
    ctx.strokeStyle = COLORS.cream; ctx.lineWidth = k * 2; ctx.beginPath(); ctx.moveTo(c[0].x + ux, c[0].y + uy); ctx.lineTo(c[1].x + ux, c[1].y + uy); ctx.stroke();
  }
  function outline(ctx, polys, px, o) {
    const strong = o.selected || o.overlap;
    if (o.overlap) ctx.globalAlpha = 1;
    if (strong) { ctx.strokeStyle = "rgba(15,18,15,0.7)"; ctx.lineWidth = 5.5 * px; polys.forEach(p => { poly(ctx, p); ctx.stroke(); }); }
    ctx.strokeStyle = o.overlap ? COLORS.overlap : o.selected ? COLORS.select : "rgba(15,18,15,0.9)"; ctx.lineWidth = (strong ? 3 : o.hover ? 2 : 1.2) * px;
    polys.forEach(p => { poly(ctx, p); ctx.stroke(); });
    if (o.overlap) dashes(ctx, () => polys.forEach(p => { poly(ctx, p); ctx.stroke(); }), 1.5 * px, px);
  }
  function drawUnit(ctx, u, color, px, o) {
    ctx.save(); ctx.lineJoin = "round";
    if (o.ghost) ctx.globalAlpha = 0.6;
    const kits = kitsShown(u, px);
    if (u.order === "closed") {
      const c = G.rectCorners(u.x, u.y, u.tray.w, u.tray.d, u.facing), poses = U.trayModelPoses(u);
      // The tray, then one base per model still standing: lost ranks show as empty tray.
      poly(ctx, c); ctx.fillStyle = shade(color, 0.5); ctx.fill();
      const g = Math.max(0.05, 0.5 * px);
      ctx.fillStyle = color; ctx.beginPath();
      poses.forEach(m => { G.rectCorners(m.x, m.y, u.base.w - g, u.base.d - g, m.facing).forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); });
      ctx.fill(); patternFill(ctx, u, color, px, u);
      marks(ctx, u, symbolOf(u), poses, u.base.w, u.base.d, px, color, kits);
      outline(ctx, [c], px, o); front(ctx, c, 4 * px);
      kitMarks(ctx, u, px, poses);
    } else {
      const ms = u.models.filter(m => m.x != null), polys = ms.map(m => G.rectCorners(m.x, m.y, m.w, m.d, m.facing));
      ms.forEach((m, i) => { poly(ctx, polys[i]); ctx.fillStyle = color; ctx.fill(); patternFill(ctx, u, color, px, m); });
      const foot = ms.filter(m => m.kind !== "engine");
      if (foot.length) marks(ctx, u, symbolOf(u), foot, foot[0].w, foot[0].d, px, color, kits);
      ms.filter(m => m.kind === "engine").forEach(m => marks(ctx, u, "engine", [m], m.w, m.d, px, color));
      outline(ctx, polys, px, o); polys.forEach(p => front(ctx, p, 3 * px));
      kitMarks(ctx, u, px, u.models);
    }
    ctx.restore();
  }
  // Where each unit's tokens and name go: beside the unit, off every unit, token and other name when there
  // is room. Worked out again only when something on the board or the zoom changes, not while panning.
  let laid = { key: "" };
  const hits = (r, pts) => {   // share of a rectangle's sample points inside a footprint
    let n = 0;
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) {
      const x = r.x + r.w * i / 8, y = r.y + r.h * k / 3; let inside = true, sign = 0;
      for (let a = 0; a < pts.length && inside; a++) { const p = pts[a], q = pts[(a + 1) % pts.length], c = (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x); if (Math.abs(c) > 1e-9) { if (sign && c * sign < 0) inside = false; sign = sign || c; } }
      if (inside) n++;
    }
    return n / 36;
  };
  const crosses = (r, q) => Math.max(0, Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)) * Math.max(0, Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y)) / (r.w * r.h);
  function layout(ctx, units, px, view, b) {
    const full = u => view.selection === u.id || view.hover === u.id;
    const key = [px, SC, document.fonts ? document.fonts.status : ""].concat(units.map(u => [u.id, u.name, u.x, u.y, u.facing, u.order, u.alive, full(u), tokenList(u).join(), u.order === "closed" ? "" : u.models.map(m => `${m.x},${m.y},${m.facing}`).join(";")].join())).join("|");
    if (key === laid.key) return laid.spots;
    const spots = {}, rects = [], info = units.map(u => { const fp = U.footprints(u); return { u, fp, bb: fp.length ? G.bounds(fp.flat()) : null }; }).filter(i => i.bb);
    const cost = (r, base) => {
      let c = base;
      info.forEach(i => { if (r.x > i.bb.x1 || r.x + r.w < i.bb.x0 || r.y > i.bb.y1 || r.y + r.h < i.bb.y0) return; i.fp.forEach(p => { const n = hits(r, p); if (n) c += 40 + 200 * n; }); });
      rects.forEach(q => { const n = crosses(r, q); if (n) c += 40 + 200 * n; });
      const out = Math.max(0, -r.x, r.x + r.w - b.w) + Math.max(0, -r.y - 1.2, r.y + r.h - b.h - 1.2); return c + (out > 0 ? 30 + out * 10 : 0);
    };
    const best = list => { let top = null, low = Infinity; for (const r of list) { if (r.base >= low) continue; const c = cost(r, r.base); if (c < low) { low = c; top = r; } } return top; };
    info.forEach(({ u, bb }) => {
      const n = tokenList(u).length; spots[u.id] = { bb }; if (!n) return;
      const r = 7 * px * SC, w = 2.2 * r, h = n * 2.3 * r, g = 2 * px, list = [];
      [0, 0.5, 1].forEach((k, i) => { const y = bb.y0 + (bb.y1 - bb.y0 - h) * k; list.push({ x: bb.x1 + g, y, w, h, base: i }, { x: bb.x0 - g - w, y, w, h, base: 4 + i }); });
      list.push({ x: bb.x1 + g, y: bb.y0 - h - g, w, h, base: 8 }, { x: bb.x0 - g - w, y: bb.y0 - h - g, w, h, base: 9 }, { x: bb.x1 + g, y: bb.y1 + g, w, h, base: 8 }, { x: bb.x0 - g - w, y: bb.y1 + g, w, h, base: 9 });
      const at = best(list); spots[u.id].tokens = at; rects.push(at);
    });
    // The selected or hovered unit's longer name goes last, so it never pushes the others around.
    info.slice().sort((a, c) => full(a.u) - full(c.u)).forEach(({ u, bb }) => {
      const big = full(u), size = big ? 11 : 10, maxW = u.order === "closed" ? u.tray.w : Math.max(1.5, bb.x1 - bb.x0);
      let s = u.name;
      if (!big) {
        while (s.length > 1 && textWidth(ctx, s, px, size) > maxW + 6 * px) s = s.slice(0, -1);
        if (s !== u.name) s = s.length > 2 ? s.slice(0, -1) + "…" : "";
        if (!s) return;
      }
      // Behind the unit first (above it if it faces down the board), then in front, beside, and further out.
      const lead = u.order === "closed" ? u : u.models.find(m => m.x != null) || u, up = G.forward(lead.facing || 0).y > 0.3;
      const h = (size + 4) * SC * px, w = textWidth(ctx, s, px, size) + 11 * px, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, list = [];
      for (let ring = 0; ring < 5; ring++) {
        const g = 3 * px + ring * h * 0.9, far = ring * 9, above = bb.y0 - h - g, below = bb.y1 + g;
        [0, -0.3, 0.3, -0.6, 0.6].forEach((k, i) => {
          const x = cx - w / 2 + k * (bb.x1 - bb.x0 + w * 0.5);
          list.push({ x, y: up ? above : below, w, h, base: far + i * 2 }, { x, y: up ? below : above, w, h, base: far + 6 + i * 2 });
        });
        [0, -0.4, 0.4].forEach((k, i) => { const y = cy - h / 2 + k * (bb.y1 - bb.y0); list.push({ x: bb.x1 + g, y, w, h, base: far + 5 + i * 2 }, { x: bb.x0 - g - w, y, w, h, base: far + 5 + i * 2 }); });
      }
      const at = best(list); rects.push(at);
      Object.assign(spots[u.id], { name: s, size, big, label: at, away: Math.max(bb.x0 - at.x - at.w, at.x - bb.x1, bb.y0 - at.y - at.h, at.y - bb.y1) > 10 * px });
    });
    const res = spots; if (view.selection !== undefined) laid = { key, spots: res };
    return res;
  }

  // Mixed Units with per-model weapons: a short label on each base (Te, Mā, Qua...) once the
  // bases are big enough on screen. poses: where each model stands, in the order of u.models.
  const kitsShown = (u, px) => (u.models || []).some(m => m.kit) && !!u.base && u.base.w / px >= 16 * SC;
  function kitMarks(ctx, u, px, poses) {
    if (!kitsShown(u, px)) return;
    const L = U.kitLabels(u);
    u.models.forEach((m, i) => {
      const p = poses[i], k = U.kitMain(u, m);
      if (!p || p.x == null || m.kind !== "model") return;
      text(ctx, k ? L[k] : "·", p.x, p.y, px, 9, { weight: 700, color: "#fff" });
    });
  }

  // Action Token (R / C / H / F) and Break Tokens, as small badges by the unit's front-right.
  const TOKEN = { run: ["R", "#3b6ea8"], charge: ["C", "#b3261e"], hold: ["H", "#2f7a35"], flee: ["F", "#6b4a8a"] };
  function tokenList(u) {
    const t = u.tokens || {}, list = [];
    // Order Token: face down (no number) until it is flipped in the Activation Phase.
    if (t.order != null) list.push(t.orderUp ? [`${t.order}`, "#2b2418", "order"] : ["", "#5d5141", "order"]);
    if (t.action && TOKEN[t.action]) list.push(TOKEN[t.action]);
    if (t.break) list.push([`${t.break}`, "#7a5a1a", "break"]);
    return list;
  }
  function tokens(ctx, u, px, spot) {
    const r = 7 * px * SC, at = spot && spot.tokens; if (!at) return;
    tokenList(u).forEach(([txt, col, kind], i) => {
      const x = at.x + r * 1.1, y = at.y + r * 1.15 + i * r * 2.3;
      ctx.beginPath();
      if (kind === "break") { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
      else if (kind === "order") ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
      else ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2 * px; ctx.stroke();
      if (txt) text(ctx, txt, x, kind === "break" ? y + r * 0.25 : y, px, 9, { weight: 700, color: "#fff" });
    });
  }

  const mix = (hex, fn) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(fn(v)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const shade = (hex, k) => mix(hex, v => v * k), tint = (hex, k) => mix(hex, v => v + (255 - v) * k);

  // Name plate, cut down to the unit's width unless the unit is selected or hovered (see layout). Light for
  // Player 1's side, dark for Player 2's, with a stripe in the army's colour. A plate that had to go
  // further away is tied to its unit by a thin line.
  function label(ctx, u, color, px, spot) {
    if (!spot || !spot.label) return;
    const { x, y, w, h } = spot.label, p2 = u.owner === "p2";
    ctx.save();
    if (spot.away) { const bb = spot.bb, cx = x + w / 2, cy = y + h / 2; cased(ctx, () => { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(Math.max(bb.x0, Math.min(bb.x1, cx)), Math.max(bb.y0, Math.min(bb.y1, cy))); ctx.stroke(); }, COLORS.cream, 1.2 * px); }
    ctx.globalAlpha = spot.big ? 1 : 0.94;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 3 * px); else ctx.rect(x, y, w, h);
    ctx.fillStyle = p2 ? COLORS.dark : COLORS.cream; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = p2 ? tint(color, 0.3) : color; ctx.fillRect(x, y, 4 * px, h); ctx.restore();
    text(ctx, spot.name, x + w / 2 + 2 * px, y + h / 2, px, spot.size, { color: p2 ? COLORS.cream : COLORS.dark });
    ctx.restore();
  }

  return { createCamera, toScreen, toBoard, fit, zoomAt, draw, unitColor, army, tokenList };
})();
