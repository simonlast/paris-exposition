"""Trace Gerda Wegener's painted lights over L'Acropole.

  .venv/bin/python -I tools/storefront/acropole_trace.py <MAD Maciet 309-20-39>

Reads the line drawing from two photographs laid on each other: the autochrome
A47195, and a sharper plate of another day that may be measured but not
published. Writes only the drawing: tools/storefront/acropole_glass.json holds
the pen strokes of the four painted lights as [half width, x, y, x, y, ...] and,
for the first one, which the autochrome shows through a veil of sky, the outlines
of its paint at each step of grey. tools/acropole.py lays the colours in.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage as nd

root = Path(__file__).resolve().parents[2]
W, H = 912, 1296
S = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
K = np.ones((3, 3))
# Corners of the visible lights in the plate. The autochrome's are in tools/acropole.py.
corners = {
    0: ((160, 641), (300, 665), (300, 847), (159, 835)),
    2: ((466, 657), (518, 644), (518, 840), (467, 849)),
    3: ((537, 644), (655, 668), (654, 851), (536, 840)),
    5: ((826, 668), (905, 652), (904, 840), (826, 853)),
}
# Weight of the plate and of the autochrome, and the two thresholds of a line.
reading = {
    0: (1, 0, 0.115, 0.29),
    2: (0.5, 1, 0.23, 0.6),
    3: (0.9, 0.8, 0.22, 0.5),
    5: (0.9, 0.6, 0.2, 0.5),
}
# Dust, grain and the edge of a shadow, by the box that holds the whole stroke.
stray = {
    0: [(20, 130, 80, 200), (570, 0, 630, 60), (680, 130, 715, 200), (715, 100, 800, 150), (430, 1240, 490, 1290), (0, 0, 912, 24)],  # fmt: skip
    2: [(200, 10, 250, 60), (80, 1210, 140, 1250)],
    3: [(20, 130, 80, 180), (790, 1090, 870, 1160)],
    5: [(60, 30, 140, 80), (200, 1255, 912, 1296)],
}


ring = ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))


def soft(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def lines(g, s):
    g = g.astype(np.float32)
    d = g - soft(g, s)
    return soft(d / (soft(d * d, s * 3) ** 0.5 + 4), s / 4)


def ridge(g, s):
    """How much darker than both sides, against the local range."""
    g = soft(g.astype(np.float32), 1.2)
    a, b, c = (nd.gaussian_filter(g, s, order=o) for o in ((2, 0), (1, 1), (0, 2)))
    m, d = (a + c) / 2, np.sqrt(((a - c) / 2) ** 2 + b * b)
    r = np.maximum(m + d, 0) - 0.6 * np.maximum(m - d, 0)
    return np.maximum(r, 0) * s * s / (np.sqrt(soft((g - soft(g, 16)) ** 2, 34)) + 5)


def thin(m):
    m = np.pad(m.astype(np.uint8), 1)
    while True:
        before = m.sum()
        for step in (0, 1):
            q = [np.roll(m, s, (0, 1)) for s in ring]
            n, turns = sum(q), sum((q[j] == 0) & (q[(j + 1) % 8] == 1) for j in range(8))
            a, b, c, d = q[0], q[2], q[4], q[6]
            ok = (a * b * c == 0) & (b * c * d == 0) if step == 0 else (a * b * d == 0) & (a * c * d == 0)
            m = np.where((m == 1) & (n >= 2) & (n <= 6) & (turns == 1) & ok, 0, m).astype(np.uint8)
        if m.sum() == before:
            return m[1:-1, 1:-1] > 0


def segments(s):
    c = nd.convolve(s.astype(int), K, mode="constant") * s
    q = [np.roll(s, d, (0, 1)) for d in ring]
    turns = sum(~q[j] & q[(j + 1) % 8] for j in range(8))
    knots = s & (turns > 2)
    knots = nd.binary_dilation(knots, K) & s
    lab, n = nd.label(s & ~knots, K)
    return c, knots, lab, n


def prune(s, least):
    """Take off the short spurs that thinning leaves."""
    for _ in range(3):
        c, knots, lab, n = segments(s)
        size = nd.sum(lab > 0, lab, range(n + 1))
        ends = np.unique(lab[(c == 2) & (lab > 0)])
        held = set(np.unique(lab[nd.binary_dilation(knots, K, 2) & (lab > 0)]))
        s = thin(s & ~np.isin(lab, [q for q in ends if size[q] < least and q in held]))
    return s


def walk(s):
    """Skeleton to polylines, from ends and knots along single pixels."""
    c, knots, lab, n = segments(s)
    out = []
    for i, box in enumerate(nd.find_objects(lab), 1):
        ys, xs = np.nonzero(lab[box] == i)
        rest = {(int(x) + box[1].start, int(y) + box[0].start) for x, y in zip(xs, ys)}
        near = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
        tips = [p for p in rest if sum(q in rest for q in near(p)) == 1]
        p = min(tips or rest)
        line = [p]
        rest.discard(p)
        while nxt := [q for q in near(p) if q in rest]:
            p = min(nxt, key=lambda q: abs(q[0] - p[0]) + abs(q[1] - p[1]))
            line.append(p)
            rest.discard(p)
        # Reach into the knot at either end, so that lines meet.
        for at, end in ((0, line[0]), (len(line), line[-1])):
            y0, x0 = max(0, end[1] - 4), max(0, end[0] - 4)
            ky, kx = np.nonzero(knots[y0 : end[1] + 5, x0 : end[0] + 5])
            if len(kx):
                j = np.argmin((kx + x0 - end[0]) ** 2 + (ky + y0 - end[1]) ** 2)
                line.insert(at and len(line), (int(kx.mean().round()) + x0, int(ky.mean().round()) + y0) if len(kx) < 9 else (int(kx[j]) + x0, int(ky[j]) + y0))  # fmt: skip
        out.append(line)
    return out


def main(plate):
    sys.path.insert(0, str(root / "tools"))
    from acropole import quads

    colour = cv2.imread(str(root / "public/photos/full/A47195.jpg"))
    sharp = cv2.imread(plate)
    glass = {}
    for i, quad in corners.items():
        warp = lambda im, q: cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(q), S), (W, H), flags=2)
        a, b = cv2.cvtColor(warp(colour, quads[i]), 6), cv2.cvtColor(warp(sharp, quad), 6)
        M = np.eye(3, dtype=np.float32)
        for s in (40, 24):
            _, M = cv2.findTransformECC(lines(a, s), lines(b, s), M, cv2.MOTION_HOMOGRAPHY, (3, 60, 1e-5), None, 5)
        b = cv2.warpPerspective(b, M, (W, H), flags=2 | cv2.WARP_INVERSE_MAP)
        wb, wa, low, high = reading[i]
        r = wb * ridge(b, 3.2) + wa * ridge(soft(a, 2), 3.6)
        lab, _ = nd.label(r > low, K)
        s = np.isin(lab, np.setdiff1d(np.unique(lab[r > high]), [0]))
        s = prune(thin(s), 15)
        s[:9] = s[-9:] = 0
        s[:, :7] = s[:, -7:] = 0
        lab, n = nd.label(s, K)
        s &= nd.sum(s, lab, range(n + 1))[lab] > 26
        force = soft(np.where(s, np.clip(r / high * 0.8, 0.3, 1.8), 0).astype(np.float32), 5)
        force /= soft(s.astype(np.float32), 5) + 1e-3
        strokes = []
        for line in walk(s):
            p = np.array(line, float)
            lo, hi = p.min(0), p.max(0)
            if any(lo[0] >= x0 and lo[1] >= y0 and hi[0] <= x1 and hi[1] <= y1 for x0, y0, x1, y1 in stray[i]):
                continue
            q = np.pad(p, ((4, 4), (0, 0)), mode="edge")
            q = nd.gaussian_filter1d(q, 2.6, axis=0)[4:-4]
            q[0], q[-1] = p[0], p[-1]
            half = 1.2 + 1.35 * float(np.mean([force[int(y), int(x)] for x, y in line]))
            keep = cv2.approxPolyDP(q.astype(np.float32), 0.7, False)[:, 0]
            strokes.append([round(half, 1), *(int(round(v)) for v in keep.ravel())])
        glass[i] = {"strokes": strokes}
        if i == 0:
            # Outlines of the paint: everything lighter than each step of grey.
            t = cv2.bilateralFilter(cv2.bilateralFilter(b, 15, 26, 9), 15, 18, 9)
            t = soft(t, 2.5)
            glass[i]["paint"] = paint = []
            for grey in range(48, 212, 12):
                found, _ = cv2.findContours((t > grey).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
                keep = [cv2.approxPolyDP(c, 1.2, True).ravel().tolist() for c in found if cv2.contourArea(c) > 90]
                paint.append([grey, *keep])
        print(i, len(strokes), "strokes", len(glass[i].get("paint", [])), "greys")
    (root / "tools/storefront/acropole_glass.json").write_text(json.dumps(glass, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
