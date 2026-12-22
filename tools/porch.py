"""Recover the two paintings behind the porches of the Hôtel du Collectionneur.

Nothing is drawn or generated but a faint tooth of brush. The columns hide part
of each painting, and a different part from each side, so A45494 fills in what
A45579S and A45580S miss. What no plate shows is continued from the paint beside
it, without any figure. It stands behind a column for most visitors.

python3 tools/porch.py PLATES    PLATES holds the 2000 px scans
"""
import sys
from pathlib import Path

import cv2
import numpy as np

from paintings import guided, linear, root, screen, soft
from sgraffiti import along_the_pen

folder = Path(sys.argv[1])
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
                 far=((684, 130, 820, 515), (480, 220, 536, 512))),
    'west': dict(side=-1, box=(150, 770, 121, 499), wall=(170, 290), near=((152, 120, 297, 501), (440, 120, 625, 501)),
                 far=((300, 120, 374, 360), (322, 360, 374, 501), (537, 120, 700, 501))),
}
sift = cv2.SIFT_create(9000, contrastThreshold=0.008)
rad = np.pi / 180


def brush(a, size, tooth=1):
    """Draw the wall larger with crisp lines and a faint tooth of lime and brush."""
    a = cv2.resize(np.float32(a), size, interpolation=cv2.INTER_CUBIC)
    light = a[..., 0]
    pen = light + 0.8 * (along_the_pen(light / 100, 5, 1.2, 3.2, 0.16) * 100 - light)
    pen = pen + 0.6 * (pen - soft(pen, 2.2))
    wide, high = size
    random = np.random.default_rng(1925)

    def noise(s):
        n = soft(np.float32(random.standard_normal((high, wide))), s)
        return n / n.std()

    # Fine noise drawn out along the forms, and slanted where the paint is flat.
    base = soft(light, 5)
    gx, gy = cv2.Sobel(base, cv2.CV_32F, 1, 0), cv2.Sobel(base, cv2.CV_32F, 0, 1)
    turn = 0.5 * np.arctan2(2 * (soft(gx * gy, 14) + 0.2), soft(gx * gx, 14) - soft(gy * gy, 14))
    yy, xx = np.mgrid[0:high, 0:wide].astype(np.float32)
    grain, stroke = noise(1), 0
    for d in range(-10, 11, 2):
        moved = cv2.remap(grain, np.float32(xx - np.sin(turn) * d), np.float32(yy + np.cos(turn) * d),
                          cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        stroke = stroke + (1 - abs(d) / 12) * moved
    stroke /= stroke.std()
    wash = cv2.resize(noise(3)[: high // 4, : wide // 4], size, interpolation=cv2.INTER_CUBIC)
    a[..., 0] = pen + tooth * ((1 + 0.35 * noise(20)) * stroke * 0.5 + noise(1.1) * 0.45 + wash * 0.5)
    a[..., 2] += 0.3 * wash
    return np.clip(cv2.cvtColor(np.float32(a), cv2.COLOR_LAB2RGB), 0, 1)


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
    paint = {n: linear(np.float32(q)[..., ::-1] / 255) for n, q in flat.items()}
    total = count = 0
    for n, weight in (('A45579S', 1), ('A45580S', 0.8), ('A45494', 0.35)):
        p = paint[n]
        if n != 'A45579S':
            both = seen['A45579S'] * seen[n] > 0
            a, b = blurred(p, 5)[both], blurred(paint['A45579S'], 5)[both]
            far = n == 'A45494'
            gain = float(np.clip((b.std(0) / a.std(0)).mean(), 0.4, 1.5 if far else 3.2))
            d = p - a.mean(0)
            tone = d.mean(2)
            hue = blurred(d - tone[..., None], 9 if far else 3) * (0.8 if far else 1)
            p = (soft(tone, 2.5 if far else 0.6)[..., None] + hue) * gain + b.mean(0)
        edge = np.clip(cv2.distanceTransform(np.uint8(seen[n]), cv2.DIST_L2, 5) / 14, 0, 1) * weight
        total, count = total + p * edge[..., None], count + edge
    a = (total / np.maximum(count, 1e-4)[..., None])[y0:y1, x0:x1]
    hole = np.uint8(count[y0:y1, x0:x1] < 0.3)
    # The bare wall beside it stands in the same shade and is painted white.
    left, right = (int(q * unit) for q in spec['wall'])
    white = paint['A45579S'][int(40 * unit):int(100 * unit), left:right].reshape(-1, 3).mean(0)
    lightest = np.percentile(a[hole == 0].mean(1), 98)
    white = white * max(1, lightest / white.mean())
    black = 0.9 * np.percentile(a[hole == 0].mean(1), 1)
    a = np.clip((a - black) / (white - black), 0, 1.1) * np.float32([0.8, 0.785, 0.745]) + 0.015
    a = np.uint8(np.clip(screen(a), 0, 1) * 255)
    # Beyond the last paint, run each colour on and let it settle to the mean.
    known = np.float32(1 - hole)
    mean = blurred(a * known[..., None], 60) / np.maximum(soft(known, 60), 1e-3)[..., None]
    deep = np.clip(cv2.distanceTransform(hole, cv2.DIST_L2, 5) / 70, 0, 1)[..., None]
    a = cv2.inpaint(a, hole, 9, cv2.INPAINT_NS) * (1 - deep) + mean * deep
    # Soften the join on both sides.
    seam = np.clip(1 - np.abs(cv2.distanceTransform(hole, cv2.DIST_L2, 5)
                              - cv2.distanceTransform(1 - hole, cv2.DIST_L2, 5)) / 9, 0, 1)[..., None]
    a = a * (1 - seam) + blurred(np.float32(a), 6) * seam
    lab = cv2.cvtColor(np.float32(a) / 255, cv2.COLOR_RGB2LAB)
    light = cv2.fastNlMeansDenoising(np.uint8(lab[..., 0] * 2.55), None, 11, 7, 25) / np.float32(2.55)
    light = 0.85 * light + 0.15 * soft(lab[..., 0], 1)
    light = light + 0.9 * (soft(light, 0.8) - soft(light, 4))
    hue = [guided(light / 100, lab[..., i], 12, 6e-4) * 1.1 for i in (1, 2)]
    return brush(np.dstack([light, *hue]), (1536, 944))


if __name__ == '__main__':
    plates = {n: cv2.imread(str(folder / (n + '.jpg'))) for n in ('A45579S', 'A45580S', 'A45494')}
    to_second = same_tripod(plates['A45579S'], plates['A45580S'])
    for name, spec in panels.items():
        a = recover(spec, plates, to_second)
        path = root / f'public/paintings/collectionneur-{name}.webp'
        cv2.imwrite(str(path), np.uint8(a * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 86])
        print(path.name, path.stat().st_size // 1000, 'KB')
