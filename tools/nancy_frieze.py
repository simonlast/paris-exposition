"""The ironworkers' frieze of Nancy, carved one form at a time from A47973.

The plate is square on and 1450 pixels wide. nancy_shapes.py holds every form as traced on it, from
the lowest to the highest. Here each outline slides to the edge of its own shadow, the forms are laid
over each other with rounded rims, and the plate's finer lines (folds, seams, fingers) are cut into
them. The way is the one of tools/club_forms.py.

  relief.py on each of PIECES, written to work/t0.npz … t3.npz
  python tools/nancy_frieze.py work out [--check picture.png]
  python tools/sculpture/panel.py out/workers.npz public/sculpture/nancy-workers --faces 90000
      --far 9000 --map 2048 --back 0.004 --whole
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nancy_shapes import BOLTS, FOOT, LEFT, MILL, OPEN, RIGHT, WORKS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
# Corners of the carved field on the plate, inside its frame, and its true size in metres.
QUAD = np.float32([(263, 343), (1708, 344), (1708, 577.5), (263, 572.5)])
METRES = (9.24, 1.473)
K = 3  # cells to a pixel of the plate
W, H = 1445 * K, 231 * K
CELL = METRES[0] / W
LEAN = 0.11  # cm of rise to a cell on a plane fully in the light
# relief.py reads faces and folds best on pieces about 500 pixels wide.
PIECES = [(263, 800), (640, 1180), (1020, 1560), (1171, 1708)]


def blur(q, s):
    return cv2.GaussianBlur(np.float32(q), (0, 0), s)


def there(points):
    """Plate to cells, as the PIECES lie: evenly along the frieze, and from its upper edge to its lower."""
    x, y = np.float64(points).T
    a, b, c, d = np.float64(QUAD)
    run = (x - a[0]) / (b[0] - a[0])
    top, foot = a[1] + (b[1] - a[1]) * run, d[1] + (c[1] - d[1]) * run
    return np.stack([run * W, (y - top) / (foot - top) * H], 1)


def outline(points, flat):
    """A closed line of points every cell. A soft one runs through its points without corners."""
    q = there(points)
    side = [np.linspace(q[i], q[(i + 1) % len(q)], 24, endpoint=False) for i in range(len(q))]
    line = np.concatenate(side)
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[line, line[:1]], axis=0).T))]
    n = max(int(far[-1]), 30)
    t = np.linspace(0, far[-1], n, endpoint=False)
    line = np.stack([np.interp(t, far, np.r_[line[:, i], line[:1, i]]) for i in (0, 1)], 1)
    return line if flat else gaussian_filter1d(line, 5, axis=0, mode='wrap')


def snap(c, plate, reach):
    """Slide an outline to where the lit stone falls into shadow, by the best smooth path."""
    g = gaussian_filter1d(c, 3, axis=0, order=1, mode='wrap')
    out = np.stack([g[:, 1], -g[:, 0]], 1)
    out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-6
    if cv2.contourArea(np.float32(c + out)) < cv2.contourArea(np.float32(c)):
        out = -out
    o = np.arange(-reach, reach + 1)
    at = c[:, None] + out[:, None] * o[None, :, None]
    v = map_coordinates(plate, [at[..., 1], at[..., 0]], order=1, mode='nearest')
    good = np.gradient(-v, axis=1) * 3 + (v.max(1, keepdims=True) - v) * 0.12 - 0.0009 * o**2
    good = np.r_[good, good, good]
    best, came = good[0].copy(), np.zeros(good.shape, int)
    for i in range(1, len(good)):
        q = np.stack([np.r_[-9, best[:-1]] - 0.04, best, np.r_[best[1:], -9] - 0.04])
        j = q.argmax(0)
        came[i] = np.arange(len(o)) + j - 1
        best = q.max(0) + good[i]
    path = [int(best.argmax())]
    for i in range(len(good) - 1, 0, -1):
        path.append(int(np.clip(came[i][path[-1]], 0, len(o) - 1)))
    d = gaussian_filter1d(o[np.array(path[::-1])[len(c) : 2 * len(c)]].astype(float), 6, mode='wrap')
    return gaussian_filter1d(c + out * d[:, None], 1.5, axis=0, mode='wrap')


def filled(line):
    m = np.zeros((H * 2, W * 2), np.uint8)
    cv2.fillPoly(m, [np.int32(np.round(line * 2))], 1)
    return m


def inside(m):
    """How far each cell lies within the mask."""
    return cv2.resize(cv2.distanceTransform(m, cv2.DIST_L2, 5), (W, H), interpolation=cv2.INTER_AREA) / 2


def lay(h, m, high, swell, more, above):
    """Lay one form over the heights h, all in cm."""
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = max(ys.min() // 2 - 12, 0), ys.max() // 2 + 13, max(xs.min() // 2 - 12, 0), xs.max() // 2 + 13
    box = np.s_[y0:y1, x0:x1]
    d = cv2.distanceTransform(m[2 * y0 : 2 * y1, 2 * x0 : 2 * x1], cv2.DIST_L2, 5)
    under = h[box]
    d = cv2.resize(d, under.shape[::-1], interpolation=cv2.INTER_AREA) / 2
    if more == 'roll':
        run = np.linspace(-1, 1, (ys.max() - ys.min()) // 2 + 1)
        arc = np.interp(np.arange(y0, y1), np.arange(len(run)) + ys.min() // 2, np.sqrt(np.clip(1 - run**2, 0, 1)))
        f = high + 5.0 * (arc[:, None] - 1) * np.ones_like(under)
    elif more == 'flat':
        f = high - 0.35 * (1 - np.clip(d / 3, 0, 1)) ** 2
    elif more == 'face':
        f = under + np.clip(high - under, 0.25, 0.7)
    else:
        # Broad planes that turn over a short, firm edge, as a knife leaves plaster.
        wide = max(d.max(), 1)
        rim = min(5, 0.6 * wide)
        plane = np.clip(d / min(0.55 * wide, 26), 0, 1) - 1
        f = high + 0.62 * swell * plane * (1.5 if more == 'join' else 1) - 0.45 * (1 - np.clip(d / rim, 0, 1)) ** 2
        f = f - above[box]
    a = np.clip(d / {'join': 4, 'face': 2.2}.get(more, 1.3), 0, 1)
    a = a * a * (3 - 2 * a)
    if more == 'join':
        f = np.maximum(f, under) + 0.8 * np.clip(1 - np.abs(f - under) / 3, 0, 1) ** 2 * np.clip(d / 8, 0, 1)
    else:
        f = np.maximum(f, under + 0.25) if more != 'face' else f
    h[box] = under * (1 - a) + f * a


def stitched(folder):
    """The cleaned plate and its fine heights, from the overlapping pieces that relief.py made."""
    view, fine, sure = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    for i, (a, b) in enumerate(PIECES):
        x0, x1 = (a - 263) * K, (b - 263) * K
        flat = np.float32(cv2.imread(f'{folder}/t{i}-flat.png'))
        rise = np.load(f'{folder}/t{i}.npz')['h'] * 100
        rise = rise - blur(rise, 40)
        run = np.arange(x1 - x0)
        w = np.clip(np.minimum(run + 20, x1 - x0 - run + 19) / 150, 0.02, 1) * np.ones((H, 1), np.float32)
        view[:, x0:x1] += flat * w[..., None]
        fine[:, x0:x1] += rise * w
        sure[:, x0:x1] += w
    return view / sure[..., None], fine / sure


def leaning(tone, rims, figures):
    """Heights in cm of the planes in folds and faces. The light falls from above, so a bright plane
    looks up and a dark one down: slopes along y from the tone, joined into one surface."""
    away = cv2.distanceTransform(rims, cv2.DIST_L2, 5)
    sure = np.clip((away - 1.5) / 3, 0, 1) * figures
    # Even planes with sharp borders between them: the grain goes, the ridges stay.
    even = np.float32(tone)
    for _ in range(3):
        even = cv2.bilateralFilter(even, 9, 0.05, 4)
    mean = blur(even * sure, 22) / np.maximum(blur(sure, 22), 0.05)
    slope = np.clip((even - mean) / 0.16, -1.3, 1.3) * sure
    pad = 64
    big = np.pad(slope, pad)
    wy, wx = np.meshgrid(2 * np.pi * np.fft.fftfreq(big.shape[0]), 2 * np.pi * np.fft.rfftfreq(big.shape[1]), indexing='ij')
    # Nothing broader than a sleeve: that is the forms' own height.
    down = wy**2 + 0.12 * wx**2 + (1 / 34) ** 2
    rise = np.fft.irfft2(np.fft.rfft2(big) * -1j * wy / down, big.shape)[pad:-pad, pad:-pad]
    return np.float32(1.0 * np.tanh(rise * LEAN / 1.0) * np.clip(away / 4, 0, 1) * figures)


def carve(folder, check=None):
    view, fine = stitched(folder)
    tone = cv2.cvtColor(np.uint8(view), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    tone = tone * 0.62 / np.maximum(blur(tone, 70), 0.1)
    soft = blur(tone, 0.8)

    forms = [*WORKS, *MILL, *FOOT, *LEFT, *RIGHT]
    masks, lines = [], []
    for high, swell, points, *more in forms:
        flat = bool(more) and more[0] in ('flat', 'roll')
        c = outline(points, flat)
        if not flat:
            c = snap(c, soft, 5 if len(c) < 160 else 8)
        lines.append(c)
        masks.append(filled(c))
    top = np.zeros((H * 2, W * 2), np.int32)
    for k, (m, form) in enumerate(zip(masks, forms), 1):
        if 'join' not in form and 'face' not in form:
            top[m > 0] = k
    h = np.zeros((H, W), np.float32)
    small = cv2.resize(top.astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST).astype(int)
    for k, (m, (high, swell, _, *more)) in enumerate(zip(masks, forms), 1):
        # A form dips a little where another lies on it.
        over = np.uint8((small <= k) | (small == 0))
        dip = 0.5 * np.exp(-cv2.distanceTransform(over, cv2.DIST_L2, 5) / 12) if more[:1] not in (['flat'], ['roll']) else h * 0
        lay(h, m, high, swell, more[0] if more else '', dip)

    # Between two forms that nearly touch the stone is a groove, not a trench down to the ground.
    near = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    men = cv2.dilate(np.uint8(small > len(WORKS) + len(MILL)), np.ones((9, 9), np.uint8))
    h = np.where(men > 0, np.maximum(h, blur(cv2.morphologyEx(h, cv2.MORPH_CLOSE, near), 2) - 1.4), h)

    # The plate's own drawing: long lines darker than the stone beside them, away from the outlines.
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    lit = blur(cv2.morphologyEx(soft, cv2.MORPH_CLOSE, disc), 4)
    line = np.clip((0.93 - soft / np.maximum(lit, 0.05)) / 0.3, 0, 1)
    _, spot, size, _ = cv2.connectedComponentsWithStats(np.uint8(line > 0.16), connectivity=8)
    line = line * blur(np.float32(size[:, cv2.CC_STAT_AREA][spot] > 110), 0.8)
    rims = np.full((H, W), 255, np.uint8)
    for c, form in zip(lines, forms):
        if 'face' in form:
            continue
        cv2.polylines(rims, [np.int32(np.round(c))], True, 0)
    clear = np.clip((cv2.distanceTransform(rims, cv2.DIST_L2, 5) - 3) / 5, 0, 1)
    figures = blur(np.float32(small > len(WORKS) + len(MILL) + len(FOOT)), 2)
    h = h - 1.3 * blur(np.tanh(2.2 * line), 0.6) * clear * figures
    # Muscles, folds and faces: the finer heights of relief.py, and the planes that the light shows.
    h = h + np.where(fine > 0, 0.6 * np.tanh(1.2 * fine), 1.5 * np.tanh(0.5 * fine)) * clear * (0.25 + 0.75 * figures)
    h = h + leaning(soft, rims, figures)

    for x, y, r in BOLTS:
        cx, cy = there([(x, y)])[0]
        yy, xx = np.ogrid[:H, :W]
        q = np.hypot(xx - cx, yy - cy) / (r * K)
        h = np.maximum(h, np.where(q < 1, h[int(cy), int(cx)] + 1.1 * np.sqrt(np.clip(1 - q**2, 0, 1)), 0))
    keep = np.ones((H, W), np.uint8)
    for p in OPEN:
        cv2.fillPoly(keep, [np.int32(np.round(there(p)))], 0)

    h = np.float32(h / 100)
    h = cv2.bilateralFilter(h, 7, 0.004, 1.6)
    # Steep sides get their own blur, or the cells of the outline show as ribs.
    steep = np.hypot(*np.gradient(blur(h, 1))) * 1000
    steep = blur(np.clip((steep - 4) / 4, 0, 1), 1.5)
    h = h * (1 - steep) + blur(h, 1.7) * steep
    # A crease in cloth is a soft hollow in plaster. Left as steep as the plate's shadow reads, low sun
    # makes foil of it. The outlines between the forms stay sharp.
    crease = np.hypot(*np.gradient(blur(h, 1.5) / CELL))
    crease = blur(np.clip((crease - 0.35) / 0.5, 0, 1), 3) * clear * figures
    h = h * (1 - crease) + blur(h, 5.5) * crease
    # The hand of the plasterer.
    rng = np.random.default_rng(47973)
    for size_, high in ((1.1, 0.00022), (3.5, 0.00045), (12, 0.0009)):
        g = blur(rng.standard_normal((H, W)), size_)
        h = h + np.float32(high * g / g.std())
    if check:
        gy, gx = np.gradient(h / CELL)
        n = np.stack([-gx, gy, np.ones_like(h)], 2)
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        l = np.array([0.35, 0.75, 0.56])
        lamp = np.clip(n @ (l / np.linalg.norm(l)), 0, 1)
        hollow = np.clip(1 + 14 * (h - blur(h, 14)), 0.35, 1.15)
        s = np.where(keep > 0, (60 + 170 * lamp) * hollow, 20)
        cv2.imwrite(check, np.uint8(np.clip(s, 0, 255)))
        v = np.uint8(view)
        for c in lines:
            cv2.polylines(v, [np.int32(np.round(c))], True, (0, 0, 255), 1, cv2.LINE_AA)
        cv2.imwrite(check.replace('.', '-lines.'), v)
    # The stone keeps the plate's own local tone, lightly, without its broad light.
    light = np.clip(1 + 0.75 * (soft / np.maximum(blur(soft, 26), 0.05) - 1), 0.72, 1.12)
    light = np.where(keep > 0, light, 1)
    colour = np.uint8(np.clip(np.float32((204, 208, 211)) * light[..., None], 0, 255))
    return h, keep, colour


if __name__ == '__main__':
    folder, out = sys.argv[1:3]
    h, keep, colour = carve(folder, sys.argv[4] if '--check' in sys.argv else None)
    np.savez(out + '/workers.npz', h=h, metres=METRES[0], mask=keep, colour=colour)
    # The middle alone, for the narrower sides of the ring: the mill and two men on either side.
    a, b = (round(q * W) for q in (0.28, 0.72))
    np.savez(out + '/mill.npz', h=h[:, a:b], metres=(b - a) * CELL, mask=keep[:, a:b], colour=colour[:, a:b])
