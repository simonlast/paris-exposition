"""Lift the two terracotta panels of the Dutch front off A46154 and A47175S.

python tools/dutch_reliefs.py PLATES writes public/paintings/pays-bas-west.webp
and pays-bas-east.webp. PLATES holds the museum's scans, A46154 at 1520 x 2048
and A47175S at 2000 x 1484. The carving is the photographed one, squared up from
its corners. Only the shelf's shadow, two spots in the emulsion and the grain are
taken out. The near jar hides part of the east panel in A47175S, so that part
comes from the slanting view in A46154. Needs numpy, pillow and opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

plates = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'public/paintings'
W, H = 464, 878
clay = np.float32([0.45, 0.33, 0.245])  # linear, between the sunlit clay of A46154 and the dark one of A45489


def linear(a):
    a = a.astype('f4') / 255
    return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype('f4')


def screen(a):
    a = np.clip(a, 0, 1)
    return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def load(name, strength):
    a = cv2.imread(str(plates / (name + '.jpg')))
    assert a is not None, name
    a = cv2.fastNlMeansDenoisingColored(a, None, strength, 24, 5, 15)
    return linear(a[..., ::-1])


def lift(a, corners):
    M = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def even(g, here=None, size=70):
    """Keep the carving and take out the broad light, reading only the panel."""
    here = np.ones_like(g) if here is None else here
    blur = lambda q: cv2.GaussianBlur(q, (0, 0), size, borderType=cv2.BORDER_REFLECT)
    broad = blur(g * here) / (blur(here) + 1e-4)
    return np.where(here > .5, g / broad, 1).astype('f4')


def mask(points, soft):
    m = np.zeros((H, W), 'f4')
    cv2.fillPoly(m, [np.int32(points)], 1)
    return cv2.GaussianBlur(m, (0, 0), soft)


def save(name, g, contrast):
    g = np.clip(g, .12, 1.7) ** contrast
    soft = cv2.GaussianBlur(g, (0, 0), 1.6)
    g = np.clip(g + .7 * (g - soft), .1, 1.6)
    # Hollows are redder than the lit faces, as in A46154.
    t = np.clip(g, 0, 1)[..., None]
    a = clay * g[..., None] * np.concatenate([np.ones_like(t), .84 + .16 * t, .72 + .28 * t], 2)
    cv2.imwrite(str(out / (name + '.webp')), (screen(a) * 255 + .5).astype('u1')[..., ::-1],
                [cv2.IMWRITE_WEBP_QUALITY, 92])


side, front = load('A46154', 6), load('A47175S', 7)

# West panel, from A46154 alone.
west = lift(side, [(281.6, 996), (471.2, 1052), (471.2, 1579), (284.8, 1582)])
g = west.mean(2)
green = west[..., 1] / (west[..., 0] + 1e-4)
spots = cv2.dilate((green > 1.12).astype('u1'), np.ones((9, 9), 'u1'))
g = cv2.inpaint((screen(g) * 255).astype('u1'), spots, 5, cv2.INPAINT_TELEA)
g = linear(g)
# The shelf shades the top of the panel. Its edge is found column by column.
lit, dark = np.median(g[100:170, 200:440]), np.median(g[20:46, 60:420])
low = cv2.GaussianBlur(g, (0, 0), 1.5)
edge = np.array([46 + np.argmax(low[46:95, x] > np.sqrt(lit * dark)) for x in range(W)], 'f4')
edge = cv2.medianBlur(edge[None], 5)[0]
under = np.clip((edge[None] + 1.5 - np.arange(H)[:, None]) / 3, 0, 1).astype('f4')
g = g * (1 + under * (lit / dark - 1))
g = even(g)
rim = (np.abs(np.arange(H)[:, None] - edge[None]) < 5).astype('u1')
rim[50:92, 84:120] = 1
g = cv2.inpaint((np.clip(g, 0, 2) * 127).astype('u1'), rim, 5, cv2.INPAINT_TELEA) / 127
# Hard sun leaves only the cuts of the carving. A47175S has the same panel in
# soft light, which models the backs, heads and arms, so the two are multiplied.
# The jar, its post and the fence hide the lower left there.
soft = lift(front, [(370, 878), (539.7, 877.2), (539.7, 1161.4), (370, 1162.2)]).mean(2)
free = np.ones((H, W), 'f4')
cv2.fillPoly(free, [np.int32([(-9, 285), (45, 290), (100, 350), (112, 500), (160, 580), (160, H), (-9, H)])], 0)
free[765:] = 0
free[:, :8] = free[:, -8:] = 0
free[:40] = 0
cv2.rectangle(free, (318, 690), (368, H), 0, -1)
body = cv2.GaussianBlur(even(soft, free, 60), (0, 0), 3)
near_edge = cv2.GaussianBlur(cv2.erode(free, np.ones((25, 25))), (0, 0), 10)
g = np.clip(g, .12, 1.7) ** .6 * np.clip(1 + 3 * (body - 1) * near_edge, .5, 1.5)
save('pays-bas-west', g.astype('f4'), 1)

# East panel. The slanting view is laid on the square one by four points of the
# carving: two forks of the branch, a shoulder and a hand.
square = [(1435.5, 869.5), (1604.3, 869.5), (1604.3, 1195.5), (1435.5, 1195.5)]
near = lambda x, y: ((x * 1.055 - 690) / 5 + 1410, y * 1.055 / 5 + 860)
far = lambda x, y: ((x * 1.055 - 1740) / 4 + 1100, y * 1.055 / 4 + 1230)
M = cv2.getPerspectiveTransform(
    np.float32([far(1800, 200), far(1890, 440), far(1800, 826), far(1703, 433)]),
    np.float32([near(1205, 210), near(1440, 385), near(1100, 858), near(870, 470)]))
S = cv2.getPerspectiveTransform(np.float32(square), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
slant = cv2.warpPerspective(side, S @ M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
flat = lambda x, y: tuple(cv2.perspectiveTransform(np.float32([[near(x, y)]]), S)[0, 0])
clear = [flat(*p) for p in [(700, 70), (1465, 70), (1465, 355), (1350, 410), (1250, 515), (1245, 1105),
                            (965, 1105), (960, 985), (890, 985), (885, 1105), (700, 1105)]]
# In the slanting view the shelf's shadow and the borders are left out.
ends = cv2.perspectiveTransform(np.float32([[far(*p) for p in [(1706, 135), (1905, 200), (1905, 1320), (1706, 1320)]]]), S @ M)[0]
a = even(lift(front, square).mean(2), (mask(clear, .1) > .5).astype('f4'))
b = even(slant.mean(2), (mask(ends, .1) > .5).astype('f4'))
inner = cv2.erode((mask(clear, .1) > .5).astype('f4'), np.ones((25, 25)), borderValue=1)
inner[:36] = 0
seen = cv2.GaussianBlur(inner, (0, 0), 6)
spot = np.zeros((H, W), 'u1')
cv2.circle(spot, (357, 191), 12, 1, -1)
a = cv2.inpaint((np.clip(a, 0, 2) * 127).astype('u1'), spot, 5, cv2.INPAINT_TELEA) / 127
# The square view is flat and hazy, so its contrast is matched to the other.
a = 1 + (a - 1) * 1.9
save('pays-bas-east', np.clip(a * seen + b * (1 - seen), .2, 1.7) ** .8, 1.15)
