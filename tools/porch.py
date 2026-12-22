"""Recover Henri Marret's two frescoes behind the porches of the Hôtel du
Collectionneur.

Three plates are averaged and joined band by band, so no seam shows. Only film
grain is taken out, and nothing is sharpened. The columns hide part of each
fresco, and a different part from each side, so A45494 fills in most of what
A45579S and A45580S miss. What no plate shows is filled with pieces of paint
from the same fresco. That part is a guess.

python3 tools/porch.py PLATES    PLATES holds the 2000 px scans

Needs scipy and bm3d.
"""
import sys
from pathlib import Path

import bm3d
import cv2
import numpy as np
from scipy.spatial import cKDTree

from paintings import guided, root, soft

fine = 320  # pixels per metre
wide, high = int(4.4 * fine), int(2.8 * fine)
wall_z, centre, porch, top = 308.2, -24.756, 7.18, 3.7
unit = fine / 224  # the boxes below were read at 224 pixels to the metre
aspect = 2000 / 1484
# Camera: x, eye, z, yaw, pitch, roll, field of view, lens shift, as in
# esplanadeSurvey.ts, with the eye above the porch's own ground.
cameras = {
    'A45579S': [-12.3944, 1.4987, 277.6724, 199.9359, -0.0511, 0.4169, 33.154, 0.1918],
    'A45494': [1.5353, 1.9815, 272.4946, 210.3091, 0.0415, 0.0938, 31.2498, 0.1026],
}
# Bounds of each painting, a piece of bare wall, and what each plate shows.
near = ((246, 124, 458, 511), (576, 124, 786, 432), (745, 432, 786, 511))
panels = {
    'east': dict(side=1, box=(205, 822, 126, 507), wall=(300, 440), near=near,
                 far=((684, 130, 820, 515), (425, 122, 546, 515))),
    'west': dict(side=-1, box=(150, 770, 121, 499), wall=(170, 290), near=((152, 120, 297, 501), (440, 120, 625, 501)),
                 far=((300, 120, 374, 360), (322, 360, 374, 501), (537, 120, 700, 501))),
}
sift = cv2.SIFT_create(9000, contrastThreshold=0.008)
rad = np.pi / 180


def project(camera, points):
    x, y, z, yaw, pitch, roll, fov, shift = camera
    (cy, sy), (cp, sp), (cr, sr) = ((np.cos(a * rad), np.sin(a * rad)) for a in (-yaw, pitch, roll))
    turn = (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
            @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]))
    q = (points - np.array([x, y, z])) @ turn
    f, d = 1 / np.tan(fov * rad / 2), -q[:, 2]
    return np.c_[(f / aspect * q[:, 0] / d + 1) / 2 * aspect, (1 - (f * q[:, 1] / d - 2 * shift)) / 2] * 1484


def guide(a):
    return cv2.createCLAHE(3, (8, 8)).apply(cv2.GaussianBlur(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), (0, 0), 2.2))


def same_tripod(a, b):
    """The homography between two plates made from one place."""
    (k1, d1), (k2, d2) = (sift.detectAndCompute(guide(q), None) for q in (a, b))
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(d1, d2, k=2) if m.distance < 0.85 * n.distance]
    p, q = np.float32([k1[m.queryIdx].pt for m in pairs]), np.float32([k2[m.trainIdx].pt for m in pairs])
    return cv2.findHomography(p, q, cv2.USAC_MAGSAC, 3, maxIters=20000)[0]


def cover(boxes):
    m = np.zeros((high, wide), np.float32)
    for a, b, c, d in boxes:
        m[int(b * unit):int(d * unit), int(a * unit):int(c * unit)] = 1
    return m


def blurred(a, s):
    return np.dstack([soft(a[..., i], s) for i in range(3)])


def recover(spec, plates, to_second):
    u, v = np.meshgrid(np.arange(wide), np.arange(high))
    x = centre + spec['side'] * porch + 2.2 - u.ravel() / fine
    points = np.c_[x, top - v.ravel() / fine, np.full(u.size, wall_z)]
    at = {n: np.float32(project(c, points).reshape(high, wide, 2)) for n, c in cameras.items()}
    flat = {n: cv2.remap(plates[n], m[..., 0], m[..., 1], cv2.INTER_CUBIC) for n, m in at.items()}
    base = flat['A45579S']
    m = cv2.perspectiveTransform(at['A45579S'].reshape(1, -1, 2), to_second)[0].reshape(high, wide, 2)
    second = cv2.remap(plates['A45580S'], m[..., 0], m[..., 1], cv2.INTER_CUBIC)
    x0, x1, y0, y1 = (int(q * unit) for q in spec['box'])
    about = np.zeros((high, wide), np.uint8)
    about[y0 - 34:y1 + 34, x0:x1] = 255
    _, move = cv2.findTransformECC(guide(base), guide(second), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE,
                                   (3, 200, 1e-6), about, 9)
    flat['A45580S'] = cv2.warpAffine(second, move, (wide, high), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    seen = {'A45579S': cover(spec['near']), 'A45580S': cover(spec['near']), 'A45494': cover(spec['far'])}
    # Slide the oblique plate until it agrees where both see the paint.
    both = seen['A45579S'] * seen['A45494'] > 0
    a, b = (soft(np.float32(guide(flat[n])), 2) for n in ('A45579S', 'A45494'))
    steps = range(-14, 15, 2)
    shift = max(((dy, dx) for dy in steps for dx in steps),
                key=lambda s: np.corrcoef(np.roll(b, s, (0, 1))[both], a[both])[0, 1])
    flat['A45494'] = np.roll(flat['A45494'], shift, (0, 1))
    paint = {n: np.float32(q)[..., ::-1] / 255 for n, q in flat.items()}
    crop = slice(y0, y1), slice(x0, x1)
    paint = {n: q[crop] for n, q in paint.items()}
    seen = {n: q[crop] for n, q in seen.items()}
    # The shade differs from plate to plate. Give all of them the tones and
    # colours of the June plate, compared where both see the paint.
    first = 'A45579S'
    for n in ('A45580S', 'A45494'):
        both = seen[first] * seen[n] > 0
        s = 1.5 if n == 'A45494' else 1
        a, b = blurred(paint[n], s), blurred(paint[first], s)
        steps = np.linspace(1, 99, 25)
        paint[n] = np.dstack([matched(paint[n][..., i], np.percentile(a[both][:, i], steps),
                                      np.percentile(b[both][:, i], steps)) for i in range(3)])
    near = seen[first]
    pair = paint[first] * 0.6 + paint['A45580S'] * 0.4
    a = joined(pair, paint['A45494'], near, seen['A45494'])
    hole = np.uint8((near + seen['A45494']) == 0)
    a = quiet(filled(a, cv2.dilate(hole, np.ones((9, 9), np.uint8))))
    return graded(a, 1 - hole)


def matched(a, low, high):
    """A tone curve through matched percentiles, carried on beyond the ends."""
    low = np.maximum.accumulate(low + np.arange(len(low)) * 1e-5)
    ends = (high[-1] - high[0]) / (low[-1] - low[0])
    out = np.interp(a, low, high)
    return np.float32(out + np.minimum(a - low[0], 0) * ends + np.maximum(a - low[-1], 0) * ends)


def spread(a, m):
    """Carry the paint on past the mask, so blurs do not drag the columns in."""
    out = np.zeros_like(a)
    for s in (90, 25, 8, 3):
        k = soft(m, s)[..., None]
        out = out * (1 - np.clip(k * 20, 0, 1)) + blurred(a * m[..., None], s) / np.maximum(k, 1e-4) * np.clip(k * 20, 0, 1)
    return np.where(m[..., None] > 0, a, out)


def joined(a, b, near, far):
    """Blend each band of detail over its own width (Burt and Adelson, 1983)."""
    edge = np.ones((15, 15), np.uint8)
    near, far = cv2.erode(near, edge, borderValue=1), cv2.erode(far, edge, borderValue=1)
    a, b = spread(a, near), spread(b, far)
    want = np.where(near > 0, 1.0, np.where(far > 0, 0.0, 0.5)).astype(np.float32)
    out = 0
    for s in (2, 5, 12, 30):
        la, lb = blurred(a, s), blurred(b, s)
        w = soft(want, s)[..., None]
        out = out + (a - la) * w + (b - lb) * (1 - w)
        a, b = la, lb
    w = soft(want, 45)[..., None]
    return np.clip(out + a * w + b * (1 - w), 0, 1)


def filled(a, hole, levels=(16, 8, 4, 2)):
    """Fill the hole with patches of the paint around it, coarse to fine
    (Wexler, Shechtman and Irani, 2007)."""
    size, half = 9, 4
    guess = None
    for level in levels:
        shape = a.shape[1] // level, a.shape[0] // level
        small = cv2.resize(a, shape, interpolation=cv2.INTER_AREA)
        gone = cv2.resize(np.float32(hole), shape, interpolation=cv2.INTER_AREA) > 0.01
        now = spread(small, np.float32(~gone)) if guess is None else cv2.resize(guess, shape, interpolation=cv2.INTER_CUBIC)
        now = np.where(gone[..., None], now, small)
        whole = cv2.erode(np.uint8(~gone), np.ones((size, size), np.uint8), borderValue=0) > 0
        sy, sx = np.nonzero(whole)
        padded = np.pad(gone, half)
        for _ in range(8 if level > 4 else 4):
            wrap = np.pad(now, ((half, half), (half, half), (0, 0)), 'reflect')
            view = np.lib.stride_tricks.sliding_window_view(wrap, (size, size), (0, 1))
            book = view[sy, sx].reshape(len(sy), -1)
            touch = cv2.dilate(np.uint8(gone), np.ones((size, size), np.uint8)) > 0
            ty, tx = np.nonzero(touch)
            ask = view[ty, tx].reshape(len(ty), -1)
            code = PCA(book, 20)
            # A patch should come from about the same height, so that sky stays up.
            tall = 0.15 * size / small.shape[0]
            _, best = cKDTree(np.c_[code(book), tall * sy]).query(np.c_[code(ask), tall * ty])
            total, count = np.zeros_like(wrap), np.zeros(wrap.shape[:2], np.float32)
            pick = view[sy[best], sx[best]]
            for dy in range(size):
                for dx in range(size):
                    # The middle of a patch counts most, which keeps the paint's own texture.
                    w = np.exp(-((dy - half) ** 2 + (dx - half) ** 2) / 2.0)
                    np.add.at(total, (ty + dy, tx + dx), pick[:, :, dy, dx] * w)
                    np.add.at(count, (ty + dy, tx + dx), w)
            mean = (total / np.maximum(count, 1e-6)[..., None])[half:-half, half:-half]
            now = np.where(gone[..., None], mean, small)
        guess = np.float32(now)
    full = cv2.resize(guess, a.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    m = np.clip(soft(np.float32(cv2.dilate(hole, np.ones((13, 13), np.uint8))), 7), 0, 1)[..., None]
    return a * (1 - m) + full * m


def PCA(rows, n):
    mean = rows.mean(0)
    axes = np.linalg.svd((rows - mean)[:: max(1, len(rows) // 4000)], full_matrices=False)[2][:n].T
    return lambda q: (q - mean) @ axes


def quiet(a):
    """Take out film grain and nothing else. Colour is known more coarsely."""
    lab = cv2.cvtColor(np.float32(np.clip(a, 0, 1)), cv2.COLOR_RGB2LAB)
    light = lab[..., 0]
    lab[..., 0] = bm3d.bm3d(light / 100, 0.045) * 100
    for i in (1, 2):
        lab[..., i] = guided(lab[..., 0] / 100, soft(lab[..., i], 3), 14, 1e-3)
    return cv2.cvtColor(np.float32(lab), cv2.COLOR_LAB2RGB)


def graded(a, known):
    """The fresco out of the haze and the porch's shade, never full white."""
    lab = cv2.cvtColor(np.float32(np.clip(a, 0, 1)), cv2.COLOR_RGB2LAB)
    low, high_ = np.percentile(lab[..., 0][known > 0], (1, 99))
    x = np.clip((lab[..., 0] - low) / (high_ - low), 0, 1.05)
    lab[..., 0] = 25 + 65 * x**0.8
    for i, aim in ((1, 1.5), (2, 6.5)):
        lab[..., i] = (lab[..., i] - np.median(lab[..., i])) * 1.5 + aim
    a = cv2.resize(cv2.cvtColor(np.float32(lab), cv2.COLOR_LAB2RGB), (1536, 944), interpolation=cv2.INTER_CUBIC)
    lime = np.random.default_rng(1925).normal(0, 1, a.shape[:2]).astype(np.float32)
    lime = soft(lime, 1.1) * 0.022 + soft(lime, 5) * 0.05
    return np.clip(a * (1 + lime[..., None]), 0, 1)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    plates = {n: cv2.imread(str(folder / (n + '.jpg'))) for n in ('A45579S', 'A45580S', 'A45494')}
    to_second = same_tripod(plates['A45579S'], plates['A45580S'])
    for name, spec in panels.items():
        a = recover(spec, plates, to_second)
        path = root / f'public/paintings/collectionneur-{name}.webp'
        cv2.imwrite(str(path), np.uint8(a * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86])
        print(path.name, path.stat().st_size // 1000, 'KB')
