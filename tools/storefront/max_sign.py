"""Trace the wrought panel of Fourrures MAX from the 1925 plate.

Reads the plate straightened to 2 pixels per millimetre and writes
tools/storefront/max-sign.json: closed outlines in millimetres from the lower
middle of the panel, each with its cut-outs. The dark coat, the deer's legs and the hidden stems
are drawn by hand, because the print loses them. See research/storefronts.md.
Usage: python tools/storefront/max_sign.py <straightened.png> [preview.png]
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
im = cv2.imread(sys.argv[1], 0).astype(np.float32)
H, W = im.shape
soft = cv2.GaussianBlur(im, (0, 0), 2.4)
# The coat's facings print grey and the thin letters print bold.
level = np.full((H, W), 112.0)
level[770:1345, 270:625] = 66
level[1515:] = 142
level[1515:, :215] = level[1515:, 1030:] = 112
pale = (soft > level).astype(np.uint8)

# Keep what lies inside the frame, which the shop builds from plain bars.
arch = [(66, 1770), (66, 240), (170, 210), (262, 172), (400, 112), (520, 82), (620, 76), (730, 88)]
arch += [(860, 126), (985, 180), (1090, 222), (1160, 246), (1160, 1770)]
inside = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(arch)], 1)
pale &= cv2.erode(inside, np.ones((9, 9), np.uint8))
# Daylight behind the panel, broken up by the bridge lamp, shows here.
glare = cv2.ellipse(np.zeros((H, W), np.uint8), (1004, 742), (142, 152), 0, 0, 360, 1, -1)
pale &= 1 - glare
rail = 1512
pale[rail - 5 : rail + 5] = 0
pale[1764:] = 0

shapes = []


def smooth(c):
    """Round the pixel steps without moving the outline."""
    p = c[:, 0].astype(np.float32)
    n = len(p)
    if n < 12:
        return p
    k = cv2.getGaussianKernel(13, 2.2).ravel()
    q = np.stack([np.convolve(np.r_[p[-6:, i], p[:, i], p[:6, i]], k, 'valid') for i in (0, 1)], 1)
    keep = cv2.approxPolyDP(np.ascontiguousarray(q, np.float32).reshape(-1, 1, 2), 1.1, True)[:, 0]
    return keep


def collect(mask, kind, least=150):
    found, tree = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if tree is None:
        return
    for i, (c, h) in enumerate(zip(found, tree[0])):
        if h[3] >= 0 or cv2.contourArea(c) < least:
            continue
        q0 = c[:, 0, 1].mean()
        holes = [smooth(d) for j, d in enumerate(found) if tree[0][j][3] == i and cv2.contourArea(d) > (90 if q0 > 1500 else 420)]
        q = smooth(c)
        if len(q) > 2:
            shapes.append((kind, q, [h for h in holes if len(h) > 2]))


collect(pale, 'pale')


def draw(kind, outline):
    """A hand-drawn shape through a few points, rounded."""
    mask = np.zeros((H, W), np.uint8)
    p = np.float32(outline)
    for _ in range(3):
        a, b = p, np.roll(p, -1, 0)
        p = np.stack([a * 0.75 + b * 0.25, a * 0.25 + b * 0.75], 1).reshape(-1, 2)
    cv2.fillPoly(mask, [np.int32(p.round())], 1)
    collect(mask, kind)


# The coat between its pale facings, collar, cuff and hem.
draw('dark', [(352, 600), (420, 690), (480, 720), (545, 735), (600, 640), (608, 760), (592, 900),
              (578, 1080), (572, 1290), (520, 1300), (470, 1290), (380, 1300), (372, 1120), (352, 1000),
              (300, 960), (330, 860), (372, 770)])  # fmt: skip
# Neck and lower legs of the deer, as they stand on the show card.
draw('dark', [(676, 1096), (712, 1106), (700, 1200), (694, 1330), (702, 1470), (678, 1470), (678, 1330), (684, 1200)])
draw('dark', [(722, 1104), (752, 1104), (742, 1210), (748, 1330), (764, 1470), (740, 1470), (730, 1330), (724, 1210)])
draw('dark', [(930, 1090), (990, 1100), (984, 1180), (960, 1250), (976, 1340), (968, 1470), (944, 1470), (950, 1340),
              (934, 1250), (946, 1170)])  # fmt: skip
draw('dark', [(960, 1080), (1004, 1090), (1010, 1180), (1000, 1260), (1024, 1350), (1022, 1470), (998, 1470),
              (1000, 1350), (980, 1260), (986, 1170)])  # fmt: skip
# Leaves repeated from the upper left of the panel, where daylight hides the
# real ones.
patch = np.zeros((H, W), np.uint8)
source = pale[262:562, 90:350]
source = cv2.flip(source, 1)
patch[600:900, 892:1152] = source
patch &= cv2.erode(glare, np.ones((9, 9), np.uint8))
patch &= 1 - cv2.dilate(pale, np.ones((13, 13), np.uint8))
collect(patch, 'guess', 260)

# Hidden stems: the shortest net that ties every piece to its neighbours.
pieces = [np.vstack([q]) for _, q, _ in shapes]
centre = np.array([q.mean(0) for q in pieces])
field = [i for i in range(len(pieces)) if centre[i][1] < 1500]
edge = np.float32([(56, y) for y in range(260, 1500, 20)] + [(1172, y) for y in range(260, 1500, 20)]
                  + [(x, 1500) for x in range(70, 1160, 20)])  # fmt: skip
nodes = [edge] + [pieces[i] for i in field]
near = {}


def gap(a, b):
    if (a, b) not in near:
        d = np.linalg.norm(nodes[a][:, None] - nodes[b][None], axis=-1)
        i, j = np.unravel_index(d.argmin(), d.shape)
        near[a, b] = (d[i, j], nodes[a][i], nodes[b][j])
    return near[a, b]


mid = [None] + [n.mean(0) for n in nodes[1:]]
best = {k: (gap(0, k), 0) for k in range(1, len(nodes))}
stems = []
while best:
    k = min(best, key=lambda i: best[i][0][0])
    (d, a, b), parent = best.pop(k)
    if d > 3:
        inner = mid[k] * 0.6 + b * 0.4
        start = a if parent == 0 else a * 0.4 + mid[parent] * 0.6
        stems.append([start.tolist(), a.tolist(), b.tolist(), inner.tolist()])
    for i in best:
        g = gap(k, i)
        if g[0] < best[i][0][0]:
            best[i] = (g, k)

x0, y0 = 614, 1784
mm = lambda p: [[round(float((x - x0) / 2), 2), round(float((y0 - y) / 2), 2)] for x, y in p]
data = dict(
    shapes=[dict(kind=k, outline=mm(q), holes=[mm(h) for h in hs]) for k, q, hs in shapes],
    stems=[mm(s) for s in stems],
)
(root / 'tools/storefront/max-sign.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
print(len(shapes), 'shapes', sum(len(q) for _, q, _ in shapes), 'points', len(stems), 'stems')
if len(sys.argv) > 2:
    out = np.full((H, W, 3), 24, np.uint8)
    for s in stems:
        cv2.polylines(out, [np.int32(s)], False, (90, 90, 90), 5)
    for kind in ('dark', 'pale', 'guess'):
        for k, q, hs in shapes:
            if k == kind:
                colour = dict(dark=(70, 60, 50), pale=(200, 220, 230), guess=(120, 200, 160))[k]
                cv2.fillPoly(out, [np.int32(q), *[np.int32(h) for h in hs]], colour, cv2.LINE_AA)
    cv2.imwrite(sys.argv[2], out)
