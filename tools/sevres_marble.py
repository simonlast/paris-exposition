"""Trace the marble of the Sèvres garden arches from A45501S.

python tools/sevres_marble.py writes public/south/sevres.webp.

The plate shows the outer face of the south-west arch almost square on, so
the camera of that view turns the face upright without any stretching. Every
pale vein is then outlined at half its own brightness. The picture holds two
panels, one above the other: the traced face itself, and a sheet of the same
stone that repeats, sewn together from pieces of the face, for the other
faces and the low wall. Red is the distance to the edge of a vein, green the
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


def sew(layers, inner, block=174, lap=46, tries=900, seed=5):
    """A sheet that repeats, from pieces of the face joined where they agree."""
    roll = np.random.default_rng(seed)
    # Every piece may be turned end for end: the veins run level either way.
    turns = [(layers[:, ::a, ::b], inner[::a, ::b]) for a in (1, -1) for b in (1, -1)]
    spots = []
    for m in (t[1] for t in turns):
        whole = cv2.erode(m.astype(np.uint8), np.ones((block, block)), anchor=(0, 0), borderValue=0)
        spots.append(np.argwhere(whole))
    step = block - lap - 1
    rows, cols = int(np.ceil(HIGH / step)), int(np.ceil(WIDE / step))
    used = {}
    out, done = np.zeros((3, HIGH, WIDE), np.float32), np.zeros((HIGH, WIDE), bool)

    def seam(cost):
        """Cheapest path down a strip."""
        c = cost.copy()
        for i in range(1, len(c)):
            p = np.pad(c[i - 1], 1, constant_values=np.inf)
            c[i] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
        path = [int(np.argmin(c[-1]))]
        for i in range(len(c) - 2, -1, -1):
            k = path[-1]
            lo = max(0, k - 1)
            path.append(lo + int(np.argmin(c[i, lo:k + 2])))
        return np.array(path[::-1])

    for j in range(rows):
        for i in range(cols):
            y0, x0 = round(j * HIGH / rows), round(i * WIDE / cols)
            iy, ix = np.ix_((y0 + np.arange(block)) % HIGH, (x0 + np.arange(block)) % WIDE)
            old, seen = out[:, iy, ix], done[iy, ix]
            best = None
            near = [used[k] for k in used if min((k[0] - j) % rows, (j - k[0]) % rows) < 3 and min((k[1] - i) % cols, (i - k[1]) % cols) < 4]
            for _ in range(tries):
                t = roll.integers(4)
                a, b = spots[t][roll.integers(len(spots[t]))]
                # The same veins twice within a glance would show.
                home = (a if t < 2 else HIGH - block - a, b if t % 2 == 0 else WIDE - block - b)
                p = turns[t][0][:, a:a + block, b:b + block]
                e = (((p[0] - old[0]) ** 2) + ((p[1] - old[1]) / 40) ** 2)[seen][::3].sum() if seen.any() else 0
                e += 2000 * sum(abs(home[0] - q[0]) < 75 and abs(home[1] - q[1]) < 75 for q in near)
                if best is None or e < best[0]: best = (e, p, home)
            p = best[1]
            used[j, i] = best[2]
            cost = np.minimum((p[0] - old[0]) ** 2, 1) + .02
            take = np.ones((block, block), bool)
            cols_, rows_ = np.arange(block)[None], np.arange(block)[:, None]
            if seen[lap:-lap, :lap].all(): take &= cols_ > seam(cost[:, :lap])[:, None]
            if seen[lap:-lap, -lap:].all(): take &= cols_ < block - lap + seam(cost[:, -lap:])[:, None]
            if seen[:lap, lap:-lap].all(): take &= rows_ > seam(cost[:lap].T)[None]
            if seen[-lap:, lap:-lap].all(): take &= rows_ < block - lap + seam(cost[-lap:].T)[None]
            take |= ~seen
            out[:, iy, ix] = np.where(take, p, old)
            done[iy, ix] = True
    return out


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
    return np.stack([np.clip(d + .3, 0, 1) * (.35 + .65 * pale) * 255, 128 + clouds * 5, 128 + d * 12], -1).clip(0, 255).astype(np.uint8)


if __name__ == '__main__':
    flat, stone = face()
    *layers, inner = trace(flat, stone)
    layers = np.stack(layers).astype(np.float32)
    sheet = sew(layers, inner)
    out = np.vstack([pack(layers, False), pack(sheet, True)])
    cv2.imwrite(str(ROOT / 'public/south/sevres.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 92])
    # Colours of the ground and the veins beside white plaster in equal shade.
    bgr = flat.astype(np.float32)
    for name, m in [('ground', inner & (layers[0] < .1)), ('veins', layers[0] > .8)]:
        print(name, np.median(bgr[m], 0)[::-1])
