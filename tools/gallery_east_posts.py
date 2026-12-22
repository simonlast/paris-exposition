"""Lift the red marble of the eastern gallery's posts off A45594S and A45595S.

python tools/gallery_east_posts.py writes public/paintings/gallery-posts-east.webp.
The two plates show the same face of the same post, 72 pixels wide, from almost
the same spot. The second is laid on the first and the two are averaged, which
takes out most of the grain without smoothing the stone. The four lengths between
the bronze bands stand in their order from the cap to the floor.
Needs numpy and opencv.
"""
from pathlib import Path

import cv2
import numpy as np

root = Path(__file__).resolve().parent.parent
W, metre = 128, 360
heights = [.94, 1.8, .95, .95]
# Corners of each length, clockwise from the top left, in both plates.
corners = {
    'A45594S': [
        [(166.7, 652), (236.7, 652), (234.2, 857), (163.3, 857)],
        [(162.5, 867.5), (234.2, 866.7), (227, 1278.3), (155, 1284)],
        [(152.5, 1294.6), (225.8, 1292.5), (223.3, 1503), (148.3, 1508)],
        [(143.3, 1518.3), (222.5, 1518.3), (220, 1733), (139.2, 1732)],
    ],
    'A45595S': [
        [(178.3, 648), (249.2, 646), (247.5, 849), (174.2, 851)],
        [(175, 861.7), (246.7, 860.4), (241.7, 1278.3), (169.2, 1279)],
        [(167.5, 1289), (240.8, 1289), (238.3, 1501.7), (164.2, 1503)],
        [(159.2, 1513), (237.5, 1512.5), (235.8, 1728), (156.7, 1729)],
    ],
}


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def lift(name, n, h):
    plate = linear(cv2.imread(str(root / f'public/photos/full/{name}.jpg')))
    M = cv2.getPerspectiveTransform(np.float32(corners[name][n]), np.float32([(0, 0), (W, 0), (W, h), (0, h)]))
    a = cv2.warpPerspective(plate, M, (W, h), flags=cv2.INTER_CUBIC)
    # Glare lifts the dark stone, and more toward the head of the post.
    size = dict(ksize=(0, 0), sigmaX=60, sigmaY=60, borderType=cv2.BORDER_REFLECT)
    g = a.mean(2)
    mean = cv2.GaussianBlur(g, **size)
    spread = np.sqrt(cv2.GaussianBlur((g - mean) ** 2, **size))
    return (a - cv2.GaussianBlur(a, **size)) / spread[..., None]


column = []
for n, metres in enumerate(heights):
    h = round(metres * metre)
    a, b = (lift(name, n, h) for name in corners)
    soft = lambda q: cv2.GaussianBlur(q.mean(2), (0, 0), 2)
    fit, M = cv2.findTransformECC(soft(a), soft(b), np.eye(3, dtype='f4'), cv2.MOTION_HOMOGRAPHY,
                                  (cv2.TERM_CRITERIA_COUNT | cv2.TERM_CRITERIA_EPS, 200, 1e-6))
    print(n, 'agreement', round(fit, 2))
    b = cv2.warpPerspective(b, M, (W, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    column.append((a + b) / 2)
d = np.concatenate(column)
# Grain left over is coloured; the stone has only two colours, red-brown and the
# pale grey of its shells.
g = d.mean(2)
lo, hi = np.percentile(g, (3, 98.5))
t = np.clip((g - lo) / (hi - lo), 0, 1.1)[..., None]
hue = cv2.GaussianBlur(d - g[..., None], (0, 0), 5)
stone = np.float32([.062, .075, .132]) * (1 - t) + np.float32([.53, .585, .63]) * t
stone *= 1 + .18 * np.clip(hue, -1, 1)
out = root / 'public/paintings/gallery-posts-east.webp'
cv2.imwrite(str(out), (screen(stone) * 255 + .5).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 90])
print(stone.shape, stone.mean((0, 1)))
