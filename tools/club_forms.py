"""The three reliefs of the Club des architectes, built one form at a time.

club_reliefs.py turns the plate's dark lines into cuts. Square on that looks right, but from
the path it looks like a pressed photograph, because nothing lies over anything else. Here
each leaf, cloud and wave is its own piece of stone with its own height:

1. club_shapes.py has the outlines, traced by eye, from the lowest form to the highest.
2. Each outline slides a few pixels to where the light stone falls into shadow on the plate.
3. The forms are laid over each other, each with a swelling face and a rounded edge.
4. The plate's finer lines and the small waves of its surface are cut into every form.

python3 tools/club_forms.py FOLDER      writes left-, mid- and right-forms.npz
panel.py FOLDER/left-forms.npz public/sculpture/club-elements --faces 80000 --far 9000
  --map 2048 --back 0.004 --ground 0.35 --fine     mid is club-centre, right club-flora

FOLDER holds the straightened plates and broad heights that relief.py makes.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from club_reliefs import BARE, H, W, blur, keep, metres, x, y
from club_shapes import BED, ELEMENTS, FIGURE, FIGURE_BED, FIGURE_STROKES, FLORE, FLORE_STROKES, QUIET, RIB, ROLLS, ROSES, STAINED, STROKES
from scipy.interpolate import splev, splprep
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d, map_coordinates


def filled(points):
    """A mask at twice the size of the plate, so edges stay smooth."""
    m = np.zeros((H * 2, W * 2), np.uint8)
    cv2.fillPoly(m, [np.int32(np.array(points) * 2)], 1)
    return m


def spline(points, closed, slack, n):
    q = np.float64(points + points[:1] if closed else points)
    return np.stack(splev(np.linspace(0, 1, n), splprep(q.T, s=slack, per=closed)[0]), 1)


def outline(shape, soft):
    if isinstance(shape, list):
        if soft:
            return filled(spline(shape, True, len(shape) * 3, 500))
        q = np.float64(shape)
        side = [np.linspace(q[i], q[(i + 1) % len(q)], 20, endpoint=False) for i in range(len(q))]
        return filled(gaussian_filter1d(np.concatenate(side), 7, axis=0, mode='wrap'))
    if shape[0] == 's':
        return filled(shape[1:])
    if shape[0] == 'sun':
        t = np.linspace(0, 2 * np.pi, 2000)
        r = 1 - 0.07 * np.abs(np.cos(13 * t)) ** 6
        return filled(np.stack([755 + 133 * r * np.cos(t), 168 + 118 * r * np.sin(t)], 1))
    _, cx, cy, a, b, turn = shape
    m = np.zeros((H * 2, W * 2), np.uint8)
    return cv2.ellipse(m, (cx * 2, cy * 2), (a * 2, b * 2), turn, 0, 360, 1, -1)


def snap(m, plate, reach):
    """Slide an outline to the edge of its shadow, by the best smooth path within reach."""
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float) / 2
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[c, c[:1]], axis=0).T))]
    count = max(int(far[-1] / 1.5), 40)
    t = np.linspace(0, far[-1], count, endpoint=False)
    c = np.stack([np.interp(t, far, np.r_[c[:, i], c[:1, i]]) for i in (0, 1)], 1)
    c = gaussian_filter1d(c, 3, axis=0, mode='wrap')
    g = gaussian_filter1d(c, 2, axis=0, order=1, mode='wrap')
    out = np.stack([g[:, 1], -g[:, 0]], 1)
    out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-6
    if cv2.contourArea(np.float32(c + out)) < cv2.contourArea(np.float32(c)):
        out = -out
    o = np.arange(-reach, reach + 1)
    at = c[:, None] + out[:, None] * o[None, :, None]
    v = map_coordinates(plate, [at[..., 1], at[..., 0]], order=1, mode='nearest')
    good = np.gradient(-v, axis=1) * 3 + (v.max(1, keepdims=True) - v) * 0.12 - 0.0006 * o**2
    # Three times round, one pixel a step at most, and the middle round is kept.
    good = np.r_[good, good, good]
    best, came = good[0].copy(), np.zeros(good.shape, int)
    for i in range(1, len(good)):
        q = np.stack([np.r_[-9, best[:-1]] - 0.03, best, np.r_[best[1:], -9] - 0.03])
        j = q.argmax(0)
        came[i] = np.arange(len(o)) + j - 1
        best = q.max(0) + good[i]
    path = [int(best.argmax())]
    for i in range(len(good) - 1, 0, -1):
        path.append(int(np.clip(came[i][path[-1]], 0, len(o) - 1)))
    d = gaussian_filter1d(o[np.array(path[::-1])[count : 2 * count]].astype(float), 9, mode='wrap')
    c = gaussian_filter1d(c + out * d[:, None], 2, axis=0, mode='wrap')
    r = np.zeros_like(m)
    cv2.fillPoly(r, [np.int32(np.round(c * 2))], 1)
    return r


def near(points, reach):
    """1 on a line, fading away from it."""
    line = np.full((H, W), 255, np.uint8)
    cv2.polylines(line, [np.int32(spline(points, False, 0, 300)) if len(points) > 3 else np.int32(points)], False, 0)
    return np.exp(-cv2.distanceTransform(line, cv2.DIST_L2, 5) / reach)


def stroke(h, points, wide, deep):
    line = np.full((H * 2, W * 2), 255, np.uint8)
    q = spline(points, False, 0, 200) if len(points) > 3 else np.array(points)
    cv2.polylines(line, [np.int32(np.array(q) * 2)], False, 0)
    d = cv2.resize(cv2.distanceTransform(line, cv2.DIST_L2, 5), (W, H), interpolation=cv2.INTER_AREA) / 2
    return h - deep / 100 * np.clip(1 - (d / wide) ** 2, 0, 1)


def strands(tone):
    """The plate's hair and fur as smooth strands: how far each spot lies on a light or dark streak, -1 to 1."""
    v, u = np.mgrid[-14:15, -14:15].astype(np.float32)
    best = np.zeros((H, W), np.float32)
    for turn in np.arange(0, np.pi, np.pi / 16):
        along, over = u * np.cos(turn) + v * np.sin(turn), v * np.cos(turn) - u * np.sin(turn)
        streak = (1 - (over / 2.8) ** 2) * np.exp(-((over / 2.8) ** 2) / 2 - (along / 6) ** 2 / 2)
        streak -= streak.mean()
        found = cv2.filter2D(tone, -1, streak / np.abs(streak).sum(), borderType=cv2.BORDER_REFLECT)
        best = np.where(np.abs(found) > np.abs(best), found, best)
    return np.tanh(blur(best, 0.8) / 0.03)


def roll(points):
    """A thick and thin roll of cloud, in cm: rings that each rise to a lip and tuck under the next."""
    p = np.float64(points)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
    t = np.linspace(0, s[-1], 900)
    cx, cy, r = (gaussian_filter1d(np.interp(t, s, p[:, i]), 14) for i in range(3))
    near_, k = cKDTree(np.stack([cx, cy], 1)).query(np.stack([x.ravel(), y.ravel()], 1), distance_upper_bound=60)
    k = np.minimum(k, 899)
    side = np.clip(near_ / r[k], 0, 2)
    # Rings are crescents: they lag at the rim, and are as long as the roll is thick.
    ring = (np.cumsum(np.gradient(t) / (0.85 * r + 6))[k] + 0.5 * side**2) % 1
    # Each swells quickly out of the cut and falls slowly towards the next.
    swell = np.clip(ring / 0.3, 0, 1)
    swell = np.sqrt(1 - (1 - swell) ** 2) - 0.45 * np.clip((ring - 0.3) / 0.7, 0, 1) ** 1.5
    rim = side / (0.86 + 0.14 * swell)
    body = 4.2 + r[k] * (0.13 * np.sqrt(np.clip(1 - rim**2, 0, 1)) + 0.045 * swell)
    return blur(np.where(rim < 1, body, 0).reshape(H, W), 0.7)


def lay(h, form, m, k, high, swell, extra=0, fold=0, edge=12, join=False, side=1.2):
    """Lay form k over the heights h, in cm."""
    d = cv2.resize(cv2.distanceTransform(m, cv2.DIST_L2, 5), (W, H), interpolation=cv2.INTER_AREA) / 2
    # Folds bite into the edge as well, which scallops it.
    d = np.maximum(d - 7 * fold, 0)
    round_off = 1.7 * (1 - np.clip(d / edge, 0, 1)) ** 2
    dome = np.sqrt(np.clip(1 - (1 - d / max(d.max(), 1)) ** 2, 0, 1)) - 1
    # A joined part sinks well into the body at its rim.
    dome = dome * (1.6 if join else 1)
    a = np.clip(d / side, 0, 1)
    a = a * a * (3 - 2 * a)
    form[d > 0.6] = k
    # An edge may sink, but never below what it lies on.
    f = high - round_off + 0.9 * swell * dome + extra - 0.9 * fold
    if join:
        # Two parts of one body: the higher surface wins, with a soft fillet between them.
        f = np.maximum(f, h) + 0.8 * np.clip(1 - np.abs(f - h) / 3.2, 0, 1) ** 2 * np.clip(d / 8, 0, 1)
        return h * (1 - a) + f * a
    return h * (1 - a) + np.maximum(f, h + 0.25) * a


def carve(folder, name, forms, flowers, figure=False):
    plate = np.float32(cv2.imread(str(folder / f'{name}-flat.png')))
    # The cornice shades the top of the plate. Even that out, so its lines can be read.
    even = np.clip(plate * (120 / np.maximum(cv2.GaussianBlur(plate, (0, 0), 40), 14)) ** 0.7, 0, 255)
    grey = cv2.cvtColor(np.uint8(even), cv2.COLOR_BGR2GRAY)
    tone = np.float32(cv2.fastNlMeansDenoising(grey, None, 9, 7, 21)) / 255
    soft = blur(tone, 1.5)

    masks = []
    for shape, _, _, *more in forms:
        m = outline(shape, flowers or figure)
        masks.append(m if shape[0] in ('sun', 's') or (more and 'lip' in more[0]) else snap(m, soft, 5 if m.sum() < 9000 else 10))
    top = np.zeros((H * 2, W * 2), np.int32)
    for k, m in enumerate(masks, 1):
        top[m > 0] = k

    joined = [k for k, (*_, last) in enumerate(forms, 1) if isinstance(last, dict) and 'join' in last]
    h = np.zeros((H, W), np.float32)
    if flowers or figure:
        # The bed rises gently out of the wall, without a ledge.
        ground = filled(FIGURE_BED if figure else BED)
        bed = cv2.resize(blur(ground, 40), (W, H), interpolation=cv2.INTER_AREA)
        bed = np.clip((bed - 0.45) / 0.5, 0, 1)
        bed = np.maximum(bed * bed * (3 - 2 * bed), np.clip((y - 560) / 60, 0, 1))
        h = bed * (3.4 - 3 * blur(np.clip((0.4 - blur(tone, 14 if figure else 5)) / 0.2, 0, 1), 1.2))
    form = np.zeros((H, W), np.int32)
    plain, crisp, locks = (np.zeros((H, W), np.float32) for _ in range(3))
    for k, (_, high, swell, *more) in enumerate(forms, 1):
        more = more[0] if more else {}
        # A form runs on under those that lie over it and is rounded only at its open edge.
        m = np.uint8(top == k)
        m |= np.uint8(top > k) & cv2.dilate(m, np.ones((31, 31), np.uint8))
        # It dips where another lies on it.
        above = np.uint8(cv2.resize(np.uint8((top > k) & ~np.isin(top, joined)), (W, H), interpolation=cv2.INTER_AREA) == 0)
        extra = 0 if 'lip' in more else -0.9 * np.exp(-cv2.distanceTransform(above, cv2.DIST_L2, 5) / 16)
        fold = 0
        if 'lip' in more:
            extra = 3.6 * near(more['lip'], 105) - 1.9
        if 'pleats' in more:
            cx, cy, step, turn, *swirl = more['pleats']
            r = np.hypot(x - cx, y - cy)
            turn = turn + (swirl[0] * np.sin(r / 22) if swirl else 0)
            a = ((np.degrees(np.arctan2(y - cy, x - cx)) - turn) / step + 0.5) % 1 - 0.5
            fold = np.clip(1 - np.abs(a) * np.radians(step) * r / 5, 0, 1) * np.clip((r - 12) / 25, 0, 1)
        if flowers and k == len(forms):
            extra = extra + 1.6 * near(RIB, 60)
        if 'plain' in more or 'pleats' in more:
            plain = np.maximum(plain, cv2.resize(np.float32(top == k), (W, H), interpolation=cv2.INTER_AREA))
        if 'crisp' in more:
            crisp = np.maximum(crisp, np.float32(cv2.resize(np.uint8(top == k), (W, H), interpolation=cv2.INTER_AREA)))
        if 'locks' in more:
            locks = np.maximum(locks, cv2.resize(np.float32(top == k), (W, H), interpolation=cv2.INTER_AREA))
        h = lay(h, form, m, k, high, swell, extra, fold, join='join' in more, edge=more.get('edge', 12), side=5 if figure else 1.5)

    # The finer drawing: lines darker than the lit stone round them, and the surface itself.
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))
    lit = blur(cv2.morphologyEx(tone, cv2.MORPH_CLOSE, disc), 5)
    line = np.clip((0.9 - tone / np.maximum(lit, 0.05)) / 0.35, 0, 1) * np.clip((lit - 0.25) / 0.15, 0, 1)
    if flowers:
        for cx, cy, r, _ in ROSES:
            crisp = np.maximum(crisp, np.clip((1.5 * r - np.hypot(x - cx, y - cy)) / 6, 0, 1))
    # Specks are dirt or grain. A cut is long.
    _, spot, size, _ = cv2.connectedComponentsWithStats(np.uint8(line > 0.25), connectivity=8)
    line = line * blur(np.float32(size[:, cv2.CC_STAT_AREA][spot] > (90 if flowers or figure else 25)), 0.8)
    # In the ribbons of the waves each dark line is one clean cut.
    knife = np.clip((blur(line, 1.6) - 0.42) / 0.16, 0, 1)
    line = line * (1 - crisp) + 1.6 * knife * crisp
    inside = np.uint8(cv2.morphologyEx(np.float32(form), cv2.MORPH_GRADIENT, np.ones((3, 3))) == 0)
    clear = np.clip((cv2.distanceTransform(inside, cv2.DIST_L2, 5) - 2) / 5, 0, 1) * (form > 0)
    if name == 'left':
        bare = np.zeros((H, W), np.uint8)
        for p in BARE + STAINED:
            cv2.fillPoly(bare, [np.int32(p)], 1)
        clear = clear * (1 - 0.97 * blur(bare, 4))
    clear = clear * (1 - plain)
    if locks.any():
        h = h + 0.75 * strands(tone) * blur(locks, 1.5) * clear
        clear = clear * (1 - locks)
    if flowers:
        for cx, cy, r, _ in ROSES:
            clear = clear * np.clip((np.hypot(x - cx, y - cy) - 0.42 * r) / 6, 0, 1)
        for x0, y0, x1, y1 in QUIET:
            still = np.zeros((H, W), np.float32)
            still[y0:y1, x0:x1] = 1
            clear = clear * (1 - blur(still, 6))
    broad = np.float32(np.load(folder / f'{name}.npz')['h'])
    fine = blur(broad, 0.8) - blur(broad, 45 if figure else 22)
    deep = 0.02 if figure else 0.012
    h = h / 100 - 0.013 * blur(line * clear, 0.8) + deep * np.tanh(fine / deep) * clear * (1 - crisp)
    if flowers:
        for cx, cy, r, turn in ROSES:
            # The heart of the rose is one petal wound round a deep eye: each turn rises to a sharp lip and
            # drops to the next, pinched in three places. The plate's own folds lie round it.
            a = np.arctan2((y - cy) / 0.84, x - cx)
            u = np.hypot(x - cx, (y - cy) / 0.84) / r
            ring = u * 3 + 0.3 - a / (2 * np.pi) + 0.22 * np.clip(u * 3, 0, 1) * np.abs(np.cos(1.5 * a + np.radians(turn)))
            petal = np.where(u < 0.1, -1.0, 1.2 * (ring % 1) ** 1.5 - 0.6)
            h = h + blur(petal * np.clip((0.5 - u) / 0.12, 0, 1), 0.9) / 100
        for points, wide, deep in FLORE_STROKES:
            h = stroke(h, points, wide, deep)
    elif not figure:
        for points in ROLLS:
            h = np.maximum(h, roll(points) / 100)
        for points, wide, deep in STROKES:
            h = stroke(h, points, wide, deep)
    h = cv2.bilateralFilter(np.float32(h), 7, 0.004, 1.6)
    # The steep sides are smoothed on their own, or the pixels of the outline show as ribs down them.
    steep = np.hypot(*np.gradient(blur(h, 1))) * 1000
    steep = blur(np.clip((steep - 4) / 4, 0, 1), 1.5)
    h = h * (1 - steep) + blur(h, 2.6 if figure else 1.6) * steep
    if figure:
        for points, wide, deep in FIGURE_STROKES:
            h = stroke(h, points, wide, deep)
    # The marks of the tools and the grain of the render.
    rng = np.random.default_rng(97)
    for size, high in ((1.1, 0.0001), (4, 0.00025), (14, 0.0005)):
        g = blur(rng.standard_normal((H, W)), size)
        h = h + high * g / g.std()
    np.savez(folder / f'{name}-forms.npz', h=np.float32(np.where(keep, h, 0)), metres=metres, mask=keep)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    carve(folder, 'left', ELEMENTS, False)
    carve(folder, 'right', FLORE, True)
    carve(folder, 'mid', FIGURE, False, figure=True)
