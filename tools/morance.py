"""The frescoes on the pavilion of Morancé and Corcellet, from the two plates of 17 July 1925.

Both plates show the front in even shade. The second is laid over the first, both are
straightened with the camera solved on plan VI (docs/places/club.md) and averaged, which halves
the grain of the autochrome. Nothing is sharpened or drawn in.

  python3 tools/morance.py folder   folder with A45710S.jpg and A45711S.jpg, 2000 pixels wide
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

# Camera of A45711S in the frame of the front: metres from its left corner, out and up, then
# yaw, pitch, roll, focal length and the height of the horizon in pixels.
U, V, EYE, YAW, PITCH, ROLL, FOCUS, LEVEL = -3.899, -15.911, 1.531, 0.48660, -0.00192, 0.00105, 2387.3, 1063.1
MIDDLE = 1012


def project(points):
    p = np.asarray(points, float) - [U, V, EYE]
    ahead = np.array([np.sin(YAW) * np.cos(PITCH), np.cos(YAW) * np.cos(PITCH), np.sin(PITCH)])
    right = np.array([np.cos(YAW), -np.sin(YAW), 0])
    up = np.cross(right, ahead)
    c, s = np.cos(ROLL), np.sin(ROLL)
    d = p @ ahead
    return np.stack([MIDDLE + FOCUS * (p @ (right * c + up * s)) / d, LEVEL - FOCUS * (p @ (up * c - right * s)) / d], -1)


def straight(image, left, right, low, high, scale, ahead=np.eye(3)):
    w, h = round((right - left) * scale), round((high - low) * scale)
    corners = [[left, 0, high], [right, 0, high], [right, 0, low], [left, 0, low]]
    to = cv2.getPerspectiveTransform(np.float32(project(corners)), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(image, to @ ahead, (w, h), flags=cv2.INTER_CUBIC).astype(np.float32)


def over(moved, fixed):
    sift = cv2.SIFT_create(6000)
    grey = [cv2.createCLAHE(3).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)) for i in (moved, fixed)]
    (ka, da), (kb, db) = (sift.detectAndCompute(g, None) for g in grey)
    good = [a for a, b in cv2.BFMatcher().knnMatch(da, db, k=2) if a.distance < 0.75 * b.distance]
    return cv2.findHomography(np.float32([ka[m.queryIdx].pt for m in good]), np.float32([kb[m.trainIdx].pt for m in good]), cv2.RANSAC, 2)[0]


# The pictures in metres: left, right, low, high, seen on the straightened plates.
panels = {
    'morance-fresque': (3.4, 5.73, 5.945, 7.185),
    'morance-editions': (0.995, 1.578, 1.965, 2.51),
    'morance-fondeurs': (7.685, 8.3, 1.972, 2.545),
}


# Four prints that lie in the case of the publisher. A bay tree hides the fifth.
prints = [(0.79, 1.0, 1.033, 1.28), (1.042, 1.252, 1.038, 1.283), (1.282, 1.54, 1.042, 1.253), (1.565, 1.82, 1.045, 1.25)]


def main(folder):
    fixed, moved = (cv2.imread(str(Path(folder) / f'{n}.jpg')) for n in ('A45711S', 'A45710S'))
    lay = over(moved, fixed)
    for name, area in panels.items():
        scale = 440 if name == 'morance-fresque' else 640
        a, b = straight(fixed, *area, scale), straight(moved, *area, scale, lay)
        # One exposure for both, channel by channel.
        for c in range(3):
            pa, pb = np.percentile(a[..., c], [4, 96]), np.percentile(b[..., c], [4, 96])
            b[..., c] = (b[..., c] - pb[0]) * (pa[1] - pa[0]) / (pb[1] - pb[0]) + pa[0]
        mean = ((a + b) / 2).clip(0, 255).astype(np.uint8)
        # The dots of starch are finer than the brush: they go, the marks stay.
        # The earths differ in depth far more than in hue, so hue may be smoother.
        lab = cv2.cvtColor(mean, cv2.COLOR_BGR2LAB)
        lab[..., 0] = cv2.fastNlMeansDenoising(lab[..., 0], None, 5, 5, 15)
        for c in (1, 2):
            lab[..., c] = cv2.GaussianBlur(cv2.fastNlMeansDenoising(lab[..., c], None, 9, 7, 25), (0, 0), 3)
        mean = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR).astype(np.float32)
        # The bare plaster of the picture is a warm white in sunlight and the darkest earth a red brown.
        lo, hi = np.percentile(mean, 0.5, axis=(0, 1)), np.percentile(mean, 97, axis=(0, 1))
        white, brown = np.array([200, 219, 230.0]), np.array([84, 116, 158.0])
        out = (mean - lo) / (hi - lo) * (white - brown) + brown
        Image.fromarray(out.clip(0, 255).astype(np.uint8)[..., ::-1]).save(f'public/paintings/{name}.webp', quality=92, method=6)
        print(name, out.shape, out.mean((0, 1))[::-1].round())

    # They stand in deep shade and are a few dozen points wide: only their grain is taken out.
    for i, area in enumerate(prints, 1):
        mean = (straight(fixed, *area, 640) + straight(moved, *area, 640, lay)) / 2
        g = cv2.GaussianBlur(mean.mean(2), (0, 0), 1.6)
        g = cv2.fastNlMeansDenoising(np.clip((g - g.min()) / (np.percentile(g, 97) - g.min()) * 255, 0, 255).astype(np.uint8), None, 9, 7, 21)
        t = (g / 255.0)[..., None]
        out = np.array([44, 52, 58.0]) * (1 - t) + np.array([196, 212, 220.0]) * t
        Image.fromarray(out.astype(np.uint8)[..., ::-1]).save(f'public/paintings/morance-print-{i}.webp', quality=92, method=6)


main(*sys.argv[1:])
