"""Trace the marble of the Sèvres garden arches from A45501S.

python tools/sevres_marble.py writes public/south/sevres.webp.

The plate shows the outer face of the south-west arch almost square on, so
the camera of that view turns the face upright without any stretching. Every
pale vein is then outlined at half its own brightness. The picture holds two
panels, one above the other: the traced face itself, and a sheet that repeats
for the other faces and the low wall, laid shell by shell after the sizes and
the lie of the veins in the three plates. Red is the distance to the edge of a vein, green the
light and dark clouds of the ground, blue the veins as they are, each as pale
as in the plate, for when they are too far off to have an edge.
"""
from pathlib import Path
import cv2
import numpy as np
from plate_fit import project

ROOT = Path(__file__).resolve().parents[1]
CAMERA = (-8.1313, 297.2973, 1.1037, 45.2941, -.8098, -.1829, 33.618, .1437)
AXIS, MIDDLE, RING, HALF_THICK = .3, 288.57, 6.1, .16
# Metres per pixel, then the height of the picture's top edge.
# The arch stands 2 cm right of the middle that the camera fit gives it.
PX, TOP, OFF = .002, 2.48, .02
WIDE, HIGH = 1760, 1200
# Lengths below are in pixels of 2.5 mm.
K = .0025 / PX
# Outline read from the same plate: half width and top of every step.
STEPS = [(1.64, .77), (1.555, 1.07), (1.47, 1.385), (1.34, 1.675), (1.16, 1.94), (.93, 2.17), (.67, 2.325), (.41, 2.43)]
OPEN, SPRING, GROUND = 1.035, 1.29, .19


def face():
    """The arch upright, and where it is stone."""
    img = cv2.imread(str(ROOT / 'public/photos/full/A45501S.jpg'))
    x = (np.arange(WIDE) + .5 - WIDE / 2) * PX
    y = TOP - (np.arange(HIGH) + .5) * PX
    X, Y = np.meshgrid(x, y)
    r, a = RING + HALF_THICK, np.pi / 4
    at = np.stack([AXIS + (X + OFF) * np.cos(a) - r * np.sin(a), Y, MIDDLE + (X + OFF) * np.sin(a) + r * np.cos(a)], -1)
    uv = project(CAMERA, (img.shape[1], img.shape[0]), at).astype(np.float32) - .5
    flat = cv2.remap(img, uv[..., 0], uv[..., 1], cv2.INTER_CUBIC)
    stone, low = np.zeros(X.shape, bool), GROUND
    for half, top in STEPS:
        stone |= (Y > low) & (Y <= top) & (np.abs(X) < half)
        low = top
    stone &= (np.abs(X) > OPEN) | ((Y > SPRING) & (X ** 2 + (Y - SPRING) ** 2 > OPEN ** 2))
    return flat, stone


def smooth(a, mask, s):
    w = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), s)
    return cv2.GaussianBlur((a * mask).astype(np.float32), (0, 0), s) / np.maximum(w, 1e-3)


def trace(flat, stone):
    """Veins as a level that crosses a half at their edge, clouds, paleness."""
    inner = cv2.erode(stone.astype(np.uint8), np.ones((13, 13))) > 0
    light = cv2.cvtColor(flat, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32)
    # Ground first with everything, then again without what stood out.
    ground = smooth(light, inner, 14 * K)
    for _ in range(4):
        quiet = inner & (light < ground + 10)
        ground = smooth(light, quiet, 14 * K)
    line = smooth(light, stone, 1.2) - ground
    line[~inner] = 0
    peak = cv2.dilate(line, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    peak = cv2.GaussianBlur(peak, (0, 0), 4 * K)
    level = line / np.maximum(peak, 66)
    n, label, stats, _ = cv2.connectedComponentsWithStats((level > .5).astype(np.uint8), connectivity=8)
    top = np.zeros(n)
    np.maximum.at(top, label.ravel(), line.ravel())
    keep = (stats[:, 4] > 20) & (top > 40)
    keep[0] = True
    level[(~keep[label]) & (level > .45)] = .3
    clouds = (smooth(light, quiet, 5) - smooth(light, quiet, 60 * K)) * inner
    pale = np.clip(peak / 70, 0, 1)
    print('veins cover', round(float((level[inner] > .5).mean()), 3), 'of the face')
    return level, clouds, pale, inner


def shells(seed=5):
    """A sheet of the same stone that repeats. The veins of A45501S, A45583S and A45492
    are flat shells: level, slightly bowed, pointed at both ends, 4 to 30 cm long and up
    to 2 cm thick, in drifts with quiet stone between them. A few stand on end."""
    roll = np.random.default_rng(seed)
    fine = 2
    size = (HIGH * fine, WIDE * fine)

    def drift(s):
        """Soft noise that repeats, about 0 to 1."""
        n = roll.standard_normal((HIGH // 8, WIDE // 8)).astype(np.float32)
        n = cv2.GaussianBlur(np.tile(n, (3, 3)), (0, 0), sigmaX=1.7 * s / 8, sigmaY=s / 8)[HIGH // 8:2 * (HIGH // 8), WIDE // 8:2 * (WIDE // 8)]
        return np.clip(cv2.resize(n, (WIDE, HIGH), interpolation=cv2.INTER_CUBIC) / n.std() * .25 + .5, 0, 1)

    def ragged(s):
        n = cv2.GaussianBlur(np.pad(roll.standard_normal((HIGH, WIDE)).astype(np.float32), 40, mode='wrap'), (0, 0), s)[40:-40, 40:-40]
        return n / n.std() / 2

    crowd = drift(75)
    on, near = np.zeros(size, np.uint8), np.zeros(size, np.uint8)
    kinds = [(290, (100, 320), (9, 20)), (900, (35, 120), (6, 16)), (420, (50, 220), (3, 5)), (1100, (9, 30), (4, 11))]
    for count, longs, thicks in kinds:
        done = 0
        while done < count:
            x, y = roll.uniform(0, WIDE), roll.uniform(0, HIGH)
            if roll.random() > .22 + 1.1 * max(0., crowd[int(y), int(x)] - .15): continue
            long, thick = roll.uniform(*longs) / (PX * 1000), roll.uniform(*thicks) / (PX * 1000)
            steep = roll.random() < .09 and long < 60
            lean = roll.uniform(.7, 1.4) * roll.choice([-1, 1]) if steep else roll.normal(0, .07)
            t = np.linspace(0, 1, 40)
            wave = np.cumsum(cv2.GaussianBlur(roll.standard_normal((1, 40)), (0, 0), 3.5)[0])
            mid = roll.normal(0, .12) * long * 4 * t * (1 - t) * .5 + (wave - np.linspace(wave[0], wave[-1], 40)) * .012 * long
            # Thickest off the middle, with necks and swellings, never quite closed.
            peak = roll.uniform(.25, .75)
            body = np.minimum(t / peak, (1 - t) / (1 - peak)) ** roll.uniform(.22, .55)
            body = body * (1 + .55 * cv2.GaussianBlur(roll.standard_normal((1, 40)), (0, 0), 2.6)[0] * 2) * thick / 2
            body = np.maximum(body, .5)
            along = (t - .5) * long
            up = np.concatenate([mid - body, (mid + body * roll.uniform(.6, 1))[::-1]])
            line = np.concatenate([along, along[::-1]])
            c, n = np.cos(lean), np.sin(lean)
            ring = np.stack([x + line * c - up * n, y + line * n + up * c], -1)
            patch = np.zeros(size, np.uint8)
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    moved = ring + [i * WIDE, j * HIGH]
                    if moved.max(0).min() < 0 or moved[:, 0].min() > WIDE or moved[:, 1].min() > HIGH: continue
                    cv2.fillPoly(patch, [np.round(moved * fine * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
            # A side arm at a slant, as in the upper steps of A45501S.
            if long > 25 and roll.random() < .3:
                k = roll.integers(8, 32)
                foot = (ring[k] + ring[79 - k]) / 2
                arm = foot + roll.choice([-1, 1]) * np.array([roll.uniform(-1, 1), 1]) * roll.uniform(8, 26)
                for i in (-1, 0, 1):
                    for j in (-1, 0, 1):
                        a, b = [tuple(int(v) for v in (q + [i * WIDE, j * HIGH]) * fine) for q in (foot, arm)]
                        cv2.line(patch, a, b, 1, int(roll.integers(4, 9)))
            got = patch.astype(bool)
            # Shells may touch, but seldom.
            if near[got].mean() > (.12 if roll.random() < .15 else 0):
                done += .2
                continue
            on |= patch
            near |= cv2.dilate(patch, np.ones((9, 15), np.uint8))
            done += 1
    # Broken edges: the stone was crushed and healed, so no outline runs smooth.
    Y, X = np.mgrid[0:size[0], 0:size[1]].astype(np.float32)
    big = lambda s: cv2.resize(ragged(s), size[::-1], interpolation=cv2.INTER_LINEAR)
    dx, dy = [sum(a * big(s) for s, a in ((9, 15), (4, 8), (1.8, 4.5))) * k for k in (1, .8)]
    on = cv2.remap(np.pad(on, 64, mode='wrap'), X + dx + 64, Y + dy + 64, cv2.INTER_NEAREST)
    level = cv2.resize(on.astype(np.float32), (WIDE, HIGH), interpolation=cv2.INTER_AREA)
    level = cv2.GaussianBlur(np.pad(level, 8, mode='wrap'), (0, 0), .8)[8:-8, 8:-8]
    print('shells cover', round(float((level > .5).mean()), 3))
    return np.stack([level, 14 * (drift(26) - .5) + 10 * (drift(70) - .5), .45 + .55 * drift(40)])


def distance(level, wrap):
    """Signed distance to the vein's edge in pixels, finer than a pixel."""
    pad = 40
    big = np.pad(level, pad, mode='wrap' if wrap else 'edge')
    big = cv2.resize(big, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    on = (big > .5).astype(np.uint8)
    d = cv2.distanceTransform(on, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - on, cv2.DIST_L2, 5)
    d = cv2.resize(d, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) / 4
    return d[pad:-pad, pad:-pad]


def pack(layers, wrap):
    level, clouds, pale = layers
    d = distance(level, wrap)
    # From afar only the mean of the cream skin and the grey heart is left.
    heart = 1 - .3 * np.clip((d - 1) / 2, 0, 1)
    return np.stack([np.clip(d + .3, 0, 1) * (.35 + .65 * pale) * heart * 255, 128 + clouds * 5, 128 + d * 12], -1).clip(0, 255).astype(np.uint8)


if __name__ == '__main__':
    flat, stone = face()
    *layers, inner = trace(flat, stone)
    layers = np.stack(layers).astype(np.float32)
    sheet = shells()
    out = np.vstack([pack(layers, False), pack(sheet, True)])
    cv2.imwrite(str(ROOT / 'public/south/sevres.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 92])
    # Colours of the ground and the veins beside white plaster in equal shade.
    bgr = flat.astype(np.float32)
    for name, m in [('ground', inner & (layers[0] < .1)), ('veins', layers[0] > .8)]:
        print(name, np.median(bgr[m], 0)[::-1])
