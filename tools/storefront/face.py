"""The paint of a wax shop figure, for the carved head in heads/. Seen from the
front, 240 by 330 points of 0.75 mm. The carving gives the shape, so the paint
stays thin: a warm cheek, a soft mouth, a shadowed lid, a plucked brow. The gaze
is lowered under shaded lids, as on Siegel's figure of 1925."""

import gzip
from collections import Counter
from pathlib import Path

import cv2
import numpy as np


def hairline():
    """Edge of the carved skin under the hair, in mm on the paint."""
    raw = gzip.decompress((Path(__file__).with_name('heads') / 'waved.bin').read_bytes())
    points, faces = np.frombuffer(raw, '<u4', 2)
    p = np.frombuffer(raw, '<i2', 3 * points, 16).reshape(-1, 3) / 100
    f = np.frombuffer(raw, '<u2', 3 * faces, 16 + 12 * int(points)).reshape(-1, 3)
    edges = Counter(tuple(sorted((int(t[a]), int(t[a - 1])))) for t in f for a in range(3))
    for a, b in (e for e, n in edges.items() if n == 1):
        line = [(x + np.sign(x) * max(0, -30 - z) * 0.9, y) for x, y, z in p[[a, b]]]
        if all(abs(x) < 86 and y > -20 for x, y in line):
            yield line


def face(
    skin=(236, 206, 180),
    lips=(178, 84, 74),
    brow=(104, 72, 56),
    lid=(150, 112, 104),
    iris=(92, 74, 58),
    strength=1.0,
):
    k = 4 / 0.75
    im = np.full((1320, 960, 3), skin, np.float32)

    def lay(a, colour, much, soften):
        nonlocal im
        a = cv2.GaussianBlur(a, (0, 0), soften * k)[..., None].astype(np.float32) / 255 * much * strength
        im = im * (1 - a) + np.float32(colour) * a

    at = lambda pts: np.int32([(480 + x * k, 660 - y * k) for x, y in pts])

    def patch(pts, colour, much, soften):
        a = np.zeros(im.shape[:2], np.uint8)
        cv2.fillPoly(a, [at(pts)], 255, cv2.LINE_AA)
        lay(a, colour, much, soften)

    def line(pts, width, colour, much, soften):
        a = np.zeros(im.shape[:2], np.uint8)
        t = np.linspace(0, len(pts) - 1, 80)
        p = np.array(pts, np.float32)
        x, y, w = (np.interp(t, range(len(pts)), q) for q in (p[:, 0], p[:, 1], width))
        for (u, v), r in zip(at(zip(x, y)), w):
            cv2.circle(a, (int(u), int(v)), max(1, round(r * k / 2)), 255, -1, cv2.LINE_AA)
        lay(a, colour, much, soften)

    # The hair throws a soft shade on the skin beside it.
    a = np.zeros(im.shape[:2], np.uint8)
    for pts in hairline():
        cv2.polylines(a, [at(pts)], False, 255, round(9 * k), cv2.LINE_AA)
    lay(a, brow, 0.5, 2.2)
    # Short hairs run out over the skin, so that the hair does not end like a cap.
    rng = np.random.default_rng(9)
    a = np.zeros(im.shape[:2], np.uint8)
    for (x0, y0), (x1, y1) in hairline():
        for t in rng.random(round(np.hypot(x1 - x0, y1 - y0) * 3.2)):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            # They fall away from the parting, more steeply towards the temples.
            side = 1 if x > -26 else -1
            lean = 0.95 - 0.7 * min(1, abs(x + 26) / 90) + rng.normal(0, 0.13)
            far = rng.uniform(1.5, 6.5) * (1 if y > 0 else 0.6)
            line_ = at([(x - side * 2 * lean, y + 2), (x + side * far * lean, y - far * 0.75)])
            cv2.line(a, line_[0].tolist(), line_[1].tolist(), int(rng.uniform(60, 190)), 1, cv2.LINE_AA)
    lay(a, brow, 0.62, 0.09)
    for s in (-1, 1):
        X = lambda pts: [(s * x, y) for x, y in pts]
        patch(X([(34, -22), (52, -16), (56, -34), (40, -44), (30, -34)]), (222, 150, 128), 0.34, 8)
        # A lowered gaze. The painted lid comes down over the upper half of the
        # carved eye, and the iris shows below it, looking down.
        upper = [(16.5, -4.4), (21, -2.6), (26, -1.7), (31, -1.6), (36, -2.0), (41, -2.8), (47, -3.6)]
        lower = [(47, -3.6), (42, -6.4), (36, -8.4), (30, -8.8), (24, -7.8), (19, -5.8)]
        patch(
            X([(15, -3), (21, 5), (31, 8), (42, 5.5), (49, -1), (41, -3), (31, -2), (22, -3)]), lid, 0.5, 1.7
        )
        patch(X(upper + lower), (226, 212, 198), 0.85, 0.35)
        eye = np.zeros(im.shape[:2], np.uint8)
        cv2.fillPoly(eye, [at(X(upper + lower))], 255, cv2.LINE_AA)
        for radius, colour, much in ((5.4, iris, 0.95), (2.5, (30, 22, 20), 0.95)):
            disc = np.zeros(im.shape[:2], np.uint8)
            cv2.circle(
                disc, [int(q) for q in at(X([(31.2, -4.6)]))[0]], round(radius * k), 255, -1, cv2.LINE_AA
            )
            lay(cv2.min(disc, eye), colour, much, 0.3)
        # Glass eyes of the time catch the window. The same side in both.
        spark = np.zeros(im.shape[:2], np.uint8)
        cv2.circle(spark, [int(q) for q in at([(s * 31.2 - 1.7, -5.0)])[0]], round(0.75 * k), 255, -1, cv2.LINE_AA)
        lay(cv2.min(spark, eye), (250, 246, 238), 0.9, 0.12)
        # The lid throws a shade on the eye.
        line(X([(x, y - 0.9) for x, y in upper]), [0.8] * 7, (90, 66, 58), 0.45, 0.5)
        line(X([(x, y + 6.2) for x, y in upper[1:-1]]), [0.5, 0.8, 0.9, 0.8, 0.5], lid, 0.7, 0.6)
        line(X([*upper, (50.5, -2.6)]), [0.5, 1.2, 1.6, 1.8, 1.9, 1.9, 1.5, 0.4], (58, 38, 34), 0.95, 0.35)
        line(X(lower), [0.8, 0.8, 0.7, 0.6, 0.5, 0.4], (128, 88, 76), 0.55, 0.4)
        # The brow lies on the carved edge above the socket.
        line(
            X([(12, 14.5), (22, 18.5), (34, 19), (46, 15.5), (56, 9)]),
            [1.4, 2.0, 1.8, 1.4, 0.5],
            brow,
            0.6,
            0.7,
        )
        patch(X([(5, -40), (11, -39.5), (12, -42), (6, -43)]), (150, 92, 78), 0.4, 1.2)
    patch(
        [
            (-20.5, -61.9),
            (-12, -60),
            (-4, -57.4),
            (0, -58.6),
            (4, -57.4),
            (12, -60),
            (20.5, -61.9),
            (10, -63),
            (0, -64),
            (-10, -63),
        ],
        lips,
        0.8,
        0.8,
    )
    patch(
        [
            (-19, -62.6),
            (-10, -63.4),
            (0, -64.4),
            (10, -63.4),
            (19, -62.6),
            (11, -70.5),
            (0, -72.8),
            (-11, -70.5),
        ],
        [min(255, 1.08 * c) for c in lips],
        0.78,
        0.9,
    )
    line(
        [(-21.5, -62.3), (-10, -63.3), (0, -64.4), (10, -63.3), (21.5, -62.3)],
        [0.5, 0.9, 1.1, 0.9, 0.5],
        [0.55 * c for c in lips],
        0.6,
        0.45,
    )
    return cv2.resize(im, (240, 330), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':  # heads/face.png, for displays coloured point by point (gant.mjs)
    im = cv2.cvtColor(np.clip(face(), 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(Path(__file__).with_name('heads') / 'face.png'), im)


def strands(size=240, seed=4):
    """Tone of combed hair, 1 on average. Each column is one strand from the parting down."""
    rng = np.random.default_rng(seed)

    def soft(noise, across, down=0):
        out = cv2.GaussianBlur(noise.astype(np.float32), (0, 0), across, sigmaY=down or across)
        return out / out.std()

    whole = soft(np.repeat(rng.normal(size=(1, size)), 5, 0), 0.6, 0.6)[:1]
    broken = soft(rng.normal(size=(size, size)), 0.6, 16)
    return 1 + 0.1 * whole + 0.08 * broken
