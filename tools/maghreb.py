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
    out[:, s0:s1] = clear
    out[:, w - s1:w - s0] = clear[:, ::-1]
    slate = np.median(a[180:300, 440:530].reshape(-1, 3), 0)
    grain = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (h, w, 1)).astype(np.float32), (0, 0), 7)[..., None] * 18
    f0, f1 = s1 - 30, w - s1 + 30
    line = lambda y: np.median(a[y, 330:560], 0)
    for y in range(h):
        out[y, f0:f1] = line(y) if y < 86 or y > 352 else slate + grain[y, f0:f1]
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

    # Turned lattice: rods with a bead at each crossing, sixteen holes of 23 mm.
    m = 512
    y, x = (np.mgrid[:m, :m] + 0.5) / 32
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - i - 0.5, y - j - 0.5
    odd = (i + j) % 2 == 1
    slant = (np.abs(u) + np.abs(v)) * 0.74 - 0.34
    waist = np.minimum(np.hypot(np.abs(u) - 0.2, v * 1.2), np.hypot(u * 1.2, np.abs(v) - 0.2)) - 0.21
    hole = np.where(odd, np.minimum(slant, np.hypot(u, v) - 0.31), waist)
    depth = np.clip(-hole / 0.05 + 0.5, 0, 1)[..., None]
    wood = np.array((92, 132, 164), np.float32) * (0.86 + 0.22 * np.clip(hole / 0.16, 0, 1))[..., None]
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
    """The average gives the drawing: a pale lozenge, a rust one in it and a blue eye."""
    n = 256
    y, x = (np.mgrid[:n, :n] + 0.5) / n * 2 - 1
    d, r = np.abs(x) + np.abs(y), np.hypot(x, y)
    mean = cv2.resize(tile(), (n, n), interpolation=cv2.INTER_CUBIC)
    edge = lambda v, at, wide=0.02: np.clip((at - v) / wide + 0.5, 0, 1)[..., None]
    pale, rust, blue, olive = [np.array(c, np.float32) for c in ((132, 140, 144), (70, 76, 96), (74, 50, 36), (92, 90, 88))]
    a = np.ones((n, n, 3), np.float32) * olive
    corner = np.hypot(np.abs(x) - 1, np.abs(y) - 1)
    a = a * (1 - edge(corner, 0.34)) + np.array((112, 98, 92)) * edge(corner, 0.34)
    a = a * (1 - edge(corner, 0.16)) + rust * edge(corner, 0.16)
    a = a * (1 - edge(d, 0.98)) + pale * edge(d, 0.98)
    a = a * (1 - edge(d, 0.86)) + rust * edge(d, 0.86)
    petal = np.minimum(np.hypot(np.abs(x) - 0.36, y * 1.5), np.hypot(x * 1.5, np.abs(y) - 0.36))
    a = a * (1 - 0.7 * edge(petal, 0.17)) + np.array((96, 102, 118)) * 0.7 * edge(petal, 0.17)
    a = a * (1 - edge(r, 0.3)) + np.array((112, 118, 122)) * edge(r, 0.3)
    a = a * (1 - edge(r, 0.21)) + blue * edge(r, 0.21)
    a = a * 1.2 + 6 * mean
    seam = np.maximum(np.abs(x), np.abs(y))
    a = a * (1 - np.clip((seam - 0.982) / 0.01, 0, 1)[..., None]) + 150 * np.clip((seam - 0.982) / 0.01, 0, 1)[..., None]
    # The bands read as one grey violet from the court. Keep the drawing quiet.
    return 0.32 * a.mean((0, 1)) + 0.68 * a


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
save('maroc-door', maroc * (92 / broad) ** 0.8)
