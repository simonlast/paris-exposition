"""Copy the painted carnations of Paul Poiret's blue barge from A47155S and
A47156S, two plates made from one place on 5 October 1925.

The plates are averaged, only film grain is taken out, and nothing is
sharpened. The side is laid flat with a camera solved from the window frames.
The far end is pale with haze, so the darkest and palest paint near each point
is brought back to the same two tones all along.

The plates show the bridge end and the middle, x = -8 to 5.3 m on the boat. The
June plate A45420S shows that the other end repeats it mirrored, so it is
mirrored here too. The lamps in front of the paint are filled with patches of
the paint around them. The far end is seen at a slant, so its finest detail is
borrowed from the near flowers. No flower is drawn.

python3 tools/carnations.py PLATES    write public/paintings/carnations.webp

PLATES holds the 1920 px scans. Needs scipy and bm3d.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import least_squares

from barge import clean
from paintings import linear, root, screen, soft
from porch import filled

f, centre = 2275.0, np.array([960, 712.5])  # focal length in pixels of the plate
# Corners of the frames, and points along the head and the foot of the wall.
# Equal letters share an upright or a level, whose places are solved.
marks = [
    ('a', 't', 439.4, 1045), ('b', 't', 1162.8, 772.8), ('c', 'T', 1310, 732.8), ('d', 'T', 1388.9, 698.3),
    ('d', 'S', 1391.7, 893.9), ('c', 'S', 1315.6, 935.6), ('e', 'T', 1478.9, 663.3), ('f', 'T', 1530.6, 640),
    ('f', 'S', 1532.2, 807.8), ('e', 'S', 1482.2, 828.9), ('p', 'w', 1127.8, 701.1), ('q', 'w', 1283.3, 660.6),
    ('r', 'w', 1572.2, 570.6), ('o', 'w', 262.5, 940.6), ('g', 'w', 1597.8, 563.3), ('h', 'z', 1272.2, 1063.3),
    ('i', 'z', 1411.1, 963.3), ('j', 'z', 1544.4, 864.4),
]
uprights, levels = (sorted({m[i] for m in marks}) for i in (0, 1))
# The whole side has two windows, three together, and two, on both flanks. At
# this size it is 20.2 m long, as in the scene, and 1.88 m high.
metre, end, foot = 1 / 3.636, 5.293, 0.585
fine = 200  # pixels per metre
left, right, low, top = -9.2, 5.6, 0.4, 3.0  # the part laid flat
wide, high = round((right - left) * fine), round((top - low) * fine)
middle = -4.8  # of the boat, where the picture is mirrored
start, stop = -15.0, 5.3  # the finished picture
head, base = 0.58, 2.46  # its painted wall, with the frieze above
frieze = 2.59, 2.79


def project(t, x, y):
    (cy, sy), (cp, sp), (cr, sr) = ((np.cos(a), np.sin(a)) for a in t[:3])
    turn = (np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
            @ np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]]))
    q = np.c_[x, y, np.ones_like(x)] @ turn.T
    return q[:, :2] / q[:, 2:] * f + centre


def lay_flat():
    """Homography from the plate to the painted side."""
    i, j = (np.array([names.index(m[k]) for m in marks]) for k, names in ((0, uprights), (1, levels)))
    seen, n = np.float64([m[2:] for m in marks]), 3 + len(uprights)
    miss = lambda t: (project(t, t[3:n][i], t[n:][j]) - seen).ravel()
    first = np.r_[1.07, 0.11, -0.04, np.linspace(0.8, 4.5, len(uprights)), np.full(len(levels), 0.5)]
    fit = least_squares(miss, first, loss='soft_l1', max_nfev=4000)
    print('corners within', round(float(np.abs(miss(fit.x)).max()), 1), 'pixels of the plate')
    x0, y0 = fit.x[3 + uprights.index('g')], fit.x[n + levels.index('z')]
    x, y = np.float64([left, right, right, left]), np.float64([top, top, low, low])
    q = project(fit.x, x0 + (x - end) * metre, y0 - (y - foot) * metre)
    return cv2.findHomography(q, np.c_[(x - left) * fine, (top - y) * fine])[0]


def averaged(a, b):
    grey = [cv2.createCLAHE(4, (12, 12)).apply(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY)) for q in (a, b)]
    about = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(about, [np.int32([[70, 850], [1650, 480], [1700, 640], [900, 1380], [70, 1380]])], 255)
    sift = cv2.SIFT_create(12000, contrastThreshold=0.01)
    (k1, d1), (k2, d2) = sift.detectAndCompute(grey[0], about), sift.detectAndCompute(grey[1], None)
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(d1, d2, k=2) if m.distance < 0.8 * n.distance]
    p, q = np.float32([k1[m.queryIdx].pt for m in pairs]), np.float32([k2[m.trainIdx].pt for m in pairs])
    b = cv2.warpPerspective(b, cv2.findHomography(q, p, cv2.RANSAC, 4)[0], a.shape[1::-1], flags=cv2.INTER_CUBIC)
    a, b, m, steps = np.float32(a), np.float32(b), about > 0, np.linspace(1, 99, 25)
    for i in range(3):
        b[..., i] = np.interp(b[..., i], np.percentile(b[m][:, i], steps), np.percentile(a[m][:, i], steps))
    # Where only one plate has a scratch or a spot, the first is kept.
    apart = np.abs(cv2.GaussianBlur(a - b, (0, 0), 2.5)).max(2)
    w = 0.5 * np.clip((26 - apart) / 12, 0, 1)[..., None]
    return np.uint8(np.clip(a * (1 - w) + b * w, 0, 255) + 0.5)


y, x = np.mgrid[0:high, 0:wide]


def box(a, b, c, d):
    return (x >= a) & (x < c) & (y >= b) & (y < d)


def without_haze(a, paint):
    at, tones = np.arange(300, 2960, 60), []
    for c in at:
        near = a[paint & (abs(x - c) < np.interp(c, [300, 2900], [230, 420]))][::5]
        light = near.sum(1)
        lo, hi = np.percentile(light, [3, 93])
        tones.append(np.r_[np.median(near[light < lo], 0), np.median(near[light > hi], 0)])
    tones = cv2.GaussianBlur(np.float32(tones), (1, 19), 3)
    dark, pale = (np.dstack([np.interp(x[0], at, tones[:, i + k]) for i in range(3)]) for k in (0, 3))
    a = (a - dark) / (pale - dark)
    a = np.where(a < 0.12, 0.12 * np.exp(np.minimum(a - 0.12, 0) / 0.12), a)  # a soft foot to the darks
    navy, milk = np.float32([0.012, 0.02, 0.062]), np.float32([0.80, 0.785, 0.745])
    a = np.float32(np.clip(navy + a * (milk - navy), 0.004, 0.9))
    # Glare lifts the middle tones too. Give each part the tones of the near
    # paint, in the same proportions.
    light, steps = a.mean(2), np.linspace(2, 98, 17)
    want = np.percentile(light[paint & (x < 1480)], steps)
    curves = np.float32([np.interp(light, np.percentile(light[paint & (abs(x - c) < 400)][::5], steps), want)
                         for c in (500, 1100, 1700, 2300, 2700)])
    where = np.interp(x[0], [500, 1100, 1700, 2300, 2700], range(5))
    k = np.minimum(where.astype(int), 3)
    part = where - k
    light2 = curves[k, y, x] * (1 - part) + curves[k + 1, y, x] * part
    return coloured(a * np.clip(light2 / np.maximum(light, 1e-3), 0.4, 1.6)[..., None])


def coloured(a):
    """Match the June plate, where the paint is fresh and lit by the sky. Beside
    the white frames its middle tone is a third as bright, and half again as
    blue as in October. That blue is taken, but not all of the darkness."""
    light = a.mean(2, keepdims=True)
    a = a * np.power(np.maximum(light, 1e-3) / 0.75, 0.2)
    dim = 1 - np.clip(light / 0.72, 0, 1)
    a = a * (1 + dim * np.float32([-0.18, -0.05, 0.5]))
    # In June the palest petals stay well under the white of the frames, and
    # the bunches never go black.
    return np.float32(np.clip(np.float32([0.022, 0.03, 0.058]) + a * 0.8, 0.004, 0.86))


def recover(a):
    own = (x > 248 + (108 - y) * 0.35) & (y < np.interp(x, [185, 435, 745, 860], [232, 328, 408, 500]))
    windows = box(434, 172, 1318, 434) | box(1665, 180, 1928, 396) | box(2255, 170, 2530, 396)
    lamps = np.zeros((high, wide), np.uint8)
    for u, v, r, s in ((459, 124, 40, 36), (846, 114, 44, 34), (1528, 118, 66, 26), (1985, 124, 96, 40), (2690, 132, 84, 30)):
        cv2.ellipse(lamps, (u, v), (r, s), 0, 0, 360, 1, -1)
    a = screen(without_haze(a, own & ~windows & (lamps == 0) & (y > 116) & (y < 474)))
    a[107:118], a[478:488] = a[128:117:-1], a[477:467:-1]  # the moulding's shade, and the rubbing strake
    # Fill each lamp from the paint beside it, and one corner under the windows.
    hole = np.uint8((lamps > 0) | (~own & box(745, 0, 900, high)))
    for u, v, r, s, sizes in ((440, 690, 108, 240, (8, 4, 2)), (664, 1060, 108, 240, (8, 4, 2)),
                              (1400, 1640, 108, 250, (8, 4, 2)), (2480, 2880, 108, 240, (8, 4, 2)), (745, 1300, 434, 485, (4, 2))):
        crop = slice(r, s), slice(u, v)
        a[crop] = filled(a[crop], hole[crop], sizes)
    # One lamp hides the top of a bunch. The bunch below it is turned up there.
    m = soft(np.float32(((x - 1985) / 96) ** 2 + ((y - 118) / 46) ** 2 < 1), 3)[..., None]
    a[100:172] = a[100:172] * (1 - m[100:172]) + a[248:176:-1] * m[100:172]
    return a + finer(a, (own | box(745, 434, 900, 485)) & ~windows), own


def finer(a, seen, k=2, n=17):
    """Detail for the far end, which the camera saw at a slant.

    The same bunches and daisies stand near the camera. Near paint is blurred
    as much as the far paint is, the piece that looks most alike is found, and
    what the blur took from it is given back. The drawing stays where the plate
    has it, but these berries and spokes are borrowed (Freeman et al., 2002)."""
    small = cv2.resize(np.float32(a), (wide // k, high // k), interpolation=cv2.INTER_AREA)
    seen = seen & (y >= 108) & (y < 485)
    seen = cv2.resize(np.float32(seen), (wide // k, high // k), interpolation=cv2.INTER_AREA) > 0.99
    across, h = np.arange(wide // k)[None], n // 2
    source = (cv2.erode(np.uint8(seen), np.ones((n, n), np.uint8), borderValue=0) > 0) & (across < 740)
    pad = lambda q: np.pad(q, ((h, h), (h, h), (0, 0)), 'reflect')
    pieces = lambda q: np.lib.stride_tricks.sliding_window_view(pad(q), (n, n), (0, 1))
    # Matching goes by the drawing, and only half by the tone.
    code = lambda q: (q - q.mean((2, 3), keepdims=True) / 2).reshape(len(q), -1)
    bell = np.exp(-((np.arange(n) - h) ** 2) / 18)
    bell = np.float32(np.outer(bell, bell))
    total, count = np.zeros_like(pad(small)), np.zeros(pad(small).shape[:2], np.float32)
    rng = np.random.default_rng(1)
    for start, stop, blur in ((740, 860, 1.2), (860, 1000, 2.2), (1000, 1160, 3.4), (1160, 1330, 4.6), (1330, 1460, 5.6)):
        ty, tx = np.nonzero(seen & (across >= start) & (across < stop))
        even = (ty % 2 == 0) & (tx % 2 == 0)
        ty, tx = ty[even], tx[even]
        dull, sharp = [], []
        for turn in (1, -1):
            sy, sx = np.nonzero(source[:, ::turn])
            some = rng.permutation(len(sy))[:9000]
            sy, sx = sy[some], sx[some]
            facing = small[:, ::turn]
            dull.append(pieces(cv2.GaussianBlur(facing, (0, 0), sigmaX=blur, sigmaY=max(blur * 0.3, 0.3)))[sy, sx])
            sharp.append(pieces(facing)[sy, sx])
        dull, sharp = np.concatenate(dull), np.concatenate(sharp)
        book, ask = code(dull), code(pieces(small)[ty, tx])
        mean = book.mean(0)
        axes = np.linalg.svd(book[::6] - mean, full_matrices=False)[2][:24].T
        best = cKDTree((book - mean) @ axes).query((ask - mean) @ axes, workers=-1)[1]
        lost = sharp[best] - dull[best]
        for i in range(n):
            for j in range(n):
                np.add.at(total, (ty + i, tx + j), lost[:, :, i, j] * bell[i, j])
                np.add.at(count, (ty + i, tx + j), bell[i, j])
    lost = (total / np.maximum(count, 1e-4)[..., None])[h:-h, h:-h]
    return cv2.resize(lost, (wide, high), interpolation=cv2.INTER_CUBIC)


def whole(a, own):
    """The full side: what the plates show, then the mirrored rest."""
    size = round((stop - start) * fine), round((base - head) * fine)
    u = np.float32(np.arange(size[0]) / fine + start)
    v = np.float32((top - base) * fine + np.arange(size[1]))
    here = (u - left) * fine
    there = (2 * middle - u - left) * fine
    # The last 10 cm are lost in glare. They repeat the paint before them.
    look = lambda q, u: cv2.remap(np.float32(q), np.tile(np.float32(2874 - abs(u - 2874)), (size[1], 1)),
                                  np.tile(v[:, None], (1, size[0])), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    seen = (look(own, here) > 0.99) | (here > 750)
    seen &= ~((here < 750) & (v[:, None] > 434))  # the seam runs in a pale gap
    w = np.clip(soft(cv2.erode(np.float32(seen), np.ones((13, 13)), borderValue=1), 4), 0, 1)[..., None]
    return even_columns(look(a, here) * w + look(a, there) * (1 - w))


def even_columns(a):
    """The far end is stretched from a few columns of the plate, so any that came
    out lighter shows as a line from head to foot. No line of the drawing does
    that. What a whole column shares, and its neighbours lack, is taken out."""
    light = np.log(np.maximum(a.mean(2), 1e-3))
    for sigma in (1.5, 4, 9):
        apart = light - cv2.GaussianBlur(light, (0, 0), sigmaX=sigma * 2, sigmaY=0.1)
        for band in (24, 90):  # px. A line may fade on its way down.
            line = cv2.GaussianBlur(np.clip(apart, -0.09, 0.09), (0, 0), sigmaX=0.1, sigmaY=band)
            light, apart = light - line, apart - line
    return np.float32(a * np.exp(light - np.log(np.maximum(a.mean(2), 1e-3)))[..., None])


def lattice(a, across):
    """The frieze, from its clear stretch between two lamps. It runs on evenly."""
    a = a[round((top - frieze[1]) * fine):round((top - frieze[0]) * fine), 488:690]
    grey = a.mean(2) - a.mean()
    pitch = max(range(60, 130), key=lambda n: np.mean(grey[:, n:] * grey[:, :-n]) / np.sqrt(np.mean(grey[:, n:] ** 2) * np.mean(grey[:, :-n] ** 2)))
    print('lattice repeats every', pitch / fine, 'm')
    # Cross-fade one repeat into the next, so the join does not show.
    w = np.linspace(0, 1, 24)[None, :, None]
    one = a[:, :pitch].copy()
    one[:, :24] = a[:, pitch:pitch + 24] * (1 - w) + one[:, :24] * w
    return np.tile(one, (1, across // pitch + 1, 1))[:, :across]


def weathered(a):
    """The side as A45420S shows it from across the deck. Beside the white hull
    of the next boat, in the same light, the paint averages 44, 45 and 53%. The
    white frames stay bright, so the pale petals are dull paint, not white. The
    foot is dirtier. No rain lines: the paint was weeks old."""
    n, m = a.shape[:2]
    light = a.mean(2, keepdims=True)
    a = light + (a - light) * 0.85
    a = a * (0.84 - 0.16 * light)
    rng = np.random.default_rng(1925)
    worn = cv2.resize(cv2.GaussianBlur(np.float32(rng.normal(size=(n // 8, m // 8))), (0, 0), 5), (m, n), interpolation=cv2.INTER_CUBIC)
    v = np.linspace(0, 1, n)[:, None]
    a = a * (1 + 0.04 * worn / worn.std())[..., None]
    grime = np.clip((v - 0.80) / 0.20, 0, 1) ** 1.5 * (0.75 + 0.1 * worn / worn.std())
    dirt = np.float32([0.105, 0.10, 0.082])
    return np.float32(a * (1 - 0.45 * grime[..., None]) + dirt * 0.45 * grime[..., None])


if __name__ == '__main__':
    plates = [cv2.imread(str(Path(sys.argv[1]) / (n + '.jpg'))) for n in ('A47155S', 'A47156S')]
    lab = clean(averaged(*plates)[440:1390])
    place = lay_flat() @ np.float64([[1, 0, 0], [0, 1, 440], [0, 0, 1]])
    flat = cv2.warpPerspective(lab, place, (wide, high), flags=cv2.INTER_AREA)
    flat = linear(np.clip(cv2.cvtColor(flat, cv2.COLOR_LAB2RGB), 0, 1)).astype(np.float32)
    strip = flat[30:92, 488:690]
    dark, pale = np.percentile(strip.reshape(-1, 3), [2, 96], axis=0)
    trellis = screen(np.clip(np.float32([0.10, 0.15, 0.30]) + (flat - dark) / (pale - dark) * np.float32([0.70, 0.64, 0.48]), 0.02, 0.85))
    side = whole(*recover(flat))
    out = np.vstack([weathered(lattice(trellis, side.shape[1])), weathered(side)])
    path = root / 'public/paintings/carnations.webp'
    cv2.imwrite(str(path), np.uint8(np.clip(out, 0, 1) * 255 + 0.5)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])
    print(path.relative_to(root), out.shape, path.stat().st_size // 1000, 'KB')
