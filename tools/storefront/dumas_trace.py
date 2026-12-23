"""Trace the flowered print of Paul Dumas from Maciet 309-20-34 into
tools/storefront/dumas_trace.json.

The plate is a link only and is not in the repository. This keeps outlines, no
picture. The print hangs flat in the dark gown and repeats there every 130 by
161 pixels of the plate, so each part of it is seen up to three times. Laid
over one another, the repeats lose the grain and the reflections in the glass.
The mean is cut at eight tones, and only the outlines of those are kept.

About a sixth of the repeat hides behind the skirt in front in every copy. It
is filled from another part of the same print and listed as `filled`.
Usage: python tools/storefront/dumas_trace.py dumas.jpg [check.jpg]
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

here = Path(__file__).resolve().parent
plate = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
assert plate.shape == (1734, 2000)
K = 4  # steps per pixel of the plate
W, H = 130, 161
rim = 24
# The part of the gown that nothing covers.
gown = [(1560, 938), (1590, 914), (1602, 932), (1632, 951), (1660, 946), (1684, 918), (1712, 926), (1713, 975), (1712, 1030), (1690, 1030), (1660, 1036), (1637, 1054), (1637, 1100), (1631, 1200), (1623, 1348), (1556, 1348), (1562, 1200), (1563, 1000)]
y0, x0 = 880, 1500
crop = plate[y0:1400, x0:1760].astype(np.float32)
seen = np.zeros_like(crop)
cv2.fillPoly(seen, [np.int32(gown) - (x0, y0)], 1.0)


def local(a, sx, sy):
    blur = lambda q: cv2.GaussianBlur(q, (0, 0), sx, sigmaY=sy)
    return blur(a * seen) / np.maximum(blur(seen), 1e-3)


# The glass lays broad lights over the cloth: take the local mean and contrast out.
mean = local(crop, 14, 6)
flat = np.where(seen > 0, (crop - mean) / np.sqrt(np.maximum(local((crop - mean) ** 2, 16, 10), 1)), 0)
trust = np.minimum(cv2.distanceTransform(seen.astype(np.uint8), cv2.DIST_L2, 5) / 3, 1).astype(np.float32)
# A striped reflection, the shadow of a rail and the pale bar above it.
trust[952 - y0 : 1026 - y0, : 1632 - x0] *= 0.15
trust[1150 - y0 : 1183 - y0] *= 0.08

Y, X = np.mgrid[-rim * K : (H + rim) * K, -rim * K : (W + rim) * K].astype(np.float32) / K
copies = []
for a in (0, 1):
    for b in (-1, 0, 1, 2):
        # The cloth leans 3.3 pixels to the left with each repeat.
        mx = 1558 + X + a * W - 3.3 * (Y / H + b) - x0
        my = 1030 + Y + b * H + (X / W + a) * 0.5 - y0
        s = cv2.remap(flat, mx, my, cv2.INTER_CUBIC)
        q = cv2.remap(trust, mx, my, cv2.INTER_LINEAR)
        if q.sum() > 3000:
            copies.append((s, q))


def lay(pairs):
    q = sum(p[1] for p in pairs)
    return sum(p[0] * p[1] for p in pairs) / np.maximum(q, 1e-3), q


byte = lambda x: np.clip(x * 45 + 110, 0, 255).astype(np.uint8)
soft = lambda x: byte(cv2.GaussianBlur(x, (0, 0), 3))
gx, gy = np.meshgrid(np.arange(X.shape[1], dtype=np.float32), np.arange(X.shape[0], dtype=np.float32))
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
flow.setFinestScale(3)
tone, weight = lay(copies)
for _ in range(3):
    # The gown is not quite flat: slide each copy to the mean of all.
    moved = []
    for s, q in copies:
        d = flow.calc(soft(tone), soft(np.where(q > 0.05, s, tone)), None)
        d = np.clip(cv2.GaussianBlur(d, (0, 0), 28), -14, 14)
        moved.append(tuple(cv2.remap(p, gx + d[..., 0], gy + d[..., 1], cv2.INTER_LINEAR) for p in (s, q)))
    tone, weight = lay(moved)


def once(a):
    """One repeat, its four rims folded in."""
    a = a.copy()
    r, w, h = rim * K, W * K, H * K
    a[:, w : w + r] += a[:, :r]
    a[:, r : 2 * r] += a[:, w + r :]
    a[h : h + r] += a[:r]
    a[r : 2 * r] += a[h + r :]
    return a[r : r + h, r : r + w]


q = once(weight)
tone = once(tone * weight) / np.maximum(q, 1e-3)
tone = np.where(q > 0.02, tone, 0)
known = cv2.GaussianBlur(np.clip((q - 0.08) / 0.15, 0, 1), (0, 0), 3)
move = (52, -78)  # down and across, in plate pixels
other, okay = (np.roll(p, (-move[0] * K, move[1] * -K), (0, 1)) for p in (tone, known))
gap = 1 - known
print('hidden share', round(float(gap.mean()), 3), 'left bare', round(float((gap * (1 - okay)).mean()), 3))
tone = tone * known + other * okay * gap
big = np.pad(tone, 40, mode='wrap')
big = cv2.GaussianBlur(big, (0, 0), 1.2)
big = big + 1.1 * (big - cv2.GaussianBlur(big, (0, 0), 6))  # undo the softness of the lens a little


def rings(mask, least):
    out = []
    for c in cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c) >= least * K * K:
            c = cv2.approxPolyDP(c, 0.9, True)[:, 0]
            if len(c) > 2:
                out.append([[round(float(u - 40) / K, 1), round(float(v - 40) / K, 1)] for u, v in c])
    return out


cuts = [-0.4, -0.1, 0.2, 0.5, 0.85, 1.25, 1.75, 2.3]
# Flowers are where the light patches lie broad and close; the rest is foliage.
broad = cv2.GaussianBlur(np.clip(big, 0, 2.5), (0, 0), 3.0 * K)
data = {
    'size': [W, H],
    'cuts': cuts,
    'tones': [rings(big > c, 0.5 if c > 1 else 1.0) for c in cuts],
    'flowers': rings(broad > 0.52, 20),
    'filled': rings(np.pad(gap, 40, mode='wrap') > 0.5, 20),
}
(here / 'dumas_trace.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
if len(sys.argv) > 2:
    pic = byte(big[40:-40, 40:-40])
    pic = np.tile(pic, (1, 2))
    mask = np.tile(byte((broad[40:-40, 40:-40] > 0.52) * 2.0), (1, 1))
    cv2.imwrite(sys.argv[2], np.hstack([pic, mask]))
