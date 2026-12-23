"""Lift the grey marble of the western gallery's posts off A45489.

python tools/gallery_posts.py A45489.jpg RP-F-2012-96-161.jpg writes public/paintings/gallery-posts.webp.
The plate is the museum's scan at 2000 x 1484. Three posts stand near enough to
show their veins: each is a column of the picture, and each keeps its four
lengths in the order they stand in, from the cap to the floor. The slabs were
sawn one after another from a block, so the same cloud comes back in the length
below it, and that repeat is real.

A face is about 47 plate pixels wide, one to 9 mm. The grain of the plate is
averaged out. The threads between the drifts are laid by marble_threads.py. The speckle finer than that is from the same
gallery's posts in the Rijksmuseum's night print, where a face is 104 pixels wide
but the clouds are too flat to see. A folding chair hides the foot of the third
post, so its last length is that of the first, turned over.
Needs numpy and opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from marble_threads import threads

plate = cv2.imread(sys.argv[1])
assert plate.shape[:2] == (1484, 2000), plate.shape
W, metre = 112, 264
heights = [.94, 1.85, 1, .85]
# Left and right edges of the face in the shade at two heights, then the rows of
# stone between the bronze bands.
posts = [
    ((564.5, 571.5), (607, 616), (692, 1438), [(695, 836), (849, 1140), (1152, 1299), (1310, 1412)]),
    ((402.5, 401.5), (430, 432), (870, 1350), [(878, 968), (977, 1164), (1173, 1266), (1275, 1348)]),
    ((819, 822.5), (846, 853), (850, 1360), [(857, 950), (959, 1154), (1163, 1261), None]),
]


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


calm = cv2.cvtColor(linear(cv2.fastNlMeansDenoisingColored(plate, None, 5, 30, 3, 21)), cv2.COLOR_BGR2GRAY)


def length(left, right, span, rows, h):
    at = lambda edge, y: edge[0] + (edge[1] - edge[0]) * (y - span[0]) / (span[1] - span[0])
    a, b = rows
    quad = np.float32([(at(left, a), a), (at(right, a), a), (at(right, b), b), (at(left, b), b)])
    M = cv2.getPerspectiveTransform(quad, np.float32([(0, 0), (W, 0), (W, h), (0, h)]))
    g = np.log(np.maximum(cv2.warpPerspective(calm, M, (W, h), flags=cv2.INTER_CUBIC), .01))
    # The light falls off evenly over a face; the clouds do not.
    y, x = np.mgrid[-1:1:h * 1j, -1:1:W * 1j]
    A = np.stack([np.ones(g.size), x.ravel(), y.ravel()], 1)
    g -= (A[:, 1:] @ np.linalg.lstsq(A, g.ravel(), rcond=None)[0][1:]).reshape(g.shape).astype('f4')
    return g - np.percentile(g, 88)


night = cv2.imread(sys.argv[2], 0).astype('f4')


def speckle(quad, h):
    """What is finer in the night print than A45489 can show."""
    M = cv2.getPerspectiveTransform(np.float32(quad) + np.float32([310, 220]), np.float32([(0, 0), (W, 0), (W, h), (0, h)]))
    p = np.log(np.maximum(cv2.warpPerspective(night, M, (W, h), flags=cv2.INTER_CUBIC), 8))
    p = np.clip(p - cv2.GaussianBlur(p, (0, 0), 4, borderType=cv2.BORDER_REFLECT), -.3, .2)
    # Bronze bands and the head are covered with stone from below, and the edges
    # of the face left plain.
    k = round(h * .035)
    fade = np.clip((1 - np.abs(np.linspace(-1, 1, 2 * k))) * 4, 0, 1)[:, None]
    for y in (k, round(h * 236 / 960), round(h * 712 / 960), h - k):
        way = -1 if y == h - k else 1
        p[y - k:y + k] = p[y - k:y + k] * (1 - fade) + p[y - k + way * 2 * k:y + k + way * 2 * k] * fade
    p[:k // 3] = p[-k // 3:] = 0
    x = np.arange(W)
    return p * np.clip((np.minimum(x, x[::-1]) - 3) / 6, 0, 1)


sheet = []
for left, right, span, rows in posts:
    column = []
    for r, metres in zip(rows, heights):
        h = round(metres * metre)
        column.append(length(left, right, span, r, h) if r else sheet[0][-h:][::-1, ::-1])
    sheet.append(np.concatenate(column))
# What a pale post reflects is that of the sunlit ones in A45488.
g = np.concatenate(sheet, 1)
H = len(g)
a = speckle([(393, 470), (497, 452), (536, 1950), (434, 1944)], H)
b = speckle([(498, 456), (597, 503), (634, 1938), (538, 1949)], H)
g = g + np.concatenate([a, b, a[::-1, ::-1]], 1) * .8
t = np.clip(np.exp(g * .9), .2, 1.12)[..., None]
shade = np.clip((t - .35) / .65, 0, 1)
stone = t * (np.float32([.755, .745, .735]) * (1 - shade) + np.float32([.69, .73, .755]) * shade)
rows = np.cumsum([0] + [round(q * metre) for q in heights])
stone = threads(stone, metre, [(c * W, c * W + W, a, b) for c in range(3) for a, b in zip(rows, rows[1:])], soft=1.0)
out = Path(__file__).resolve().parent.parent / 'public/paintings/gallery-posts.webp'
cv2.imwrite(str(out), (screen(stone) * 255 + .5).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 82])
print(stone.shape)
