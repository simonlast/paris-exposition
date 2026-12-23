"""Give the two slabs beside the door of class 7 their depth.

python tools/class_seven_relief.py WORK [left] [right], from the museum's scans.
  left    A47983, which sees it from the side and close. tools/sculpture/relief.py comes first:
          relief.py A47983.jpg WORK/left.npz --quad 88,186,309,274,322,948,98,966 --size 720,1296
            --metres 1.5 --light=-0.5,0.6 --broad .3
          Its normals carry every fold and joint.
  right   A47965S and A47966S, square on in full sun and taken moments apart. Laid over each other and
          squared up they are WORK/right-flat.png (`both`). Their folds and gaps are cut as they show.
A fitted relief cannot see how far a figure stands off the lattice behind it. The shadows on the plates do,
up to 10 cm wide. So each body is outlined here, lowest first, and rounded towards its middle; the plate's
own fine forms lie on top. Outlines are in cells of the working grid, 2.08 mm each. Heights are in millimetres.
Writes <name>-deep.npz for tools/sculpture/panel.py (--faces 40000 --far 3000 --map 2048 --depth 0.8 --back 0.005) and
<name>-tone.png.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

work = Path(sys.argv[1])
pad = 120
# height, how far in from its edge a form is rounded, outline
LEFT = [
    # pillar, support under the thigh, mound
    (
        42,
        14,
        [(272, 262), (300, 288), (350, 335), (360, 350), (357, 840), (292, 840), (278, 690), (276, 500), (272, 420), (266, 330)],
    ),
    (40, 14, [(262, 1075), (315, 1040), (348, 1080), (352, 1230), (270, 1230)]),
    (42, 22, [(148, 1268), (158, 1215), (270, 1190), (400, 1198), (500, 1222), (540, 1262), (522, 1276)]),
    # standing woman: body, thigh, hair, head, raised arm, breast, the arm behind her hair
    (
        72,
        60,
        [
            (480, 420),
            (560, 436),
            (650, 446),
            (692, 490),
            (686, 560),
            (666, 600),
            (656, 625),
            (668, 660),
            (673, 760),
            (668, 860),
            (656, 930),
            (666, 980),
            (683, 1030),
            (686, 1110),
            (678, 1190),
            (704, 1256),
            (630, 1256),
            (604, 1150),
            (588, 1000),
            (570, 965),
            (540, 935),
            (505, 880),
            (480, 820),
            (456, 760),
            (457, 700),
            (470, 650),
            (506, 600),
            (518, 560),
            (524, 520),
            (500, 505),
        ],
    ),
    (88, 36, [(592, 780), (604, 735), (640, 700), (671, 680), (674, 860), (656, 930), (630, 915), (600, 850)]),
    (70, 22, [(362, 418), (398, 396), (430, 393), (430, 500), (402, 492), (360, 462)]),
    (84, 16, [(505, 284), (470, 325), (448, 400), (443, 500), (428, 566), (456, 566), (470, 480), (480, 330)]),
    (
        90,
        50,
        [
            (474, 402),
            (471, 350),
            (490, 304),
            (520, 284),
            (556, 300),
            (586, 345),
            (593, 390),
            (590, 442),
            (560, 440),
            (530, 416),
            (500, 416),
        ],
    ),
    (
        86,
        28,
        [
            (446, 285),
            (450, 244),
            (490, 239),
            (535, 240),
            (580, 250),
            (630, 280),
            (650, 310),
            (680, 370),
            (708, 430),
            (709, 458),
            (690, 482),
            (650, 456),
            (645, 420),
            (590, 340),
            (545, 275),
            (500, 280),
        ],
    ),
    (94, 34, [(458, 470), (470, 445), (500, 440), (526, 450), (528, 480), (512, 504), (484, 512), (462, 500)]),
    # seated woman: head, torso, raised arm, fruit, arm at rest, legs
    (84, 45, [(-40, 262), (30, 246), (80, 246), (118, 275), (150, 335), (110, 366), (40, 372), (-40, 370)]),
    (
        86,
        70,
        [
            (-60, 366),
            (60, 364),
            (130, 348),
            (180, 330),
            (232, 352),
            (222, 378),
            (165, 400),
            (168, 480),
            (165, 532),
            (140, 562),
            (130, 622),
            (146, 690),
            (120, 760),
            (-60, 900),
        ],
    ),
    (
        92,
        24,
        [(146, 346), (212, 278), (248, 246), (300, 234), (336, 254), (330, 270), (276, 281), (258, 302), (226, 352), (178, 378)],
    ),
    (66, 20, [(132, 602), (142, 552), (180, 512), (214, 520), (236, 552), (232, 585), (186, 602), (150, 606)]),
    (78, 40, [(182, 612), (196, 580), (240, 584), (274, 604), (278, 660), (246, 694), (210, 676), (186, 650)]),
    (
        98,
        34,
        [
            (20, 760),
            (70, 712),
            (146, 690),
            (240, 745),
            (290, 800),
            (360, 835),
            (430, 865),
            (500, 920),
            (560, 978),
            (596, 986),
            (590, 1002),
            (556, 1012),
            (510, 985),
            (478, 942),
            (455, 906),
            (350, 896),
            (290, 876),
            (240, 840),
            (200, 815),
            (190, 835),
            (205, 860),
            (100, 910),
            (-60, 930),
            (-60, 780),
        ],
    ),
    (
        112,
        46,
        [
            (-60, 900),
            (100, 886),
            (170, 960),
            (260, 926),
            (350, 914),
            (410, 924),
            (440, 962),
            (500, 1010),
            (560, 1080),
            (610, 1140),
            (660, 1190),
            (730, 1245),
            (730, 1262),
            (648, 1246),
            (600, 1212),
            (572, 1200),
            (555, 1150),
            (510, 1105),
            (430, 1080),
            (355, 1020),
            (315, 1045),
            (250, 1080),
            (180, 1090),
            (130, 1156),
            (90, 1142),
            (50, 1060),
            (-60, 1000),
        ],
    ),
    # stone the group rests on
    (104, 8, [(-60, 1146), (136, 1158), (152, 1400), (-60, 1400)]),
    (104, 8, [(-60, 1268), (800, 1268), (800, 1400), (-60, 1400)]),
]
RIGHT = [
    # The one in the middle, in a long pleated dress. Both arms go up into the leaves: the plate shows no
    # edge between them and her, only the line inside her right arm.
    (
        62,
        70,
        [
            (236, 335),
            (240, 236),
            (232, 130),
            (250, 40),
            (390, 40),
            (440, 190),
            (482, 246),
            (504, 300),
            (490, 390),
            (492, 500),
            (530, 640),
            (548, 705),
            (518, 722),
            (512, 762),
            (526, 830),
            (500, 892),
            (560, 930),
            (420, 1060),
            (380, 1230),
            (180, 1230),
            (205, 960),
            (222, 900),
            (222, 600),
            (214, 540),
            (198, 425),
            (240, 392),
        ],
    ),
    # the one at the left: forearm, body, leg
    (80, 24, [(-60, 240), (52, 240), (56, 285), (88, 304), (52, 380), (26, 462), (0, 510), (-60, 560)]),
    (
        90,
        60,
        [
            (-60, 640),
            (0, 580),
            (58, 500),
            (92, 440),
            (128, 330),
            (124, 250),
            (154, 262),
            (154, 330),
            (158, 385),
            (186, 410),
            (182, 480),
            (148, 562),
            (182, 600),
            (182, 905),
            (216, 958),
            (238, 1060),
            (260, 1190),
            (180, 1160),
            (96, 1106),
            (40, 1104),
            (-60, 1150),
        ],
    ),
    (
        102,
        34,
        [
            (-60, 1006),
            (66, 1052),
            (168, 1084),
            (250, 1112),
            (330, 1160),
            (352, 1222),
            (300, 1214),
            (236, 1200),
            (170, 1158),
            (96, 1106),
            (44, 1104),
            (-60, 1160),
        ],
    ),
    # the one at the right: raised arm, body and the leg she stretches across
    (
        88,
        22,
        [(596, 236), (640, 230), (664, 196), (704, 196), (700, 232), (676, 270), (668, 350), (650, 346), (652, 320), (634, 270)],
    ),
    (
        92,
        64,
        [
            (524, 296),
            (566, 268),
            (600, 326),
            (640, 350),
            (668, 345),
            (668, 478),
            (700, 508),
            (708, 620),
            (722, 700),
            (722, 830),
            (704, 1000),
            (690, 1050),
            (716, 1130),
            (640, 1108),
            (590, 1010),
            (540, 905),
            (570, 862),
            (592, 790),
            (580, 742),
            (566, 716),
            (600, 682),
            (650, 658),
            (592, 570),
            (552, 490),
            (532, 420),
        ],
    ),
    (
        108,
        60,
        [
            (660, 760),
            (716, 860),
            (700, 1000),
            (690, 1060),
            (640, 1108),
            (580, 1128),
            (500, 1186),
            (430, 1216),
            (376, 1214),
            (348, 1184),
            (346, 1112),
            (400, 1034),
            (470, 952),
            (532, 912),
            (590, 830),
        ],
    ),
    # stone the group rests on
    (104, 8, [(-60, 1226), (800, 1226), (800, 1400), (-60, 1400)]),
]
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def smooth(p):
    P, line = np.float32(p), []
    for i in range(len(P)):
        a, b, d, e = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]
        for t in np.linspace(0, 1, 6, endpoint=False):
            line.append(0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t**3))
    return np.int32(np.float32(line) * 8)


def both(first, second):
    """A47965S (960 wide) laid over A47966S (2000 wide), averaged and squared up."""
    a, b = cv2.resize(cv2.imread(first), (2000, 1484), interpolation=cv2.INTER_CUBIC), cv2.imread(second)
    x, X, y, Y = 1180, 1480, 380, 820
    part = lambda p: blur(cv2.cvtColor(p.astype('f4'), cv2.COLOR_BGR2GRAY), 3)[y:Y, x:X] / 255
    way = np.eye(2, 3, dtype='f4')
    _, way = cv2.findTransformECC(part(b), part(a), way, cv2.MOTION_AFFINE, (3, 300, 1e-7), None, 5)
    T = np.float64([[1, 0, x], [0, 1, y], [0, 0, 1]])
    way = T @ np.vstack([way, [0, 0, 1]]) @ np.linalg.inv(T)
    a = cv2.warpPerspective(a, way, (2000, 1484), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    m = (b * 0.6 + a * 0.4).clip(0, 255).astype('u1')
    quad, W, H = np.float32([(1257, 449), (1395, 452), (1395, 752), (1257, 754)]), 720, 1272
    M = cv2.getPerspectiveTransform(quad, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    m = cv2.warpPerspective(m, M, (W, H), flags=cv2.INTER_CUBIC)
    cv2.imwrite(str(work / 'right-flat.png'), cv2.fastNlMeansDenoisingColored(m, None, 7, 25, 7, 25))


def carve(name, forms, edge, arms=None):
    grey = cv2.imread(str(work / f'{name}-flat.png'), 0).astype('f4')
    H, W = grey.shape
    # The hood's shadow line over the slab is not carving.
    grey[:46] = grey[46:92][::-1] if name == 'right' else grey[:46]
    even = grey / blur(grey, 60)
    z = np.zeros((H + 2 * pad, W + 2 * pad), 'f4')
    # The lattice: the dark squares are its openings.
    z[pad:-pad, pad:-pad] = -22 * np.clip((0.985 - blur(grey, 1.2) / blur(grey, 11)) / 0.06, 0, 1)
    # Broad bodies seen square on have no fitted relief to turn them, so their own rounding is stronger.
    round_off, wide = (0.5, 1) if name == 'left' else (0.66, 1.7)
    for height, soft, p in forms:
        m = np.zeros(z.shape, 'u1')
        cv2.fillPoly(m, [smooth(np.float32(p) + pad)], 1, shift=3)
        r = np.clip(cv2.distanceTransform(m, cv2.DIST_L2, 5) / (soft * wide), 0, 1)
        r = blur(np.sqrt(1 - (1 - r) ** 2), 2)
        z = np.where(m > 0, np.maximum(z, height * (1 - round_off + round_off * r)), z)
    z = z[pad:-pad, pad:-pad]
    # The leaves over them are flat chips at a few levels: bright faces stand up, the rest is their shade.
    leaves = np.zeros((H, W), 'f4')
    cv2.fillPoly(leaves, [np.int32(edge)], 1)
    # Where arms go up into them the two meet without an edge.
    over = np.ones((H, W), 'f4')
    if arms:
        cv2.fillPoly(over, [np.int32(arms)], 0)
        over = blur(over, 28)
    leaves = blur(leaves, 1) * np.where(z < 30, 1, over)
    chips = np.clip((blur(even, 1.2) - 0.9) / 0.1, 0, 1)
    if name == 'left':
        np.save(work / 'chips.npy', chips[:224])
    else:
        # In full sun only the deepest gaps show. The chips between them continue those of the left slab,
        # turned over, which is inferred.
        same = np.load(work / 'chips.npy')[:, ::-1]
        row = np.abs((np.arange(H) + 224) % 448 - 224).clip(0, 223)
        chips = np.minimum(chips * 0.35 + 0.65, same[row])
    # A chisel leaves each chip bevelled towards its gaps, never square.
    inside = cv2.distanceTransform((chips > 0.5).astype('u1'), cv2.DIST_L2, 5)
    bevel = blur(1 - (1 - np.clip(inside / 13, 0, 1)) ** 2, 1.5)
    z = z * (1 - leaves) + leaves * (32 + 22 * blur(chips, 1.5) + 28 * bevel)
    fine = np.zeros((H, W, 2), 'f4')
    if (work / f'{name}.npz').exists():
        d = np.load(work / f'{name}.npz')
        z = blur(z, 1.3) + 2.4 * 1000 * (d['h'] - blur(d['h'], 30))
        lean = d['n'][..., :2] / np.maximum(d['n'][..., 2:], 0.3)
        fine = 1.8 * (lean - blur(lean, 40))
    else:
        # Every dark line on the sunlit plate is a cut, the deeper the darker.
        # The pleats run nearly upright, so they are evened out along their length: the grain of the plate is
        # not the chisel's.
        cut = np.clip((0.985 - blur(grey, 2) / blur(grey, 24)) / 0.16, 0, 1)
        long = cv2.GaussianBlur(cut, (0, 0), sigmaX=1.2, sigmaY=11)
        pleats = np.zeros((H, W), 'f4')
        pleats[400:1000, 215:450] = 1
        pleats = blur(pleats, 14)
        z = blur(z - 34 * (cut * (1 - pleats) + np.clip(long * 1.2, 0, 1) * pleats) * (z > 40), 2.2)
    # The slab ends within the figures. Its corners are worn round, not sawn.
    x = np.minimum(np.arange(W), np.arange(W)[::-1])
    worn = 1 - (1 - np.clip(x / 16, 0, 1)) ** 2
    z = np.where(z > 0, z * (0.6 + 0.4 * worn), z).astype('f4')
    gy, gx = np.gradient(z / 1000, 1.5 / W)
    n = np.dstack([np.dstack([-gx, gy]) + fine, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    # The sawn sides of the slab take the colour and facing of its last cells: keep those plain.
    n[:, :3], n[:, -3:], n[:3], n[-3:] = (0, 0, 1), (0, 0, 1), (0, 0, 1), (0, 0, 1)
    # The opening is 1.5 by 2.65 m.
    fit = lambda a: cv2.resize(a.astype('f4'), (1440, 2544), interpolation=cv2.INTER_CUBIC)
    np.savez(work / f'{name}-deep.npz', h=fit(z / 1000), n=fit(n), metres=1.5)
    # Light and shade now come from the shape. The plate's own shade stays at part strength, for what the
    # shape does not hold: the features of a face, a breast, the space between arm and body.
    tone = np.clip(even, 0.4, 1.06) ** 0.8 * np.clip((blur(grey, 0.7) + 20) / (blur(grey, 6) + 20), 0.8, 1.05)
    # The wide shadows come from the shape now, so the plate's stay at half strength. What is finer than a
    # hand, such as hair, eyes and folds, stays whole: the shape holds it least.
    small = np.clip(blur(grey, 0.6) / blur(grey, 9), 0.7, 1.08)
    tone = (0.5 + 0.5 * tone) * (small ** (1.6 if name == 'left' else 0.6)) * 0.95
    tone[:, :4], tone[:, -4:], tone[:4], tone[-4:] = 0.93, 0.93, 0.93, 0.93
    cv2.imwrite(str(work / f'{name}-tone.png'), np.clip(tone * 204, 0, 255).astype('u1'))
    lit = np.clip(n @ np.float32([0.5, 0.5, 0.7]), 0, 1) * 220 * tone
    cv2.imwrite(str(work / f'{name}-deep.png'), np.hstack([grey, lit, np.clip(z * 2, 0, 255)]).astype('u1'))


def lift(path):
    """The baked shade of a deep cut is nearly black, and the plates show it grey."""
    s = cv2.imread(path).astype('f4') / 255
    cv2.imwrite(path, np.round((0.55 + 0.45 * s) * 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 84])


if __name__ == '__main__':
    if 'lift' in sys.argv:  # after panel.py, once: WORK lift <name>-shade.webp ...
        for path in sys.argv[3:]:
            lift(path)
        sys.exit()
    if 'left' in sys.argv:
        edge = [
            (-20, -20),
            (740, -20),
            (740, 205),
            (690, 225),
            (655, 258),
            (630, 282),
            (596, 262),
            (580, 238),
            (520, 226),
            (440, 222),
        ]
        edge += [(400, 236), (350, 232), (300, 224), (250, 240), (215, 262), (190, 236), (130, 212), (60, 232), (-20, 240)]
        carve('left', LEFT, edge)
    if 'right' in sys.argv:
        edge = [(-20, -20), (720, -20), (702, 190), (600, 250), (520, 300), (470, 300), (232, 300), (210, 260), (150, 250)]
        arms = [(235, 95), (400, 95), (520, 420), (210, 420)]
        carve('right', RIGHT, edge + [(60, 262), (-20, 262)], arms)
