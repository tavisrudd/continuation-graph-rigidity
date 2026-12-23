"""Draw terms/tangent-trace.svg: a frame, its six secants and one tangent.

    python3 terms/draw.py

A real affine picture. The tangent meets the three secants that avoid its centre in one point each.
Those points and the centre are not legal. The sampled points between them are.
"""
from itertools import combinations
from pathlib import Path

W, H = 340, 250
FRAME = [(36, 122), (138, 30), (248, 88), (178, 214)]
SLOPE = 0.02


def meet(p, d, r, e):
    """The intersection of p + s d with r + u e."""
    det = d[1] * e[0] - d[0] * e[1]
    s = ((r[1] - p[1]) * e[0] - (r[0] - p[0]) * e[1]) / det
    return p[0] + s * d[0], p[1] + s * d[1]


def clipped(p, d):
    """The part of the line p + s d inside the picture."""
    ends = []
    for r, e in [((4, 0), (0, 1)), ((W - 4, 0), (0, 1)), ((0, 4), (1, 0)), ((0, H - 4), (1, 0))]:
        if d[0] * e[1] != d[1] * e[0]:
            x, y = meet(p, d, r, e)
            if 3.9 <= x <= W - 3.9 and 3.9 <= y <= H - 3.9:
                ends.append((x, y))
    return min(ends), max(ends)


def line(a, b, style):
    return f'<path d="M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}" {style}/>'


out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{3*W}" height="{3*H}">']
for a, b in combinations(FRAME, 2):
    out.append(line(*clipped(a, (b[0] - a[0], b[1] - a[1])), 'stroke="var(--muted)" stroke-opacity=".7" stroke-width="1.1"'))
t, direction = FRAME[0], (1, SLOPE)
out.append(line(*clipped(t, direction), 'stroke="var(--blue)" stroke-width="2.2"'))
illegal = [meet(t, direction, a, (b[0] - a[0], b[1] - a[1])) for a, b in combinations(FRAME[1:], 2)]
assert all(0 < x < W for x, _ in illegal)
for x in range(16, W - 8, 21):
    if all(abs(x - z) > 11 for z in [t[0], *(p[0] for p in illegal)]):
        out.append(f'<circle cx="{x}" cy="{t[1] + SLOPE * (x - t[0]):.1f}" r="4.6" fill="var(--blue)"/>')
for x, y in illegal:
    out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.6" fill="var(--paper)" stroke="var(--rust)" stroke-width="1.8"/>')
for x, y in FRAME:
    out.append(f'<rect x="{x-6}" y="{y-6}" width="12" height="12" fill="var(--ink)"/>')
out.append(f'<text x="{t[0]-4}" y="{t[1]+26}" fill="var(--ink)" font-family="STIX Two Text,serif" font-size="19" font-style="italic" text-anchor="middle">t</text>')
out.append('</svg>')
Path(__file__).with_name('tangent-trace.svg').write_text('\n'.join(out) + '\n')
