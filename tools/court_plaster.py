"""Lift the trowelled plaster of the decorators' court off A47983.

python tools/court_plaster.py PLATE writes public/paintings/court-plaster.webp, a
sheet of 6.4 x 5.2 m that the wall repeats by mirroring. The broad clouds come from the
clean wall over the right relief, seen from far, and the marks of the trowel from the
strip beside the left relief, which is near enough to show them. The smooth footing on the
same plate tells how much of them is only grain, and that is taken off. The fall of light is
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


raw = cv2.imread(sys.argv[1], 0)
plate = cv2.fastNlMeansDenoising(raw, None, 6, 3, 15)
far = even(facing(plate, 3.7, 6.9, 4.4, 7.0), .9)
near = even(facing(raw, -3.76, -2.42, 2.95, 4.86), .3)
near = np.clip(near, *np.percentile(near, (1, 99)))
smooth = even(facing(raw, -5.76, -4.64, .15, 1.3), .3)
h, w = far.shape
# The far wall is seen so slantwise that its marks are drawn out sideways.
far = cv2.GaussianBlur(far, (0, 0), .03 * K, sigmaY=.16 * K)

# Two sheets each way are made, so that nobody sees one come back.
roll = np.random.default_rng(47983)
h, w = 2 * h, 2 * w


def strength(piece, shape):
    """How strong each length and slant of mark is in a piece, for every pixel of it."""
    a, b = (np.hanning(n) for n in piece.shape)
    window = np.outer(a, b)
    power = np.abs(np.fft.fft2((piece - piece.mean()) * window, shape)) ** 2 / (window ** 2).sum()
    return cv2.GaussianBlur(np.fft.fftshift(power).astype('f4'), (0, 0), 1.5)


# The part of each mark that the smooth footing does not show too is plaster, the rest grain.
n = near.shape
plaster = np.clip(1 - 1.15 * strength(smooth, n) / strength(near, n), 0, 1)
near = np.fft.ifft2(np.fft.fft2(near) * np.fft.ifftshift(plaster)).real.astype('f4')


def spread(piece):
    """More of the same: every length and slant of mark as strong as in the piece, in places of their own."""
    a, b = (np.hanning(n) for n in piece.shape)
    sizes = np.abs(np.fft.fft2(piece * np.outer(a, b), (h, w)))
    out = np.fft.ifft2(sizes * np.exp(1j * np.angle(np.fft.fft2(roll.normal(size=(h, w)))))).real
    return (out * piece.std() / out.std()).astype('f4')


# Overlapping pieces of the near strip, each from its own place, so that no figure repeats.
ph, pw, over = int(.9 * K), int(.6 * K), int(.25 * K)
ramp = lambda n: np.minimum(1, np.minimum(np.arange(1, n + 1), np.arange(n, 0, -1)) / over)
soft = np.outer(ramp(ph), ramp(pw)).astype('f4')
tile = np.zeros((h + 2 * ph, w + 2 * pw), 'f4')
power = tile.copy()
for y in range(0, h + ph, ph - over):
    for x in range(0, w + pw, pw - over):
        v, u = roll.integers(near.shape[0] - ph), roll.integers(near.shape[1] - pw)
        y0, x0 = max(0, y - roll.integers(over)), max(0, x - roll.integers(over))
        piece = near[v:v + ph, u:u + pw]
        tile[y0:y0 + ph, x0:x0 + pw] += soft * (piece[:, ::-1] if roll.random() < .5 else piece)
        power[y0:y0 + ph, x0:x0 + pw] += soft ** 2
tile = (tile / np.sqrt(power + 1e-6))[over:over + h, over:over + w]
tile = .8 * tile + .6 * spread(near)
# The float went up and down. Marks that lie level are the plate's own grain, drawn out sideways.
fy, fx = np.meshgrid(np.fft.fftfreq(h), np.fft.fftfreq(w), indexing='ij')
level = np.exp(-(np.arctan2(np.abs(fx), np.abs(fy) + 1e-9) / .45) ** 2)
tile = np.fft.ifft2(np.fft.fft2(tile) * (1 - .65 * level)).real.astype('f4')
tile *= near.std() / tile.std()
far = spread(far)
# Taking the grain off also took the edge off the float's upright strokes, 1 to 3 cm wide.
line = cv2.GaussianBlur(tile, (0, 0), .5, sigmaY=.03 * K)
line -= cv2.GaussianBlur(line, (0, 0), .013 * K, sigmaY=.05 * K)
tile += .7 * tile.std() / line.std() * line
# Some hands' breadths are combed hard and others floated nearly smooth.
hard = cv2.GaussianBlur(roll.normal(size=(h, w)).astype('f4'), (0, 0), .16 * K, sigmaY=.3 * K, borderType=cv2.BORDER_REFLECT)
tile *= np.clip(1 + .42 * hard / hard.std(), .3, 1.7)
tile *= .046 / tile.std()
# Sun and film flatten paint, so it holds more than the plate shows.
g = np.exp(.2 * np.tanh((1.5 * far + 1.1 * tile) / .2))
colour = np.float32([.785, .828, .858])  # blue, green, red on screen, a shade under the smooth footing
a = colour * (g / np.median(g))[..., None] ** np.float32([1.03, 1, .98])
cv2.imwrite(str(root / 'public/paintings/court-plaster.webp'), (np.clip(a, 0, 1) * 255 + .5).astype('u1'),
            [cv2.IMWRITE_WEBP_QUALITY, 84])
print(w, h, 'spread', far.std(), near.std(), tile.std())
