"""Trace the carved animals over the Gant shop windows from A47967S.

Writes tools/gant/leap.png and ridge.png: the plate against the plain plaster
around it, 400 pixels to the metre, where white is untouched wall. The bake in
tools/storefront/gant.mjs reads the relief and its shading from them.
The plate is averaged with A47968S, taken moments apart, before it is sharpened.
Usage: animals.py <plate.png> <south.png> <north.png>
  plate.png  the averaged plate, 2560 wide
  *.png      sharpened crops of it, three times enlarged, starting at ORIGIN
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parents[2]
frames = json.loads((root / 'tools/storefront/gant.json').read_text())
P, U0, U1, V0, V1 = 400, -1.75, 1.75, 0.05, 1.95
SIZE = round((U1 - U0) * P), round((V1 - V0) * P)
ORIGIN = {'leap': (770, 730), 'ridge': (270, 800)}
# The name over the south window stands a little left of where the frame has it.
SHIFT = {'leap': (-0.04, 0.03), 'ridge': (0.08, 0.08)}
# Where there is carving, by eye, and the stains and scratches inside it.
KEEP = {
    'leap': [(-1.62, 0.17), (1.55, 0.17), (1.5, 0.45), (1.33, 0.85), (1.0, 1.25), (0.35, 1.33),
             (-0.05, 1.4), (-0.6, 1.33), (-1.2, 1.3), (-1.55, 0.75)],
    'ridge': [(-1.5, 0.15), (1.6, 0.15), (1.62, 1.1), (1.35, 1.35), (0.65, 1.42), (0.1, 1.5),
              (-0.7, 1.42), (-1.3, 1.15), (-1.55, 0.7)],
}
DROP = {'leap': [], 'ridge': [(0.2, 0.65, 1.28, 1.5), (0.77, 0.96, 1.02, 1.42), (1.49, 1.7, 0.1, 0.6),
                              (0.18, 0.52, 0.85, 1.18)]}

def flat(image, name, side, origin=(0, 0), k=1):
    f = frames[side]

    def pixel(u, v):
        u += SHIFT[name][1 if u > 0 else 0]
        p = np.array(f['turn']) @ (np.array([u, v + 3.846, 0.549]) - f['eye'])
        x = f['focal'][0] * p[0] / -p[2] + f['centre'][0]
        y = f['focal'][1] * p[1] / p[2] + f['centre'][1]
        return (x - origin[0]) * k, (y - origin[1]) * k

    src = np.float32([pixel(*c) for c in ((U0, V1), (U1, V1), (U1, V0), (U0, V0))])
    to = np.float32([(0, 0), (SIZE[0], 0), SIZE, (0, SIZE[1])])
    out = cv2.warpPerspective(image, cv2.getPerspectiveTransform(src, to), SIZE, flags=cv2.INTER_CUBIC)
    return cv2.cvtColor(out, cv2.COLOR_BGR2GRAY).astype(np.float32)


def against_plaster(g):
    """Divide by the plain wall nearby, a high percentile over about 0.8 m."""
    q = cv2.resize(g, None, fx=0.1, fy=0.1, interpolation=cv2.INTER_AREA)
    k = 16
    pad = cv2.copyMakeBorder(q, k, k, k, k, cv2.BORDER_REFLECT)
    m = np.float32([[np.percentile(pad[y:y + 2 * k + 1, x:x + 2 * k + 1], 72) for x in range(q.shape[1])]
                    for y in range(q.shape[0])])
    return g / cv2.resize(cv2.GaussianBlur(m, (0, 0), 6), SIZE, interpolation=cv2.INTER_CUBIC)


def poly(points):
    return np.int32([[(u - U0) * P, (V1 - v) * P] for u, v in points])


plate, *crops = [cv2.imread(a) for a in sys.argv[1:4]]
for name, side, crop in (('leap', 'south', crops[0]), ('ridge', 'north', crops[1])):
    # The sharpened crop says where an edge runs, the plate whether there is one.
    sharp = against_plaster(flat(crop, name, side, ORIGIN[name], 3))
    soft = against_plaster(cv2.GaussianBlur(flat(plate, name, side), (0, 0), 6))
    mask = cv2.fillPoly(np.zeros(sharp.shape, np.uint8), [poly(KEEP[name])], 1)
    for a, b, c, d in DROP[name]:
        cv2.fillPoly(mask, [poly([(a, c), (b, c), (b, d), (a, d)])], 0)
    tone = 0.85 * sharp + 0.15 * soft
    # Plain wall stays plain, and the edge of the carving fades into it.
    wall = np.clip((soft - 0.955) / 0.03, 0, 1) * np.clip((tone - 0.88) / 0.06, 0, 1)
    keep = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 8) * mask * (1 - wall)
    tone = 1 + (np.clip(tone, 0.55, 1.08) - 1) * keep
    cv2.imwrite(str(root / f'tools/gant/{name}.png'), np.uint8(np.clip(tone * 230, 0, 255)))
