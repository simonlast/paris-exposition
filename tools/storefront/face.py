"""The paint of a wax shop figure, for the carved head in heads/. Seen from the
front, 240 by 330 points of 0.75 mm. The carving gives the shape, so the paint
stays thin: a warm cheek, a soft mouth, a shadowed lid, a plucked brow. The eyes
are lowered under shaded lids, as on Siegel's figure of 1925."""
import cv2
import numpy as np


def face(skin=(236, 206, 180), lips=(178, 84, 74), brow=(104, 72, 56), lid=(150, 112, 104), strength=1.0):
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

    for s in (-1, 1):
        X = lambda pts: [(s * x, y) for x, y in pts]
        patch(X([(34, -22), (52, -16), (56, -34), (40, -44), (30, -34)]), (222, 150, 128), 0.42, 7)
        # Shadow on the upper lid, deepest at the crease.
        patch(X([(16, -3), (22, 4), (31, 7), (41, 5), (47, 0), (41, -5), (32, -7), (23, -5)]), lid, 0.3, 1.8)
        line(X([(17, -1.5), (23, 1.4), (31, 2.4), (39, 1.4), (45, -0.4)]), [0.5, 0.8, 0.9, 0.8, 0.5], lid, 0.7, 0.6)
        # Lashes on the lower rim, so that the blank eye reads as a closed lid.
        line(X([(16.5, -4.6), (22, -6), (29, -8), (35, -8.4), (40, -6.8), (46, -1.8), (49, -0.6)]), [0.4, 0.9, 1.3, 1.5, 1.5, 1.3, 0.4], (74, 48, 42), 0.82, 0.45)
        # The brow lies on the carved edge above the socket.
        line(X([(12, 14.5), (22, 18.5), (34, 19), (46, 15.5), (56, 9)]), [1.4, 2.0, 1.8, 1.4, 0.5], brow, 0.6, 0.7)
        patch(X([(5, -43), (11, -42), (12, -45), (6, -46)]), (150, 92, 78), 0.4, 1.2)
    patch([(-20, -63.6), (-12, -60), (-4, -57.4), (0, -58.6), (4, -57.4), (12, -60), (20, -63.6), (10, -63), (0, -64), (-10, -63)], lips, 0.8, 0.8)
    patch([(-19, -64), (-10, -63.4), (0, -64.4), (10, -63.4), (19, -64), (11, -70.5), (0, -72.8), (-11, -70.5)], [min(255, 1.08 * c) for c in lips], 0.78, 0.9)
    line([(-21, -64.3), (-10, -63.3), (0, -64.4), (10, -63.3), (21, -64.3)], [0.5, 0.9, 1.1, 0.9, 0.5], [0.55 * c for c in lips], 0.6, 0.45)
    return cv2.resize(im, (240, 330), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':  # heads/face.png, for displays coloured point by point (gant.mjs)
    from pathlib import Path

    im = cv2.cvtColor(np.clip(face(), 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(Path(__file__).with_name('heads') / 'face.png'), im)
