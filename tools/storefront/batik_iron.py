"""Trace the letters and the wrought flower of Le Batik Français.

Reads the frontal photograph EALP 0 223 (Musée des Arts décoratifs, link only)
straightened to 1 pixel per millimetre, with the middle of the front at x 1650
and the top of the plinth at y 3200. Writes tools/storefront/batik-iron.json:
closed outlines in metres from that point. Letters that stand against the
bright sky are drawn by hand over the photograph, since they print as white on
white. Usage: python tools/storefront/batik_iron.py <straightened.png> [preview.png]
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
photo = cv2.imread(sys.argv[1], 0)
K = 4
X0, Y0 = 1650, 3200


def crop(x0, x1, y0, y1):
    a = photo[round(Y0 - y1 * 1000) : round(Y0 - y0 * 1000), round(X0 + x0 * 1000) : round(X0 + x1 * 1000)]
    return cv2.GaussianBlur(cv2.resize(a, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC), (0, 0), 3.0)


def smooth(c, s=3.4):
    """Round the pixel steps without moving the outline."""
    p = c[:, 0].astype(np.float32)
    k = cv2.getGaussianKernel(19, s).ravel()
    if len(p) < 30:
        return None
    q = np.stack([np.convolve(np.r_[p[-9:, i], p[:, i], p[:9, i]], k, 'valid') for i in (0, 1)], 1)
    return cv2.approxPolyDP(np.ascontiguousarray(q, np.float32).reshape(-1, 1, 2), 1.15, True)[:, 0]


def outlines(mask, x0, y1, least=3000):
    found, tree = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    put = lambda q: [[round(float(x0 + x / K / 1000), 5), round(float(y1 - y / K / 1000), 5)] for x, y in q]
    out = []
    for i, c in enumerate(found):
        if tree[0][i][3] >= 0 or cv2.contourArea(c) < least:
            continue
        q = smooth(c)
        if q is None:
            continue
        holes = [smooth(d) for j, d in enumerate(found) if tree[0][j][3] == i and cv2.contourArea(d) > 260]
        out.append(dict(outline=put(q), holes=[put(h) for h in holes if h is not None and len(h) > 2]))
    return out


def field(x0, x1, inside, level, strokes=(), without=()):
    """One sign: thresholded letters inside the frame, plus drawn strokes."""
    y0, y1 = 2.27, 2.56
    a = crop(x0, x1, y0, y1)
    to = lambda pts: np.int32([((x - x0) * 1000 * K, (y1 - y) * 1000 * K) for x, y in pts])
    mask = (a > level).astype(np.uint8)
    keep = cv2.fillPoly(np.zeros_like(mask), [to(inside)], 1)
    for w in without:
        cv2.fillPoly(keep, [to(w)], 0)
    mask &= keep
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    for width, *pts in strokes:
        cv2.polylines(mask, [to(pts)], False, 1, round(width * 1000 * K), cv2.LINE_8)
    return outlines(mask, x0, y1)


def lozenge(x0, x1, a, b):
    """The six-sided opening in which the letters stand."""
    return [(x0, 2.365), (x0, 2.463), (a, 2.537), (b, 2.537), (x1, 2.463), (x1, 2.365), (b, 2.293), (a, 2.293)]


W = 0.0125
pangon = field(
    -1.38, -0.70, lozenge(-1.36, -0.737, -1.19, -0.885), 214,
    strokes=[
        (W, (-1.341, 2.36), (-1.327, 2.468), (-1.312, 2.402), (-1.297, 2.482), (-1.279, 2.335)),
        (0.011, (-1.278, 2.442), (-1.267, 2.494), (-1.256, 2.454), (-1.247, 2.502), (-1.243, 2.437)),
        (0.011, (-1.236, 2.437), (-1.234, 2.511)),
        (0.009, (-1.234, 2.514), (-1.2, 2.518)),
        (0.008, (-1.234, 2.484), (-1.214, 2.485)),
        (0.009, (-1.24, 2.435), (-1.2, 2.436)),
        (0.009, (-1.266, 2.383), (-1.2, 2.383)),
        (0.009, (-1.276, 2.361), (-1.208, 2.361)),
        (0.009, (-1.266, 2.338), (-1.2, 2.338)),
        (0.014, (-1.196, 2.296), (-1.196, 2.531)),
        (0.012, (-1.2, 2.53), (-1.165, 2.53)),
    ],
    without=[[(-1.38, 2.27), (-1.38, 2.56), (-1.204, 2.56), (-1.204, 2.27)]],
)  # fmt: skip
batik = field(-0.45, 0.45, lozenge(-0.429, 0.417, -0.29, 0.27), 214)
boetie = field(
    0.71, 1.37, lozenge(0.735, 1.352, 0.9, 1.19), 214,
    strokes=[
        (W, (1.171, 2.296), (1.171, 2.532)),
        (0.011, (1.171, 2.529), (1.204, 2.529)),
        (0.009, (1.171, 2.447), (1.199, 2.447)),
        (0.011, (1.168, 2.3), (1.203, 2.3)),
        (W, (1.206, 2.522), (1.262, 2.5)),
        (W, (1.231, 2.3), (1.231, 2.512)),
        (W, (1.256, 2.497), (1.306, 2.478)),
        (W, (1.279, 2.322), (1.279, 2.486)),
        (W, (1.309, 2.336), (1.309, 2.474)),
        (0.01, (1.309, 2.469), (1.34, 2.455)),
        (0.009, (1.309, 2.424), (1.333, 2.424)),
        (0.01, (1.309, 2.342), (1.342, 2.356)),
    ],
    without=[[(1.161, 2.27), (1.161, 2.56), (1.4, 2.56), (1.4, 2.27)]],
)  # fmt: skip

# The flower that hangs in the middle window. The round beads and the bud are
# solids of their own in batik.mjs.
x0, x1, y0, y1 = -0.13, 0.12, 1.625, 2.05
a = crop(x0, x1, y0, y1)
flower = (a > 128).astype(np.uint8)
to = lambda x, y: (round((x - x0) * 1000 * K), round((y1 - y) * 1000 * K))
# The straight frame, its ties and the struts are plain bars in batik.mjs.
poly = [(-0.069, 1.637), (0.073, 1.637), (0.126, 1.873), (0.098, 2.0305), (-0.1, 2.0305), (-0.123, 1.873)]
flower &= cv2.fillPoly(np.zeros_like(flower), [np.int32([to(*p) for p in poly])], 1)
frame = [(-0.0975, 2.0365), (-0.1255, 1.873), (-0.0715, 1.632), (0.0755, 1.632), (0.129, 1.873), (0.096, 2.0365)]
cv2.polylines(flower, [np.int32([to(*p) for p in frame])], True, 0, round(11 * K))
for x, y in ((-0.1, 2.008), (-0.117, 1.915), (0.101, 2.01), (0.12, 1.918)):
    cv2.rectangle(flower, to(x - 0.016, y + 0.0105), to(x + 0.016, y - 0.0105), 0, -1)
data = dict(pangon=pangon, batik=batik, boetie=boetie, flower=outlines(flower, x0, y1, 700))
(root / 'tools/storefront/batik-iron.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
print({k: (len(v), sum(len(q['outline']) + sum(map(len, q['holes'])) for q in v)) for k, v in data.items()})
if len(sys.argv) > 2:
    s = 1.45
    sheet = []
    for (u0, u1, v0, v1), k in (((-1.45, -0.65, 2.2, 2.62), 'pangon'), ((-0.5, 0.5, 2.2, 2.62), 'batik'),
                                ((0.65, 1.45, 2.2, 2.62), 'boetie'), ((-0.15, 0.15, 1.6, 2.07), 'flower')):  # fmt: skip
        a = photo[round(Y0 - v1 * 1000) : round(Y0 - v0 * 1000), round(X0 + u0 * 1000) : round(X0 + u1 * 1000)]
        z = 1 if k != 'flower' else 1.6
        a = cv2.cvtColor(cv2.resize(a, None, fx=1.9 * z, fy=1.9 * z), cv2.COLOR_GRAY2BGR)
        b = np.full_like(a, 40)
        for q in data[k]:
            for im, fill in ((a, False), (b, True)):
                p = [np.int32([((x - u0) * 1900 * z, (v1 - y) * 1900 * z) for x, y in r]) for r in [q['outline'], *q['holes']]]
                cv2.fillPoly(im, p, (235, 235, 235)) if fill else cv2.polylines(im, p, True, (0, 0, 255), 1, cv2.LINE_AA)
        sheet.append(np.hstack([a, b]))
    w = max(q.shape[1] for q in sheet)
    cv2.imwrite(sys.argv[2], np.vstack([np.pad(q, ((0, 6), (0, w - q.shape[1]), (0, 0))) for q in sheet]))
