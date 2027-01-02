"""Lift the trowelled plaster of the decorators' court off A47983.

python tools/court_plaster.py PLATE writes public/paintings/court-plaster.webp, a
sheet of 3.2 x 2.6 m that the wall repeats by mirroring. The broad clouds come from the
clean wall over the right relief, seen from far, and the marks of the trowel from the
strip beside the left relief, which is near enough to show them. The fall of light is
taken out. Nothing is drawn in. Needs numpy and opencv.
"""
import re
import sys
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
K = 160  # pixels to the metre
wall, middle = 440.11, 51.94  # face of the front and middle of the hall, src/places/south/towerSites.ts

entry = (root / 'src/archive/surveys/archiveSurvey.ts').read_text().split("id: 'A47983'")[1].split('}')[0]
at = {k: float(re.search(r'\b' + k + r': (-?[\d.]+)', entry)[1])
      for k in ('x', 'z', 'eye', 'yaw', 'pitch', 'roll', 'fov', 'shift')}


def facing(im, x0, x1, y0, y1):
    """The wall seen square on, x east from the middle and y up, in metres."""
    H, W = im.shape[:2]
    a, b, c = np.radians([-at['yaw'], at['pitch'], at['roll']])
    turn = (np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
            @ np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]])
            @ np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]))
    f = H / 2 / np.tan(np.radians(at['fov']) / 2)
    X, Y = np.meshgrid(np.arange(x0, x1, 1 / K), np.arange(y1, y0, -1 / K))
    p = np.stack([X + middle - at['x'], Y - at['eye'], np.full_like(X, wall - at['z'])], -1) @ turn
    u = W / 2 + f * p[..., 0] / -p[..., 2]
    v = H / 2 + at['shift'] * H - f * p[..., 1] / -p[..., 2]
    return cv2.remap(im, u.astype('f4'), v.astype('f4'), cv2.INTER_CUBIC)


def even(g, metres):
    g = np.log(np.clip(g, 4, 255).astype('f4'))
    return g - cv2.GaussianBlur(g, (0, 0), metres * K, borderType=cv2.BORDER_REFLECT)


plate = cv2.fastNlMeansDenoising(cv2.imread(sys.argv[1], 0), None, 6, 3, 15)
far = even(facing(plate, 3.7, 6.9, 4.4, 7.0), .4)
near = even(facing(plate, -3.76, -2.5, 3.0, 4.72), .09)
near = np.clip(near, *np.percentile(near, (3, 96)))
h, w = far.shape
# The far wall is seen so slantwise that its marks are drawn out sideways.
far = cv2.GaussianBlur(far, (0, 0), .03 * K, sigmaY=.16 * K)

# Overlapping pieces of the near strip, each from its own place, so that no figure repeats.
roll = np.random.default_rng(47983)
ph, pw, over = int(.8 * K), int(.5 * K), int(.12 * K)
ramp = lambda n: np.minimum(1, np.minimum(np.arange(1, n + 1), np.arange(n, 0, -1)) / over)
soft = np.outer(ramp(ph), ramp(pw)).astype('f4')
tile = np.zeros((h + 2 * ph, w + 2 * pw), 'f4')
power = tile.copy()
for y in range(0, h + ph, ph - over):
    for x in range(0, w + pw, pw - over):
        v, u = roll.integers(near.shape[0] - ph), roll.integers(near.shape[1] - pw)
        tile[y:y + ph, x:x + pw] += soft * near[v:v + ph, u:u + pw]
        power[y:y + ph, x:x + pw] += soft ** 2
tile = (tile / np.sqrt(power + 1e-6))[over:over + h, over:over + w]
# Stronger marks show the same clump coming back.
g = np.exp(np.clip(1.6 * far + .8 * tile, -.6, .25))
colour = np.float32([.80, .875, .93])  # blue, green, red on screen
a = colour * (g / np.median(g))[..., None] ** np.float32([1.03, 1, .98])
cv2.imwrite(str(root / 'public/paintings/court-plaster.webp'), (np.clip(a, 0, 1) * 255 + .5).astype('u1'),
            [cv2.IMWRITE_WEBP_QUALITY, 88])
print(w, h, 'spread', far.std(), near.std())
