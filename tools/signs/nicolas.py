"""The banner of the wine merchant Nicolas on the fence of the rue Fabert (A48046S).

A winter notice covers the upper half of the banner. The lower half of DEPUIS NICOLAS shows below
it, and the same words stand whole on the bottle posters beside it, which give the upper half.
Strokes are read off two enlarged crops of the plate and drawn at the banner's own proportions.

    python3 tools/signs/nicolas.py public/paintings/affiche-bouteilles.webp
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

W, H, K = 1440, 664, 3
image = Image.new("L", (W * K, H * K), 0)


def script(points):
    return [((0.154 + x * 4.42e-4) * W * K, (0.813 + (y - 1215) / 1782) * H * K) for x, y in points]


def name(points):
    return [(((x - 45) / 1815 * 0.963 + 0.009) * W * K, (0.52 + (y - 285) / 1485) * H * K) for x, y in points]


def curve(points, steps=14):
    p = [points[0], *points, points[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(steps):
            t = i / steps
            yield tuple(
                b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
                for k in (0, 1)
            )
    yield points[-1]


def brush(draw, points, thin, thick):
    """A round brush, a little broader on its way down."""
    line = list(curve(points))
    for (x, y), (u, v) in zip(line, line[1:]):
        n = max(1, int(np.hypot(u - x, v - y) / 3))
        down = max(0.0, (v - y) / (np.hypot(u - x, v - y) + 1e-6))
        r = (thin + (thick - thin) * down) * K / 2
        for i in range(n + 1):
            a, b = x + (u - x) * i / n, y + (v - y) * i / n
            draw.ellipse([a - r, b - r, a + r, b + r], fill=255)


FINES = [
    [(135, 1035), (230, 1000), (300, 930), (325, 850), (290, 815), (245, 870), (205, 980), (165, 1100), (140, 1220),
     (120, 1340), (130, 1440), (165, 1462), (200, 1400), (210, 1280), (205, 1180), (250, 1140), (310, 1055), (285, 1160),
     (302, 1208), (340, 1175), (385, 1060), (365, 1195)],
    [(368, 1130), (410, 1052), (442, 1065), (436, 1130), (430, 1190), (455, 1214), (510, 1170), (572, 1125), (590, 1072),
     (562, 1048), (530, 1085), (522, 1165), (550, 1214), (600, 1185), (675, 1068), (702, 1130), (700, 1192), (670, 1222), (635, 1198)],
    [(850, 1035), (905, 1035), (985, 978), (1030, 890), (1008, 830), (975, 842), (945, 920), (915, 1030), (886, 1130),
     (886, 1208), (912, 1230), (940, 1180), (946, 1108), (925, 1068), (960, 1112), (1010, 1095)],
    [(1040, 1072), (1010, 1105), (1006, 1188), (1030, 1222), (1060, 1180), (1066, 1105), (1040, 1072), (1075, 1105), (1112, 1078),
     (1106, 1178), (1132, 1216), (1170, 1178), (1196, 1078), (1190, 1190), (1216, 1216), (1270, 1130), (1326, 950), (1302, 1180),
     (1326, 1218), (1362, 1170), (1408, 1118), (1416, 1080), (1394, 1066), (1366, 1120), (1370, 1200), (1400, 1222), (1440, 1178),
     (1478, 1078), (1464, 1190), (1488, 1220), (1524, 1184), (1572, 1070), (1604, 950), (1590, 1060), (1572, 1190)],
    [(1590, 965), (1625, 896), (1665, 880), (1702, 930), (1694, 1000), (1656, 1035), (1636, 1120), (1626, 1200), (1650, 1224),
     (1694, 1176), (1738, 1120), (1746, 1082), (1720, 1070), (1696, 1120), (1700, 1205), (1730, 1236), (1775, 1190), (1812, 1080),
     (1838, 1140), (1834, 1212), (1808, 1240), (1780, 1216)],
    [(1268, 1068), (1346, 1058)],
    [(1500, 984), (1502, 988)],
]
DEPUIS = [
    [(118, -120), (104, 0), (106, 150), (134, 248), (176, 262), (214, 205), (236, 80), (214, -60), (165, -140), (112, -122), (86, -165)],
    [(262, 165), (328, 112), (350, 62), (324, 32), (286, 72), (264, 160), (284, 248), (322, 274), (366, 205), (386, 40), (388, 220), (388, 400)],
    [(388, 80), (414, 34), (436, 72), (426, 150), (392, 172)],
    [(456, 56), (450, 190), (476, 262), (518, 228), (546, 70), (540, 215), (560, 262), (596, 80), (590, 215), (612, 262),
     (652, 84), (668, 180), (650, 262), (620, 246)],
    [(603, -10), (605, -4)],
]
TOP, FOOT = -235, 285


def capitals(draw):
    def fill(*points):
        draw.polygon(name(points), fill=255)

    def serif(x, left, right, y, up):
        fill((x + left, y), (x + right, y), (x + right, y + up * 14), (x + right * 0.5, y + up * 34), (x + left * 0.5, y + up * 34), (x + left, y + up * 14))

    def stem(x, half):
        fill((x - half, TOP), (x + half, TOP), (x + half, FOOT), (x - half, FOOT))

    def ring(x0, x1, y0, y1, side, level, first=0, last=360):
        a = np.radians(np.linspace(first, last, 90))
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        out = [(cx + rx * np.cos(t), cy + ry * np.sin(t)) for t in a]
        fill(*out, *[(cx + (rx - side) * np.cos(t), cy + (ry - level) * np.sin(t)) for t in a[::-1]])

    # N, its left stem broad here, as its foot shows.
    stem(735, 20), serif(735, -52, 38, FOOT, -1)
    fill((690, TOP), (752, TOP), (893, FOOT), (842, FOOT))
    stem(886, 7), serif(886, -30, 16, TOP, 1)
    stem(950, 21), serif(950, -38, 42, FOOT, -1), serif(950, -34, 40, TOP, 1)
    ring(1032, 1176, TOP - 6, FOOT + 8, 38, 26, 48, 312)
    fill((1134, -205), (1168, -236), (1168, -90), (1158, -90))
    ring(1190, 1342, TOP - 6, FOOT + 8, 40, 26)
    stem(1408, 21), serif(1408, -40, 40, TOP, 1), serif(1408, -40, 30, FOOT, -1)
    fill((1400, FOOT - 24), (1470, FOOT - 24), (1482, FOOT - 96), (1490, FOOT - 96), (1486, FOOT), (1400, FOOT))
    fill((1530, FOOT), (1546, FOOT), (1614, TOP + 60), (1600, TOP))
    fill((1586, TOP), (1620, TOP), (1694, FOOT), (1644, FOOT))
    fill((1552, 130), (1650, 130), (1650, 152), (1552, 152))
    serif(1538, -30, 34, FOOT, -1), serif(1668, -46, 44, FOOT, -1)
    brush(draw, name([(1838, -120), (1822, -205), (1784, -236), (1742, -190), (1738, -90), (1776, 0), (1830, 80), (1846, 180),
                      (1816, 268), (1768, 280), (1736, 220), (1732, 150)]), 15, 26)


blue, red = image.copy(), image.copy()
pen = ImageDraw.Draw(blue)
for s in DEPUIS:
    brush(pen, name(s), 8, 12)
capitals(pen)
pen = ImageDraw.Draw(red)
for s in FINES:
    brush(pen, script(s), 9, 13)
small = lambda m: np.asarray(m.resize((W, H), Image.LANCZOS)).astype(float)[..., None] / 255
rng = np.random.default_rng(25)
grain = lambda n: np.asarray(Image.fromarray(rng.normal(128, 40, (H // n, W // n)).clip(0, 255).astype(np.uint8)).resize((W, H), 3)) - 128.0
cloth = np.array([203, 203, 194.0]) + (grain(1) * 0.05 + grain(4) * 0.07 + grain(60) * 0.09)[..., None]
# Paint sinks into the cloth, so it is never quite even.
hold = (0.9 + (grain(3) * 0.0012 + grain(24) * 0.0014)[..., None]).clip(0.7, 1)
for mask, ink in (small(blue), (58, 62, 112)), (small(red), (150, 84, 62)):
    cloth = cloth * (1 - mask * hold) + np.array(ink) * mask * hold
Image.fromarray(cloth.clip(0, 255).astype(np.uint8)).save(sys.argv[1], quality=88, method=6)
