"""Lift the trowelled plaster of the decorators' court off A47983.

python tools/court_plaster.py PLATE writes public/paintings/court-plaster.webp, a
sheet of 6.4 x 5.2 m that the wall repeats by mirroring. The broad clouds come from the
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
far = even(facing(plate, 3.7, 6.9, 4.4, 7.0), .9)
near = even(facing(plate, -3.76, -2.5, 3.0, 4.72), .09)
near = np.clip(near, *np.percentile(near, (3, 96)))
h, w = far.shape
# The far wall is seen so slantwise that its marks are drawn out sideways.
far = cv2.GaussianBlur(far, (0, 0), .03 * K, sigmaY=.16 * K)

# Two sheets each way are made, so that nobody sees one come back. The marks of the near strip are of even strength
# all over, and no clump of them stands out, or it would be seen again and again.
roll = np.random.default_rng(47983)
h, w = 2 * h, 2 * w
near /= np.sqrt(cv2.GaussianBlur(near ** 2, (0, 0), .12 * K, borderType=cv2.BORDER_REFLECT)) + .3 * near.std()
near *= .035 / near.std()


def spread(piece):
    """More of the same: every length and slant of mark as strong as in the piece, in places of their own."""
    a, b = (np.hanning(n) for n in piece.shape)
    sizes = np.abs(np.fft.fft2(piece * np.outer(a, b), (h, w)))
    out = np.fft.ifft2(sizes * np.exp(1j * np.angle(np.fft.fft2(roll.normal(size=(h, w)))))).real
    return (out * piece.std() / out.std()).astype('f4')


# Overlapping pieces of the near strip, each from its own place, so that no figure repeats.
ph, pw, over = int(.5 * K), int(.36 * K), int(.12 * K)
ramp = lambda n: np.minimum(1, np.minimum(np.arange(1, n + 1), np.arange(n, 0, -1)) / over)
soft = np.outer(ramp(ph), ramp(pw)).astype('f4')
tile = np.zeros((h + 2 * ph, w + 2 * pw), 'f4')
power = tile.copy()
for y in range(0, h + ph, ph - over):
    for x in range(0, w + pw, pw - over):
        v, u = roll.integers(near.shape[0] - ph), roll.integers(near.shape[1] - pw)
        y0, x0 = max(0, y - roll.integers(over)), max(0, x - roll.integers(over))
        tile[y0:y0 + ph, x0:x0 + pw] += soft * near[v:v + ph, u:u + pw]
        power[y0:y0 + ph, x0:x0 + pw] += soft ** 2
tile = (tile / np.sqrt(power + 1e-6))[over:over + h, over:over + w]
tile = .75 * tile + .65 * spread(near)
# The float went up and down. Marks that lie level are seams of the pieces and of the plate's own grain.
fy, fx = np.meshgrid(np.fft.fftfreq(h), np.fft.fftfreq(w), indexing='ij')
tile = np.fft.ifft2(np.fft.fft2(tile) * (fx ** 2 + 1e-9) / (fx ** 2 + .35 * fy ** 2 + 1e-9)).real.astype('f4')
# Some hands' breadths are combed hard and others floated nearly smooth.
hard = cv2.GaussianBlur(roll.normal(size=(h, w)).astype('f4'), (0, 0), .22 * K, borderType=cv2.BORDER_REFLECT)
tile *= np.clip(1 + .5 * hard / hard.std(), .25, 2) * .035 / tile.std()
# The cleaning of the plate took the edge off the marks.
for wide in (1.2, 3):
    tile += .8 * (tile - cv2.GaussianBlur(tile, (0, 0), wide))
tile *= .035 / tile.std()
far = spread(far)
# Beside the photograph the first strength (1.6 and .8) had half the marks of 1925.
g = np.exp(np.clip(1.7 * far + 1.55 * tile, -.6, .3))
colour = np.float32([.846, .893, .925])  # blue, green, red on screen
a = colour * (g / np.median(g))[..., None] ** np.float32([1.03, 1, .98])
cv2.imwrite(str(root / 'public/paintings/court-plaster.webp'), (np.clip(a, 0, 1) * 255 + .5).astype('u1'),
            [cv2.IMWRITE_WEBP_QUALITY, 80])
print(w, h, 'spread', far.std(), near.std())
