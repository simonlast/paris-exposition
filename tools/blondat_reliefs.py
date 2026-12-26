"""Max Blondat's round reliefs on the halls of Sèvres, carved form by form from the plates.

A47088S, laid flat on the wall with the camera found for it, shows the boy of the air at 3.4 mm to a
pixel. The other three reliefs are too coarse on every plate to be carved this way and stay as drawn in
src/places/south/blondat.ts. The wall opens round him like torn paper. Every outline below is traced on that
picture, 750 by 1080 cells of 2.13 mm, and slides to the edge of its own shadow. The scalloped edges
and tips of the wings are the plate's. Quills between them, locks of hair and most of the face are
inferred, and so is the foot of the opening, behind the blue vase.

  python tools/blondat_reliefs.py air work [--check picture.png]
  python tools/sculpture/panel.py work/sevres-air.npz public/sculpture/sevres-air --faces 60000
      --far 5000 --map 2048 --back 0 --whole
"""
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
import nancy_frieze as carver  # noqa: E402
from plate_fit import project  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
K = 2
W, H = 750 * K, 1080 * K
METRES = 1.6
CELL = METRES / W
GROUND, WALL = 2.0, 9.0
carver.W, carver.H, carver.CELL = W, H, CELL
carver.there = lambda points: np.float64(points) * K

HOLES = [[(122, 295), (150, 250), (172, 202), (212, 178), (245, 148), (290, 145), (340, 127), (420, 148), (470, 192),
         (472, 225), (500, 238), (530, 292), (545, 340), (566, 395), (560, 450), (568, 500), (558, 560), (556, 617),
         (530, 650), (505, 700), (480, 760), (455, 810), (430, 875), (370, 905), (300, 885), (240, 845), (180, 800),
         (172, 770), (165, 730), (122, 700), (100, 640), (90, 600), (86, 548), (58, 532), (50, 480), (72, 420),
         (108, 372), (112, 335)]]
# The edges of the opening curl away from it, one leaf over the next.
LEAVES = [
    [(128, 285), (135, 225), (172, 202), (150, 250)],
    [(175, 200), (205, 150), (245, 147), (212, 178)],
    [(245, 147), (297, 118), (340, 126), (290, 145)],
    [(340, 126), (383, 118), (402, 132), (432, 150), (420, 148)],
    [(402, 132), (470, 150), (484, 188), (470, 192), (430, 152)],
    [(500, 238), (538, 230), (541, 288), (530, 292)],
    [(530, 292), (541, 288), (552, 315), (572, 340), (545, 340)],
    [(566, 395), (576, 425), (590, 470), (580, 520), (588, 580), (560, 560), (568, 500), (560, 450)],
]
# From the lowest to the highest: height in cm, swell in cm, outline, and how it is laid.
FORMS = [
    # Wings.
    (8.3, 2.2, [(122, 305), (150, 298), (180, 312), (215, 303), (240, 345), (262, 374), (300, 360), (300, 440),
                (275, 480), (235, 503), (190, 520), (120, 528), (80, 547), (48, 532), (44, 480), (68, 420), (106, 380),
                (140, 374), (126, 335)]),
    (8.3, 2.2, [(500, 262), (532, 295), (548, 340), (568, 395), (562, 440), (532, 465), (500, 470), (395, 468),
                (405, 420), (415, 360), (455, 345), (480, 310)]),
    # The small wings at the feet.
    (7.6, 1.6, [(340, 600), (352, 612), (375, 598), (410, 585), (440, 570), (450, 550), (480, 535), (512, 512),
                (530, 468), (500, 484), (420, 486), (395, 510), (365, 545), (350, 572)]),
    (7.6, 1.6, [(175, 755), (200, 766), (225, 750), (250, 745), (285, 720), (300, 695), (308, 670), (295, 652),
                (270, 668), (255, 690), (235, 695), (215, 710), (190, 725), (165, 738)]),
    # The boy: legs, body, arms, head.
    (11.2, 4.6, [(303, 338), (330, 325), (420, 335), (421, 370), (410, 430), (400, 475), (390, 512), (352, 545),
                 (300, 545), (243, 512), (262, 470), (290, 440), (300, 390)], 'join'),
    (10.0, 3.6, [(262, 468), (318, 480), (318, 520), (292, 556), (265, 577), (230, 605), (200, 638), (175, 643),
                 (158, 625), (160, 603), (185, 575), (215, 545), (240, 508)], 'join'),
    (10.7, 3.6, [(318, 480), (396, 484), (386, 515), (358, 560), (337, 590), (312, 625), (286, 655), (262, 666),
                 (245, 686), (228, 672), (238, 640), (255, 600), (278, 556), (300, 515)], 'join'),
    (10.4, 3.0, [(306, 356), (306, 310), (288, 275), (272, 235), (264, 214), (246, 209), (236, 200), (250, 183),
                 (268, 178), (290, 181), (300, 205), (318, 245), (338, 295), (356, 345), (335, 372)], 'join'),
    (10.0, 1.2, [(248, 206), (236, 206), (225, 199), (236, 193), (249, 192)]),
    (10.0, 1.2, [(252, 194), (243, 184), (239, 170), (248, 168), (262, 184)]),
    (10.0, 1.2, [(262, 186), (257, 172), (260, 160), (268, 160), (276, 183)]),
    (10.0, 1.2, [(275, 184), (276, 168), (283, 160), (289, 165), (288, 186)]),
    (10.0, 1.2, [(286, 200), (293, 182), (303, 176), (306, 184), (300, 210)]),
    (10.4, 3.0, [(392, 350), (415, 305), (440, 270), (465, 236), (482, 226), (499, 238), (496, 265), (478, 300),
                 (455, 335), (425, 368), (400, 385)], 'join'),
    (12.0, 4.6, [(330, 250), (345, 228), (375, 215), (405, 225), (425, 260), (424, 292), (408, 320), (390, 336),
                 (360, 334), (342, 306), (329, 275)]),
]

# Feathers fan out from a root to their tips. Tips, roots and the scalloped edges are on the plate;
# the quill lines between them follow from those.
FANS = {
    1: ((296, 462), [(290, 350), (238, 340), (200, 300), (150, 296), (106, 372), (62, 425), (42, 480), (52, 535), (115, 530),
                     (190, 520), (240, 505)]),
    2: ((408, 425), [(470, 300), (500, 255), (538, 305), (566, 365), (568, 415), (545, 462), (500, 472), (440, 470)]),
    3: ((352, 585), [(420, 480), (500, 478), (532, 470), (512, 514), (480, 537), (446, 562), (410, 588), (370, 606)]),
    4: ((296, 664), [(240, 690), (190, 722), (164, 740), (178, 757), (205, 768), (250, 748), (288, 722)]),
}


def drawn_round(points, soft):
    """A closed line through its points, as round as a limb."""
    q = np.float64(points) * K
    line = np.concatenate([np.linspace(a, b, 40, endpoint=False) for a, b in zip(q, np.roll(q, -1, 0))])
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[line, line[:1]], axis=0).T))]
    t = np.linspace(0, far[-1], int(far[-1]), endpoint=False)
    line = np.stack([np.interp(t, far, np.r_[line[:, i], line[:1, i]]) for i in (0, 1)], 1)
    return gaussian_filter1d(line, soft, axis=0, mode='wrap')


def lay(h, m, high, swell, join):
    """One rounded form over the heights h, in cm. A joined one flows into what it touches."""
    d = carver.inside(m)
    wide = d.max()
    t = np.clip(d / min(wide, 95), 0, 1)
    f = high - swell * (1 - np.sqrt(1 - (1 - t) ** 2))
    # Sides lean by a centimetre from top to foot, or their stone would be smeared down them.
    a = np.clip(d / 9, 0, 1)
    a = a * a * (3 - 2 * a)
    if join:
        # A smooth union: the crease between two parts of a body is a fillet.
        k = 1.4
        q = np.clip(0.5 + 0.5 * (f - h) / k, 0, 1)
        f = h * (1 - q) + f * q + k * q * (1 - q) * np.clip(d / 14, 0, 1)
    else:
        f = np.maximum(f, h)
    h[:] = np.where(d > 0, h * (1 - a) + f * a, h)


def fan(root, tips):
    """Heights in cm of the feathers of a wing, and how far out from the root each cell lies."""
    yy, xx = np.mgrid[:H, :W] / K
    dx, dy = xx - root[0], yy - root[1]
    turn = np.unwrap([np.arctan2(y - root[1], x - root[0]) for x, y in tips])
    length = np.hypot(*(np.float64(tips) - root).T)
    if turn[0] > turn[-1]:
        turn, length = turn[::-1], length[::-1]
    a = turn[0] - 0.6 + (np.arctan2(dy, dx) - turn[0] + 0.6) % (2 * np.pi)
    at = np.interp(a, turn, np.arange(len(turn)))
    reach = np.hypot(dx, dy) / np.interp(a, turn, length)
    out = np.zeros((H, W))
    # Long feathers, and a row of short ones over their roots.
    for count, near, far, high in ((1, 0.42, 9, 0.5), (2, 0.0, 0.52, 0.4)):
        u = (at * count + (0.5 if near == 0 else 0)) % 1
        blade = 1 - (2 * u - 1) ** 4 - 0.45 * u
        quill = -0.25 * np.exp(-(((u - 0.5) * reach * 30) ** 2) / 3)
        tip = 0.1 * (1 - (2 * u - 1) ** 2)
        on = np.clip((reach - near) * 14, 0, 1) * np.clip((far + tip - reach) * 26, 0, 1)
        out = out * (1 - on * (near == 0)) + on * (high * (blade + quill) + (0.35 if near == 0 else 0))
    return np.float32(out)


# Brow, eyes, nose, cheeks and mouth: x, y, reach across and down, and depth in cm. The plate shows no
# more than the dark of the brow and of one eye; the rest is a plain child's face, inferred.
# From the middle of the head.
FACE = [(-9, 16, 9, 5, -0.55), (18, 21, 8, 5, -0.55), (5, 9, 24, 4, 0.2), (6, 27, 5, 8, 0.55), (-13, 34, 9, 8, 0.3),
        (24, 36, 8, 8, 0.3), (6, 41, 9, 2, -0.3), (5, 51, 8, 5, 0.3)]
# Side of the door, the oval as it stands on the flat picture, the middle of the head, and the forms.
RELIEFS = {
    'air': dict(z=4.22, oval=(352, 500, 354, 503), head=(377, 275), holes=HOLES, leaves=LEAVES, forms=FORMS, fans=FANS),
}


def masks_head(masks):
    return np.float32(cv2.resize(masks[-1], (W, H), interpolation=cv2.INTER_AREA))


def plate(z0):
    """A47088S laid flat on the bowed front of the west hall, square on to the relief."""
    text = (ROOT / 'src/archive/surveys/locatedSurvey.ts').read_text()
    text = text[text.index("id: 'A47088S'") :][:900]
    cam = [float(re.search(rf'\b{n}: (-?[\d.]+)', text)[1]) for n in ('x', 'z', 'eye', 'yaw', 'pitch', 'roll', 'fov', 'shift')]
    cam[2] += 0.52 * 1.19  # The garden's floor.
    end, wide = 5.3, 9.95
    u, v = np.meshgrid((np.arange(W) + 0.5) / W * METRES - METRES / 2, METRES * H / W / 2 - (np.arange(H) + 0.5) * CELL)
    out = wide + 0.42 * (1 - (z0 / end) ** 2) + 0.84 * z0 / end**2 * u
    q = np.stack([-1.08 - 19.9 + out, 2.75 + v, 267.5 + z0 - u], -1)
    im = cv2.imread(str(ROOT / 'public/photos/A47088S.jpg'))
    p = project(cam, im.shape[1::-1], q.reshape(-1, 3)).reshape(H, W, 2).astype(np.float32)
    return cv2.remap(im, p[..., 0], p[..., 1], cv2.INTER_CUBIC)


def carve(name, check=None):
    blur, it = carver.blur, RELIEFS[name]
    view = plate(it['z'])
    tone = cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    # Autochrome grain is about a pixel of the plate, four cells here.
    soft = cv2.bilateralFilter(blur(tone, 3), 11, 0.09, 7)
    holes = [carver.snap(drawn_round(p, 9), 1 - soft, 5) for p in it['holes']]
    masks, lines = [], []
    for _, _, points, *_ in it['forms']:
        small = len(points) < 6
        c = drawn_round(points, 5 if small else 16)
        if not small:
            c = carver.snap(c, soft, 9)
        lines.append(c)
        masks.append(carver.filled(c))

    open_ = np.max([carver.filled(c) for c in holes], 0)
    far = carver.inside(1 - open_)
    side = np.clip(carver.inside(open_) / 9, 0, 1)
    h = np.float32(WALL + (GROUND - WALL) * side * side * (3 - 2 * side))
    # The wall sinks a little to the opening, and the leaves curl up over it.
    h -= np.where(far > 0, 1.1 * np.exp(-far / 26), 0)
    for leaf in it['leaves']:
        m = carver.filled(carver.outline(leaf, True))
        d = carver.inside(m)
        h = np.where((d > 0) & (far > 0), WALL + 0.55 * np.clip(d / 2, 0, 1) + 0.25 * np.exp(-far / 14), h)
    for k, (m, (high, swell, _, *more)) in enumerate(zip(masks, it['forms']), 1):
        if k in it['fans']:
            d = carver.inside(m)
            rise = high - swell * (1 - np.clip(d / 60, 0, 1)) ** 2 + 0.9 * fan(*it['fans'][k]) - 0.5
            h = np.where(d > 0, h + (np.maximum(rise, h) - h) * np.clip(d / 7, 0, 1), h)
        else:
            lay(h, m, high, swell, bool(more))
    rims = np.full((H, W), 255, np.uint8)
    for c in [*lines, *holes]:
        cv2.polylines(rims, [np.int32(np.round(c))], True, 0)
    clear = np.clip((cv2.distanceTransform(rims, cv2.DIST_L2, 5) - 6) / 12, 0, 1)
    even = soft * 0.62 / np.maximum(blur(soft, 60), 0.1)
    # What the light still shows on wings and body, broader than the grain of the plate.
    h += np.float32(0.5 * np.tanh((blur(even, 6) - blur(even, 22)) * 16) * clear * (h > 5) * (far == 0))
    yy, xx = np.mgrid[:H, :W] / K
    hx, hy = it['head']
    for x, y, wide, tall, deep in FACE:
        h += np.float32(1.5 * deep * np.exp(-(((xx - hx - x) / wide) ** 2) - ((yy - hy - y) / tall) ** 2))
    # Hair in short locks over the upper half of the head.
    hair = blur(masks_head(masks), 5) * np.clip((hy + 10 - yy) / 14, 0, 1)
    lock = np.sin(xx * 0.55 + 3 * np.sin(yy * 0.16)) * np.sin(yy * 0.42 + 2 * np.sin(xx * 0.21))
    h += np.float32(0.16 * lock * hair)

    h /= 100
    h = cv2.bilateralFilter(np.float32(h), 7, 0.004, 1.6)
    rng = np.random.default_rng(47088)
    for size, high in ((1.1, 0.00008), (3.5, 0.00018), (16, 0.0008)):
        g = blur(rng.standard_normal((H, W)), size)
        h += np.float32(high * g / g.std())
    # The clay ground behind is a warm buff in the plate, the stone nearly white.
    ground = np.clip(1 - (h * 100 - GROUND) / 3, 0, 1)[..., None]
    stain = 1 + 0.10 * np.clip(blur(rng.standard_normal((H, W)), 22) * 40, -1, 1)[..., None]
    light = np.clip(1 + 0.5 * (soft / np.maximum(blur(soft, 30), 0.05) - 1), 0.8, 1.1)[..., None]
    colour = np.float32((198, 204, 207)) * light * (1 - ground) + np.float32((158, 179, 194)) * stain * ground
    # Move the oval to the middle.
    cx, cy, a, b = it['oval']
    move = np.float32([[1, 0, (375 - cx) * K], [0, 1, (540 - cy) * K]])
    shift = lambda m, far_: cv2.warpAffine(m, move, (W, H), borderMode=cv2.BORDER_CONSTANT, borderValue=far_)
    h = shift(np.float32(h), WALL / 100)
    colour = shift(np.float32(colour), (198, 204, 207))
    # The thin line round the whole is the joint with the wall: past it the relief steps back behind.
    q = np.hypot((xx - 375) / a, (yy - 540) / b)
    line = (q - 0.99) * a * K
    h -= 0.0045 * np.clip(line / 3, 0, 1).astype(np.float32)
    colour *= 1 - 0.05 * np.clip(line / 3, 0, 1)[..., None]
    # The front of the hall is bowed.
    h -= np.float32(((xx - 375) * CELL * K) ** 2 / (2 * 33.4))
    keep = q < 1.025
    if check:
        gy, gx = np.gradient(h / CELL)
        n = np.stack([-gx, gy, np.ones_like(h)], 2)
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        lamp = np.array([0.35, 0.75, 0.56])
        lit = np.clip(n @ (lamp / np.linalg.norm(lamp)), 0, 1) * np.clip(1 + 10 * (h - blur(h, 14)), 0.3, 1.15)
        s = np.where(keep, 0.3 + 0.8 * lit, 0.1)[..., None] * colour
        v = shift(np.float32(view), (0, 0, 0)).astype(np.uint8)
        w = view.copy()
        for c in [*lines, *holes]:
            cv2.polylines(w, [np.int32(np.round(c))], True, (0, 0, 255), 2, cv2.LINE_AA)
        w = shift(np.float32(w), (0, 0, 0)).astype(np.uint8)
        cv2.imwrite(check, np.hstack([v, w, np.uint8(np.clip(s, 0, 255))])[::2, ::2])
    return h - h[keep].min(), keep, np.uint8(np.clip(colour, 0, 255))


if __name__ == '__main__':
    name, work = sys.argv[1:3]
    h, keep, colour = carve(name, sys.argv[4] if '--check' in sys.argv else None)
    np.savez(f'{work}/sevres-{name}.npz', h=h, metres=METRES, mask=keep, colour=colour)
    print('wall at', round(float(np.median(h[keep & (h > 0.07)])), 4))
