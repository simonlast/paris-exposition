"""Pictures of the bedroom in the Hôtel du Collectionneur.

python3 tools/house/bedroom.py <folder>

The folder holds bed-carpet.png, bed-damask.png and bed-west.png, squared up from
plate 29 of Ruhlmann's album at the Musée des Arts décoratifs. The plate may only
be linked, so the carpet, the damask and the picture are drawn again in a few flat
tones. The plate is black and white: La Construction moderne of 3 January 1926
names ivory-white damask and a pale pink carpet edged and crossed in grey-blue.
"""
import sys

import cv2
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.optimize import least_squares

folder = sys.argv[1] + "/"
rng = np.random.default_rng(29)
read = lambda n: cv2.cvtColor(cv2.imread(folder + n), cv2.COLOR_BGR2GRAY).astype(np.float32)
soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def save(name, rgb, quality):
    o = np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1]
    cv2.imwrite(f"public/paintings/{name}.webp", o, [cv2.IMWRITE_WEBP_QUALITY, quality])


# ---- Carpet, 3.29 by 2.32 m. bed-carpet.png squares it up at 300 px to the metre. It
# shows two thirds of the lines, and those that show twice fall on each other when it
# is turned half round (within 1 cm), so the hidden half is the other half, turned.
# Each band is given by its two edges, read there, and a number of lines between.
bands = [
    # name, one edge, other edge, lines, width
    ("low", [(240, 362), (190, 415), (140, 462), (50, 512)], [(292, 462), (240, 500), (190, 535), (125, 565), (40, 594)], 7, 5.5),
    ("foot", [(312, 533), (265, 552), (220, 590), (180, 632), (138, 690)], [(328, 620), (292, 640), (262, 664), (240, 696)], 7, 5.5),
    ("level", [(430, 477), (520, 466), (612, 478)], [(452, 612), (520, 604), (590, 612)], 8, 7),
    ("steep", [(676, 368), (640, 420), (606, 490), (591, 550), (582, 620), (580, 700)], [(760, 455), (738, 505), (722, 560), (712, 620), (708, 700)], 8, 7),
    ("over", [(30, 126), (165, 188), (262, 248), (330, 310), (372, 360), (410, 420), (432, 478), (447, 540), (455, 600), (456, 700)], [(30, 206), (165, 283), (232, 370), (275, 430), (300, 500), (318, 570), (326, 630), (327, 700)], 8, 9),
]
K = 1.5
x0, y0, x1, y1 = 25, 18, 1012, 713
W, H = int((x1 - x0) * K), int((y1 - y0) * K)


def curve(points, n=90):
    p = np.float32(points)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    q = CubicSpline(t / t[-1], p)(np.linspace(0, 1, n))
    return np.float32(q)


def drawn(flip):
    """Ink and the ground each band covers, over what lies below it."""
    place = lambda p: ((np.float32([1037, 731]) - p if flip else p) - [x0, y0]) * K
    for name, a, b, n, wide in bands:
        if (name == "over") != top:
            continue
        a, b = curve(a), curve(b)
        if name == "over":
            ground = np.int32(np.vstack([place(a), place(b)[::-1]]))
            cv2.fillPoly(ink, [ground], 0)
        for i in range(n):
            p = place(a + (b - a) * i / (n - 1))
            p = p + soft(rng.normal(0, 1, p.shape).astype(np.float32), 1.5) * 1.2
            # Where a band runs together its lines grow thin.
            apart = np.hypot(*(b - a).T) / (n - 1)
            for k in range(len(p) - 1):
                t = max(1, int(round(min(wide, 0.52 * apart[k]) * K)))
                cv2.line(ink, *[tuple(int(c) for c in q * 16) for q in p[k : k + 2]], 255, t, cv2.LINE_AA, 4)


ink = np.zeros((H, W), np.uint8)
for top in (False, True):
    drawn(False)
    drawn(True)
Y, X = np.mgrid[:H, :W].astype(np.float32)
pile = lambda s, k: (lambda n: n / n.std() * k)(soft(rng.normal(0, 1, (H, W)).astype(np.float32), s))
# Long wool frays every edge a little.
ink = cv2.remap(ink, X + pile(2.4, 1.1), Y + pile(2.4, 1.1), cv2.INTER_LINEAR).astype(np.float32) / 255
d = np.minimum(np.minimum(Y, H - 1 - Y), np.minimum(X, W - 1 - X))
edge = np.clip((52 + pile(4, 2.5) - d) / 2, 0, 1)
ink = np.maximum(ink, edge)[..., None]
wool = np.float32([211, 190, 176]) * (1 + pile(18, 0.02) + pile(1.2, 0.045))[..., None]
grey = np.float32([72, 80, 92]) * (1 + pile(1.2, 0.08))[..., None]
save("house-bed-carpet", wool + (grey - wool) * ink, 74)

# ---- Damask by Stéphany: one repeat of 0.621 by 1.076 m. Five stand side by side on the
# wall behind the bed. Each is laid on the second to a fraction of a pixel, and their mean
# is free of grain: flowers cut out of a ground of small leaves, with plain lozenges.
S, k, m = 400, 3, 20
P, Q = 0.621 * S, 1.076 * S
tw, th = int(round(P * k)), int(round(Q * k))
w = read("bed-damask.png")
w = w - soft(w, 45)
w /= soft(w * w, 45) ** 0.5
# The lamp, the edges of the wall and the bed.
free = np.zeros(w.shape, np.float32)
free[: int(1.34 * S), int(0.06 * S) : int(2.95 * S)] = 1
free[int(0.27 * S) : int(0.86 * S), int(1.05 * S) : int(1.95 * S)] = 0
Y, X = np.mgrid[-m * k : th + m * k, -m * k : tw + m * k].astype(np.float32) / k


def repeat(i, j, p=(0,) * 6):
    x = np.float32(X + 0.02 * S + i * P + p[0] + p[1] * X + p[2] * Y)
    y = np.float32(Y + j * Q + p[3] + p[4] * X + p[5] * Y)
    seen = cv2.remap(free, x, y, cv2.INTER_LINEAR, borderValue=0) > 0.99
    return np.where(seen, cv2.remap(w, x, y, cv2.INTER_CUBIC, borderValue=0), np.nan)


first = repeat(1, 0)
few = lambda a: soft(np.nan_to_num(a), 4)[::4, ::4]
real = lambda q: (np.array(q) - 50) * [1, 0.005, 0.005, 1, 0.005, 0.005]


def lay(i, j):
    def miss(q):
        a = repeat(i, j, real(q))
        both = (np.isfinite(a) & np.isfinite(first))[::4, ::4]
        return ((few(a) - few(first)) * both).ravel()

    starts = [(50 + x, 50, 50, 50 + y, 50, 50) for x in range(-8, 9, 4) for y in range(-8, 9, 4)]
    start = min(starts, key=lambda q: np.sum(miss(q) ** 2))
    return repeat(i, j, real(least_squares(miss, start, diff_step=6e-3, max_nfev=14).x))


layers = [first] + [lay(i, 0) for i in (0, 2, 3, 4)] + [lay(i, 1) for i in range(5)]
cell = np.nan_to_num(np.nanmean(np.stack(layers), axis=0)).astype(np.float32)
cell -= soft(cell, 130)
cell /= np.sqrt(soft(cell * cell, 110))
# Margins fade into the repeat beside them, so the cloth runs on without a seam.
M = m * k
fade = lambda n: np.minimum(1, np.minimum(np.arange(n) + 0.5, n - 0.5 - np.arange(n)) / (2 * M))
near = np.float32(fade(th + 2 * M)[:, None] * fade(tw + 2 * M)[None])
t, sum_ = np.zeros((th, tw), np.float32), np.zeros((th, tw), np.float32)
rows, cols = (np.arange(th + 2 * M) - M) % th, (np.arange(tw + 2 * M) - M) % tw
np.add.at(t, np.ix_(rows, cols), cell * near)
np.add.at(sum_, np.ix_(rows, cols), near)
t /= sum_
middle = lambda a: a[th : 2 * th, tw : 2 * tw]
wrap = lambda a, s: middle(soft(np.tile(np.float32(a), (3, 3)), s))
disc = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def ridge(a, s):
    b = soft(np.tile(a, (3, 3)), s)
    xx, yy, xy = (cv2.Sobel(b, cv2.CV_32F, *d) for d in ((2, 0), (0, 2), (1, 1)))
    return np.maximum(middle((xx + yy) / 2 + np.sqrt((xx - yy) ** 2 / 4 + xy**2)), 0)


dark = np.tile((wrap(t, 5.5) < -0.75).astype(np.uint8), (3, 3))
dark = cv2.morphologyEx(cv2.morphologyEx(dark, cv2.MORPH_OPEN, disc(19)), cv2.MORPH_CLOSE, disc(25))
_, lab, stats, _ = cv2.connectedComponentsWithStats(dark)
lozenge = wrap(middle(np.isin(lab, np.nonzero(stats[1:, 4] > 42000)[0] + 1)), 2)
flower = wrap(middle(dark), 1.5)
round_ = middle(cv2.dilate(dark, disc(13))).astype(np.float32)
form = np.maximum(round_ * np.clip((-wrap(t, 2.0) - 0.45) / 0.3, 0, 1), lozenge * wrap(middle(dark), 1))
d = ridge(t, 2.3)
line = np.clip((d / np.sqrt(wrap(d * d, 40)) - 0.55), 0, 1) * (1 - wrap(round_, 2))
v = ridge(-t, 2.6)
vein = np.clip((v / np.sqrt((v * v)[flower > 0.9].mean()) - 0.6) / 1.4, 0, 1) * flower * (1 - lozenge)
ivory, mid, dim, pale = map(np.float32, [(214, 206, 186), (160, 153, 137), (178, 170, 152), (192, 185, 167)])
out = ivory + (dim - ivory) * line[..., None]
out = out + (mid - out) * form[..., None]
out = out + (pale - out) * (vein * form)[..., None]
# The figure starts 2 cm in from the edge of the squared-up wall.
out = np.roll(out, int(0.02 * S * k), axis=1)
save("house-damask", out + rng.normal(0, 1.6, (th, tw, 1)), 82)

# ---- The picture beside the commode, 0.8 by 0.6 m: dark flowers on a pale ground.
S = 400
p = read("bed-west.png")[int((2.6 - 1.62) * S) : int((2.6 - 1.04) * S), int((4.2 - 2.2) * S) : int((4.2 - 1.43) * S)]
p = cv2.bilateralFilter(cv2.resize(p, None, fx=2.2, fy=2.2, interpolation=cv2.INTER_CUBIC), 9, 9, 4)
lo, hi = np.percentile(p, [0.5, 99])
tones = np.float32([(52, 48, 46), (104, 96, 86), (143, 134, 117), (174, 165, 146), (198, 190, 170), (212, 205, 188)])
t = np.clip((p - lo) / (hi - lo), 0, 0.999) * 5
k = np.floor(t).astype(int)
step = np.clip((t - k - 0.5) * 2 + 0.5, 0, 1)[..., None]
save("house-flowers", tones[k] + (tones[k + 1] - tones[k]) * step, 78)
