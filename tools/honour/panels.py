"""Heights for the three carved panels of the Porte d'honneur.

  python panels.py plates-directory out-directory

Reads <name>-flat.png, the straightened and sharpened plates, on a grid of
1392 by 700. Writes <name>.npz for tools/sculpture/panel.py, and <name>-tone.png,
which `--shade directory` then multiplies into the finished occlusion maps.

The normal estimate of tools/sculpture/relief.py reads these small plates as
flat pictures, so every limb and garment is outlined by hand over the plate and
rounded from its own edge. The plate's tone then adds the folds and joints.
Only the craftsmen, whose plate averages four views, also use the estimate.
"""
import os, sys
import cv2, numpy as np

W, H, metres = 1392, 700, 3.5
px = metres / W
E = 'ellipse'
L = 'line'
# (level in mm, roundness in mm, outline). An outline is a polygon, an ellipse
# (x, y, half width, half height) or a line of a given half width.
dance = [
    (4, 14, E, (60, 62, 55, 44)), (4, 16, E, (200, 50, 46, 46)), (8, 22, E, (360, 55, 32, 45)),
    (3, 14, [(0, 112), (60, 98), (130, 108), (170, 148), (60, 188), (20, 182), (0, 200)]),
    (0, 16, [(0, 420), (20, 430), (35, 470), (30, 530), (15, 600), (0, 640)]),
    (4, 14, [(5, 310), (25, 310), (42, 380), (38, 415), (20, 390)]),
    (14, 30, E, (83, 617, 70, 67)),
    (2, 22, [(50, 305), (150, 305), (158, 350), (140, 440), (130, 540), (95, 540), (80, 440), (65, 400)]),
    (8, 26, [(200, 305), (300, 300), (290, 340), (250, 430), (225, 500), (205, 650), (170, 660), (165, 580), (150, 490), (165, 400)]),
    (2, 20, [(405, 420), (440, 330), (455, 280), (465, 330), (455, 500), (480, 692), (350, 692), (345, 560), (340, 530), (375, 480)]),
    (18, 32, [(320, 330), (350, 285), (405, 275), (420, 300), (405, 370), (385, 420), (340, 480), (310, 570), (300, 692), (230, 692), (228, 620), (245, 540), (250, 480), (285, 400)]),
    (14, 24, [(330, 215), (420, 175), (450, 180), (455, 220), (400, 260), (330, 285)]),
    (18, 24, [(370, 110), (400, 95), (455, 110), (465, 150), (445, 180), (400, 180), (340, 190), (300, 165), (305, 140), (340, 120)]),
    (18, 20, [(10, 240), (30, 215), (60, 195), (180, 160), (240, 110), (280, 95), (295, 115), (250, 160), (160, 200), (50, 235), (20, 260)]),
    (20, 18, [(110, 245), (180, 210), (280, 180), (300, 195), (230, 230), (140, 260)]),
    (16, 8, [(0, 278), (170, 265), (175, 272), (0, 292)]),
    (6, 18, [(180, 270), (230, 250), (300, 250), (305, 285), (180, 292)]),
    (2, 12, [(455, 150), (490, 160), (500, 230), (470, 270), (455, 390), (438, 390), (452, 260)]),
    # First dancer, holding up her drapery.
    (0, 10, [(650, 130), (700, 120), (760, 150), (770, 240), (735, 300), (700, 420), (690, 690), (655, 690), (650, 330), (630, 280)]),
    (20, 34, [(525, 300), (555, 270), (590, 268), (615, 290), (635, 340), (642, 430), (640, 560), (628, 692), (512, 692), (500, 560), (498, 430), (508, 360)]),
    (18, 26, [(550, 162), (598, 158), (608, 200), (603, 256), (550, 260), (543, 205)]),
    (30, 16, L, 11, [(600, 160), (614, 222), (638, 254), (664, 215), (672, 162)]),
    (14, 18, L, 17, [(530, 28), (490, 95), (516, 132), (552, 160)]),
    (4, 10, L, 9, [(530, 26), (610, 14), (700, 24)]),
    (16, 22, E, (572, 122, 28, 30)),
    (6, 16, [(538, 96), (590, 68), (690, 52), (692, 92), (640, 118), (600, 104), (560, 98)]),
    # Second dancer.
    (4, 14, [(890, 92), (960, 58), (1000, 90), (980, 160), (910, 175), (888, 140)]),
    (20, 34, [(775, 310), (885, 322), (890, 400), (885, 520), (870, 692), (730, 692), (722, 560), (725, 480), (745, 400)]),
    (30, 10, L, 9, [(778, 286), (830, 292), (880, 314)]),
    (18, 26, [(806, 180), (845, 160), (884, 166), (892, 278), (800, 276)]),
    (30, 14, L, 12, [(878, 172), (884, 250), (898, 274), (930, 200)]),
    (16, 18, L, 17, [(780, 38), (796, 110), (816, 156)]),
    (10, 12, L, 11, [(776, 26), (880, 22), (985, 46)]),
    (18, 24, E, (858, 92, 27, 42)),
    (4, 14, [(915, 186), (945, 180), (970, 260), (946, 300), (940, 400), (912, 410), (910, 285)]),
    # The seated player and the instrument.
    (8, 20, [(1020, 190), (1060, 165), (1160, 165), (1185, 200), (1175, 280), (1020, 290)]),
    (18, 20, [(1205, 185), (1250, 170), (1265, 200), (1235, 280), (1205, 270)]),
    (12, 26, [(1270, 200), (1330, 155), (1365, 170), (1365, 280), (1280, 285)]),
    (10, 18, [(1240, 130), (1330, 100), (1340, 130), (1290, 165), (1240, 170)]),
    (10, 26, E, (1270, 58, 40, 46)),
    (16, 12, [(992, 300), (1340, 290), (1335, 318), (1100, 325), (1005, 352), (992, 340)]),
    (14, 38, [(1010, 385), (1080, 350), (1200, 335), (1310, 335), (1350, 345), (1290, 400), (1270, 500), (1180, 560), (1090, 590), (960, 592), (925, 575), (915, 545), (930, 500)]),
    (18, 20, [(1275, 440), (1300, 400), (1370, 360), (1374, 440), (1340, 490), (1310, 500)]),
    (18, 16, E, (1355, 330, 17, 22)),
    (14, 10, [(1283, 500), (1305, 500), (1310, 692), (1283, 692)]),
    (6, 22, [(1310, 560), (1350, 550), (1366, 600), (1362, 670), (1310, 690)]),
    (6, 22, [(1210, 580), (1250, 555), (1272, 580), (1267, 660), (1215, 685)]),
    (4, 14, [(885, 580), (950, 605), (955, 640), (890, 635)]), (2, 12, [(960, 605), (1020, 610), (1040, 640), (960, 640)]),
    (12, 14, [(1045, 625), (1080, 610), (1112, 624), (1060, 645)]), (12, 16, [(1105, 635), (1150, 600), (1200, 575), (1190, 620), (1130, 642)]),
    (16, 8, [(877, 650), (1190, 655), (1195, 680), (877, 690)]),
]
k = W / 1176
seven = [
    (6, 18, E, (60, 84, 20, 38)),
    (12, 26, [(22, 150), (60, 118), (100, 118), (130, 145), (182, 338), (170, 348), (118, 240), (134, 338), (80, 362), (50, 290), (20, 220)]),
    (10, 20, [(72, 366), (102, 366), (98, 582), (60, 582)]), (14, 20, [(110, 366), (150, 380), (150, 582), (110, 582)]),
    (4, 10, [(160, 390), (216, 390), (216, 582), (160, 582)]), (22, 10, L, 9, [(82, 356), (180, 372), (270, 350), (356, 344)]),
    (12, 24, E, (285, 66, 26, 46)),
    (16, 28, [(240, 150), (270, 122), (297, 160), (297, 260), (282, 320), (292, 460), (245, 445), (245, 330), (235, 220)]),
    (14, 20, [(250, 462), (292, 462), (286, 582), (250, 582)]), (10, 18, [(300, 440), (326, 430), (321, 582), (292, 582)]),
    (26, 14, [(290, 360), (356, 360), (356, 390), (290, 380)]), (6, 18, [(318, 205), (340, 222), (350, 312), (312, 330), (297, 318)]),
    (14, 20, E, (482, 80, 17, 38)),
    (14, 22, [(445, 165), (490, 135), (495, 200), (482, 285), (428, 278), (435, 220)]),
    (28, 14, L, 12, [(476, 146), (482, 206), (456, 240), (388, 212)]),
    (16, 28, [(425, 285), (470, 285), (465, 400), (446, 450), (450, 582), (395, 582), (392, 460)]), (8, 20, [(470, 390), (482, 582), (445, 582), (440, 440)]),
    (14, 20, E, (640, 78, 20, 38)),
    (14, 20, [(602, 190), (640, 128), (647, 190), (625, 256), (592, 250)]),
    (28, 13, L, 10, [(640, 140), (612, 236), (508, 228)]),
    (16, 30, [(590, 255), (625, 255), (636, 400), (630, 582), (555, 582), (560, 430)]),
    (14, 20, E, (775, 74, 16, 44)),
    (14, 22, [(718, 135), (780, 112), (795, 140), (772, 275), (728, 275)]),
    (28, 12, L, 10, [(784, 126), (766, 232), (670, 220)]),
    (16, 28, [(726, 278), (770, 278), (773, 582), (715, 582), (715, 430)]), (4, 14, [(700, 295), (722, 278), (712, 582), (690, 420)]),
    (12, 24, E, (850, 80, 25, 46)),
    (16, 30, [(832, 138), (858, 160), (862, 260), (902, 350), (897, 445), (850, 462), (822, 380), (822, 220)]),
    (10, 20, [(864, 152), (890, 128), (914, 145), (914, 185), (890, 232), (872, 200)]),
    (12, 20, [(855, 466), (895, 452), (900, 582), (855, 582)]), (8, 16, [(905, 466), (936, 466), (936, 582), (910, 582)]),
    (24, 12, L, 11, [(850, 290), (890, 344), (995, 348)]), (4, 10, [(950, 365), (1000, 365), (1000, 582), (950, 582)]),
    (6, 16, [(930, 172), (950, 222), (956, 330), (905, 335), (905, 240)]),
    (14, 20, E, (1015, 88, 17, 40)),
    (24, 18, [(990, 138), (1086, 140), (1086, 170), (992, 172)]), (14, 14, L, 11, [(1080, 150), (1148, 104), (1152, 50)]),
    (14, 20, [(1010, 178), (1066, 178), (1066, 222), (1035, 242), (1008, 215)]),
    (16, 30, [(1040, 240), (1070, 240), (1098, 350), (1095, 582), (1015, 582), (1020, 350)]),
    (4, 10, [(1110, 360), (1166, 360), (1166, 582), (1110, 582)]),
]


def scaled(parts, s):
    out = []
    for a, b, *rest in parts:
        if rest[0] == E:
            rest = [E, tuple(v * s for v in rest[1])]
        elif rest[0] == L:
            rest = [L, rest[1] * s, [(x * s, y * s) for x, y in rest[2]]]
        else:
            rest = [[(x * s, y * s) for x, y in rest[0]]]
        out.append((a, b, *rest))
    return out


def smooth(pts, closed):
    """A curve through the points, cutting each corner twice."""
    p = np.float32(pts)
    for _ in range(3):
        q = np.roll(p, -1, 0) if closed else p[1:]
        o = p if closed else p[:-1]
        c = np.stack([o * 0.75 + q * 0.25, o * 0.25 + q * 0.75], 1).reshape(-1, 2)
        p = c if closed else np.vstack([p[:1], c, p[-1:]])
    return p


def raise_part(h, level, round_, kind, *rest):
    m = np.zeros((H * 2, W * 2), np.uint8)
    if kind == E:
        x, y, a, b = rest[0]
        cv2.ellipse(m, (round(x * 2), round(y * 2)), (round(a * 2), round(b * 2)), 0, 0, 360, 255, -1)
    elif kind == L:
        cv2.polylines(m, [np.int32(smooth(rest[1], False) * 2)], False, 255, round(rest[0] * 4))
    else:
        cv2.fillPoly(m, [np.int32(smooth(kind, True) * 2)], 255)
    d = cv2.distanceTransform(m, cv2.DIST_L2, 5) / 2
    r = max(4, min(d.max(), 60))
    t = np.clip(d / r, 0, 1)
    dome = level + 6 + (round_ - 6) * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
    z = np.where(m > 0, dome, 0).astype(np.float32)
    return np.maximum(h, cv2.resize(z, (W, H), interpolation=cv2.INTER_AREA))


def tone_detail(view, fine=1.2, broad=16):
    g = cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    b = lambda s: cv2.GaussianBlur(g, (0, 0), s)
    spread = np.sqrt(cv2.GaussianBlur((g - b(40)) ** 2, (0, 0), 60)) + 0.03
    return np.clip((b(fine) - b(broad)) / spread, -1.6, 1.2)


def smoothstep(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def from_plate(view, parts, estimates):
    """The outlines give the roundness, the plate gives every edge.

    Light falls on what stands forward and the hollows between are dark, so a
    form keeps its height only where the evenly lit plate is pale.
    """
    dome = np.zeros((H, W), np.float32)
    for part in parts:
        dome = raise_part(dome, *part)
    on = cv2.GaussianBlur((dome > 1).astype(np.float32), (0, 0), 3)
    g = cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32)
    wide = lambda x: cv2.GaussianBlur(x, (0, 0), 90)
    even = cv2.GaussianBlur(g * wide(on) / np.maximum(wide(g * on), 1), (0, 0), 1.2)
    lit = smoothstep(even, 0.42, 0.92)
    h = 16 * lit + cv2.GaussianBlur(dome, (0, 0), 7) * (0.3 + 0.7 * lit)
    for file, gain in estimates:
        if os.path.exists(file):
            h = h + estimate(file) * gain
    return h


def estimate(file):
    """Heights in mm from saved normals."""
    sys.path.append(os.path.join(os.path.dirname(__file__), '../sculpture'))
    from relief import integrate, slopes
    n = cv2.resize(np.load(file), (W, H), interpolation=cv2.INTER_CUBIC)
    gx, gy = slopes(n, np.ones((H, W), np.float32), 0.12 * W)
    return np.clip(integrate(gx, gy) * px * 1000, -30, 45) * 0.8


if __name__ == '__main__':
    if sys.argv[1] == '--shade':
        from PIL import Image
        for name in ['trades', 'dance', 'seven']:
            file = f'public/sculpture/honour-{name}-shade.webp'
            shade = np.asarray(Image.open(file).convert('L')).astype(np.float32)
            tone = cv2.resize(cv2.imread(os.path.join(sys.argv[2], name + '-tone.png'), 0), shade.shape[::-1], interpolation=cv2.INTER_AREA)
            Image.fromarray((shade * tone / 255).astype(np.uint8)).convert('RGB').save(file, quality=84, method=6)
        sys.exit()
    folder, out = sys.argv[1:3]
    for name in sys.argv[3:] or ['trades', 'dance', 'seven']:
        view = cv2.imread(os.path.join(folder, name + '-flat.png'))
        if name == 'trades':
            h = estimate(os.path.join(folder, 'trades-f696.npy'))
        else:
            found = [(f'{name}-{c}.npy', 0.35) for c in (['c400'] if name == 'dance' else ['c400', 's520'])]
            h = from_plate(view, dance if name == 'dance' else scaled(seven, k), [(os.path.join(folder, f), g) for f, g in found])
        h = h + tone_detail(view) * 7
        h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 0.9) / 1000
        gy, gx = np.gradient(h, px)
        n = np.dstack([-gx, gy, np.ones_like(h)])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        np.savez(os.path.join(out, name + '.npz'), h=h, n=n.astype(np.float32), metres=metres)
        s = np.clip(n @ np.array([-0.45, 0.6, 0.66]), 0, 1) ** (1 / 2.2) * 235
        cv2.imwrite(os.path.join(out, name + '-check.png'), s.astype(np.uint8))
        # Dark hollows of the plate, to multiply into the occlusion map.
        g = cv2.GaussianBlur(cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.5)
        even = g / np.maximum(cv2.GaussianBlur(g, (0, 0), 110), 1)
        cv2.imwrite(os.path.join(out, name + '-tone.png'), (255 * (0.5 + 0.5 * smoothstep(even, 0.45, 1.05))).astype(np.uint8))
        print(name, np.percentile(h * 1000, [1, 50, 99]).round())
