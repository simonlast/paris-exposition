"""Draw the papers, cloths and woods of René Herbst's shop as one atlas.

Writes src/places/bridge/shops/herbst.webp and tools/storefront/herbst.json (regions). The wallpaper,
painting and rug are redrawn from the photographs MAD Maciet 309-20-69 and 71.
The striped wrap, the bowl and the picture on the door are taken stroke by stroke
from the report plate XXX. Hues are inferred, since every source is grey.
Usage: python tools/storefront/herbst_prints.py plate.jpg   (1305 by 1868 scan)
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
S = 2048
atlas = np.zeros((S, S, 3), np.uint8)
atlas[:] = (70, 58, 48)
rects = {}
rng = np.random.default_rng(1925)
plate = np.asarray(Image.open(sys.argv[1]).convert('L')).astype(np.float32)


def blur(a, x, y=None):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), x, sigmaY=y or x)


def noise(h, w, x, y=None):
    n = blur(rng.normal(size=(h, w)), x, y)
    return (n / n.std())[..., None]


def place(name, im, x, y):
    h, w = im.shape[:2]
    if x + w > S or y + h > S:
        raise ValueError(name)
    for k, (a, b, c, d) in rects.items():
        if x < a + c and a < x + w and y < b + d and b < y + h:
            raise ValueError(f'{name} covers {k}')
    atlas[y : y + h, x : x + w] = np.clip(im, 0, 255).astype(np.uint8)
    rects[name] = [x, y, w, h]


def flat(h, w, colour):
    return np.broadcast_to(np.float32(colour), (h, w, 3)).copy()


def fill(im, points, colour, k=1.0, soft=0.0):
    """One polygon with clean edges, drawn at four times its size."""
    h, w = im.shape[:2]
    m = np.zeros((h * 4, w * 4), np.uint8)
    cv2.fillPoly(m, [np.int32(np.float32(points) * 4 * k)], 255, cv2.LINE_AA)
    a = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    if soft:
        a = blur(a, soft)
    im += (np.float32(colour) - im) * a[..., None]


# Wallpaper: two tiles, traced from Maciet 309-20-71 at 600 units to the tile.
def paper():
    im = flat(512, 1024, (143, 130, 106))
    k = 512 / 600
    im[:, 512:] = (104, 92, 77)
    light, pale, mid, dark = (192, 178, 146), (202, 190, 159), (142, 128, 103), (96, 85, 72)
    fill(im, [(0, 600), (310, 450), (600, 600)], (124, 111, 91), k)
    fill(im, [(410, 398), (500, 350), (605, 600)], dark, k)
    fill(im, [(294, 0), (235, 62), (207, 110), (192, 186), (204, 190), (300, 0)], (112, 100, 82), k)
    fill(im, [(0, 600), (294, 0), (326, 0), (375, 80), (404, 146), (418, 183), (450, 188), (482, 196), (512, 212), (545, 238), (576, 268), (602, 299)], light, k)
    b = lambda q: [(x + 600, y) for x, y in q]
    fill(im, b([(195, 192), (198, 150), (212, 112), (240, 52), (274, 0), (326, 0), (352, 36), (378, 84), (398, 132), (410, 181), (487, 357), (600, 600)]), (136, 122, 99), k)
    fill(im, b([(0, 299), (28, 268), (60, 244), (94, 220), (125, 203), (158, 190), (188, 182), (196, 190), (600, 600)]), light, k)
    fill(im, b([(405, 181), (440, 187), (474, 200), (508, 219), (540, 241), (572, 268), (600, 296), (487, 357)]), pale, k)
    fill(im, b([(6, 596), (118, 357), (200, 403)]), mid, k)
    fill(im, b([(6, 596), (200, 403), (302, 446)]), (200, 186, 153), k)
    fill(im, b([(6, 598), (302, 447), (600, 600)]), (90, 79, 67), k)
    # Printed in close tones and dulled, so that from the bridge it reads as the
    # soft mottling of plate XXX.
    im = im.mean((0, 1)) * 0.42 + im * 0.58
    return im * (1 + 0.03 * noise(512, 1024, 0.8) + 0.05 * noise(512, 1024, 9) + 0.05 * noise(512, 1024, 60))


# One tone per band, with an edge as sharp as the plate allows and no grain.
def bands(box, scale, cut, dark, light, soft=1.1, tone=0.25, speck=40):
    x0, y0, x1, y1 = box
    a = cv2.resize(plate[y0:y1, x0:x1], None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    a = blur(a, scale * soft * 0.55)
    level = cut if np.isscalar(cut) else np.interp(np.linspace(0, 1, len(a)), *cut)[:, None]
    m = 1 / (1 + np.exp(-(a - level) / 5.0))
    # Specks smaller than a stitch of the pattern are grain of the plate.
    for flip in (False, True):
        q = np.uint8((m < 0.5) if flip else (m > 0.5))
        n, tag, stats, _ = cv2.connectedComponentsWithStats(q, connectivity=4)
        small = np.isin(tag, np.flatnonzero(stats[:, 4] < speck * scale * scale))
        m = np.where(blur(small, 2) > 0.05, float(flip), m)
    m = m[..., None]
    shade = blur(a, scale * 1.6)
    k = np.clip((shade - level) / 110, 0, 1)[..., None]
    return np.float32(dark) * (1 - m) * (1 + 0.5 * k) + np.float32(light) * m * (1 - tone + tone * 1.25 * k)


def wrap():
    """Pale bands on a dark ground, every outline read off the plate in its own
    pixels. The bands are cut straight, with sharp corners."""
    pale = [
        [(850, 1145), (849, 1131), (856, 1122), (863, 1120), (868, 1114), (880, 1108), (887, 1103), (895, 1103), (899, 1111), (907, 1106), (912, 1109), (917, 1113), (920, 1119), (913, 1123), (907, 1126), (900, 1120), (893, 1120), (886, 1121), (880, 1125), (870, 1132), (863, 1132), (860, 1139)],
        [(889, 1080), (897, 1081), (900, 1087), (899, 1095), (895, 1092), (889, 1094)],
        [(857, 1167), (866, 1156), (880, 1149), (888, 1142), (898, 1141), (906, 1140), (907, 1132), (911, 1139), (917, 1153), (921, 1162), (917, 1163), (914, 1158), (919, 1171), (908, 1176), (903, 1168), (900, 1160), (890, 1159), (882, 1163), (872, 1171), (866, 1174), (864, 1182), (861, 1180)],
        [(918, 1140), (925, 1135), (937, 1133), (941, 1128), (940, 1138), (930, 1142), (920, 1151)],
        [(894, 1163), (900, 1160), (903, 1175), (906, 1176), (919, 1175), (930, 1172), (937, 1163), (952, 1148), (962, 1136), (972, 1126), (974, 1142), (962, 1154), (948, 1175), (929, 1193), (915, 1193), (903, 1195), (903, 1205), (904, 1216), (915, 1216), (941, 1209), (955, 1196), (970, 1178), (982, 1169), (984, 1190), (978, 1203), (965, 1216), (948, 1230), (935, 1234), (917, 1238), (921, 1248), (930, 1255), (952, 1258), (965, 1252), (978, 1240), (980, 1262), (975, 1282), (962, 1285), (945, 1289), (920, 1294), (900, 1302), (897, 1309), (884, 1316), (880, 1290), (893, 1281), (897, 1272), (909, 1267), (908, 1262), (895, 1250), (872, 1262), (869, 1240), (890, 1228), (891, 1202), (868, 1216), (867, 1198), (880, 1188), (890, 1182), (894, 1175)],
        [(888, 1342), (900, 1335), (908, 1326), (927, 1320), (936, 1315), (952, 1300), (956, 1284), (980, 1280), (980, 1312), (966, 1313), (964, 1330), (959, 1342), (956, 1350), (950, 1368), (948, 1380), (952, 1392), (957, 1401), (964, 1392), (968, 1370), (974, 1358), (984, 1362), (984, 1396), (975, 1398), (966, 1411), (968, 1415), (979, 1408), (980, 1420), (976, 1421), (967, 1430), (958, 1440), (948, 1455), (940, 1466), (930, 1480), (917, 1490), (905, 1496), (886, 1499), (882, 1470), (884, 1442), (889, 1447), (896, 1465), (910, 1458), (925, 1450), (938, 1441), (941, 1425), (945, 1398), (938, 1401), (922, 1411), (911, 1421), (906, 1405), (902, 1391), (912, 1382), (930, 1373), (940, 1365), (942, 1340), (948, 1315), (938, 1328), (928, 1342), (912, 1352), (904, 1361), (893, 1370), (889, 1355)],
    ]  # fmt: skip
    scale = 6
    m = np.zeros((2832, 1008), np.uint8)
    for q in pale:
        cv2.fillPoly(m, [np.int32([((x - 832) * scale, (y - 1068) * scale) for x, y in q])], 255)
    m = blur(m, 4) / 255 + 0.012 * noise(2832, 1008, 12)[..., 0]
    m = (1 / (1 + np.exp(-(m - 0.5) / 0.03)))[..., None]
    im = np.float32((27, 24, 27)) * (1 - m) + np.float32((226, 209, 176)) * m
    im = cv2.resize(im, (504, 1416), interpolation=cv2.INTER_AREA)
    # A plain weave, seen when one stands at the glass.
    yy, xx = np.mgrid[0:1416, 0:504]
    weave = 0.02 * (((xx + yy) % 2) - 0.5) + 0.012 * np.sin(yy * 2.1)
    return im * (1 + weave[..., None] + 0.03 * noise(1416, 504, 0.7, 4))


def wood(h, w, colour, figure=0.12, fine=0.07, wave=20):
    """Grain along the height of the region."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    bend = noise(h, w, 26, 160)[..., 0] * wave
    ring = np.sin((xx + bend) * 0.22) + 0.6 * np.sin((xx + bend * 1.3) * 0.51 + 1)
    pores = np.minimum(0, noise(h, w, 0.6, 11)[..., 0] + 0.9)
    k = 1 + figure * 0.5 * ring + fine * noise(h, w, 0.8, 40)[..., 0] + 0.13 * pores
    return np.float32(colour) * k[..., None]


def rep(h, w, colour, rib=0.08):
    yy = np.arange(h)[:, None, None]
    return np.float32(colour) * (1 + rib * np.sin(yy * 1.55) + 0.05 * noise(h, w, 3, 0.7) + 0.05 * noise(h, w, 24, 10))


# The rug of Maciet 309-20-69: bordered fields set aslant, some in a dark tone.
def rug(h=640, w=900):
    im = flat(h, w, (178, 162, 134))
    dark, mid, line = (98, 84, 71), (150, 133, 107), (228, 215, 188)
    fill(im, [(28, 28), (w - 28, 28), (w - 28, h - 28), (28, h - 28)], (164, 147, 119))
    fill(im, [(28, 28), (w - 28, 28), (w - 28, 36), (28, 36)], dark)
    fill(im, [(28, h - 36), (w - 28, h - 36), (w - 28, h - 28), (28, h - 28)], dark)
    for a, b, c, d, tone in [(60, 70, 300, 250, mid), (330, 70, 520, 190, (172, 155, 128)), (560, 70, 840, 210, dark), (60, 290, 260, 560, (158, 141, 114)), (300, 260, 560, 420, dark), (600, 250, 840, 430, mid), (300, 460, 620, 575, (170, 154, 126)), (660, 470, 840, 575, dark)]:
        fill(im, [(a, b), (c, b), (c, d), (a, d)], tone)
    for x0, y0, x1, y1, t, tone in [(28, 270, 570, 236, 7, line), (270, 40, 285, 600, 7, line), (570, 40, 575, 440, 16, dark), (556, 40, 561, 440, 5, line), (588, 40, 593, 440, 5, line), (285, 440, 870, 448, 7, line), (640, 448, 640, 604, 7, line), (590, 230, 870, 226, 6, line), (150, 270, 154, 600, 5, line)]:
        q = np.float32([y0 - y1, x1 - x0])
        q *= t / 2 / np.hypot(*q)
        fill(im, [(x0 + q[0], y0 + q[1]), (x1 + q[0], y1 + q[1]), (x1 - q[0], y1 - q[1]), (x0 - q[0], y0 - q[1])], tone)
    # Cut wool: every edge breaks up by a tuft or two.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    im = cv2.remap(im, xx + 1.7 * noise(h, w, 1.3)[..., 0], yy + 1.7 * noise(h, w, 1.3)[..., 0], cv2.INTER_LINEAR)
    return im * (1 + 0.1 * noise(h, w, 0.9) + 0.05 * noise(h, w, 5) + 0.03 * noise(h, w, 40))


# River landscape over the sideboard. Every shape follows Maciet 309-20-69.
def painting():
    h, w = 336, 512
    stroke = noise(h, w, 9, 1.4)
    y = np.linspace(0, 1, h)[:, None, None]
    im = np.float32((196, 201, 196)) * (1 - y) + np.float32((226, 214, 186)) * y
    im = im * (1 + 0.055 * stroke + 0.03 * noise(h, w, 30, 3))
    k = 512 / 732
    p = lambda q: [((a - 95) * k, (b - 68) * k) for a, b in q]
    water = np.float32((214, 208, 188)) * (1 + 0.05 * noise(h, w, 14, 1.2))
    im[int(230 * k) :] = water[int(230 * k) :]
    green, deep, warm = (86, 90, 66), (48, 54, 44), (120, 110, 78)
    fill(im, p([(95, 270), (150, 272), (190, 262), (225, 274), (300, 288), (390, 276), (470, 270), (560, 276), (680, 286), (830, 292), (830, 384), (700, 372), (600, 372), (500, 345), (440, 336), (400, 330), (365, 345), (300, 380), (200, 398), (95, 414)]), green, soft=0.8)
    fill(im, p([(300, 284), (390, 276), (470, 270), (560, 276), (830, 292), (830, 330), (640, 330), (560, 318), (450, 322), (330, 322)]), deep, soft=0.9)
    fill(im, p([(95, 330), (150, 318), (240, 330), (300, 350), (250, 382), (150, 396), (95, 404)]), warm, soft=1.2)
    fill(im, p([(425, 340), (470, 352), (540, 380), (620, 388), (700, 392), (690, 416), (560, 414), (480, 398), (445, 366)]), green, soft=0.8)
    fill(im, p([(690, 380), (830, 398), (830, 478), (770, 470), (700, 436), (680, 408)]), deep, soft=0.9)
    fill(im, p([(430, 330), (450, 338), (560, 372), (640, 378), (640, 384), (556, 380), (446, 346), (426, 338)]), (226, 214, 184), soft=0.5)
    fill(im, p([(640, 374), (830, 384), (830, 394), (640, 382)]), (232, 222, 196), soft=0.4)
    fill(im, p([(310, 395), (345, 400), (445, 428), (440, 452), (420, 460), (385, 452), (340, 428), (312, 410)]), (40, 36, 34), soft=0.4)
    fill(im, p([(332, 376), (362, 372), (374, 388), (362, 398), (334, 392)]), (46, 40, 36), soft=0.4)
    fill(im, p([(362, 352), (384, 352), (390, 370), (376, 376), (362, 368)]), (56, 48, 42), soft=0.4)
    fill(im, p([(350, 404), (430, 428), (426, 436), (352, 412)]), (120, 96, 72), soft=0.5)
    fill(im, p([(374, 334), (377, 334), (377, 356), (374, 356)]), (50, 42, 38))
    land = np.clip((130 - im.mean(2, keepdims=True)) / 40, 0, 1)
    im = im * (1 + land * (0.17 * noise(h, w, 4, 1.6) + 0.1 * noise(h, w, 1.2)) + 0.03 * noise(h, w, 2.4, 0.8))
    return im


def mesh(n=192, step=12):
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    a, b = (np.abs(((q + step / 2) % step) - step / 2) for q in (xx, yy))
    wire = np.exp(-(np.minimum(a, b) ** 2) / 2.2)[..., None]
    return np.float32((206, 196, 170)) * (1 - wire) + np.float32((92, 80, 64)) * wire


def books(h=256, w=384):
    im = flat(h, w, (90, 70, 56))
    x = 0
    for c in [(196, 180, 146), (92, 44, 36), (214, 204, 178), (62, 70, 66), (150, 110, 66), (222, 212, 190), (56, 44, 40), (128, 60, 44)]:
        b = x + 48
        im[:, x:b] = c
        shade = 1 - 0.35 * np.abs(np.linspace(-1, 1, 48)) ** 3
        im[:, x:b] *= shade[None, :, None]
        for y in (26, 34, 210, 218):
            im[y : y + 3, x:b] *= 0.72
        for y in range(64, 150, 9):
            if rng.random() < 0.75:
                im[y : y + 4, x + 14 : x + 34] *= 0.62 if sum(c) > 380 else 1.7
        x = b
    return im * (1 + 0.05 * noise(h, w, 1, 8))


def page(h=256, w=384):
    """An open folio: two columns of print, with a plate tipped in at the right."""
    im = flat(h, w, (232, 222, 198)) * (1 + 0.015 * noise(h, w, 20))
    im[:, w // 2 - 2 : w // 2 + 2] *= 0.7
    for y in range(34, 222, 8):
        x = 26
        end = 168 - (60 if y % 56 == 34 else 0)
        while x < end:
            n = int(rng.integers(5, 17))
            im[y : y + 3, x : min(end, x + n)] *= 0.45
            x += n + 4
    art = cv2.resize(plate[1262:1316, 1092:1136], (150, 200), interpolation=cv2.INTER_CUBIC)
    art = np.clip((blur(art, 2) - 25) / 130, 0, 1)[..., None]
    im[28:228, 212:362] = np.float32((50, 42, 40)) * (1 - art) + np.float32((214, 190, 146)) * art
    return im


def waves(h=128, w=512):
    """Glazed pot with a scalloped shoulder and wavy lines, on the sideboard."""
    im = flat(h, w, (164, 146, 116))
    x = np.arange(w)
    edge = 40 + 7 * np.abs(np.sin(x * np.pi / 64))
    im[np.arange(h)[:, None] > edge] = (74, 78, 70)
    for y in (84, 95, 106):
        line = y + 3 * np.sin(x * 2 * np.pi / 32)
        im += (np.float32((196, 178, 142)) - im) * np.exp(-((np.arange(h)[:, None] - line) ** 2) / 2.5)[..., None]
    return im * (1 + 0.05 * noise(h, w, 9, 5))


def marble(h=192, w=128):
    im = np.float32((44, 40, 40)) * (1 + 0.16 * noise(h, w, 9) + 0.08 * noise(h, w, 2))
    for q, t in [([(8, 44), (50, 78), (90, 118), (124, 136)], 4.5), ([(0, 120), (30, 160), (56, 190)], 1.4), ([(60, 0), (84, 40), (120, 64)], 1.2)]:
        m = np.zeros((h * 4, w * 4), np.uint8)
        q = [(x * 4 + rng.normal() * 6, y * 4 + rng.normal() * 6) for x, y in q]
        cv2.polylines(m, [np.int32(q)], False, 255, round(t * 4), cv2.LINE_AA)
        a = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)[..., None] / 255.0
        im += (np.float32((222, 214, 198)) - im) * a
    return im


def checks(h, w, nx, ny):
    yy, xx = np.mgrid[0:h, 0:w]
    m = ((xx * nx // w + yy * ny // h) % 2)[..., None]
    return np.float32((34, 31, 32)) * m + np.float32((232, 224, 206)) * (1 - m)


# Painted plaster of the front: trowel sweeps, a little grain, faint rain
# marks. In plate XXX the board is paler than the wall over it, half as light again.
# Turned on its side, because the grain of a board runs along the print.
def plaster(h, w):
    sweep = noise(h, w, 26, 5) * 0.028 + noise(h, w, 7, 1.6) * 0.016 + noise(h, w, 60) * 0.05
    pits = np.clip(noise(h, w, 1.2) - 2.4, 0, 1) * 0.22
    runs = np.clip(noise(h, w, 2.0, 90) - 0.8, 0, 2) * 0.05
    tone = 1 + sweep - pits - runs + 0.03 * noise(h, w, 0.8)
    return np.rot90(np.float32((184, 175, 157)) * tone)


def terrazzo(h, w):
    im = np.float32((64, 57, 50)) * (1 + 0.05 * noise(h, w, 30) + 0.05 * noise(h, w, 2))
    chips = noise(h, w, 1.1)
    im = np.where(chips > 1.9, np.float32((150, 136, 116)), im)
    return np.where(chips < -2.1, np.float32((52, 46, 42)), im)


def plain(name, colour, x, y, w=96, h=96, grain=0.02, spread=0.03):
    place(name, flat(h, w, colour) * (1 + grain * noise(h, w, 0.8) + spread * noise(h, w, 14)), x, y)


if __name__ == '__main__':
    place('paper', paper(), 0, 0)
    place('wrap', wrap(), 0, 520)
    place('rug', rug(), 1032, 0)
    place('painting', painting(), 512, 520)
    place('carpet', np.float32((158, 143, 118)) * (1 + 0.09 * noise(256, 256, 0.9) + 0.05 * noise(256, 256, 12)), 1032, 648)
    place('walnut', wood(512, 256, (74, 52, 39)), 1296, 648)
    place('oak', wood(512, 256, (168, 134, 94), 0.09, 0.06), 1560, 648)
    place('lacquer', wood(256, 224, (44, 32, 27), 0.16, 0.03, 40), 1820, 648)
    place('door', wood(512, 256, (104, 82, 66), 0.12, 0.05, 46), 512, 864)
    place('rep', rep(256, 256, (176, 158, 126)), 776, 912)
    place('felt', rep(256, 256, (96, 78, 62), 0.05), 1032, 912)
    place('mesh', mesh(), 1820, 912)
    place('books', books(), 512, 1384)
    place('page', page(), 904, 1176)
    place('waves', waves(), 1296, 1168)
    place('marble', marble(), 1820, 1112)
    place('checks', checks(128, 128, 5, 6), 1296, 1304)
    place('stripes', checks(128, 128, 9, 1), 1432, 1304)
    place('terrazzo', terrazzo(384, 384), 512, 1648)
    place('plaster', plaster(380, 360), 904, 1660)
    # Dabs in the bowl as they stand in the plate, on its lit side.
    bowl = bands((982, 1570, 1078, 1604), 5, 86, (58, 46, 42), (206, 182, 138), soft=1.0, speck=5)
    place('bowl', cv2.resize(bowl, (384, 136), interpolation=cv2.INTER_AREA), 904, 1440)
    # Two pale motifs on the dark sheet of the door. The print on the site keeps
    # them better than the larger scan. Straightened, grain removed, not redrawn.
    small = np.asarray(Image.open(root / 'public/photos/plates/CNAM-XI-30.jpg').convert('L'))
    turn = cv2.getPerspectiveTransform(
        np.float32([(90.5, 436.2), (143.2, 443), (143.4, 537.6), (91.5, 535)]),
        np.float32([(0, 0), (300, 0), (300, 546), (0, 546)]),
    )
    pic = cv2.warpPerspective(blur(small, 1.15), turn, (300, 546), flags=cv2.INTER_CUBIC)
    low, high = np.percentile(pic, (42, 99.5))
    t = np.clip((pic - low) / (high - low), 0, 1)[..., None] ** 0.8
    place('picture', np.float32((34, 30, 29)) * (1 - t) + np.float32((112, 100, 82)) * t, 1296, 1440)
    for i, (name, colour) in enumerate(
        [
            ('white', (222, 214, 196)),
            ('groove', (58, 50, 45)),
            ('bronze', (50, 43, 38)),
            ('skin', (222, 202, 172)),
            ('hair', (34, 27, 26)),
            ('black', (28, 25, 26)),
            ('opal', (250, 240, 216)),
            ('sand', (178, 150, 108)),
            ('umber', (72, 50, 38)),
            ('celadon', (108, 118, 100)),
            ('ochre', (156, 108, 58)),
            ('navy', (46, 52, 62)),
            ('ceiling', (150, 138, 120)),
            ('soffit', (62, 54, 48)),
            ('edge', (236, 228, 206)),
            ('silver', (176, 170, 158)),
        ]
    ):
        plain(name, colour, 1608 + (i % 4) * 104, 1440 + (i // 4) * 104)
    Image.fromarray(atlas).save(root / 'src/places/bridge/shops/herbst.webp', quality=90, method=6)
    out = {k: [round(v / S, 6) for v in r] for k, r in rects.items()}
    (root / 'tools/storefront/herbst.json').write_text(json.dumps(out, indent=1) + '\n')
