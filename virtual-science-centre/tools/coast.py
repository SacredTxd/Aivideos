"""Makes src/films/kit/coast.data.ts: the coastlines of the Earth for the globes in the films.

Source: Natural Earth 1:50m land (public domain), as packed in the npm package world-atlas 2.0.2 (ISC licence).
  python3 tools/coast.py <world-atlas folder>/land-50m.json
Each outline is thinned to about a sixth of a degree, small islands are left out, and the points are written as whole tenths
of a degree, each as its step from the one before.
"""
import json
import math
import sys

topo = json.load(open(sys.argv[1]))
sx, sy = topo["transform"]["scale"]
tx, ty = topo["transform"]["translate"]
arcs = []
for arc in topo["arcs"]:
    x = y = 0
    line = []
    for dx, dy in arc:
        x += dx
        y += dy
        line.append((x * sx + tx, y * sy + ty))
    arcs.append(line)


def ring(ids):
    out = []
    for i in ids:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        out += a if not out else a[1:]
    return out


def thin(p, tol):
    """Douglas and Peucker's way to leave out points that hardly matter."""
    if len(p) < 3:
        return p
    keep = [False] * len(p)
    keep[0] = keep[-1] = True
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (x0, y0), (x1, y1) = p[a], p[b]
        k = max(0.12, math.cos(math.radians((y0 + y1) / 2)))
        dx, dy = (x1 - x0) * k, y1 - y0
        n = math.hypot(dx, dy)
        far, at = 0, -1
        for i in range(a + 1, b):
            ex, ey = (p[i][0] - x0) * k, p[i][1] - y0
            d = abs(ex * dy - ey * dx) / n if n > 1e-9 else math.hypot(ex, ey)
            if d > far:
                far, at = d, i
        if far > tol:
            keep[at] = True
            todo += [(a, at), (at, b)]
    return [q for q, k in zip(p, keep) if k]


def area(p):
    return abs(sum((a[0] * b[1] - b[0] * a[1]) * max(0.05, math.cos(math.radians(a[1]))) for a, b in zip(p, p[1:] + p[:1]))) / 2


polygons = []
for g in topo["objects"]["land"]["geometries"]:
    polygons += [g["arcs"]] if g["type"] == "Polygon" else g["arcs"]
rings = []
for poly in polygons:
    for part in poly:
        full = ring(part)
        if area(full) < 0.18:
            continue
        # an outline that is closed on itself is cut in two halves for the thinning
        half = len(full) // 2
        line = thin(full[: half + 1], 0.16)[:-1] + thin(full[half:], 0.16)
        if len(line) > 4:
            rings.append(line)
rings.sort(key=area, reverse=True)
out = []
points = 0
for line in rings:
    q = [(round(x * 10), round(y * 10)) for x, y in line]
    q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
    points += len(q)
    flat = list(q[0])
    for a, b in zip(q, q[1:]):
        flat += [b[0] - a[0], b[1] - a[1]]
    out.append(" ".join(map(str, flat)))
text = "|".join(out)
print(
    "// Made by tools/coast.py from Natural Earth's 1:50m land (public domain; see ASSETS.md). Do not edit by hand.\n\n"
    "/** the coastlines: outlines parted by '|', each a first longitude and latitude in tenths of a degree, then steps from point to point */\n"
    f"export const COAST = '{text}';"
)
print(len(rings), "outlines,", points, "points", file=sys.stderr)
