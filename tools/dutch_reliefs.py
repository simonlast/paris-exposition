"""Carve the two terracotta panels of the Dutch front from A46154 and A47175S.

python tools/dutch_reliefs.py PLATES OUT writes OUT/west.npz and OUT/east.npz, then for each
python tools/sculpture/panel.py OUT/west.npz public/sculpture/dutch-west --faces 60000 \\
  --far 5000 --map 1536 --whole --fine --ground 0.7 --back 0.004

PLATES holds the museum's scans, A46154 at 1520 x 2048 and A47175S at 2000 x 1484.
The panels are squared up from their corners. The shelf's shadow, two spots in the
emulsion, a wire that hung down the west panel and the grain are taken out. The near jar
hides part of the east panel in A47175S, so that part comes from the slanting view in
A46154. What neither plate shows, such as the far right of the east panel, stays plain.

The depth is solved, not drawn: a face that turns to the light is pale and one that turns
away is dark, so the tone gives the slope along the light, and the whole panel is
fitted to those slopes at once. Lit again from the same side, it gives the plate back.
Outlines traced by hand alone looked like cut-out biscuits, and the
slopes alone like creased leather, so soft traced bodies carry the slopes.
Needs numpy, pillow and opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent / 'sculpture'))
from slope import settle, slopes  # noqa: E402

plates = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(exist_ok=True)
W, H = 464, 878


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


# The plates show every edge that lies across the light, but hardly the ones along it, and not
# which side of an edge is the body. These are the bodies, traced over the flattened plates, each
# with the height of its broad mass in mm. Their edges are left soft: the plate's own do the rest.
bodies = {
    'west': [
        (9, [(84, 420), (150, 372), (250, 356), (318, 380), (334, 450), (344, 520), (366, 610), (376, 690), (396, 770), (392, 826),
             (330, 846), (200, 846), (84, 842), (80, 700), (80, 540)]),  # skirt
        (17, [(238, 312), (268, 296), (298, 304), (320, 340), (334, 392), (340, 430), (322, 452), (292, 440), (262, 396), (240, 350)]),
        (22, [(18, 344), (50, 306), (92, 280), (136, 266), (186, 270), (232, 292), (254, 322), (246, 346), (206, 344), (164, 360),
              (118, 366), (76, 350), (44, 341)]),  # back and shoulder, under a short cape
        (19, [(22, 352), (62, 350), (98, 366), (110, 392), (119, 428), (116, 452), (128, 478), (150, 508), (118, 494), (70, 440), (36, 396)]),
        (20, [(12, 372), (24, 372), (52, 410), (92, 456), (128, 490), (152, 510), (128, 517), (92, 512), (60, 498), (40, 456), (22, 414)]),
        (12, [(150, 214), (206, 222), (236, 256), (232, 292), (192, 296), (156, 270), (128, 250)]),  # neck
        (26, [(206, 200), (240, 200), (268, 206), (286, 224), (290, 246), (298, 262), (288, 270), (286, 282), (272, 291), (246, 285),
              (222, 288), (204, 272), (198, 240)]),  # face
        (35, [(106, 216), (120, 192), (146, 172), (182, 164), (214, 172), (238, 190), (246, 204), (222, 214), (212, 236), (200, 246),
              (176, 228), (146, 230), (122, 246)]),  # hair
        (36, [(318, 446), (322, 414), (340, 384), (362, 362), (388, 352), (416, 354), (440, 360), (430, 372), (398, 382), (372, 402),
              (348, 428), (328, 454)]),  # forearm and hand
        (12, [(350, 256), (376, 256), (402, 274), (412, 304), (396, 306), (372, 292), (356, 276)]),
        (16, [(400, 326), (414, 306), (440, 296), (474, 296), (474, 322), (456, 328), (430, 338), (406, 341)]),
        (11, [(92, 116), (112, 84), (140, 60), (160, 57), (156, 82), (146, 92), (124, 101), (104, 118)]),
        (16, [(-9, 98), (30, 95), (66, 98), (92, 106), (112, 124), (124, 150), (112, 152), (90, 142), (68, 149), (30, 148), (20, 130), (-9, 121)]),
        (10, [(-9, 168), (22, 172), (52, 196), (66, 232), (52, 246), (36, 258), (10, 222), (-9, 206)]),
        (20, [(112, 766), (140, 756), (166, 768), (206, 771), (246, 776), (226, 786), (198, 792), (180, 806), (164, 808), (146, 790)]),
        (26, [(172, 798), (200, 786), (232, 784), (256, 794), (286, 796), (311, 797), (300, 806), (276, 806), (254, 812), (238, 823),
              (214, 818), (194, 808)]),
        (13, [(100, 818), (118, 804), (136, 816), (148, 842), (166, 874), (140, 890), (116, 890), (104, 852)]),
    ],
    'east': [
        (14, [(150, 560), (196, 545), (250, 528), (300, 536), (356, 520), (420, 508), (420, 640), (346, 650), (290, 655), (252, 640),
              (222, 612), (180, 606)]),
        (9, [(50, 244), (92, 212), (132, 222), (150, 262), (186, 380), (200, 470), (206, 600), (196, 720), (160, 768), (70, 768),
             (64, 600), (62, 480), (56, 360)]),
        (22, [(54, 246), (96, 243), (130, 260), (146, 296), (162, 336), (206, 366), (222, 392), (212, 412), (192, 440), (186, 468),
              (160, 444), (112, 396), (78, 350), (60, 300)]),  # sleeve
        (20, [(186, 440), (206, 414), (238, 404), (246, 412), (222, 430), (212, 444), (246, 460), (242, 468), (204, 462), (188, 470)]),
        (16, [(72, 196), (110, 180), (156, 184), (156, 206), (146, 222), (126, 236), (92, 238)]),  # face and neck
        (26, [(70, 162), (92, 150), (130, 146), (164, 160), (172, 176), (150, 180), (112, 184), (90, 200), (76, 186)]),  # scarf
        (15, [(262, 226), (264, 198), (286, 184), (314, 186), (334, 206), (334, 240), (318, 262), (298, 271), (276, 258)]),
        (12, [(168, 720), (190, 700), (240, 700), (290, 716), (312, 740), (290, 752), (246, 764), (206, 760), (172, 768)]),
        (15, [(-9, 496), (30, 496), (66, 502), (78, 510), (66, 518), (40, 519), (-9, 516)]),
    ],
}


def masses(name):
    h = np.zeros((H, W), 'f4')
    for tall, points in bodies[name]:
        m = np.zeros((H, W), 'u1')
        cv2.fillPoly(m, [np.int32(points)], 1)
        m = cv2.GaussianBlur(m.astype('f4'), (0, 0), 5) > .5
        d = cv2.distanceTransform(np.uint8(m), cv2.DIST_L2, 5)
        # Round across, and steepest at the rim.
        rise = np.sqrt(1 - (1 - np.clip(d / max(min(d.max(), 34), 1), 0, 1)) ** 2)
        part = tall * (.12 + .88 * rise) * m
        if tall < 10:
            # A robe that hardly swells. Its traced rim is no edge of the carving.
            part = cv2.GaussianBlur(part, (0, 0), 20)
        h = np.maximum(h, part)
    return cv2.GaussianBlur(h, (0, 0), 3)


def save(name, g, deep, top, right, fade, fine):
    """deep: mm of height for each pixel of slope. fine: the smallest step that is kept, in
    pixels. The panel ends level at its frame."""
    h = cv2.bilateralFilter(slopes(cv2.GaussianBlur(g.astype('f4'), (0, 0), 1)), -1, fine, 2.2)
    h = settle(h * deep, 28, 18) + masses(name)
    y, x = np.mgrid[:H, :W]
    f = np.minimum(np.minimum(x / 14, (right - x) / fade), np.minimum((y - top) / 34, (H - 1 - y) / 14))
    f = np.clip(f, 0, 1)
    f = f * f * (3 - 2 * f)
    # The solve rounds every edge. The plate's own thin darks are the cuts: they go in again, a few
    # mm deep, and a part of their shade is kept, because the cuts are finer than the mesh.
    g = cv2.GaussianBlur(np.clip(g, .1, 1.3).astype('f4'), (0, 0), .8)
    dark = np.clip((cv2.GaussianBlur(np.maximum(g, .8), (0, 0), 30) - g - .15) / .4, 0, 1) * f
    big = lambda q: cv2.resize(np.float32(q), (W * 2, H * 2), interpolation=cv2.INTER_CUBIC)
    h = big(h * f - 6 * dark)
    print(name, np.percentile(h, [0, 5, 50, 95, 100]).round(1))
    np.savez_compressed(out / (name + '.npz'), h=h / 1000, metres=1.74, tone=.98 - .36 * .6 * np.clip(big(dark), 0, 1))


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
wire = np.zeros((H, W), 'u1')
cv2.polylines(wire, [np.int32([(236, 0), (234, 40), (236, 90), (245, 125), (264, 158), (268, 190), (272, 216)])], False, 1, 16)
wire[:62] = 1
g = cv2.inpaint((np.clip(g, 0, 2) * 127).astype('u1'), wire, 6, cv2.INPAINT_TELEA) / 127
save('west', g, 7, 62, W - 1, 14, .35)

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
clear = [flat(*p) for p in [(700, 70), (1465, 70), (1465, 355), (1378, 448), (1268, 532), (1245, 1105),
                            (965, 1105), (960, 985), (890, 985), (885, 1105), (700, 1105)]]
# In the slanting view the shelf's shadow and the borders are left out.
ends = cv2.perspectiveTransform(np.float32([[far(*p) for p in [(1706, 135), (1905, 200), (1905, 1320), (1706, 1320)]]]), S @ M)[0]
a = even(lift(front, square).mean(2), (mask(clear, .1) > .5).astype('f4'))
b = even(slant.mean(2), (mask(ends, .1) > .5).astype('f4'))
inner = cv2.erode((mask(clear, .1) > .5).astype('f4'), np.ones((13, 13)), borderValue=1)
inner[:36] = 0
seen = cv2.GaussianBlur(inner, (0, 0), 6)
# The right-hand head runs up to the edge of what the square view shows. The slanting one bends it.
seen = np.maximum(seen, mask([(236, 176), (326, 176), (326, 250), (304, 274), (262, 278), (236, 250)], 3))
spot = np.zeros((H, W), 'u1')
cv2.circle(spot, (357, 191), 12, 1, -1)
a = cv2.inpaint((np.clip(a, 0, 2) * 127).astype('u1'), spot, 5, cv2.INPAINT_TELEA) / 127
# The square view is flat and hazy, so its contrast is matched to the other.
a = 1 + (a - 1) * 1.9
g = np.clip(a * seen + b * (1 - seen), .2, 1.7) ** .92
g[:48], g[:, 392:] = 1, 1
save('east', g, 16, 46, 391, 40, .2)
