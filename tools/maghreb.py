"""Tiles and doors of the North Africa pavilion, copied from its autochromes.

  python3 tools/maghreb.py PLATES    write public/paintings/{tunis-door,tunis-window,tunis-tiles,algerie-tile,maroc-door}.webp

PLATES holds the museum's 2000 px copies of A47100, A45444S, A48006S and
A47101S. Every picture is laid flat from its own four corners. What a branch
or a palm hides is taken from the same ornament on the other side of the door.
The word TUNISIE is traced from the strokes that show between the leaves.
"""
import pathlib, sys
import cv2
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent
plates = pathlib.Path(sys.argv[1])


def flat(name, corners, w, h):
    m = cv2.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv2.warpPerspective(cv2.imread(str(plates / f'{name}.jpg')), m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def quiet(a, luma, tint):
    return cv2.fastNlMeansDenoisingColored(a, None, luma, tint, 5, 15)


def save(name, a):
    cv2.imwrite(str(root / f'public/paintings/{name}.webp'), np.clip(a, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])


def soft(length, *stops):
    """A curve through (place, value) pairs."""
    x, y = zip(*stops)
    return np.interp(np.arange(length), x, y)


# The door of Tunisia, A47100. 400 pixels to the metre, 2.6 by 3.94 m.
W, H = 1040, 1576
k = 1520 / 1480
door = quiet(flat('A47100', [(x * k, y * k) for x, y in ((419, 491), (1243, 491), (1240, 1744), (415, 1744))], W, H), 5, 14).astype(np.float32)
SIGN, HEAD = 213, 296


def sign():
    """The name board, four times as large as the door while it is redrawn."""
    w, h = 2 * W, 2 * SIGN
    a = cv2.resize(door[:SIGN], (w, h), interpolation=cv2.INTER_CUBIC)
    out = a.copy()
    # Its right medallion is clear of leaves. The left end is a mirror image,
    # but for the writing in the roundel, which is copied as it stands.
    end = int(0.2 * w)
    right = a[:, -end:]
    out[:, :end] = right[:, ::-1]
    cx, cy, r = 1838, 226, 66
    yy, xx = np.mgrid[-r:r, -r:r]
    disc = np.clip((r - np.hypot(xx, yy)) / 4, 0, 1)[..., None]
    left = w - cx
    out[cy - r:cy + r, left - r:left + r] = out[cy - r:cy + r, left - r:left + r] * (1 - disc) + a[cy - r:cy + r, cx - r:cx + r] * disc
    # Scalloped edge of the field, seen whole at the left.
    s0, s1 = int(0.128 * w), int(0.27 * w)
    clear = a[:, s0:s1]
    twig = (clear.max(2) > np.median(clear) + 34) & (np.mgrid[:h, s0:s1][0] < 230)
    clear = cv2.inpaint(np.clip(clear, 0, 255).astype(np.uint8), cv2.dilate(twig.astype(np.uint8) * 255, np.ones((7, 7), np.uint8)), 7, cv2.INPAINT_TELEA).astype(np.float32)
    # The two ends differ by a few pixels. The left piece is moved onto the
    # mirrored end, and one runs softly into the other within the medallion.
    seen = clear[..., 1] - cv2.GaussianBlur(clear[..., 1], (0, 0), 25)
    laid = out[:, :end, 1] - cv2.GaussianBlur(out[:, :end, 1], (0, 0), 25)
    lap = end - s0 - 60
    best = max(((dx, dy) for dx in range(-14, 15) for dy in range(-14, 15)), key=lambda t: float(np.corrcoef(laid[60:360, s0 + 20:s0 + 20 + lap].ravel(), seen[60 - t[1]:360 - t[1], 20 - t[0]:20 - t[0] + lap].ravel())[0, 1]) if 20 - t[0] >= 0 else -1)
    clear = cv2.warpAffine(clear, np.float32([[1, 0, best[0]], [0, 1, best[1]]]), (s1 - s0, h), borderMode=cv2.BORDER_REPLICATE)
    clear *= np.median(out[60:360, s0:s0 + 60]) / np.median(clear[60:360, :60])
    into = np.clip((np.arange(s1 - s0) - 16) / 20, 0, 1)[None, :, None]
    out[:, s0:s1] = out[:, s0:s1] * np.where(np.arange(s1 - s0)[None, :, None] < end - s0, 1 - into, 0) + clear * into
    out[:, w - s1:w - s0] = a[:, w - s1:w - s0] * (1 - into[:, ::-1]) + clear[:, ::-1] * into[:, ::-1]
    # The writing in the roundels is not mirrored.
    out[cy - r:cy + r, cx - r:cx + r] = out[cy - r:cy + r, cx - r:cx + r] * (1 - disc) + a[cy - r:cy + r, cx - r:cx + r] * disc
    out[cy - r:cy + r, left - r:left + r] = out[cy - r:cy + r, left - r:left + r] * (1 - disc) + a[cy - r:cy + r, cx - r:cx + r] * disc
    slate = np.median(out[130:300, s1 - 60:s1 - 6].reshape(-1, 3), 0)
    # The mouldings run on unbroken from the end that no twig crosses.
    rail = np.median(out[:, int(0.05 * w):int(0.12 * w)], 1)
    grain = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (h, w, 1)).astype(np.float32), (0, 0), 7)[..., None] * 18
    f0, f1 = s1 - 70, w - s1 + 70
    x = np.arange(w)
    field = np.clip((np.minimum(x - f0, f1 - x)) / 60, 0, 1)[None, :, None]
    out = out * (1 - field) + (slate + grain) * field
    run = np.clip((np.minimum(x - s0, w - s0 - x) - 20) / 30, 0, 1)[None, :, None]
    y = np.arange(h)[:, None, None]
    band = np.maximum(np.clip((58 - y) / 3, 0, 1), np.clip((y - 372) / 3, 0, 1))
    out = out * (1 - run * band) + rail[:, None] * run * band
    # Inner moulding over and under the letters.
    inside = np.clip((np.minimum(x - s1, w - s1 - x) + 20) / 20, 0, 1)[None, :, None]
    lines = np.maximum(np.clip((86 - y) / 2, 0, 1), np.clip((y - 352) / 2, 0, 1)) * (1 - band)
    strip = np.stack([np.median(a[t, 330:560], 0) for t in range(h)])[:, None]
    out = out * (1 - inside * lines) + strip * inside * lines
    # Strokes measured on the board enlarged to 1900 px for its middle 1400/2400.
    q = w / 2400
    ink, edge = np.array([34, 29, 28.0]), np.array([100, 96, 92.0])
    p = lambda x, y: (int(round((600 + x * 1400 / 1900) * q * 8)), int(round(y * 498 / 676 * (h / 498) * 8)))
    big = lambda pts: np.array([p(*t) for t in pts], np.int32)
    T, B = 118, 556
    strokes = [
        [(118, T), (162, T), (162, B), (118, B)],  # T
        [(20, T), (262, T), (250, 190), (222, 168), (60, 168), (84, 218), (58, 220), (20, 168)],
        [(322, T), (358, T), (358, 470), (398, 520), (452, 520), (492, 470), (492, T), (536, T), (536, B), (322, B)],  # U
        [(290, T), (392, T), (358, 165), (322, 165)],
        [(460, T), (570, T), (536, 165), (492, 165)],
        [(624, T), (664, T), (664, B), (624, B)],  # N
        [(664, T), (706, 190), (820, 500), (820, B), (786, B), (664, 215)],
        [(814, T), (846, T), (846, B), (814, B)],
        [(590, B), (624, 515), (664, 515), (700, B)],
        [(770, T), (890, T), (846, 180), (814, 180)],
        [(920, T), (962, T), (962, B), (920, B)],  # I
        [(896, T), (986, T), (962, 160), (920, 160)],
        [(896, B), (986, B), (962, 516), (920, 516)],
        [(1010, 160), (1050, T), (1210, T), (1196, 245), (1164, 180), (1046, 180), (1046, 262), (1226, 420), (1226, 520), (1190, B), (1020, B), (1030, 440), (1062, 512), (1186, 512), (1186, 432), (1010, 285)],  # S
        [(1268, T), (1312, T), (1312, B), (1268, B)],  # I
        [(1244, T), (1336, T), (1312, 160), (1268, 160)],
        [(1244, B), (1336, B), (1312, 516), (1268, 516)],
        [(1394, T), (1428, T), (1428, B), (1394, B)],  # E
        [(1370, T), (1560, T), (1600, 245), (1540, 182), (1394, 182)],
        [(1370, B), (1560, B), (1600, 455), (1530, 508), (1394, 508)],
        [(1394, 318), (1446, 318), (1480, 272), (1480, 392), (1446, 352), (1394, 352)],
    ]
    mask, rim = np.zeros((h, w), np.uint8), np.zeros((h, w), np.uint8)
    for s in strokes:
        cv2.fillPoly(mask, [big(s)], 255, cv2.LINE_AA, 3)
    inner = cv2.erode(mask, np.ones((5, 5), np.uint8))
    rim = cv2.subtract(cv2.erode(mask, np.ones((3, 3), np.uint8)), cv2.erode(inner, np.ones((3, 3), np.uint8)))
    m = mask[..., None] / 255.0
    out = out * (1 - m) + ink * m
    m = cv2.GaussianBlur(cv2.subtract(inner, cv2.erode(inner, np.ones((3, 3), np.uint8))), (0, 0), 0.6)[..., None] / 255.0
    out = out * (1 - 0.5 * m) + edge * 0.5 * m
    # Joints of the tiles.
    for x in np.arange(0, w, w / 13):
        out[:, int(x):int(x) + 1] = out[:, int(x):int(x) + 1] * 0.7 + 38
    # The board hangs in the shade of the balcony.
    return cv2.resize(out, (W, SIGN), interpolation=cv2.INTER_AREA) * 1.5


def frame():
    out = door.copy()
    side = 82
    # Upper half of the left column and lower half of the right one are cleanest.
    l, r = door[SIGN:, 8:8 + side], door[SIGN:, W - side - 4:W - 4][:, ::-1]
    lit = lambda a: a / np.maximum(1, cv2.GaussianBlur(a, (0, 0), 90).mean(2, keepdims=True)) * 92
    l, r = lit(l), lit(r)
    n = len(l)
    pick = soft(n, (0, 1), (n, 1))[:, None, None]
    col = l * pick + r * (1 - pick)
    out[SIGN:, :side + 6] = cv2.resize(col, (side + 6, n))
    out[SIGN:, W - side - 6:] = cv2.resize(col, (side + 6, n))[:, ::-1]
    # The band over the door: its left half has the cleaner bird and net.
    band = door[SIGN:HEAD].copy()
    net = band[:, side:340]
    band[:, W - 340:W - side] = net[:, ::-1]
    band = band / band[:, side:340].mean() * 88
    # Leaves hang over the verse. The right end of its panel is clear and gives the
    # outline. Outside it the blue is laid on again, and inside it whatever is
    # lighter than the grey field becomes field. The writing is not touched.
    verse = band[:, 342:W - 342]
    vh, vw = verse.shape[:2]
    end = [(1238, 68), (1638, 68), (1652, 104), (1690, 150), (1696, 172), (1716, 172), (1762, 222), (1716, 266), (1694, 262), (1680, 300), (1648, 338), (1636, 382), (1238, 382)]
    shape = np.zeros((vh * 8, vw * 8), np.uint8)
    for flip in (False, True):
        cv2.fillPoly(shape, [np.array([((vw - x / 5 if flip else x / 5) * 8, y / 5 * 8) for x, y in end], np.int32)], 255)
    cv2.rectangle(shape, (int(540 / 5 * 8), int(68 / 5 * 8)), (int(1240 / 5 * 8), int(382 / 5 * 8)), 255, -1)
    shape = cv2.resize(shape, (vw, vh), interpolation=cv2.INTER_AREA)[..., None] / 255.0
    ground = np.ones_like(verse) * np.median(verse[20:60, -8:].reshape(-1, 3), 0)
    ground[:, (np.arange(vw) + 18) % 80 < 1] += 34
    field = np.percentile(verse[20:70, 180:320].reshape(-1, 3), 72, axis=0)
    light = cv2.GaussianBlur(verse, (0, 0), 0.8)
    over = np.clip((light.mean(2) - field.mean() - 4) / 6, 0, 1)
    warm = np.clip((light[..., 2] - light[..., 0] - (field[2] - field[0]) - 14) / 8, 0, 1) * (light.mean(2) > field.mean() - 34)
    leaf = cv2.dilate(np.maximum(over, warm).astype(np.float32), np.ones((2, 2)))[..., None]
    band[:, 342:W - 342] = (verse * (1 - leaf) + field * leaf) * shape + ground * (1 - shape)
    out[SIGN:HEAD, side + 6:W - side - 6] = band[:, side + 6:W - side - 6]
    # The bird's neck crosses from the column to the band.
    neck = lit(door[SIGN:HEAD, 8:190])
    out[SIGN:HEAD, :182], out[SIGN:HEAD, W - 182:] = neck, neck[:, ::-1]
    # Glaze is deeper in colour than the hazy plate.
    grey = out.mean(2, keepdims=True)
    out = grey + (out - grey) * 1.35
    out[:SIGN] = sign()
    out[HEAD:, side + 6:W - side - 6] = (90, 70, 55)
    return out


save('tunis-door', frame())

# One sheet for the small tiles and the lattice of the Tunisian court, A47100.
def court_sheet():
    plate = cv2.imread(str(plates / 'A47100.jpg')).astype(np.float32)
    sheet = np.zeros((1024, 1024, 3), np.float32)
    edge = lambda v, at, wide: np.clip((at - v) / wide + 0.5, 0, 1)[..., None]
    n = 256
    y, x = (np.mgrid[:n, :n] + 0.5) / n * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)

    # The rosette. Six of them on the plate, turned and laid over each other, show
    # sixteen dark petals round an amber eye, a ring of white and blue points, and
    # amber corners. The drawing follows that average.
    cream, ink, amber, blue = [np.array(c, np.float32) for c in ((196, 208, 212), (58, 44, 38), (62, 122, 172), (138, 96, 62))]
    t = np.ones((n, n, 3), np.float32) * cream
    turn = np.pi / 8
    off = np.abs((a + turn / 2) % turn - turn / 2) * r
    swell = 0.018 + 0.072 * np.clip((r - 0.3) / 0.36, 0, 1) ** 0.8
    petal = np.maximum(off - swell * np.sqrt(np.clip((0.76 - r) / 0.12, 0, 1)), np.maximum(0.3 - r, r - 0.76))
    t += (ink - t) * edge(petal, 0, 0.012)
    half = np.abs(a % turn - turn / 2) * r
    point = np.abs(r - 0.79) + half * 1.3
    t += (blue - t) * edge(point, 0.07, 0.012)
    t += (amber * 0.95 - t) * edge(r, 0.17, 0.012)
    t += (cream - t) * edge(np.abs(r - 0.115), 0.012, 0.01)
    t += (ink - t) * edge(np.abs(r - 0.925), 0.012, 0.012) * edge(np.maximum(np.abs(x), np.abs(y)), 0.985, 0.01)
    # A quarter of a small flower in each corner, whole where four tiles meet.
    corner, b = np.hypot(1 - np.abs(x), 1 - np.abs(y)), np.arctan2(1 - np.abs(y), 1 - np.abs(x))
    leafy = corner + 0.05 * np.abs(np.sin(4 * b))
    t += (ink - t) * edge(np.abs(corner - 0.37), 0.012, 0.012) * edge(-r, -0.94, 0.012)
    t += (amber - t) * edge(leafy, 0.3, 0.014) * edge(-corner, -0.13, 0.014)
    t += (blue - t) * edge(corner, 0.09, 0.014)
    # Hand painted: colour pools unevenly in the glaze.
    rng = np.random.default_rng(7)
    # Noise that joins up with itself, softened by different amounts each way.
    soften = lambda k, sx, sy: cv2.GaussianBlur(np.tile(rng.normal(0, 1, (k, k)).astype(np.float32), (3, 3)), (0, 0), sigmaX=sx, sigmaY=sy)[k:2 * k, k:2 * k]
    pool = soften(n, 6, 6)
    t *= 1 + 0.05 * (pool / pool.std())[..., None]
    seam = edge(-np.maximum(np.abs(x), np.abs(y)), -0.985, 0.01)
    sheet[:n, :n] = t * (1 - seam) + 120 * seam

    # A bird on green leaves. Two tiles on each side of the arch are laid over
    # each other to quiet the grain of the plate.
    birds = 0
    lay = lambda c, w, h: cv2.warpPerspective(plate, cv2.getPerspectiveTransform(np.float32(c), np.float32([[0, 0], [w, 0], [w, h], [0, h]])), (w, h), flags=cv2.INTER_CUBIC)
    for x0 in (533, 573):
        birds = birds + lay([(x0, 1448.5), (x0 + 40, 1448.5), (x0 + 40, 1479), (x0, 1479)], n, n) / 2
    birds = cv2.GaussianBlur(birds, (0, 0), 3.2)
    birds = birds + 1.1 * (birds - cv2.GaussianBlur(birds, (0, 0), 14))
    sheet[:n, n:2 * n] = birds * 0.92

    # The writing over the small window is the roundel of the name board, in blue on white.
    disc = door[33:193, 839:999].mean(2)
    disc = cv2.resize(disc, (n, n), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(disc, (12, 88))
    dark = np.clip((disc - lo) / (hi - lo), 0, 1)[..., None]
    white = np.array((176, 184, 186), np.float32)
    round_ = white * (1 - dark) + np.array((120, 88, 66)) * dark
    round_ = white * (1 - edge(r, 0.86, 0.02)) + round_ * edge(r, 0.86, 0.02)
    line = np.maximum(np.abs(x), np.abs(y))
    for at, wide in ((0.965, 0.03), (0.88, 0.012)):
        m = edge(np.abs(line - at), wide, 0.012)
        round_ = round_ * (1 - m) + np.array((112, 84, 66)) * m
    sheet[:n, 2 * n:3 * n] = round_

    # Of the panel on the right only the left half shows. The other is its mirror image.
    left = cv2.fastNlMeansDenoisingColored(np.clip(lay([(1034, 1277), (1060, 1277), (1060, 1404), (1034, 1404)], 128, 512), 0, 255).astype(np.uint8), None, 7, 12, 5, 15).astype(np.float32)
    sheet[:512, 768:896], sheet[:512, 896:] = left, left[:, ::-1]

    # Turned lattice: eight rods run out from each bead, 7.4 cm from star to star,
    # and thicken where they are turned. A47100 shows three stars across a small panel.
    m = 512
    y, x = (np.mgrid[:m, :m] + 0.5) / m * 5
    u, v = x % 1 - 0.5, y % 1 - 0.5
    rods = []
    for off, run in ((np.abs(u), np.abs(v)), (np.abs(v), np.abs(u)), (np.abs(u - v) / 1.414, np.abs(u + v) / 1.414), (np.abs(u + v) / 1.414, np.abs(u - v) / 1.414)):
        length = 0.5 if len(rods) < 2 else 0.707
        rods.append(off - 0.064 - 0.028 * np.sin(np.pi * np.clip(run / length, 0, 1)) ** 2)
    bead = np.hypot(u, v) - 0.15
    knot = np.hypot(0.5 - np.abs(u), 0.5 - np.abs(v)) - 0.12
    side = np.minimum(np.hypot(u, 0.5 - np.abs(v)), np.hypot(0.5 - np.abs(u), v)) - 0.085
    hole = np.minimum.reduce(rods + [bead, knot, side])
    depth = np.clip(hole / 0.03 + 0.5, 0, 1)[..., None]
    wood = np.array((92, 132, 164), np.float32) * (0.8 + 0.3 * np.clip(-hole / 0.09, 0, 1))[..., None]
    grain = soften(m, 1, 7)
    wood *= 1 + 0.05 * (grain / grain.std())[..., None]
    sheet[256:768, :m] = wood * (1 - depth) + np.array((30, 38, 48)) * depth
    save('tunis-tiles', sheet)


court_sheet()


# The larger window of Tunisia, A45444S. 2.8 by 2 m.
place = lambda x, y: (940 + x * 1040 / 1475, 44 + y * 1410 / 2000)
window = quiet(flat('A45444S', [place(945, 1228), place(1390, 1168), place(1395, 1738), place(950, 1700)], 1120, 803), 6, 14).astype(np.float32)
# The palm hides the foot: small squares between two stars.
foot = window[712:].copy()
check = window[722:790, 942:1022].copy()
for x in range(98, 1022, 80):
    foot[10:78, x:min(1022, x + 80)] = check[:, :min(1022, x + 80) - x]
foot[:10, 98:1022] = foot[:10, 30:31]
foot[78:, 98:1022] = foot[78:, 1000:1001]
foot[:, :98] = window[712:, 1022:][:, ::-1]
window[712:] = foot
# Fronds over the amphora's foot and the pier.
window[640:712, 500:600] = window[640:712, 500:600] * 0.6 + np.median(window[600:640, 504:520].reshape(-1, 3), 0) * 0.4
save('tunis-window', window * 1.25)


# One tile of Algeria's bands. Twelve of them on A48006S are laid over each
# other and over their own mirror images, which clears the grain of the plate.
def tile():
    q = lambda pts: [(x + 60, y + 60) for x, y in pts]
    a = flat('A48006S', q([(264, 713), (312, 711), (313, 1196), (262, 1192)]), 200, 1950)
    b = flat('A48006S', q([(341, 712), (375, 728), (372, 1200), (341, 1196)]), 200, 2200)
    e = flat('A48006S', q([(28, 700), (330, 656), (330, 712), (28, 750)]), 1500, 190)
    spots = [(b, 103, 1100 + y, 156, 210) for y in (110, 320, 315, 535, 745, 957)] + [(a, 95, 1170, 150, 180)] + [(e, x, 88, 177, 150) for x in (260, 440, 620, 795, 970)]
    total = 0
    for im, x, y, w, h in spots:
        t = cv2.resize(cv2.getRectSubPix(im, (w, h), (x, y)), (128, 128), interpolation=cv2.INTER_AREA).astype(np.float32)
        t = (t - t.mean((0, 1))) / t.std()
        for turned in (t, t[::-1], t[:, ::-1], t[::-1, ::-1]):
            total = total + turned + turned.transpose(1, 0, 2)
    return total / (8 * len(spots))


def glazed():
    """The average gives the drawing, which is made sharp here. Two thin pale
    lines cross at the middle of each side. In the lozenge between them stand a
    dark blue star, a pale field and four rust leaves. The corners make a rosette."""
    n = 384
    y, x = (np.mgrid[:n, :n] + 0.5) / n * 2 - 1
    u, v = np.abs(x), np.abs(y)
    d, long, short = u + v, np.maximum(u, v), np.minimum(u, v)
    mean = cv2.resize(tile(), (n, n), interpolation=cv2.INTER_CUBIC)
    paint = lambda a, where, c, much=1.0, wide=0.02: a + (np.array(c, np.float32) - a) * (much * np.clip(where / wide + 0.5, 0, 1))[..., None]
    a = np.ones((n, n, 3), np.float32) * (108, 100, 94)
    # Corner: dark leaves, lilac dots and a pale heart.
    far = np.hypot(1 - u, 1 - v)
    a = paint(a, 0.075 - np.hypot(long - 0.66, (short - 0.66) * 1.0), (78, 70, 66), 0.8)
    a = paint(a, 0.085 - np.hypot(long - 0.94, short - 0.66), (132, 118, 122), 0.9)
    a = paint(a, 0.13 - far, (132, 140, 140))
    a = paint(a, 0.05 - far, (84, 70, 62))
    # Lozenge.
    a = paint(a, 0.97 - d, (92, 96, 100))
    a = paint(a, 0.88 - d, (104, 110, 114))
    a = paint(a, 0.012 - np.abs(d - 0.88), (74, 78, 84), 0.7)
    a = paint(a, 0.125 - np.hypot((long - 0.58) * 0.62, short * 1.15), (92, 95, 112))
    a = paint(a, 0.014 - np.abs(short) - 0.02 * (long > 0.72), (70, 72, 88), 0.6 * (long > 0.4))
    a = paint(a, 0.11 - np.hypot(long - 0.34, short - 0.34), (124, 130, 130), 0.8)
    a = paint(a, 0.26 - (long + 0.55 * short), (112, 104, 92))
    a = paint(a, 0.21 - (long + 0.55 * short), (74, 46, 30))
    a = paint(a, 0.045 - np.hypot(x, y), (128, 124, 116))
    a = paint(a, 0.036 - np.abs(d - 1.0), (142, 146, 146))
    a = a * 1.15 + 7 * mean
    seam = np.maximum(u, v)
    a = paint(a, seam - 0.988, (150, 150, 150), 0.8, 0.008)
    # The bands read as one grey violet from the court. Keep the drawing quiet.
    return 0.45 * a.mean((0, 1)) + 0.55 * a


save('algerie-tile', glazed())
# The bronze door of Morocco, A47101S. 2.12 by 3.3 m. A scratch runs down it.
k = 1520 / 1000
W, H = 1060, 1650
maroc = quiet(flat('A47101S', [(x * k, y * k) for x, y in ((203, 263), (797, 253), (808, 1192), (204, 1192))], W, H), 4, 12)
scratch = np.zeros((H, W), np.uint8)
bright = maroc.astype(np.float32).mean(2)
for y in range(H):
    x = int(938 - 10 * y / H)
    line = bright[y, x - 14:x + 15]
    at = x - 14 + int(line.argmax())
    scratch[y, at - 4:at + 5] = 255
maroc = cv2.inpaint(maroc, scratch, 5, cv2.INPAINT_TELEA).astype(np.float32)
# Even out the light, which fell on the upper half.
broad = cv2.GaussianBlur(maroc.mean(2), (0, 0), 160)[..., None]
maroc *= (92 / broad) ** 0.8


# The lattice, rivets, letters and knockers are built in src/places/albert/marocDoor.ts, with the
# same measures in pixels of a sheet 1250 wide. Only the stains of the bronze stay in the picture.
def bare(door):
    s = W / 1250
    gone = np.zeros((H, W), np.uint8)
    seen = np.zeros((H, W), np.uint8)
    at = lambda *v: tuple(int(round(q * s * 16)) for q in v)
    hole = [(0, 0), (9, 12), (17, 34), (24, 62), (28, 97), (28, 124), (75, 124), (75, 164), (108, 164), (102, 182), (92, 212), (84, 244), (81, 277), (30, 277), (30, 314), (16, 328), (0, 334)]
    tops = [375, 765, 1152, 1540]
    panels = [(l, 42, r, 268, 0) for l, r in ((38, 150), (1103, 1215))]
    panels += [(l, t, r, t + 344, 1) for l, r in ((38, 150), (250, 563), (688, 998), (1103, 1215)) for t in tops]
    for l, t, r, b, column in panels:
        inside = np.zeros((H, W), np.uint8)
        for row in range(-1, 7):
            for k in range(-3, 4):
                cx = (l + r) / 2 + (k + (0 if row % 2 == column else 0.5)) * 318 / 3.552
                cy = t + (80 + 201 * row) / 3.552
                line = [(cx + u / 3.552, cy + v / 3.552) for u, v in hole] + [(cx - u / 3.552, cy + v / 3.552) for u, v in hole[::-1]]
                cv2.fillPoly(inside, [np.int32([at(*q) for q in line])], 255, cv2.LINE_AA, 4)
        inside = cv2.erode((inside > 128).astype(np.uint8), np.ones((9, 9), np.uint8))
        x0, y0, x1, y1 = [int(v * s) for v in (l - 7, t - 7, r + 7, b + 7)]
        gone[y0:y1, x0:x1] = 1
        x0, y0, x1, y1 = [int(v * s) for v in (l + 19, t + 19, r - 19, b - 19)]
        seen[y0:y1, x0:x1] = inside[y0:y1, x0:x1]
    # Rivets and letters differ from the sheet round them; so do the edges of the bands.
    grey = door.mean(2).astype(np.float32)
    odd = np.abs(grey - cv2.GaussianBlur(grey, (0, 0), 9)) > 9
    gone |= cv2.dilate(odd.astype(np.uint8), np.ones((9, 9), np.uint8))
    gone[int(80 * s):int(238 * s), int(228 * s):int(1025 * s)] |= cv2.dilate((grey < cv2.GaussianBlur(grey, (0, 0), 30) + 1).astype(np.uint8), np.ones((5, 5), np.uint8))[int(80 * s):int(238 * s), int(228 * s):int(1025 * s)]
    for x in (395, 844):
        cv2.ellipse(gone, (int(x * s), int(1010 * s)), (int(80 * s), int(150 * s)), 0, 0, 360, 1, -1)
        cv2.ellipse(seen, (int(x * s), int(1010 * s)), (int(80 * s), int(150 * s)), 0, 0, 360, 0, -1)
    for x, y, r in ((1012, 334, 12), (625, 1765, 45)):
        cv2.circle(gone, (int(x * s), int(y * s)), int(r * s), 1, -1)
    for x in (195, 624, 1057):
        gone[int(310 * s):, int((x - 8) * s):int((x + 8) * s)] = 1
    keep = ((gone == 0) | (seen > 0)).astype(np.float32)[..., None]
    # Fill from what is left nearby, near things first.
    out, done = door * keep, keep.copy()
    for wide in (2.5, 5, 9, 20, 45, 110):
        w = cv2.GaussianBlur(keep, (0, 0), wide)[..., None]
        c = cv2.GaussianBlur(door * keep, (0, 0), wide) / np.maximum(w, 1e-4)
        take = np.clip(w / 0.2, 0, 1) * (1 - done)
        out += c * take
        done += take
    out /= np.maximum(done, 1e-4)
    out = cv2.GaussianBlur(out, (0, 0), 0.7)
    # Brushed grain in place of the grain of the plate.
    grain = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.8)
    return out * (1 + 0.035 * grain[..., None] / grain.std())


# Against the wall beside it the bronze is .29 as bright, and its stains and worn places are strong.
stained = bare(maroc)
broad = cv2.GaussianBlur(stained, (0, 0), 200)
save('maroc-door', broad * (stained / broad) ** 1.45 * (.93, .965, 1.0))
