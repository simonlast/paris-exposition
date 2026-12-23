"""The two stucco casts of the bridge shops, solved from A47154 and Rol 753.

  python tools/sculpture/bridge_casts.py [check.jpg]

The front of each arch is one tile, repeated. Eight copies in A47154 are lined
up and averaged, which removes the grain without smoothing the carving. The
hanging panel on the wide piers is seen three times: once in A47154, whole but
from the side, and twice in Rol 753, square on but behind the hats. It is
drawn symmetrical, so its two halves are averaged as well.

The plates are too coarse for a filter to find the forms: the panel is 78
pixels wide in the better one. So the ribs, petals and leaves are read by eye
over the averaged plate, as lines with a width, and laid over each other in the
order the shadows show. The shadows between them come from the plate itself.

The normal estimator that relief.py uses reads both as flat paper. The heights
come from the light instead: a cut lies in shadow whichever way it runs, and a
face turned to the light is brighter. One view fixes the drawing and not the
depth, so the depths below are estimates, about those of the L'Acropole panel.

Writes src/bridgeCasts.ts, one byte per grid point, and a normal and a shade
map for each in public/sculpture. The shade is the photograph's local tone.
"""
import base64, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from arch_flowers import flowers

FULL = 'public/photos/full/'
P, Q, K = 230, 260, 3  # tile in rectified pixels, and how finely it is sampled
TILE = 960, 980  # mm
W, H = P * K, Q * K


def blur(q, s, wrap=False):
    q = q.astype(np.float32)
    if not wrap:
        return cv2.GaussianBlur(q, (0, 0), s)
    p = int(min(4 * s + 4, *q.shape))
    return cv2.GaussianBlur(np.pad(q, p, mode='wrap'), (0, 0), s)[p:-p, p:-p]


def along(q, length=17, wrap=False):
    """Average each point along its own edge, so grain goes and arrises stay."""
    p = 40
    z = np.pad(q, p, mode='wrap' if wrap else 'edge').astype(np.float32)
    s = cv2.GaussianBlur(z, (0, 0), 2)
    gx, gy = cv2.Sobel(s, cv2.CV_32F, 1, 0), cv2.Sobel(s, cv2.CV_32F, 0, 1)
    a, b, c = (cv2.GaussianBlur(v, (0, 0), 4) for v in (gx * gx, gx * gy, gy * gy))
    t = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2
    sure = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6)
    y, x = np.mgrid[0 : z.shape[0], 0 : z.shape[1]].astype(np.float32)
    total, weight = np.zeros_like(z), 0
    for d in range(-(length // 2), length // 2 + 1):
        w = np.exp(-((d / (length * 0.3)) ** 2))
        step = d * sure
        total += w * cv2.remap(z, x + step * np.cos(t), y + step * np.sin(t), cv2.INTER_LINEAR)
        weight += w
    return (total / weight)[p:-p, p:-p]


def chisel(dark, limit, mm, deep, wall, speck, swell, wrap=False):
    """Turn a soft field of shadow into cuts with clean edges, in mm.

    The plate blurs each edge over 10 mm. The outline is where the shadow is
    half dark. The wall drops from it, so narrow cuts stay shallow. Spots
    smaller than `speck` square mm are grain."""
    p = 60
    z = np.pad(dark - limit, p, mode='wrap' if wrap else 'edge')
    fine = cv2.resize(z.astype(np.float32), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    count, label, stats, _ = cv2.connectedComponentsWithStats((fine > 0).astype(np.uint8))
    large = stats[:, cv2.CC_STAT_AREA] > speck * (2 / mm) ** 2
    large[0] = False
    within = large[label]
    side = distance_transform_edt(within) - distance_transform_edt(~within)
    side = cv2.GaussianBlur(side.astype(np.float32), (0, 0), 4.5) * mm / 2
    cut = -deep * (1 - np.exp(-np.maximum(side, 0) / wall))
    # Rounded, slightly swelling faces beside the cuts.
    face = np.where(side < 0, 1 - np.exp(side / 5), 0) * 1.5 + np.where(side < 0, 1 - np.exp(side / 22), 0) * swell
    h = cv2.resize((cut + face).astype(np.float32), z.shape[::-1], interpolation=cv2.INTER_AREA)
    return h[p:-p, p:-p]


def valley(q, s, wrap=False):
    """How strongly a point lies on the floor of a dark line about 2 s wide."""
    z = blur(q, s, wrap)
    p = 4
    z = np.pad(z, p, mode='wrap' if wrap else 'edge')
    xx, yy = cv2.Sobel(z, cv2.CV_32F, 2, 0) / 4, cv2.Sobel(z, cv2.CV_32F, 0, 2) / 4
    xy = cv2.Sobel(z, cv2.CV_32F, 1, 1) / 4
    top = (xx + yy) / 2 + np.sqrt(((xx - yy) / 2) ** 2 + xy**2)
    return np.maximum(top, 0)[p:-p, p:-p] * s * s


def crease(h, mm, wrap=False):
    """How much of the sky a point loses to the relief around it."""
    lost = 0
    for reach in (5, 12, 28):
        lost = lost + np.clip((blur(h, reach / mm, wrap) - h) / reach, 0, 0.9)
    return 1 - 0.4 * np.clip(lost / 1.6, 0, 1)


# The arch tile ---------------------------------------------------------------
def tile():
    photo = cv2.imread(FULL + 'A47154.jpg', 0).astype(np.float32)
    # A first frame through five of the rosettes. The repeats correct it.
    roses = np.float32([[1687.3, 619.6], [1786.2, 590.5], [1886.3, 559.7], [1687.3, 778.5], [1786.2, 751.7]])
    grid = np.float32([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]]) * [P, Q] + [120, 1300]
    M = cv2.findHomography(roses, grid)[0]
    band = np.float32([[55, 1235], [260, 1215], [430, 1150], [600, 1040], [760, 870], [850, 715],
                       [1100, 640], [1140, 860], [560, 1480], [560, 1740], [55, 1720]])
    seen = np.zeros(photo.shape, np.uint8)
    cv2.fillPoly(seen, [cv2.perspectiveTransform(band[None], np.linalg.inv(M))[0].astype(np.int32)], 255)
    cv2.rectangle(seen, (2013, 325), (2034, 419), 0, -1)  # green scratch on the plate
    fine = cv2.GaussianBlur(photo, (0, 0), 1.6)
    fine -= cv2.GaussianBlur(fine, (0, 0), 14)
    frame = lambda c, r, k=1, p=0: np.array([[k, 0, -(25 + c * P) * k + p], [0, k, -(1200 + r * Q) * k + p], [0, 0, 1.0]])
    cells = [(c, r) for c in range(6) for r in range(-2, 2)]
    use = {(0, 0), (1, 0), (0, 1), (1, 1)}
    for turn in range(6):
        total, weight = np.zeros((Q, P), np.float32), np.zeros((Q, P), np.float32)
        get = lambda q, c, r, how: cv2.warpPerspective(q, frame(c, r) @ M, (P, Q), flags=how)
        for c, r in use:
            m = get(seen, c, r, cv2.INTER_NEAREST) > 0
            total += get(fine, c, r, cv2.INTER_CUBIC) * m
            weight += m
        mean, here, there, use = total / np.maximum(weight, 1), [], [], set()
        reach = 14 if turn < 3 else 8
        for c, r in cells:
            m, q = get(seen, c, r, cv2.INTER_NEAREST) > 0, get(fine, c, r, cv2.INTER_CUBIC)
            if m.mean() < 0.3:
                continue
            found = 0
            for y in range(0, Q - 64, 49):
                for x in range(0, P - 64, 41):
                    y0, x0 = max(y - reach, 0), max(x - reach, 0)
                    y1, x1 = min(y + 65 + reach, Q), min(x + 65 + reach, P)
                    if m[y0:y1, x0:x1].mean() < 0.97 or weight[y : y + 65, x : x + 65].min() < 1:
                        continue
                    score = cv2.matchTemplate(q[y0:y1, x0:x1], mean[y : y + 65, x : x + 65], cv2.TM_CCOEFF_NORMED)
                    _, best, _, at = cv2.minMaxLoc(score)
                    if best < 0.38:
                        continue
                    corner = np.float32([25 + c * P + 32, 1200 + r * Q + 32])
                    spot = np.float32([[corner + [at[0] + x0, at[1] + y0]]])
                    here.append(cv2.perspectiveTransform(spot, np.linalg.inv(M))[0, 0])
                    there.append(corner + [x, y])
                    found += 1
            if np.corrcoef(q[m], mean[m])[0, 1] > 0.3 or found >= 4:
                use.add((c, r))
        M = cv2.findHomography(np.float32(here), np.float32(there), cv2.RANSAC, 4)[0]
    m = (seen > 0).astype(np.float32)
    level = photo / np.maximum(cv2.GaussianBlur(photo * m, (0, 0), 45) / np.maximum(cv2.GaussianBlur(m, (0, 0), 45), 0.05), 1)
    pad, size = 30, (W + 60, H + 60)
    copies, seen = [], cv2.erode(seen, np.ones((7, 7)))
    for c, r in [(c, r) for c in range(-1, 5) for r in range(-1, 3)]:
        F = frame(c, r, K, pad) @ M
        m = cv2.warpPerspective(seen, F, size, flags=cv2.INTER_NEAREST) > 0
        if m.mean() > 0.12:
            copies.append(((c, r), cv2.warpPerspective(level, F, size, flags=cv2.INTER_CUBIC), m))
    y, x = np.mgrid[0 : size[1], 0 : size[0]].astype(np.float32)
    into = ((y - pad) % H).astype(int), ((x - pad) % W).astype(int)

    def fold(items):
        total, weight = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        for q, m in items:
            soft = cv2.GaussianBlur(cv2.erode(m.astype(np.uint8), np.ones((9, 9))).astype(np.float32), (0, 0), 6) * m
            np.add.at(total, into, q * soft)
            np.add.at(weight, into, soft)
        return total / np.maximum(weight, 1e-3)

    first = {(0, 0), (0, 1), (1, 0), (1, 1), (2, 0)}
    mean = fold([(q, m) for k, q, m in copies if k in first])
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    grey = lambda q: np.clip((cv2.GaussianBlur(q, (0, 0), 2.5) - 0.6) * 230, 0, 255).astype(np.uint8)
    for _ in range(4):
        ref, kept = np.pad(mean, pad, mode='wrap'), []
        for k, q, m in copies:
            f = flow.calc(grey(ref), grey(np.where(m, q, ref)), None)
            w = np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 28), 0.05)
            fx, fy = (cv2.GaussianBlur(f[..., i] * m, (0, 0), 28) / w for i in (0, 1))
            q = cv2.remap(q, x + fx, y + fy, cv2.INTER_CUBIC)
            m = cv2.remap(m.astype(np.float32), x + fx, y + fy, cv2.INTER_LINEAR) > 0.99
            a, b = cv2.GaussianBlur(q, (0, 0), 4)[m], cv2.GaussianBlur(ref, (0, 0), 4)[m]
            if np.corrcoef(a, b)[0, 1] > 0.72:
                kept.append((q, m))
        mean = fold(kept)
    print('arch tile from', len(kept), 'copies')
    # Take out what is left of the light across the wall, face by face.
    face = (blur(mean, 2, True) > 0.9 * np.median(mean)).astype(np.float32)
    tone = mean / (blur(mean * face, 22, True) / np.maximum(blur(face, 22, True), 0.05))
    raw = tone
    tone = along(tone, 21, True)
    mm = TILE[0] / W
    # Shading along the light, from the upper left. Straight across it nothing shows.
    s = np.clip(blur(tone, 2, True) - 1, -0.22, 0.22)
    fy, fx = 2 * np.pi * np.fft.fftfreq(H)[:, None], 2 * np.pi * np.fft.fftfreq(W)[None]
    r = np.hypot(fx, fy)
    r[0, 0] = 1
    k = -1j * (fx + fy) / r / np.sqrt(2)
    form = np.real(np.fft.ifft2(np.fft.fft2(-s) * np.conj(k) / (abs(k) ** 2 + 0.25) / r * (1 - np.exp(-((r * 260 / 2 / np.pi) ** 2)))))
    form *= 7 / np.ptp(np.percentile(form, [3, 97]))
    k = 2
    big = lambda z: cv2.resize(np.pad(z, 6, mode='wrap').astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)[6 * k : -6 * k, 6 * k : -6 * k]
    # The light is soft, so what is dark is deep. The web of petals, rims and stems is
    # cut straight from that. Forms drawn by eye came out as buttons and mushrooms:
    # only their broad swell and their order are left, under the cuts.
    quiet = np.uint16(np.clip(np.pad(blur(raw / np.median(raw), 1.2, True), 40, mode='wrap') * 24000, 0, 65535))
    quiet = cv2.fastNlMeansDenoising(quiet, [2800.0], None, 9, 31, cv2.NORM_L1)
    quiet = big(quiet[40:-40, 40:-40] / 24000)
    around = blur(quiet, 14 * k / mm, True)
    dark = np.clip(around - quiet, 0, None)
    dark = np.clip(dark / np.percentile(dark, 97.5), 0, 1.15)
    # Faint short spots are grain, and a cut has an even edge.
    count, label, stats, _ = cv2.connectedComponentsWithStats((dark > 0.22).astype(np.uint8))
    weight = np.bincount(label.ravel(), dark.ravel())
    dark = dark * blur((weight[label] * (mm / k) ** 2 > 130) & (label > 0), 2.5, True)
    dark = blur(dark, 2.4, True)
    dark = dark * dark * (3 - 2 * np.clip(dark, 0, 1)) * 0.5 + dark * 0.5
    pale = np.clip((quiet - around) / 0.12, 0, 1)
    forms, _ = flowers(H * k, W * k, TILE, curve)
    swell = blur(forms + big(form), 9 * k / mm, True)
    # A cut is steep at its lip, and the face beside it is round all the way across.
    open_ = np.pad(dark < 0.3, 120, mode='wrap')
    far = distance_transform_edt(open_)[120:-120, 120:-120] * mm / k
    face = 13 * np.sqrt(1 - (1 - np.clip(far / 26, 0, 1)) ** 2)
    # A round spot is the eye of a bloom, a dimple. A long one is a gap between forms and goes deep.
    count, label, stats, _ = cv2.connectedComponentsWithStats((dark > 0.3).astype(np.uint8))
    length = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT]) * mm / k
    gap = blur(np.where(label > 0, np.clip((length[label] - 45) / 60, 0, 1), 0), 4, True)
    h = 0.2 * swell + 0.75 * blur(forms, 2, True) + 0.7 * blur(face, 3, True) + 3 * blur(pale, 3, True)
    h = h - (9 + 13 * gap) * dark - 4 * blur(dark, 4 * k / mm, True)
    # Thin lines, such as the ribs across the broad leaf, are too faint for that. They are
    # followed along their length and cut a few millimetres deep.
    line = big(along(valley(tone, 3.5, True), 31, True))
    h = h - 7 * np.clip((line - 0.012) / 0.03, 0, 1) * np.clip(1 - 2 * dark, 0, 1)
    h = blur(h, 1.2, True)
    h = np.maximum(h - np.percentile(h, 0.5), 0)
    # The forms cast their own shade. Of the plate's tone only the scratches,
    # chips and stains are left, so nothing looks lit when the sun has moved on.
    plate, mm = big(blur(tone, 1.2, True)), mm / k
    plate = plate / np.median(plate)
    broad = blur(plate, 7 / mm, True)
    plate = np.clip(1 + 0.25 * (broad - 1) + 1.3 * (plate - broad), 0.6, 1.2)
    return h, np.sqrt(np.clip(crease(h, mm, True), 0, None)) * plate


# The hanging panel -----------------------------------------------------------
PAD, WIDE, TALL, MM = 40, 480, 1402, 2.0
HEAD = 106, 60  # row of the head at the axis, and its rise to the corners
# Lower outline, as share of the half width and row.
FOOT = np.array([[1.0, 1036], [0.83, 1062], [0.62, 1108], [0.4, 1195], [0.22, 1275], [0.12, 1335], [0.04, 1395], [0, 1448]])
POCKET = 0.12  # how much darker the ground of a pocket is


def lower_edge(u):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(FOOT[::-1, 0], FOOT[::-1, 1])(np.clip(u, 0, 1))


RIM = 14  # width of the plain edge at the sides


# The bands of the panel, read by eye from the plate of A47154 laid flat, both its
# halves (run this with --plate to see it). Distance from the axis, row, and half
# the width of the band there. The second number is how many lines are drawn along
# the band. Back ones first.
RIBS = [
    # The leaves at the side, each with its tip at the border.
    (1, [(120, 868, 6), (160, 846, 15), (200, 832, 13), (240, 826, 5)]),
    (2, [(150, 838, 6), (182, 780, 19), (206, 724, 19), (222, 684, 14), (241, 656, 5)]),
    (1, [(178, 836, 5), (206, 806, 10), (241, 794, 5)]),
    (1, [(176, 700, 5), (196, 640, 17), (214, 596, 14), (241, 568, 5)]),
    (2, [(152, 640, 6), (172, 574, 19), (192, 526, 20), (214, 500, 14), (241, 488, 5)]),
    # The plumes of the spray.
    (2, [(132, 640, 6), (150, 540, 17), (166, 460, 21), (182, 390, 22), (204, 334, 18), (241, 302, 6)]),
    (1, [(160, 210, 5), (174, 150, 9), (200, 108, 10), (238, 78, 5)]),
    (2, [(108, 640, 7), (118, 540, 15), (128, 450, 18), (140, 370, 19), (154, 300, 19), (176, 236, 18), (204, 172, 15), (241, 136, 6)]),
    (2, [(76, 500, 7), (90, 420, 15), (102, 350, 19), (112, 280, 20), (126, 210, 21), (144, 150, 19), (166, 108, 14), (196, 78, 7)]),
    (1, [(62, 400, 5), (74, 310, 10), (88, 230, 14), (104, 170, 17), (122, 124, 15), (138, 84, 11)]),
    (2, [(20, 500, 7), (24, 420, 13), (32, 340, 18), (40, 260, 21), (48, 190, 24), (52, 140, 25), (52, 92, 24)]),
    # The curl round each eye.
    (2, [(-8, 632, 8), (12, 596, 11), (24, 556, 12), (32, 520, 12), (54, 501, 12), (80, 510, 13), (92, 540, 13), (84, 572, 11), (66, 584, 8), (56, 574, 5)]),
    # The strap that leaves the upper scroll, crosses its twin on the axis and rolls
    # up into the lower one.
    (3, [(74, 668, 12), (44, 690, 15), (22, 730, 16), (16, 772, 18), (34, 820, 20), (54, 862, 21), (84, 892, 19), (128, 903, 18), (174, 914, 18), (206, 944, 18),
         (218, 988, 18), (206, 1034, 18), (172, 1064, 19), (130, 1066, 19), (94, 1044, 20), (78, 1004, 20), (92, 966, 18), (124, 954, 16), (150, 970, 15), (156, 996, 14), (140, 1014, 12), (124, 1006, 8)]),
    # The upper scroll, from the axis out and round.
    (3, [(-16, 556, 8), (0, 578, 10), (18, 606, 13), (50, 632, 17), (98, 640, 19), (144, 654, 20), (174, 690, 20), (180, 734, 20), (158, 772, 20),
         (116, 785, 20), (74, 772, 18), (54, 738, 16), (66, 706, 15), (94, 695, 14), (120, 708, 14), (126, 732, 13), (110, 748, 11), (96, 740, 8)]),
    # The reeds of the foot.
    (1, [(150, 1088, 4), (118, 1130, 7), (92, 1184, 6), (66, 1236, 4)]),
    (1, [(84, 1096, 5), (78, 1150, 11), (58, 1230, 8), (34, 1300, 4)]),
    (1, [(46, 960, 5), (50, 1040, 11), (48, 1120, 12), (36, 1220, 9), (18, 1318, 4)]),
    (1, [(20, 900, 6), (22, 980, 13), (20, 1080, 15), (16, 1200, 12), (8, 1330, 5)]),
]


# Where the panel is cut right down, read from the same plate: closed outlines, as
# distance from the axis and row.
POCKETS = [
    [(-22, 122), (0, 116), (22, 122), (28, 142), (17, 186), (12, 240), (5, 292), (0, 304), (-5, 292), (-12, 240), (-17, 186), (-28, 142)],
    [(68, 102), (110, 100), (102, 118), (90, 136), (80, 122)],
    [(178, 84), (236, 46), (238, 66), (214, 82), (190, 104), (172, 124)],
    [(238, 92), (238, 122), (212, 134), (192, 150), (198, 124), (216, 104)],
    [(238, 152), (238, 192), (216, 226), (190, 270), (166, 298), (160, 280), (178, 234), (206, 180)],
    [(238, 320), (238, 474), (216, 484), (202, 470), (200, 420), (212, 360)],
    [(238, 506), (238, 554), (214, 572), (206, 556), (218, 526)],
    [(238, 582), (238, 646), (218, 660), (208, 646), (218, 608)],
    [(238, 672), (238, 782), (216, 790), (208, 766), (222, 714)],
    [(238, 806), (238, 818), (220, 822), (214, 816)],
    [(238, 840), (238, 912), (222, 900), (200, 876), (204, 852)],
    [(-20, 488), (0, 467), (20, 488), (0, 509)],
    [(38, 540), (46, 520), (62, 522), (74, 538), (68, 560), (52, 566), (42, 556)],
    [(-26, 630), (0, 594), (26, 630), (10, 648), (-10, 648)],
    [(-7, 716), (0, 706), (7, 716), (0, 728)],
    [(-42, 896), (-18, 850), (0, 812), (18, 850), (42, 896), (20, 906), (-20, 906)],
    [(-14, 924), (14, 924), (11, 970), (0, 1000), (-11, 970)],
    [(78, 668), (100, 661), (126, 667), (150, 690), (134, 686), (112, 677), (92, 677), (76, 684)],
    [(46, 794), (62, 786), (84, 804), (130, 805), (148, 800), (140, 816), (88, 820), (62, 826)],
    [(72, 962), (92, 934), (130, 922), (164, 930), (188, 956), (196, 990), (186, 1026), (166, 1046), (158, 1040), (176, 1012), (178, 984), (164, 954), (134, 938), (104, 944), (84, 966)],
    [(58, 976), (64, 1000), (68, 1056), (62, 1076), (50, 1068), (54, 1020)],
    [(98, 1132), (116, 1100), (146, 1096), (126, 1124), (106, 1144)],
]


def pockets(shape, k):
    """How far each point lies inside a pocket, in units."""
    half = np.zeros(shape, np.uint8)
    for points in POCKETS:
        ring = curve([(x, y, 1) for x, y in points + points[:1]])[:, :2]
        cv2.fillPoly(half, [np.int32(np.round((ring + [WIDE / 2, -PAD]) * k * 16))], 1, cv2.LINE_8, 4)
    half[:, : shape[1] // 2] = 0
    out = np.maximum(half, half[:, ::-1])
    return cv2.distanceTransform(out, cv2.DIST_L2, 5) / k


def curve(points):
    """A smooth line through the points, about every 0.6 units."""
    p = np.float32(points)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for t in np.linspace(0, 1, max(int(np.hypot(*(c - b)[:2]) / 0.6), 2), endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.float32(out + [p[-2]])


def ribbed(ground, k):
    """Lay the bands over the ground. They are flat ribbons with soft edges, lines
    drawn along them, and a cut round them where they cross."""
    from scipy.spatial import cKDTree
    high, wide = ground.shape
    y, x = np.mgrid[0:high, 0:wide] / k
    y, a = y + PAD, abs(x - WIDE / 2 + 0.5 / k)
    h = ground.copy()
    hand, order = np.random.default_rng(25), 0
    # The rolls are solid: their turns stand on a disc, not on the ground.
    discs = (np.hypot(a - at, y - row) - size for at, row, size in ((134, 998, 58), (110, 722, 66)))
    for lines, points in RIBS:
        if lines == 3:
            h = np.maximum(h, 20 * np.clip(-next(discs) / 3, 0, 1))
        line = curve(points)
        # No two strokes of a modelling tool are quite alike.
        knots = np.arange(0, len(line) + 45, 45)
        waver = [np.interp(np.arange(len(line)), knots, hand.normal(size=len(knots))) for _ in range(2)]
        line[:, 2] *= 1 + 0.05 * waver[0]
        ends = line[[0, -1]].copy()
        line = cv2.GaussianBlur(line, (1, 0), sigmaX=0.1, sigmaY=14, borderType=cv2.BORDER_REPLICATE)
        line = np.vstack([ends[:1], line, ends[1:]]).astype(np.float32)
        far = line[:, 2].max() + 8
        near = (a > line[:, 0].min() - far) & (a < line[:, 0].max() + far) & (y > line[:, 1].min() - far) & (y < line[:, 1].max() + far)
        away, at = cKDTree(line[:, :2]).query(np.c_[a[near], y[near]], distance_upper_bound=far)
        at = np.minimum(at, len(line) - 1)
        half = line[at, 2]
        t = np.minimum(away / half, 2)
        run = np.gradient(line[:, :2], axis=0)
        across = np.where((a[near] - line[at, 0]) * run[at, 1] - (y[near] - line[at, 1]) * run[at, 0] < 0, -t, t)
        rounded = np.sqrt(np.clip(1 - np.clip((t - 0.72) / 0.28, 0, 1) ** 2, 0, 1))
        # Each line is a narrow V. It fades where the band gets too thin for it.
        room = np.clip((half - 7) / 5, 0, 1)
        press = np.interp(at, np.arange(len(line)), np.interp(np.arange(len(line)), knots, hand.uniform(0.35, 1, len(knots))))
        cuts = 0
        for place in np.linspace(-1, 1, lines + 2)[1:-1]:
            shift = 0.05 * np.interp(at, np.arange(len(waver[1])), waver[1])
            cuts = np.maximum(cuts, np.clip(1 - abs(across - place * 0.92 - shift) * half / 3.2, 0, 1))
        # Leaves behind, straps over them, and each roll rising to its eye. A steep
        # side to half the height, then a round back.
        order += 1
        way = np.linspace(0, 1, len(line))[at]
        top = 24 + 12 * order / len(RIBS) + 0.3 * half + (8 + 9 * way) * (lines == 3)
        rounded = 0.5 * rounded + 0.5 * np.sqrt(np.clip(1 - np.minimum(t, 1) ** 2, 0, 1))
        now = h[near]
        cut = np.clip((away - half) / 5, 0, 1)
        behind = np.where(away < half + 5, np.minimum(now, 5 + (now - 5) * cut), now)
        h[near] = np.where(t < 1, np.maximum(top * rounded - 6.5 * room * press * cuts, np.minimum(behind, 5)), behind)
    return h


def drop():
    rol, kahn = (cv2.imread(FULL + n, 0).astype(np.float32) for n in ('753.jpg', 'A47154.jpg'))
    # Corners of the head and shoulders, clockwise from the upper left.
    views = [
        (rol, [[3603.2, 1855.0], [3816.4, 1858.7], [3807.9, 2269.0], [3593.2, 2275.3]], 2),
        (rol, [[5020.7, 1934.5], [5198.8, 1936.7], [5189.4, 2339.8], [5008.2, 2337.6]], 2),
        (kahn, [[1463.0, 610.0], [1541.0, 580.0], [1541.0, 872.5], [1463.0, 883.7]], 3.2),
    ]
    size = (WIDE + 2 * PAD, TALL + 2 * PAD)
    frame = np.float32([[0, 0], [WIDE, 0], [WIDE, 1000], [0, 1000]]) + PAD
    even = []
    for photo, quad, s in views:
        q = cv2.warpPerspective(photo, cv2.getPerspectiveTransform(np.float32(quad), frame), size, flags=cv2.INTER_CUBIC)
        q = blur(q, s)
        flat = q - blur(q, 70)
        even.append(flat / np.sqrt(blur(flat**2, 110)))
    y, x = np.mgrid[0 : size[1], 0 : size[0]].astype(np.float32)
    mid = (size[0] - 1) / 2
    u = abs(x - mid) / (WIDE / 2 - 2)
    head, foot = HEAD[0] - HEAD[1] * u**2, np.interp(u, FOOT[::-1, 0], FOOT[::-1, 1])
    inside = ((u < 1) & (y > head) & (y < foot)).astype(np.float32)
    clear = inside * (y < 960)  # the hats begin below
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(2)
    grey = lambda q: np.clip(128 + 45 * blur(q, 4), 0, 255).astype(np.uint8)

    def fit(ref, q, m):
        f, w = flow.calc(grey(ref), grey(q), None), np.maximum(blur(m, 45), 0.03)
        fx, fy = (blur(f[..., i] * m, 45) / w for i in (0, 1))
        q = cv2.remap(q, x + fx, y + fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        print('panel agrees', np.corrcoef(blur(q, 5)[m > 0.5], blur(ref, 5)[m > 0.5])[0, 1].round(2))
        return q

    mean, soft = even[2], blur(clear, 25)
    for _ in range(3):
        ref = (mean + mean[:, ::-1]) / 2
        a, b, c = fit(ref, even[0], clear), fit(ref, even[1], clear), fit(ref, even[2], inside)
        mean = c * (1 - 0.45 * soft) + (0.22 * a + 0.23 * b) * soft
    # Rol's views settle the broad forms. Only the colour plate is sharp enough
    # for the thin lines between the stems.
    fine = along((c + c[:, ::-1]) / 2, 31)
    q = 0.6 * mean + 0.4 * c
    q = along((q + q[:, ::-1]) / 2, 25)
    inn = cv2.distanceTransform(inside.astype(np.uint8), cv2.DIST_L2, 5) * MM
    keep = (inn > 7).astype(np.float32)  # leave out the shadow round the panel
    q = np.where(keep > 0, q, 0.6)
    if '--plate' in sys.argv:
        cv2.imwrite('panel-plate.png', np.clip(128 + 45 * fine, 0, 255))
    # The plate is 78 pixels across the panel, too few for a filter to carve
    # from. It gives the broad swell. The bands are drawn over it.
    k = 2
    crop = np.s_[PAD : PAD + TALL + 14, PAD : PAD + WIDE]
    big = lambda z: cv2.resize(z[crop].astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    b = blur(q, 3)
    ground = big(7 + 3 * np.clip(blur(q, 6), -1, 1))
    h = ribbed(ground, k)
    # Between the bands the panel is cut right down.
    inside_pocket = pockets(h.shape, k)
    h = h * np.exp(-inside_pocket / 1.6)
    h = blur((h + h[:, ::-1]) / 2, 0.8)
    grain = big(q - b)
    grain = (grain + grain[:, ::-1]) / 2
    # The two halves were modelled by hand, so they never quite match.
    hand = np.random.default_rng(7)
    yy, xx = np.mgrid[0 : h.shape[0], 0 : h.shape[1]].astype(np.float32)
    drift = [cv2.resize(cv2.GaussianBlur(hand.normal(size=(24, 9)).astype(np.float32), (0, 0), 1), h.shape[::-1], interpolation=cv2.INTER_CUBIC) for _ in range(2)]
    h, grain = (cv2.remap(z.astype(np.float32), xx + 9 * k * drift[0], yy + 11 * k * drift[1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for z in (h, grain))
    # A narrow plain edge holds it, a little wider under the head.
    yy, xx = yy / k, xx / k
    side = abs(xx - WIDE / 2 + 0.5 / k) / (WIDE / 2)
    lower = lower_edge(side) - PAD
    upper = HEAD[0] - PAD - HEAD[1] * side**2
    panel = ((yy > upper) & (yy < lower)).astype(np.uint8)
    panel[:, [0, -1]] = 0
    edge = cv2.distanceTransform(panel, cv2.DIST_L2, 5) / k
    crown = np.clip(1 - (yy - upper - 12) / 24, 0, 1)
    across = edge / (RIM + 5 * crown)
    rim = 34 * np.clip(edge / 2.5, 0, 1) ** 0.5 * np.clip((1.1 - across) / 0.12, 0, 1) ** 0.5
    h = np.where(across < 1.1, np.maximum(rim, 0), h) * (panel > 0)
    h = np.where(edge < 7, blur(h, 2.2), blur(h, 0.7))
    deep = np.clip(1 - h / 8, 0, 1) * (across > 1) * panel
    tone = crease(h, MM / k) * (1 + np.clip(grain, -1, 1) * 0.05)
    tone = 1.18 * tone * (1 - POCKET * blur(deep, 2))
    return h, tone.astype(np.float32)


def maps(name, h, tone, mmx, mmy, wrap):
    z = np.pad(h, 2, mode='wrap' if wrap else 'edge')
    gy, gx = np.gradient(z)
    n = np.dstack([-gx / mmx, gy / mmy, np.ones_like(z)])[2:-2, 2:-2]
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    save = lambda q, kind: Image.fromarray(q).save(f'public/sculpture/{name}-{kind}.webp', quality=92, method=6)
    side = [1024, 1024] if wrap else [768, 2304]
    n = cv2.resize(n.astype(np.float32), side, interpolation=cv2.INTER_AREA if side[0] < h.shape[1] else cv2.INTER_CUBIC)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    save(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8), 'normal')
    t = cv2.resize(tone, side, interpolation=cv2.INTER_CUBIC)
    save(np.round(np.clip(t / 1.25, 0, 1) * 255).astype(np.uint8), 'shade')
    return n


def rake(h, mmx, mmy, light=(-0.45, 0.6, 0.66)):
    gy, gx = np.gradient(h)
    v = np.dstack([-gx / mmx, gy / mmy, np.ones_like(h)])
    v /= np.linalg.norm(v, axis=2, keepdims=True)
    return np.clip(v @ np.array(light), 0, 1) ** (1 / 2.2) * 235


if __name__ == '__main__':
    arch, arch_tone = tile()
    panel, panel_tone = drop()
    maps('arch', arch, arch_tone, TILE[0] / arch.shape[1], TILE[1] / arch.shape[0], True)
    maps('pier', panel, panel_tone, MM / 2, MM / 2, False)
    text = ''
    for name, h, nx, ny in (('arch', arch, 240, 240), ('pier', panel, 160, 472)):
        low, high = np.percentile(h, [0.2, 99.8])
        h = np.clip(h, low, high) - low
        # True depth, a point every 3 to 4 mm. The maps add what is finer.
        if name == 'arch':
            g = blur(cv2.resize(h, (W, H), interpolation=cv2.INTER_AREA), 5, True)
            yy, xx = np.mgrid[0:ny, 0:nx].astype(np.float32)
            g = cv2.remap(np.pad(g, ((0, 9), (0, 9)), mode='wrap'), xx * W / nx, yy * H / ny, cv2.INTER_LINEAR)
        else:
            g = cv2.resize(blur(h, 7), (nx + 1, ny + 1), interpolation=cv2.INTER_AREA)
        unit = float(g.max()) / 255
        data = base64.b64encode(np.round(g / unit).astype(np.uint8).tobytes()).decode()
        text += (
            f'// {g.shape[1]} by {g.shape[0]} heights, row by row from the upper left.\n'
            f'export const {name}Unit = {unit:.5f} // millimetres\n'
            f"export const {name}Heights =\n  '{data}'\n"
        )
    open('src/bridgeCasts.ts', 'w').write(
        '// The two stucco casts of the bridge shops, solved from A47154 and Rol 753 by\n'
        '// tools/sculpture/bridge_casts.py. One byte per point.\n' + text)
    if len(sys.argv) > 1:
        up = lambda q: cv2.copyMakeBorder(q, 0, 2 * H - q.shape[0], 0, 0, cv2.BORDER_CONSTANT)
        small = lambda q: cv2.resize(q, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        arch, arch_tone = (cv2.resize(q.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) for q in (arch, arch_tone))
        sheet = [np.tile(np.clip(arch_tone * 170, 0, 255), (2, 1)), rake(np.tile(arch, (2, 1)), TILE[0] / W, TILE[1] / H),
                 up(small(np.clip(panel_tone * 170, 0, 255))), up(small(rake(panel, MM / 2, MM / 2)))]
        cv2.imwrite(sys.argv[1], np.hstack(sheet).astype(np.uint8))
