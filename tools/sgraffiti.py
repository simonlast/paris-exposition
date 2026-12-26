"""Copy Joseph Bouchon's three cut plaster panels from A45403.

Sgraffito has two tones, so the photograph is reduced to one number per point:
how far the pale coat is cut away. src/kit/paintings.ts turns that number into
colour and depth. The lines are the artist's. Only the parts behind the trees
are filled, with plain palm fibre taken from the same panel and kept soft.

python3 tools/sgraffiti.py   write public/paintings/bouchon-1.webp to -3
"""
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import percentile_filter

root = Path(__file__).resolve().parent.parent
wide, high, bay = 2.28, 3.52, 3.268  # metres on the wall
scale = 300  # pixels per metre, about twice the scan
size = high * scale, wide * scale
random = np.random.default_rng(3)
# Regions below are measured on a view 667 pixels wide.
unit = wide * scale / 667


def soft(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def region(*rings):
    m = np.zeros([round(v) for v in size], np.uint8)
    for ring in rings:
        cv2.fillPoly(m, [np.int32(np.array(ring) * unit)], 1)
    return m > 0


def cuts(image):
    """Darkness between the local plaster and the local slate, 0 to 1."""
    g = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    g = np.where(g <= 0.04045, g / 12.92, ((g + 0.055) / 1.055) ** 2.4).astype(np.float32)
    coarse = soft(g, 1.2)[::4, ::4]

    def level(p):
        a = percentile_filter(coarse, p, 31).astype(np.float32)
        return soft(cv2.resize(a, g.shape[::-1]), 18)

    pale = level(93)
    # A thin line never reaches the plate at full depth, so the slate is
    # measured where it lies in broad areas, up to half a metre away.
    depth = cv2.resize(level(4) / (pale + 1e-4), None, fx=0.125, fy=0.125, interpolation=cv2.INTER_AREA)
    depth = cv2.erode(depth, np.ones((33, 33), np.uint8))
    dark = pale * soft(cv2.resize(depth, g.shape[::-1]), 40) * 0.95
    return np.clip(1 - (g - dark) / (pale - dark + 1e-4), 0, 1.1).astype(np.float32)


def along_the_pen(u, turns=8, fine=0.9, broad=2.4, shock=0.2):
    """Smooth along each line and sharpen across it (after Weickert, 2003)."""
    high_, wide_ = u.shape
    yy, xx = np.mgrid[0:high_, 0:wide_].astype(np.float32)
    kernel = np.ones((3, 3), np.uint8)

    def look(a, dx, dy):
        return cv2.remap(a, (xx + dx).astype(np.float32), (yy + dy).astype(np.float32), cv2.INTER_LINEAR,
                         borderMode=cv2.BORDER_REPLICATE)

    for _ in range(turns):
        v = soft(u, fine)
        gx, gy = (cv2.Sobel(v, cv2.CV_32F, *d, scale=0.125) for d in ((1, 0), (0, 1)))
        a, b, c = soft(gx * gx, broad), soft(gx * gy, broad), soft(gy * gy, broad)
        turn = 0.5 * np.arctan2(2 * b, a - c)
        nx, ny = np.cos(turn), np.sin(turn)
        sure = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6)
        line = sum(k * look(u, -ny * t, nx * t) for t, k in ((-2, 1), (-1, 2), (0, 2), (1, 2), (2, 1))) / 8
        u = u + 0.7 * sure * (line - u)
        bend = look(v, 1.2 * nx, 1.2 * ny) + look(v, -1.2 * nx, -1.2 * ny) - 2 * v
        edge = np.where(bend < 0, cv2.dilate(u, kernel) - u, cv2.erode(u, kernel) - u)
        u = u + shock * sure * edge * np.minimum(1, 30 * np.abs(bend))
    return u


def fill(x, hole, source, n=25):
    """Grow a pattern into the hole from one part of the same panel."""
    r = n // 2
    x = cv2.copyMakeBorder(x, r, r, r, r, cv2.BORDER_REFLECT)
    hole = cv2.copyMakeBorder(hole.astype(np.uint8), r, r, r, r, cv2.BORDER_CONSTANT, value=0)
    y0, y1, x0, x1 = (int(v * unit) + r for v in source)
    book = x[y0:y1, x0:x1].copy()
    known = (1 - hole).astype(np.float32)
    inner = np.zeros_like(hole)
    inner[r:-r, r:-r] = 1
    known[inner == 0] = 0
    middle = np.zeros((n, n), bool)
    middle[2:-2, 2:-2] = True
    while True:
        edge = (hole & inner) & cv2.dilate(known.astype(np.uint8), np.ones((3, 3), np.uint8))
        if not edge.any():
            return x[r:-r, r:-r]
        most = np.where(edge > 0, cv2.boxFilter(known, -1, (n, n)) + 0.05 * random.random(known.shape), -1)
        j, i = np.unravel_index(most.argmax(), most.shape)
        s = slice(j - r, j + r + 1), slice(i - r, i + r + 1)
        miss = cv2.matchTemplate(book, x[s], cv2.TM_SQDIFF, mask=known[s])
        miss = np.where(np.isfinite(miss), miss, 1e9)
        good = np.argwhere(miss <= miss.min() * 1.08 + 1e-6)
        b, a = good[random.integers(len(good))]
        new = (hole[s] > 0) & middle
        x[s][new] = book[b : b + n, a : a + n][new]
        known[s][new] = 1
        hole[s][new] = 0


# Behind the left chestnut. Its lower part may have held another figure, so
# nothing there claims to be more than ground.
tree = region(
    [(0, 0), (412, 0), (418, 30), (395, 75), (345, 112), (318, 108), (300, 100), (245, 150), (225, 190), (255, 235),
     (262, 330), (300, 395), (345, 430), (350, 455), (330, 475), (335, 545), (345, 600), (312, 680), (318, 760),
     (262, 770), (190, 745), (120, 770), (95, 840), (0, 850)],
    [(335, 500), (425, 520), (440, 570), (436, 600), (400, 610), (445, 690), (415, 680), (365, 625), (345, 600)],
) & ~region([(238, 135), (318, 120), (318, 150), (262, 162)])
gaps = [
    [(tree, (12, 335, 415, 655), 31)],
    [(region([(548, 0), (667, 0), (667, 40), (640, 75), (600, 62), (560, 40)]), (80, 480, 500, 660), 25)],
    [
        (region([(190, 0), (372, 0), (365, 45), (330, 80), (270, 72), (215, 50), (185, 20)]), (40, 330, 60, 480), 25),
        (region([(560, 0), (667, 0), (667, 450), (640, 430), (632, 300), (610, 200), (575, 150)]),
         (430, 900, 540, 664), 25),
    ],
]
# Mould on the plate: x, y and radius.
mould = [
    [(507, 765, 16)],
    [(153, 130, 9), (401, 188, 8), (400, 617, 10), (386, 635, 9), (336, 905, 8), (8, 700, 3)],
    [(570, 470, 9), (555, 457, 12), (104, 817, 16), (67, 975, 14), (222, 985, 12)],
]


def step(a, middle, width):
    return 1 / (1 + np.exp(-(a - middle) / width))


def two_tone(x, spread=3.6, turns=40):
    """Find the crisp two-tone drawing which, blurred as the scan blurs, gives the scan.

    A thin black line reaches the plate wide and grey. Tracing its grey edge
    makes it fat, so the search keeps its amount of ink and gives back its width.
    """
    x = np.clip(along_the_pen(soft(x, 1.5), 10, 1.5, 4, 0), 0, 1)
    # Bare coats are never quite even on the plate.
    x = np.clip((x - 0.13) / 0.8, 0, 1).astype(np.float32)
    u = x.copy()
    for turn in range(turns):
        u = np.clip(u + 1.5 * soft(x - soft(u, spread), spread * 0.5), 0, 1)
        if turn % 8 == 7:
            u = along_the_pen(u, 2, 1.5, 4, 0)
            u = 0.8 * u + 0.2 * step(u, 0.55, 0.12)
    # Hatching finer than the scan stays half tone. Forcing it to black and
    # white would invent strokes.
    u = soft(u, 0.8)
    z = 0.72 * step(u, 0.6, 0.075) + 0.28 * np.clip((x - 0.12) / 0.7, 0, 1)
    return np.clip((z - 0.03) / 0.94, 0, 1).astype(np.float32)


def panel(k):
    plate = cv2.imread(str(root / 'public/photos/full/A45403.jpg'))
    h = np.array(json.loads((root / 'tools/paintings.json').read_text())['A45403'])
    wall = np.array([[1 / scale, 0, (k - 1) * bay - wide / 2], [0, -1 / scale, high], [0, 0, 1]])
    shape = round(size[1]), round(size[0])
    x = cuts(cv2.warpPerspective(plate, np.linalg.inv(h @ wall), shape, flags=cv2.INTER_LANCZOS4))
    spots = np.zeros(x.shape, np.uint8)
    for a, b, r in mould[k]:
        cv2.circle(spots, (int(a * unit), int(b * unit)), int(r * unit), 1, -1)
    x = np.float32(cv2.inpaint(np.uint8(np.clip(x, 0, 1) * 255), spots, 4, cv2.INPAINT_TELEA) / 255.0)
    for hole, source, n in gaps[k]:
        x = fill(x, hole, source, n)
    if k == 0:
        x[region([(492, 748), (524, 748), (524, 784), (492, 784)])] *= 0.12
    x = cv2.resize(x, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    z = two_tone(x)
    if k == 0:
        m = soft(cv2.resize(tree.astype(np.float32), z.shape[::-1]), 14)
        z = z * (1 - m) + m * (0.55 * z + 0.4 * soft(z, 12))
    # Stray grain is smaller than any stroke.
    _, label, box, _ = cv2.connectedComponentsWithStats(np.uint8(z > 0.3))
    specks = np.isin(label, np.where(box[:, 4] < 130)[0]).astype(np.uint8)
    z = np.where(cv2.dilate(specks, np.ones((7, 7))) > 0, np.minimum(z, 0.04), z)
    ground = cv2.erode(np.uint8(z < 0.25), np.ones((9, 9))) > 0
    return np.where(ground, 0.3 * z, z)


if __name__ == '__main__':
    for k in range(3):
        path = root / f'public/paintings/bouchon-{k + 1}.webp'
        grey = np.uint8(panel(k) * 255 + 0.5)
        cv2.imwrite(str(path), cv2.merge([grey] * 3), [cv2.IMWRITE_WEBP_QUALITY, 80])
        print(path.relative_to(root), path.stat().st_size // 1000, 'KB')
