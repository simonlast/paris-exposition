"""Silvestre's three reliefs over the doors of the Club des architectes.

The article in La Construction moderne shows them sharp and square on, but it may
not be published, so only the shape comes from it.

1. tools/sculpture/relief.py straightens each picture to 1848 x 920 and gives the
   broad forms: left.npz, mid.npz, right.npz and left-flat.png and so on.
2. This file cuts the edges into them. The small steps between leaves, waves and
   clouds are lost in the broad forms, but in the picture each has its own dark line
   of shadow. A line much darker than the lit stone round it becomes a cut.
   The clouds, rays and rainbow of Les Elements are traced by eye, because the plate
   is stained there.
3. tools/sculpture/panel.py packs them, with light from above and a fine map of shade,
   because they hang in the shade all afternoon.

python3 tools/club_reliefs.py FOLDER
for each: panel.py FOLDER/left-cut.npz public/sculpture/club-elements --faces 80000
  --map 2048 --back 0.004 --ground 0.35 --fine
right is club-flora, mid is club-centre with --depth 0.8
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import splev, splprep
from scipy.spatial import cKDTree

W, H, metres = 1848, 920, 3.28
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
# The field ends at the arch of the door.
radius = (1.53**2 + 0.85**2) / 1.7
keep = np.hypot((x / W - 0.5) * metres, 5.2 - y / H * 1.63 - (4.42 - radius)) > radius + 0.07

# Les Elements: going along an edge, the stone on its right lies higher.
EDGES = [
    [(398, 85), (404, 115), (414, 140), (432, 168), (456, 196), (485, 216)],
    [(604, 85), (608, 120), (622, 152), (650, 195), (680, 228), (712, 264), (772, 293)],
    [(812, 85), (812, 140), (816, 190), (827, 243), (852, 300), (888, 350)],
    [(904, 285), (910, 308), (922, 332), (948, 364)],
    [(1012, 80), (1024, 125), (1036, 175), (1046, 215), (1066, 250), (1096, 296), (1122, 340), (1152, 372)],
    [(1098, 298), (1130, 310), (1160, 330), (1182, 348)],
    [(1128, 262), (1138, 290), (1156, 318), (1180, 346)],
    [(1204, 334), (1202, 292), (1214, 250), (1240, 222), (1282, 206), (1335, 201), (1400, 226), (1452, 262), (1494, 310)],
    [(1306, 150), (1330, 184), (1372, 212)],
    [(1346, 150), (1392, 192), (1432, 238)],
    [(1424, 154), (1466, 202), (1500, 258)],
    [(1511, 85), (1509, 200), (1503, 310)],
    [(1595, 85), (1597, 200)],
    [(1678, 85), (1680, 200)],
    [(130, 560), (146, 500), (165, 455), (200, 392), (250, 322), (310, 256), (370, 202), (418, 172)],
    [(166, 580), (190, 500), (226, 430), (270, 360), (330, 291), (390, 232), (440, 201)],
    [(236, 500), (280, 412), (312, 380), (360, 320), (420, 262), (484, 218)],
]
# Its bare wall, clouds and rain, where dark spots are stains.
BARE = [
    [(0, 0), (1848, 0), (1848, 150), (1560, 150), (1560, 300), (1500, 310), (1490, 300), (1330, 196), (1200, 220), (1195, 345), (960, 350), (890, 352), (790, 300), (690, 215), (590, 120), (470, 210), (420, 160), (230, 340), (110, 640), (0, 900)],
    [(500, 290), (620, 290), (560, 370), (520, 440), (505, 440)],
    [(1215, 250), (1330, 208), (1480, 300), (1390, 330), (1380, 440), (1320, 420), (1250, 350), (1215, 330)],
]


def blur(a, s):
    return cv2.GaussianBlur(np.float32(a), (0, 0), s)


def feet(reach=34, wide=2.2):
    """1 at the foot of a traced edge, falling to 0 further off, and 0 on its high side."""
    low = np.zeros((H, W), np.float32)
    for p in EDGES:
        p = np.float64(p)
        q = np.stack(splev(np.linspace(0, 1, 400), splprep(p.T, s=0, k=min(3, len(p) - 1))[0]), 1)
        clear = np.full((H, W), 255, np.uint8)
        cv2.polylines(clear, [np.int32(q)], False, 0)
        v, u = np.nonzero(cv2.distanceTransform(clear, cv2.DIST_L2, 5) < reach * 6)
        k = cKDTree(q).query(np.stack([u, v], 1))[1]
        t = np.gradient(q, axis=0)[k]
        side = (t[:, 0] * (v - q[k, 1]) - t[:, 1] * (u - q[k, 0])) / (np.linalg.norm(t, axis=1) + 1e-6)
        end = np.clip(k / 90, 0, 1) * np.clip((len(q) - 1 - k) / 45, 0, 1)
        fall = np.exp(-np.maximum(side, 0) / reach) * np.clip((side + wide) / (2 * wide), 0, 1)
        here = np.zeros((H, W), np.float32)
        here[v, u] = fall * end * end * (3 - 2 * end)
        low = np.maximum(low, here)
    return low


def cut(folder, name, deep, broad, near, dark, fine, readable):
    """deep: metres of a cut. near: pixels round a place that say how bright lit stone is there.
    dark: how much darker a cut must be. readable: tone below which the plate says nothing."""
    plate = cv2.cvtColor(cv2.imread(str(folder / f'{name}-flat.png')), cv2.COLOR_BGR2GRAY)
    plate = cv2.bilateralFilter(cv2.fastNlMeansDenoising(plate, None, 12, 7, 21), 9, 30, 5)
    tone = np.where(keep, (np.float32(plate) / 255) ** 1.5, 0)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (near, near))
    lit = blur(cv2.morphologyEx(np.float32(tone), cv2.MORPH_CLOSE, disc), near / 5)
    c = np.where(keep, 1 - tone / np.maximum(lit, 0.05), 0)
    c = np.clip((c - dark) / 0.38, 0, 1) * np.clip((lit - readable) / 0.08, 0, 1)
    c = c * c * (3 - 2 * c)
    # Specks are dirt on the plate.
    _, tag, stats, _ = cv2.connectedComponentsWithStats(np.uint8(c > 0.4), connectivity=8)
    c = np.where(np.isin(tag, np.where(stats[:, 4] < 160)[0]), 0, c)

    h = np.float32(np.load(folder / f'{name}.npz')['h'])
    h = np.clip(h, *np.percentile(h[keep], [2, 99.9]))
    h -= np.median(h[keep])
    if name == 'mid':
        # The bare wall behind the figures is flat, without the grain of the shadow on it.
        a = blur(np.where(keep, h, 0), 5) / np.maximum(blur(keep, 5), 0.05)
        wall = blur(np.clip((np.percentile(a[keep], 34) - a) / 0.012 + 0.5, 0, 1) * np.clip((430 - y) / 160, 0, 1), 4)
        h = h * (1 - wall) + (np.median(a[(wall > 0.8) & keep]) * 0.7 + blur(h, 14) * 0.3) * wall
    low = bare = np.zeros((H, W), np.float32)
    if name == 'left':
        low = feet()
        bare = np.zeros((H, W), np.uint8)
        for p in BARE:
            cv2.fillPoly(bare, [np.int32(p)], 1)
        bare = blur(bare, 3)
        c = c * (1 - bare)
    base = blur(np.where(keep, h, 0), 7) / np.maximum(blur(keep, 7), 0.05)
    worn = 0.01 * (1 - np.exp(-cv2.distanceTransform(np.uint8(c < 0.5), cv2.DIST_L2, 5) / 9))
    h = broad * base + fine * np.where(keep, h - base, 0) * (1 - 0.85 * bare) + worn - deep * blur(c, 2.2) - 0.022 * low
    h = cv2.bilateralFilter(np.float32(np.where(keep, h, 0)), 9, 0.004, 2.5)
    # Down to the wall at the frame, and no flat tops.
    floor = np.percentile(h[keep], 1)
    h = floor + (np.maximum(h, floor - 0.005) - floor) * np.clip(np.minimum.reduce([x, W - 1 - x, y]) / 22, 0, 1)
    top, room = np.percentile(h[keep], 96), 0.03 if name == 'mid' else 0.012
    h = np.where(h > top, top + room * (1 - np.exp(-np.maximum(h - top, 0) / room)), h)
    np.savez(folder / f'{name}-cut.npz', h=np.float32(np.where(keep, h, floor)), metres=metres, mask=keep)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    cut(folder, 'left', 0.018, 1, 61, 0.26, 0.6, 0.15)
    cut(folder, 'right', 0.019, 1.25, 45, 0.26, 0.8, 0.055)
    cut(folder, 'mid', 0.006, 1.2, 25, 0.42, 1.15, 0.15)
