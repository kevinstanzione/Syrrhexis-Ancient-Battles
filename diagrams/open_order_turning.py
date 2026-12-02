import math
from style import *

PW, PH, G = 175, 118, 6
s = SVG(2 * PW + G, 2 * PH + G, 'Open Order Turning', [
    'Square and rectangular bases reach farther at their corners, so turning a model in place can break Cohesion or swing it into',
    'another base. Top left: two 20 mm bases 0.9” apart corner to corner are in Cohesion. Top right: turning one 45° leaves them about',
    '1.06” apart, out of Cohesion, so that turn is not allowed. Bottom left: the legal options are to turn less, or to move closer first',
    'and then turn. Bottom right: a cavalry base turning in place may not swing into its neighbour.'])


def poly(cx, cy, w, h, ang):
    a = math.radians(ang)
    pts = []
    for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
        pts.append((cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)))
    return pts


def seg_dist(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def gap(P, Q):
    d = min(seg_dist(p, Q[i], Q[(i + 1) % 4]) for p in P for i in range(4))
    return min(d, min(seg_dist(q, P[i], P[(i + 1) % 4]) for q in Q for i in range(4)))


def measure(P, Q, col):
    best = None
    for A, B in ((P, Q), (Q, P)):
        for p in A:
            for i in range(4):
                a, b = B[i], B[(i + 1) % 4]
                dx, dy = b[0] - a[0], b[1] - a[1]
                t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
                q = (a[0] + t * dx, a[1] + t * dy)
                d = math.hypot(p[0] - q[0], p[1] - q[1])
                if best is None or d < best[0]: best = (d, p, q)
    d, p, q = best
    s.add(f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" stroke="{col}" stroke-width="0.8"/>')
    s.text((p[0] + q[0]) / 2 + 3, (p[1] + q[1]) / 2 + 2, f'{d / IN:.2f}”', 5.5, col, 'start', bold=True)
    return d


def halo(x, y, ang, bw=20, bd=20):
    h = IN / 2
    s.add(f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f})"><rect x="{-bw/2-h:.1f}" y="{-bd/2-h:.1f}" width="{bw+2*h:.1f}" height="{bd+2*h:.1f}" rx="12.7" fill="{C["blue"]}" fill-opacity="0.06" stroke="{C["blue"]}" stroke-width="0.5" stroke-dasharray="2 2"/></g>')


d = 20 + 0.9 * IN / math.sqrt(2)   # centre offset for a 0.9" corner-to-corner gap
def pair(x0, y0, ang_b, shift=0.0, label=None, ok=True):
    ax, ay = x0, y0
    bx, by = x0 + d - shift, y0 + d - shift
    halo(ax, ay, 0); halo(bx, by, ang_b)
    s.model(ax, ay, 'blue', ang=0)
    s.model(bx, by, 'blue', ang=ang_b, hl=not ok)
    g = measure(poly(ax, ay, 20, 20, 0), poly(bx, by, 20, 20, ang_b), C['green'] if ok else C['red'])
    if label: s.text(x0 + d / 2, y0 + d + 30, label, 5.5, C['green'] if ok else C['red'], italic=True)
    return g

# top left: in Cohesion
s.panel(0, 0, PW, PH, 'In Cohesion')
pair(60, 35, 0, label='0.9” apart: in Cohesion')
# top right: 45 degree turn breaks it
s.panel(PW + G, 0, PW, PH, 'Turned 45°: not allowed')
s.arc_arrow(PW + G + 60 + d, 35 + d, 21, -100, -55, C['red'])
pair(PW + G + 60, 35, 45, label='out of Cohesion', ok=False)
# bottom left: legal options
y0 = PH + G
s.panel(0, y0, PW, PH, 'Legal: turn less, or move closer first')
pair(28, y0 + 35, 20, label='turned 20°')
pair(98, y0 + 35, 45, shift=5, label='moved closer, then 45°')
# bottom right: cavalry swinging into a neighbour
x0 = PW + G
s.panel(x0, y0, PW, PH, 'Cavalry: no swinging into a neighbour')
cw, cd = 25, 50
c1 = (x0 + 70, y0 + 62); c2 = (x0 + 70 + cw + 6, y0 + 62)
def cav(cx, cy, ang, col, colf, dashed=False, op=1):
    pts = ' '.join(f'{x:.1f},{y:.1f}' for x, y in poly(cx, cy, cw, cd, ang))
    da = ' stroke-dasharray="2 1.5"' if dashed else ''
    s.add(f'<polygon points="{pts}" fill="{colf}" fill-opacity="{op}" stroke="{col}" stroke-width="0.9"{da}/>')
    f = poly(cx, cy, cw - 6, cd - 4.4, ang)[:2]
    s.add(f'<line x1="{f[0][0]:.1f}" y1="{f[0][1]:.1f}" x2="{f[1][0]:.1f}" y2="{f[1][1]:.1f}" stroke="{col}" stroke-width="1.2" stroke-linecap="round"/>')
cav(*c2, 0, C['blue'], C['bluel'])
cav(*c1, 0, C['blue'], C['bluel'], dashed=True, op=0.3)
cav(*c1, 45, C['red'], C['redl'], op=0.75)
s.arc_arrow(c1[0], c1[1], 30, -60, -20, C['red'])
s.text(c2[0] + 18, y0 + 100, 'its corner would overlap', 5.5, C['red'], 'middle', italic=True)
s.scale(PW + G + 8, 2 * PH + G - 12)
print(s.save('open_order_turning.svg'))
