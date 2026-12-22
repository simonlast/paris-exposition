"""Lift the two white reliefs beside the door of class 7 off three autochromes.

python tools/class_seven.py PLATES writes public/paintings/classe-7-left.webp and
classe-7-right.webp. PLATES holds the museum's scans: A47983 at 2000 x 1484 and
A47965S and A47966S at 960 x 712. The left panel comes from A47983, seen from
the side and close. The right one is square on in the other two, which were taken
moments apart, so they are laid over each other to calm the grain. Nothing is
drawn in. Needs numpy and opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

plates = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'public/paintings'
W, H = 480, 880
plaster = np.float32([.60, .565, .50])  # linear, a little under the wall, so that sun does not burn out the carving


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def load(name):
    a = cv2.imread(str(plates / (name + '.jpg')))
    assert a is not None, name
    return a


def lift(a, corners):
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def save(name, g, contrast):
    # The broad fall of light belongs to the plate, the shade of the cuts stays.
    broad = cv2.GaussianBlur(g, (0, 0), 110, borderType=cv2.BORDER_REFLECT)
    g = np.clip(g / broad, .15, 1.6) ** contrast
    g = g / np.percentile(g, 88)
    # Hollows are lit by warm stone about them.
    t = np.clip(g, 0, 1)[..., None]
    a = plaster * g[..., None] * np.concatenate([np.ones_like(t), .95 + .05 * t, .87 + .13 * t], 2)
    cv2.imwrite(str(out / (name + '.webp')), (screen(a) * 255 + .5).astype('u1')[..., ::-1],
                [cv2.IMWRITE_WEBP_QUALITY, 90])


side = cv2.fastNlMeansDenoisingColored(load('A47983'), None, 5, 24, 5, 15)
left = lift(side, [(88, 186), (309, 274), (322, 948), (98, 966)])
save('classe-7-left', linear(left).mean(2), 1.35)

one, two = load('A47965S'), load('A47966S')
gray = [cv2.cvtColor(p, cv2.COLOR_BGR2GRAY).astype('f4') / 255 for p in (one, two)]
warp = np.eye(3, dtype='f4')
_, warp = cv2.findTransformECC(gray[0], gray[1], warp, cv2.MOTION_HOMOGRAPHY,
                               (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7), None, 5)
again = cv2.warpPerspective(two, warp, (one.shape[1], one.shape[0]), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP)
both = ((one.astype('f4') + again.astype('f4')) / 2).clip(0, 255).astype('u1')
both = cv2.fastNlMeansDenoisingColored(both, None, 3, 20, 3, 11)
k = 960 / 2000
right = lift(both, [(x * k, y * k) for x, y in [(1257, 443), (1395, 446), (1395, 748), (1257, 750)]])
save('classe-7-right', linear(right).mean(2), 1.5)
