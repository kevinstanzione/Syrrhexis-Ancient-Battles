// Geometry for the table. Pure functions, no DOM.
// Units: inches. Board origin is the top-left corner, x to the right, y down.
// Facing: degrees clockwise from "up" (toward y = 0). 0 faces the top edge, 180 faces the bottom edge.
window.SYR_GEOM = (function () {
  const MM = 1 / 25.4;               // inches per millimetre
  const rad = d => d * Math.PI / 180;
  const norm = d => ((d % 360) + 360) % 360;

  // Unit vector pointing out of a shape's front edge.
  const forward = facing => ({ x: Math.sin(rad(facing)), y: -Math.cos(rad(facing)) });
  // Unit vector pointing out of its right flank.
  const right = facing => ({ x: Math.cos(rad(facing)), y: Math.sin(rad(facing)) });

  // Corners of a rectangle centred on (x, y) with width w (across the front) and depth d,
  // in order: front-left, front-right, rear-right, rear-left.
  function rectCorners(x, y, w, d, facing) {
    const f = forward(facing), r = right(facing), hw = w / 2, hd = d / 2;
    const p = (a, b) => ({ x: x + r.x * a + f.x * b, y: y + r.y * a + f.y * b });
    return [p(-hw, hd), p(hw, hd), p(hw, -hd), p(-hw, -hd)];
  }

  // Separating Axis Test for two convex polygons. Touching edges do not count as overlap
  // (eps), so trays placed flush against each other are legal.
  function polysOverlap(a, b, eps) {
    eps = eps == null ? 1e-6 : eps;
    let ax0 = Infinity, ax1 = -Infinity, ay0 = Infinity, ay1 = -Infinity, bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (let i = 0; i < a.length; i++) { const q = a[i]; if (q.x < ax0) ax0 = q.x; if (q.x > ax1) ax1 = q.x; if (q.y < ay0) ay0 = q.y; if (q.y > ay1) ay1 = q.y; }
    for (let i = 0; i < b.length; i++) { const q = b[i]; if (q.x < bx0) bx0 = q.x; if (q.x > bx1) bx1 = q.x; if (q.y < by0) by0 = q.y; if (q.y > by1) by1 = q.y; }
    if (a.length > 2 && b.length > 2 && (ax0 - bx1 > 1e-3 || bx0 - ax1 > 1e-3 || ay0 - by1 > 1e-3 || by0 - ay1 > 1e-3)) return false;   // boxes apart
    for (const poly of [a, b]) {
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i], p2 = poly[(i + 1) % poly.length];
        const ax = -(p2.y - p1.y), ay = p2.x - p1.x;
        let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
        for (const q of a) { const v = q.x * ax + q.y * ay; minA = Math.min(minA, v); maxA = Math.max(maxA, v); }
        for (const q of b) { const v = q.x * ax + q.y * ay; minB = Math.min(minB, v); maxB = Math.max(maxB, v); }
        const len = Math.hypot(ax, ay) || 1;
        if (maxA - minB <= eps * len || maxB - minA <= eps * len) return false;
      }
    }
    return true;
  }

  function pointInPoly(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }

  function segPointDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  // Closest distance between two convex polygons (0 if they overlap or touch).
  function polyDistance(a, b) {
    if (polysOverlap(a, b, -1e-9)) return 0;
    let best = Infinity;
    for (const [P, Q] of [[a, b], [b, a]]) {
      for (const p of P) for (let i = 0; i < Q.length; i++) best = Math.min(best, segPointDist(p, Q[i], Q[(i + 1) % Q.length]));
    }
    return best;
  }

  function bounds(points) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    points.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    return { x0, y0, x1, y1 };
  }

  // Rotate point p about centre c by deg degrees clockwise.
  function rotateAbout(p, c, deg) {
    const s = Math.sin(rad(deg)), k = Math.cos(rad(deg)), dx = p.x - c.x, dy = p.y - c.y;
    return { x: c.x + dx * k - dy * s, y: c.y + dx * s + dy * k };
  }

  const round = (v, n) => { const m = Math.pow(10, n == null ? 3 : n); return Math.round(v * m) / m; };

  return { MM, rad, norm, forward, right, rectCorners, polysOverlap, pointInPoly, polyDistance, segPointDist, bounds, rotateAbout, round };
})();
