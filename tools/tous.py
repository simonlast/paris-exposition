"""Copy the glazed panels of the Maison de Tous from two plates of the Musée
Albert-Kahn: A47995 and A47987S.

Their cameras were solved together with A45438 and a postcard on plate IX of the official
plans, most of 120 marks to within 7 of 2048 pixels. Each panel is laid flat through them. The
grain is taken out and the pale lines of the glaze stand up a little. Only the outlines of the
figures were traced, on the plate itself.

  python3 tools/tous.py PLATES OUT [piece ...]
  python3 tools/sculpture/panel.py OUT/<name>.npz public/sculpture/tous-<name> ...

PLATES holds the 2000 px copies. Needs opencv.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

# x, z, eye, yaw, focal length, horizon and roll: metres of plate IX, pixels of 1520 x 2048.
plates = {
    'A47987S': (28.137, 22.307, 1.761, -0.778, 2046.117, 1294.845, 0.0),
    'A47995': (24.500, -4.116, 1.555, -2.716, 2849.506, 1513.375, -0.008),
}
blur = lambda a, s: cv2.GaussianBlur(np.float32(a), (0, 0), s)
# The blue is as dull beside the wall as in the sun of A47995, seen through the scene's film.
# The figures are the render of the wall (`ochre` in src/places/albert/tousShell.ts).
OCHRE, GLAZE, LINE = (np.array(c, np.float32) for c in ((168, 157, 139), (57, 63, 97), (146, 143, 142)))


def flat(plate, start, along, u0, u1, y0, y1, ppm):
    """A wall laid flat. u runs along it from start, both in metres."""
    x, z, eye, yaw, f, horizon, roll = plates[plate]
    along = np.array(along, float) / np.hypot(*along)
    u, y = np.meshgrid(np.linspace(u0, u1, round((u1 - u0) * ppm)), np.linspace(y1, y0, round((y1 - y0) * ppm)))
    dx, dz = start[0] + u * along[0] - x, start[1] + u * along[1] - z
    c, s = np.cos(yaw), np.sin(yaw)
    deep = s * dx - c * dz
    q, v = f * (c * dx + s * dz) / deep, -f * (y - eye) / deep
    c, s = np.cos(roll), np.sin(roll)
    px, py = 760 + q * c - v * s, horizon + v * c + q * s
    picture = cv2.imread(str(folder / f'{plate}.jpg'))
    return cv2.remap(picture, np.float32(px), np.float32(py), cv2.INTER_CUBIC)


def quiet(a, strength=9):
    """Take out the starch grain, which is mostly colour, and keep the drawing."""
    lab = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)
    L = cv2.fastNlMeansDenoising(lab[..., 0], None, strength, 5, 21)
    ab = [blur(lab[..., k], 2.6) for k in (1, 2)]
    return np.float32(L), ab[0], ab[1]


def smooth(t):
    return t * t * (3 - 2 * t)


def lines(L, ppm, ground=None, reach=0.03):
    """The pale lines drawn in the glaze, 0 to 1. Only the ground sets the measure for them."""
    w = np.ones_like(L) if ground is None else np.float32(ground)
    even = lambda a, s: blur(a * w, s) / (blur(w, s) + 1e-3)
    d = (blur(L, 0.8) - even(L, reach * ppm)) * w
    d /= even(d * d, 0.12 * ppm) ** 0.5 + 1.2
    return smooth(np.clip(d * 0.62 + 0.12, 0, 1))


def strokes(a, ppm, ground, long=0.05, wide=0.0034):
    """The same lines where the grain breaks them up: each point takes the best of 16 short
    strokes laid through it, so a petal stays one line. Nothing is joined that the plate parts by
    more than half a stroke."""
    L = np.float32(cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)[..., 0])
    B = np.float32(cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)[..., 2])
    # The lines are pale and yellow, the glaze dark and blue.
    w = np.float32(ground)
    even = lambda q, s: blur(q * w, s) / (blur(w, s) + 1e-3)
    q = 0
    for t in (L, B):
        d = (t - even(t, 0.03 * ppm)) * w
        q = q + d / (even(d * d, 0.12 * ppm) ** 0.5 + 1)
    n = round(long * ppm) | 1
    v, u = np.mgrid[:n, :n] - n // 2
    best = np.full(L.shape, -9, np.float32)
    for k in range(16):
        c, r = np.cos(k * np.pi / 16), np.sin(k * np.pi / 16)
        across, along = (-r * u + c * v) / (wide * ppm), (c * u + r * v) / (n / 4)
        g = np.exp(-(along**2)) * (np.exp(-(across**2) / 2) - 0.5 * np.exp(-(across**2) / 8))
        g -= g.mean()
        best = np.maximum(best, cv2.filter2D(q, -1, np.float32(g / np.abs(g).sum())))
    best /= even(best * best, 0.15 * ppm) ** 0.5 + 1e-3
    return smooth(np.clip(best * 0.75 - 0.35, 0, 1)) * w


def dome(mask, wide):
    d = np.minimum(cv2.distanceTransform(np.uint8(mask), cv2.DIST_L2, 5) / wide, 1)
    return np.sqrt(np.maximum(0, 1 - (1 - d) ** 2))


def save(name, h, metres, colour, mask=None):
    ppm = h.shape[1] / metres
    gy, gx = np.gradient(h * ppm)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    more = {} if mask is None else {'mask': np.uint8(mask)}
    np.savez(out / f'{name}.npz', h=np.float32(h), n=np.float32(n), metres=metres, **more)
    c = cv2.cvtColor(np.clip(colour, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(out / f'{name}-colour.png'), c)
    light = np.clip(n @ np.array([0.45, 0.6, 0.66]), 0, 1)[..., None] * 1.3
    cv2.imwrite(str(out / f'{name}-check.jpg'), np.vstack([c, np.clip(c * light, 0, 255).astype(np.uint8)]))
    print(name, h.shape, f'{metres:.3f} x {h.shape[0] / ppm:.3f} m')


def paint(L, line, blue, ppm, tone=0.55):
    """Colours of the sunlit plates, with the light and dark of this one."""
    local = L / np.maximum(blur(L, 0.2 * ppm), 8)
    glaze = GLAZE * (1 - line[..., None]) + LINE * line[..., None]
    c = OCHRE * (1 - blue[..., None]) + glaze * blue[..., None]
    return c * np.clip(1 + tone * (local - 1), 0.6, 1.25)[..., None]


def soften(points, times=2):
    """Cut the corners of a traced outline, so that it runs as a curve."""
    p = np.array(points, float)
    for _ in range(times):
        q = np.roll(p, -1, 0)
        p = np.stack([p * 0.82 + q * 0.18, p * 0.18 + q * 0.82], 1).reshape(-1, 2)
    return p


def outline(a, traced, ppm):
    """The edge of the figures as the plate has it, looked for within 14 mm of the traced one."""
    near = lambda m, d: cv2.morphologyEx(m, d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(0.014 * ppm) + 1,) * 2))
    L, A, B = quiet(a, 12)
    L = L / np.maximum(blur(L, 0.35 * ppm), 8) * 120
    seen = np.dstack([blur(L, 2.5), np.clip(128 + (A - 128) * 4, 0, 255), np.clip(128 + (B - 128) * 4, 0, 255)])
    m = np.where(traced > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    m[near(traced, cv2.MORPH_ERODE) > 0] = cv2.GC_FGD
    m[near(traced, cv2.MORPH_DILATE) == 0] = cv2.GC_BGD
    cv2.grabCut(np.clip(seen, 0, 255).astype(np.uint8), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    m = np.float32((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD))
    return np.uint8(blur(m, 0.007 * ppm) > 0.5)


def figures(name, a, ppm, parts, frame=0.012, edge=0.012):
    """Figures cut as flat layers before a glazed ground, with an edge that turns over in `edge`
    metres. The plates show level faces, dark lines where one layer ends over another, and no
    features on the heads. parts are outlines traced on the plate laid flat, in its pixels, from
    the back to the front."""
    k = 2
    a = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    ppm *= k
    L, _, _ = quiet(a)
    L = L / np.maximum(blur(L, 0.35 * ppm), 8) * 120
    H, W = L.shape
    part = np.zeros((H, W), np.int32)
    for i, points in enumerate(parts):
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.int32(np.round(soften(points) * k * 16))], 1, cv2.LINE_8, 4)
        part[m > 0] = i + 1
    e = round(frame * ppm)
    inner = np.zeros((H, W), np.uint8)
    inner[e:-e, e:-e] = 1
    body = outline(a, np.uint8(part > 0), ppm) * inner
    # Every point of the bodies belongs to the traced part nearest to it, so parts meet at a seam.
    _, near = cv2.distanceTransformWithLabels(np.uint8(part == 0), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    name_of = np.zeros(near.max() + 1, np.int32)
    name_of[near[part > 0]] = part[part > 0]
    part = name_of[near] * body
    form = np.zeros((H, W), np.float32)
    for i in range(1, len(parts) + 1):
        m = np.uint8(part == i)
        form += (0.007 * dome(m, edge * ppm) + 0.003 * ((i - 1) % 3)) * m
    form = blur(form, 0.0012 * ppm) + 0.012 * dome(body, 0.012 * ppm)
    line = strokes(a, ppm, 1 - cv2.dilate(body, np.ones((9, 9), np.uint8)))
    # Seams and folds are dark lines on the bodies. The roughcast there is finer than the grain.
    cut = blur(L, 1.6) - blur(L, 0.05 * ppm)
    cut = np.clip(-cut / (np.percentile(-cut[body > 0], 99) + 1) - 0.2, 0, 0.8) * dome(body, 0.02 * ppm)
    rough = np.random.default_rng(5).standard_normal((H, W))
    rough = blur(rough, 1.6) / blur(rough, 1.6).std()
    h = 0.012 + 0.003 * line * (1 - body) + (form - 0.003 * cut + 0.00035 * rough) * body
    h[inner == 0] = 0.021
    line[inner == 0] = 0
    save(name, blur(h, 1.1), W / ppm, paint(L, line, blur(1 - body, 0.8), ppm))


def pair():
    """Two porters on the slanting wall, in kilts, seen on A47995."""
    a = flat('A47995', (19.8, 13.5), (-1.8, -1.7), 0.455, 1.86, 2.69, 4.475, 420)
    figures('pair', a, 420, [
        [(8, 57), (72, 56), (80, 95), (97, 160), (145, 155), (145, 205), (90, 209), (55, 203), (49, 185), (51, 75), (40, 71)],
        [(115, 208), (143, 205), (143, 293), (120, 285), (110, 270), (113, 240)],
        [(90, 466), (132, 476), (135, 500), (142, 560), (138, 640), (138, 672), (60, 671), (57, 664), (95, 645), (103, 635), (95, 575), (85, 510)],
        [(160, 484), (212, 480), (240, 510), (262, 550), (287, 580), (289, 650), (270, 645), (255, 600), (215, 555), (180, 515)],
        [(143, 299), (248, 297), (256, 340), (256, 395), (265, 452), (240, 468), (200, 483), (160, 488), (130, 478), (88, 455), (95, 435), (123, 405), (125, 365), (132, 330)],
        [(187, 100), (186, 75), (195, 62), (210, 56), (255, 57), (264, 80), (266, 105), (255, 130), (240, 143), (232, 154), (175, 154), (178, 125)],
        [(147, 155), (175, 149), (232, 149), (257, 153), (262, 200), (266, 270), (245, 292), (210, 301), (175, 303), (143, 300), (146, 220)],
        [(262, 165), (300, 162), (347, 160), (347, 208), (300, 213), (264, 205)],
        [(305, 215), (332, 213), (332, 292), (310, 285), (295, 278), (302, 245)],
        [(286, 450), (325, 466), (337, 474), (332, 500), (332, 600), (330, 671), (255, 671), (252, 665), (275, 650), (285, 640), (285, 570), (283, 520), (278, 485)],
        [(362, 480), (420, 474), (440, 515), (460, 560), (480, 590), (492, 610), (480, 630), (478, 672), (460, 672), (462, 655), (452, 620), (410, 560), (375, 515)],
        [(328, 297), (432, 295), (445, 335), (446, 400), (455, 450), (440, 465), (400, 480), (350, 482), (330, 470), (288, 452), (300, 430), (315, 400), (316, 345)],
        [(300, 200), (302, 165), (305, 110), (305, 85), (315, 65), (335, 55), (380, 57), (395, 80), (402, 115), (406, 153), (347, 160), (342, 200)],
        [(345, 158), (400, 149), (445, 152), (452, 200), (460, 250), (462, 275), (430, 297), (390, 301), (345, 299), (328, 297), (333, 240), (344, 205)],
        [(453, 162), (480, 158), (488, 158), (488, 120), (497, 80), (500, 55), (555, 53), (562, 60), (530, 66), (532, 110), (532, 185), (525, 200), (480, 211), (453, 208)],
    ], edge=0.035)


def three():
    """Three women with raised arms over the loggia, seen on A47987S."""
    a = flat('A47987S', (19.8, 16.31), (0, -1), 0.0, 2.19, 3.5, 4.485, 420)
    figures('three', a, 420, [
        [(14, 5), (50, 0), (88, 4), (92, 50), (102, 100), (128, 103), (128, 147), (62, 143), (55, 120), (53, 14), (30, 14)],
        [(150, 224), (277, 228), (283, 260), (288, 330), (293, 402), (118, 402), (135, 350), (142, 290)],
        [(190, 60), (195, 30), (215, 8), (260, 3), (285, 15), (288, 40), (275, 75), (255, 102), (190, 102)],
        [(110, 102), (185, 97), (255, 96), (300, 106), (300, 150), (295, 205), (275, 228), (235, 236), (190, 235), (150, 226), (125, 205), (132, 150), (110, 146)],
        [(405, 238), (518, 239), (525, 300), (535, 402), (392, 402), (345, 368), (372, 355), (392, 310), (400, 260)],
        [(298, 15), (360, 12), (360, 60), (364, 112), (290, 112), (293, 60)],
        [(292, 105), (410, 106), (405, 157), (300, 151)],
        [(408, 50), (415, 25), (435, 8), (480, 3), (498, 20), (500, 45), (495, 80), (487, 108), (425, 108), (412, 75)],
        [(395, 107), (425, 97), (490, 103), (555, 110), (635, 105), (635, 155), (545, 158), (545, 220), (518, 240), (460, 242), (405, 238), (395, 205), (375, 158)],
        [(650, 236), (700, 240), (762, 238), (768, 300), (765, 402), (610, 402), (628, 350), (635, 290)],
        [(558, 18), (620, 10), (628, 30), (628, 70), (634, 112), (553, 112), (553, 50)],
        [(632, 50), (640, 25), (660, 10), (700, 5), (722, 20), (735, 55), (730, 85), (715, 106), (665, 106), (640, 75)],
        [(838, 12), (905, 2), (905, 10), (872, 17), (875, 60), (880, 110), (880, 147), (828, 148), (835, 60)],
        [(632, 107), (680, 101), (745, 94), (775, 101), (835, 104), (835, 148), (785, 150), (790, 200), (798, 225), (760, 240), (700, 243), (660, 235), (632, 222), (632, 155)],
    ])


def repeat():
    """One repeat of the flowers over the windows. The same mould was pressed again and again, so
    every place where the sun reaches it on A47995 is laid over the others."""
    ppm = 700
    views = []
    for z in (6.95, 8.82, 10.7):
        a = flat('A47995', (17.95, z), (-1, -1), 0.05, 1.0, 2.325, 2.95, ppm)
        g = quiet(a, 5)[0]
        W = g.shape[1]
        lit = np.clip((blur(g, 24) - 34) / 30, 0, 1) ** 2
        d = blur(g, 1.4) - blur(g, 26)
        # Fading to the sides leaves no seam where one copy ends.
        lit *= np.clip(np.minimum(np.arange(W), np.arange(W)[::-1]) / 70, 0.02, 1)[None]
        views.append((d / (blur(d * d, 40) ** 0.5 + 2), lit))
    d, lit = views[0]
    H, W = d.shape

    def agree(a, wa, b, wb, dx, dy):
        """Likeness of a to b moved by dx, dy."""
        m = np.float32([[1, 0, dx], [0, 1, dy]])
        b, wb = (cv2.warpAffine(q, m, (W, H)) for q in (b, wb))
        w = wa * wb
        return (w * a * b).sum() / ((w * a * a).sum() * (w * b * b).sum() + 1) ** 0.5 if w.sum() > 9000 else 0

    period = max(range(270, 360), key=lambda t: agree(d, lit, d, lit, t, 0))
    print('repeat', period / ppm, 'm, likeness', round(agree(d, lit, d, lit, period, 0), 2))
    total, count = np.zeros((H, period)), np.full((H, period), 1e-3)
    for q, w in views:
        coarse = max(((agree(d, lit, q, w, x, y), x, y) for x in range(-period // 2, period // 2 + 1, 6) for y in range(-24, 25, 6)))
        best = max(((agree(d, lit, q, w, x, y), x, y) for x in range(coarse[1] - 6, coarse[1] + 7, 2) for y in range(coarse[2] - 6, coarse[2] + 7, 2)))
        print('  copy fits', [round(float(k), 2) for k in best])
        if best[0] < 0.25:
            continue
        for turn in range(-3, 4):
            m = np.float32([[1, 0, best[1] + turn * period], [0, 1, best[2]]])
            total += cv2.warpAffine(q * w, m, (period, H))
            count += cv2.warpAffine(w, m, (period, H))
    return total / count, count, ppm


def frieze():
    """The moulded flowers in lengths for a short face, for the long one behind the column and,
    four repeats round, for the column itself."""
    t, _, ppm = repeat()
    even = blur(t, 40)
    t = (t - even) / (blur((t - even) ** 2, 60) ** 0.5 + 0.05)
    # No plate shows the top 3 cm, which lie in the shadow of the ceiling: the wall above is plain.
    H, P = t.shape
    top = round(0.05 * ppm)
    ramp = np.clip((np.arange(H) - top) / 24, 0, 1)[:, None]
    for name, wide in (('frieze', 1.33), ('frieze-long', 2.87), ('ring', 4 * P / ppm)):
        W = round(wide * ppm)
        q = np.tile(t, (1, W // P + 3))[:, P // 3:P // 3 + W]
        ridge = smooth(np.clip(q * 0.42 + 0.42, 0, 1)) * ramp
        soft = blur(ridge, 5)
        c = np.array((60, 64, 98)) * (1 - ridge[..., None]) + np.array((158, 149, 150)) * ridge[..., None]
        h = blur(0.006 + 0.012 * soft + 0.006 * ridge, 1)
        save(name, h, wide, c)
        if name == 'ring':
            # The lower ring of the column is not so high.
            low = round(0.402 * ppm)
            save('ring-low', h[-low:], wide, c[-low:])


def letters():
    """The glaze behind the letters LA MAISON DE TOUS. A47995 is sharp from the right, A47987S from the left."""
    ppm, z0, wide, low, high = 420, 4.47, 6.3, 3.2, 3.96
    views = [flat(p, (18.14, z0 + wide), (0, -1), 0, wide, low, high, ppm) for p in ('A47995', 'A47987S')]
    L = [quiet(v)[0] for v in views]
    L = [q / np.maximum(blur(q, 0.6 * ppm), 8) * 120 for q in L]
    H, W = L[0].shape
    # On this plane the two agree to 3 mm, so they can be joined as they are.
    share = smooth(np.clip((np.arange(W) / ppm - 1.9) / 0.5, 0, 1))[None]
    L = L[1] * (1 - share) + L[0] * share
    # The glazed grounds between and inside the letters, traced on the two plates laid flat.
    grounds = [
        [(2, 13), (59, 13), (59, 298), (2, 298)],
        [(107, 13), (288, 13), (222, 298), (199, 298), (199, 258), (107, 258)],
        [(310, 132), (332, 227), (283, 227)], [(277, 261), (344, 261), (354, 299), (267, 299)],
        [(329, 13), (494, 13), (494, 299), (402, 299)],
        [(545, 13), (633, 13), (590, 155)], [(541, 158), (541, 299), (587, 299)], [(634, 158), (634, 299), (591, 299)],
        [(680, 13), (766, 13), (700, 299), (678, 299)],
        [(786, 145), (810, 224), (766, 224)], [(757, 263), (822, 263), (832, 299), (746, 299)],
        [(804, 13), (895, 13), (893, 299), (878, 299)],
        [(940, 14), (958, 14), (955, 113), (1044, 113), (1040, 260), (953, 261), (950, 300), (938, 300)],
        [(1002, 54), (1091, 54), (1091, 14), (1109, 14), (1100, 300), (1083, 300), (1088, 80), (1002, 80)],
        [(1152, 54), (1205, 54), (1197, 260), (1146, 260)], [(1247, 14), (1264, 14), (1264, 300), (1244, 300)],
        [(1305, 54), (1361, 54), (1361, 118)], [(1308, 119), (1361, 195), (1361, 300), (1306, 300)],
        [(1404, 14), (1552, 14), (1552, 300), (1402, 300)],
        [(1596, 56), (1658, 56), (1657, 260), (1595, 260)], [(1702, 14), (1719, 14), (1720, 300), (1702, 300)],
        [(1762, 55), (1825, 55), (1825, 15), (1934, 15), (1934, 55), (1989, 55), (1993, 300),
         (1865, 300), (1864, 261), (1762, 261), (1762, 138), (1825, 138), (1825, 97), (1762, 97)],
        [(2034, 55), (2086, 55), (2086, 15), (2104, 15), (2107, 300), (2038, 300)],
        [(2149, 55), (2194, 55), (2200, 260), (2153, 260)], [(2239, 15), (2257, 15), (2262, 300), (2244, 300)],
        [(2301, 15), (2349, 15), (2353, 260), (2307, 260)],
        [(2392, 15), (2408, 15), (2410, 113), (2497, 113), (2499, 260), (2413, 260), (2414, 300), (2396, 300)],
        [(2454, 55), (2540, 55), (2540, 15), (2636, 15), (2636, 300), (2543, 300), (2540, 80), (2454, 80)],
    ]
    body = np.ones((H, W), np.uint8)
    cv2.fillPoly(body, [np.int32(g) for g in grounds], 0)
    oval = lambda d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))
    line = lines(L, ppm, 1 - cv2.dilate(body, oval(7))) * (1 - body)
    # The letters themselves are cut in the wall, see lettering() in src/places/albert/tousShell.ts.
    save('letters', blur(0.004 + 0.002 * line, 0.9), wide, paint(np.where(body > 0, 90, L), line, np.ones_like(L), ppm, 0.35))


if __name__ == '__main__':
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(exist_ok=True, parents=True)
    for piece in sys.argv[3:] or ['pair', 'three', 'frieze', 'letters']:
        globals()[piece]()
