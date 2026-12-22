"""Copies Costantini's silver frieze and the painted bowl from A47910.

python -I tools/italyFrieze.py A47910.jpg public/italy/frieze.webp

The plate (CC0, Musee Albert-Kahn, 2000 pixels wide) is read through its solved
camera onto the end wall, the half dome and the bowl. Light is evened out and
grain removed. Nothing is drawn. Where a column or a bronze hides the wall the
gap is filled with a neighbouring piece of the same frieze, and the half of the
wall outside the picture repeats the visible half.
"""

import sys

import cv2
import numpy as np
from scipy.ndimage import percentile_filter

# Place in the pavilion's frame above the hall floor, yaw, pitch, roll in
# degrees, focal length and principal point in pixels of the plate.
c = [
    5.85973,
    1.6008,
    -1.78028,
    -41.70643,
    -0.51857,
    -0.07441,
    1891.5222,
    1002.31069,
    1016.29225,
]


def camv(X):
    x, y, z, yaw, pit, rol, f, sx, sy = c
    a = np.radians(yaw)
    r = np.array([np.cos(a), 0, np.sin(a)])
    fw = np.array([np.sin(a), 0, -np.cos(a)])
    u = np.array([0, 1.0, 0])
    p = np.radians(pit)
    F = fw * np.cos(p) + u * np.sin(p)
    U = -fw * np.sin(p) + u * np.cos(p)
    q = np.radians(rol)
    R2 = r * np.cos(q) + U * np.sin(q)
    U2 = -r * np.sin(q) + U * np.cos(q)
    d = X - np.array([x, y, z])
    w = d @ F
    return np.stack([f * (d @ R2) / w + sx, -f * (d @ U2) / w + sy], -1)


raw = cv2.imread(sys.argv[1])
# The starch grain is strong in colour and weak in tone, so tone keeps its edges
# and colour is smoothed much more.
den = cv2.fastNlMeansDenoisingColored(raw, None, 3, 14, 5, 17)
ycc = cv2.cvtColor(den, cv2.COLOR_BGR2YCrCb).astype(np.float32)
for i in (1, 2):
    ycc[..., i] = cv2.bilateralFilter(ycc[..., i], 13, 9, 5)
crisp = ycc[..., 0]
ycc[..., 0] = np.clip(crisp + 0.55 * (crisp - cv2.GaussianBlur(crisp, (0, 0), 1.6)), 0, 255)
den = cv2.cvtColor(ycc.round().astype(np.uint8), cv2.COLOR_YCrCb2BGR)
lab = cv2.cvtColor(den, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
lin = np.where(lab <= 0.04045, lab / 12.92, ((lab + 0.055) / 1.055) ** 2.4).astype(
    np.float32
)


def samp(X):
    q = camv(X).astype(np.float32)
    return cv2.remap(
        lin,
        q[..., 0],
        q[..., 1],
        cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(np.nan,) * 3,
    )


S = 273
W, H = 2048, 944


def flat(w, valid, k=61):
    L = np.where(valid, w.mean(-1), 0).astype(np.float32)
    q = 0.125
    sm = cv2.resize(
        cv2.GaussianBlur(L, (0, 0), 2), None, fx=q, fy=q, interpolation=cv2.INTER_AREA
    )
    g = percentile_filter(sm, 95, size=35)
    g = cv2.GaussianBlur(g, (0, 0), 9)
    g = cv2.resize(g, L.shape[::-1], interpolation=cv2.INTER_CUBIC)
    c = w / np.maximum(g, 1e-3)[..., None]
    l = cv2.GaussianBlur(c.mean(-1).astype(np.float32), (0, 0), 1.2)
    dev = np.sqrt(cv2.GaussianBlur((l - 1) ** 2, (0, 0), 45))
    gain = np.clip(0.36 / np.maximum(dev, 0.05), 1, 1.9)[..., None]
    # Stretch the tone alone. Channel by channel, dark rust would end up black.
    tone = np.maximum(c.mean(-1, keepdims=True), 1e-3)
    return np.clip(c * np.clip(1 - (1 - tone) * gain, 0.035, 1.25) / tone, 0, 1.25)


def wall(xs):
    ys = 3.84 + (np.arange(H)[::-1] + 0.5) / S
    X, Y = np.meshgrid(xs, ys)
    return samp(np.stack([X, Y, np.full_like(X, -11.43)], -1)), X, Y


xl = -7.5 + (np.arange(W) + 0.5) / S
A, X, Y = wall(xl)
B, _, _ = wall(-xl)
ok = lambda w: ~np.isnan(w).any(-1)


def seen(xs):
    x, y = np.meshgrid(xs, Y[:, 0])
    q = camv(np.stack([x, y, np.full_like(x, -11.43)], -1))
    m = ((q[..., 1] > 84) & (q[..., 0] < 1905) & (q[..., 0] > 95)).astype(np.uint8)
    return cv2.erode(m, np.ones((9, 9))) > 0


fa = flat(np.nan_to_num(A), seen(xl))
fb = flat(np.nan_to_num(B), seen(-xl))


def box(x0, x1, y0, y1):
    return (X > x0) & (X < x1) & (Y > y0) & (Y < y1)


R = fa.copy()
# right half mirrored, nearer the camera, over the middle where the plate shows it
n0 = (
    cv2.GaussianBlur(
        np.random.default_rng(5).normal(size=X.shape).astype(np.float32), (0, 0), 12
    )
    * 12
)
hid = cv2.distanceTransform(seen(-xl).astype(np.uint8), cv2.DIST_L2, 5)
r = ((X + 2.2 + 0.12 * n0 > 0) & (hid > 30 + 20 * n0)).astype(np.float32)
r = cv2.GaussianBlur(r.astype(np.float32), (0, 0), 2.5)[..., None]
R = R * (1 - r) + np.nan_to_num(fb) * r
K = R.copy()
P1 = (-3.6, 6.2)
P2 = (-2.3, 5.52)
P3 = (-4.8, 4.97)
P4 = (-5.55, 4.97)


def patch(R, dst, src, flip):
    (x0, y0, w, h), (u, v) = dst, src
    i = lambda x: int(round((x + 7.5) * S))
    j = lambda y: int(round(H - (y - 3.84) * S))
    ww, hh = int(w * S), int(h * S)
    a, b, c, d = i(x0), j(y0 + h), i(u), j(v + h)
    s = K[max(d, 0) : d + hh, c : c + ww].copy()
    if flip:
        s = s[:, ::-1]
    a0, b0 = max(a, 0), max(b, 0)
    s = s[b0 - b :, a0 - a :]
    t = R[b0 : b0 + s.shape[0], a0 : a0 + s.shape[1]]
    s = s[: t.shape[0], : t.shape[1]]
    p = np.pad(np.ones(t.shape[:2], np.uint8), 1)
    p[0] = p[-1] = 0
    p[:, 0] = p[:, -1] = 0
    if b0 == 0:
        p[0] = 1
    if b0 + t.shape[0] >= H - 2:
        p[-1] = 1
    if a0 == 0:
        p[:, 0] = 1
    if a0 + t.shape[1] >= W - 2:
        p[:, -1] = 1
    k = cv2.distanceTransform(p, cv2.DIST_L2, 5)[1:-1, 1:-1]
    n = (
        cv2.GaussianBlur(
            np.random.default_rng(int(1000 * abs(x0 + y0)))
            .normal(size=k.shape)
            .astype(np.float32),
            (0, 0),
            10,
        )
        * 10
        * 3.5
    )
    m = cv2.GaussianBlur((k + n * 9 > 26).astype(np.float32), (0, 0), 2)[..., None]
    R[b0 : b0 + t.shape[0], a0 : a0 + t.shape[1]] = t * (1 - m) + s * m


patch(R, (-3.45, 5.12, 1.35, 1.12), P3, True)
patch(R, (-3.45, 4.4, 1.4, 0.95), P2, True)
patch(R, (-3.45, 3.7, 1.3, 0.95), P1, False)
patch(R, (-6.95, 5.1, 1.3, 1.08), P3, False)
patch(R, (-7.7, 5.1, 1.15, 1.08), P4, True)
patch(R, (-7.0, 4.35, 1.25, 0.95), P2, False)
patch(R, (-7.7, 4.35, 1.2, 0.95), P1, True)
patch(R, (-7.7, 3.6, 1.3, 0.95), P2, True)
patch(R, (-6.75, 3.6, 1.0, 0.95), P1, False)
# The frame of the middle window hides the top of the sheet at the axis.
patch(R, (-0.85, 6.8, 1.1, 0.6), (-2.2, 6.66), True)
R = np.nan_to_num(R)
g = lambda a: (np.clip(a * 0.75, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]
# dome sheet: columns azimuth -90..90, rows elevation 90..0
n = 1024
az = np.radians(-83 + 166 * (np.arange(n) + 0.5) / n)
el = np.radians(0.5 + 82 * (1 - (np.arange(n // 1) + 0.5) / n))


def dome(s):
    a, e = np.meshgrid(az * s, el)
    X = np.stack(
        [
            2.06 * np.sin(a) * np.cos(e),
            3.84 + 1.89 * np.sin(e),
            -11.43 - 2.06 * np.cos(a) * np.cos(e),
        ],
        -1,
    )
    N = np.stack([-np.sin(a) * np.cos(e), -np.sin(e), np.cos(a) * np.cos(e)], -1)
    V = np.array(c[:3]) - X
    V /= np.linalg.norm(V, axis=-1, keepdims=True)
    # hidden behind the arch where the ray leaves the wall outside the opening
    t = (-11.43 - X[..., 2]) / np.maximum(V[..., 2], 1e-4)
    hx = X[..., 0] + V[..., 0] * t
    hy = X[..., 1] + V[..., 1] * t
    vis = ((hx / 2.03) ** 2 + ((np.maximum(hy, 3.84) - 3.84) / 1.87) ** 2 < 1) & (
        V[..., 2] > 0
    )
    f = (N * V).sum(-1)
    return np.nan_to_num(samp(X)), f * vis


a0, f0 = dome(1)
a1, f1 = dome(-1)
f0 = np.clip(f0 - 0.12, 0, 1)
f1 = np.clip(f1 - 0.12, 0, 1)
u = np.broadcast_to(np.linspace(-1, 1, n)[None], (n, n))
d0 = flat(a0, f0 > 0)
d1 = flat(a1, f1 > 0)
nz = (
    cv2.GaussianBlur(
        np.random.default_rng(8).normal(size=(n, n)).astype(np.float32), (0, 0), 14
    )
    * 50
)
w = cv2.GaussianBlur(
    (np.degrees(az)[None] + nz * 6 < 32).astype(np.float32), (0, 0), 2.5
)[..., None]
D = d0 * w + d1 * (1 - w)
# basin: columns azimuth -30..90 from the front towards the right, rows rim to foot
bw, bh = 1024, 512
P = np.array(
    [
        [1.0, 1.31],
        [0.955, 1.24],
        [0.88, 1.12],
        [0.77, 0.99],
        [0.62, 0.86],
        [0.45, 0.75],
        [0.3, 0.68],
    ]
)
tt = np.linspace(0, 1, bh)
k = np.linspace(0, 1, len(P))
rr = np.interp(tt, k, P[:, 0])
yy = np.interp(tt, k, P[:, 1])
ba = np.radians(-30 + 120 * (np.arange(bw) + 0.5) / bw)
a, _ = np.meshgrid(ba, tt)
r = rr[:, None]
y = np.broadcast_to(yy[:, None], a.shape)
X3 = np.stack([1.15 * r * np.sin(a), y, -11.6 + 0.97 * r * np.cos(a)], -1)
BS = np.nan_to_num(samp(X3))
L = BS.mean(-1)
G = cv2.GaussianBlur(
    cv2.dilate(cv2.GaussianBlur(L, (0, 0), 2), np.ones((61, 61))), (0, 0), 40
)
BF = np.clip(BS / np.maximum(G, 1e-3)[..., None], 0, 1.1)


# The left bay: the wall beside the end and the wall of the window
# round it. Both are read from the plate too, so the trees keep their trunks. The
# other three corners of the hall show the same sheets turned over.
Q = 130
MID = (-11.43 - 1.8) / 2


def side(wide, tall, place):
    """`place` turns metres along and up the sheet into points of the hall."""
    u, v = np.meshgrid(
        (np.arange(int(wide * Q)) + 0.5) / Q, (np.arange(int(tall * Q))[::-1] + 0.5) / Q
    )
    P, real = place(u, v)
    q = camv(P)
    m = real & (q[..., 0] > 100) & (q[..., 1] > 74) & (q[..., 0] < 1900)
    # The plant of glass and iron in the urn, and the bronze on the first column.
    for x0, x1, y0, y1 in ((222, 350, 625, 1484), (615, 705, 445, 1484)):
        m &= ~((q[..., 0] > x0) & (q[..., 0] < x1) & (q[..., 1] > y0) & (q[..., 1] < y1))
    m = cv2.erode(m.astype(np.uint8), np.ones((5, 5)), borderValue=1) > 0
    w = np.nan_to_num(samp(P))
    w[~m] = 0
    return flat(w, m), m


def seam(e):
    """Cheapest cut from the first row of an error map to the last."""
    c = e.copy()
    for i in range(1, len(c)):
        p = np.pad(c[i - 1], 1, constant_values=np.inf)
        c[i] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    path = [int(c[-1].argmin())]
    for i in range(len(c) - 2, -1, -1):
        j = path[-1]
        lo = max(j - 1, 0)
        path.append(lo + int(c[i, lo : j + 2].argmin()))
    return np.arange(e.shape[1])[None] >= np.array(path[::-1])[:, None]


def quilt(src, spots, w, h, size=128, lap=48, seed=1):
    """An endless sheet of the open foliage, cut leaf by leaf from the plate.

    `spots` are rectangles without birds. Pieces join along the line where they
    differ least, so no leaf is drawn or blended, and the sheet joins itself.
    """
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w, 3), np.float32)
    done = np.zeros((h, w), bool)
    used = {}
    step = size - lap
    for y in range(0, h - lap, step):
        for x in range(0, w - lap, step):
            jj = np.arange(y, y + size) % h
            ii = np.arange(x, x + size) % w
            g = np.ix_(jj, ii)
            goal, have = out[g], done[g]
            best = (1e9, None, None)
            for _ in range(420):
                n = rng.integers(len(spots))
                x0, x1, y0, y1 = spots[n]
                a, b = rng.integers(x0, x1 - size + 1), rng.integers(y0, y1 - size + 1)
                p = src[b : b + size, a : a + size]
                flip = rng.random() < 0.5
                if flip:
                    p = p[:, ::-1]
                e = ((p - goal) ** 2).sum(-1)[have].mean() if have.any() else 0
                e += 0.05 * sum(
                    1
                    for (u, v), (c, d) in used.items()
                    if abs(c - a) < 60 and abs(d - b) < 60 and abs(u - x) < 700 and abs(v - y) < 400
                )
                if e < best[0]:
                    best = (e, p, (a, b))
            _, p, at_ = best
            used[(x, y)] = at_
            e = ((p - goal) ** 2).sum(-1) + 1e-4
            new = np.ones((size, size), bool)
            half = size // 2
            if have[half, 0]:
                new[:, :lap] &= seam(e[:, :lap])
            if have[half, -1]:
                new[:, -lap:] &= seam(e[:, ::-1][:, :lap])[:, ::-1]
            if have[0, half]:
                new[:lap] &= seam(e[:lap].T).T
            if have[-1, half]:
                new[-lap:] &= seam(e[::-1][:lap].T).T[::-1]
            new |= ~have
            t = cv2.GaussianBlur(new.astype(np.float32), (0, 0), 0.8)
            t = np.where(have, t, 1)[..., None]
            out[g] = goal * (1 - t) + p * t
            done[g] = True
    return out


def over(img, m, fill, seed):
    """The plate where it shows the wall, the loose foliage where it does not."""
    n = np.random.default_rng(seed).normal(size=m.shape).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), 5) * 5 * 3.5
    k = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
    t = cv2.GaussianBlur((k > np.maximum(7 + 5 * n, 1)).astype(np.float32), (0, 0), 1)[..., None]
    return img * t + fill * (1 - t)


def bay(u, v):
    z = -11.43 + u
    return np.stack([np.full_like(u, -7.5), 3.84 + v, z], -1), np.ones(u.shape, bool)


def window(u, v):
    z, y = MID - 3.36 + u, 3.84 + v
    top = np.where(y < 6.3, 9, 3.36 * np.sqrt(np.maximum(0, 1 - ((y - 6.3) / 3.3) ** 2)))
    brick = np.where(y < 4.85, 1.8, np.sqrt(np.maximum(0, 1.8**2 - (y - 4.85) ** 2)))
    return np.stack([np.full_like(u, -8.25), y, z], -1), (MID - z < top - 0.55) & (
        MID - z > brick + 0.1
    )


# Open foliage without birds, on the flattened end wall.
SPOTS = [
    (1050, 1830, 40, 200),
    (1360, 1960, 40, 300),
    (1470, 1850, 310, 440),
    (1455, 1600, 430, 640),
    (1100, 1240, 590, 720),
    (560, 700, 310, 440),
]
loose = quilt(R.astype(np.float32), SPOTS, 2048, 1024)


def panel(wide, tall, place, seed):
    img, m = side(wide, tall, place)
    fill = cv2.resize(np.tile(loose, (2, 1, 1))[: int(tall * S), : int(wide * S)], m.shape[::-1], interpolation=cv2.INTER_AREA)
    return over(img, m, fill, seed)


# Behind the columns and bronzes, and round the birds that the first copies
# brought along, the wall takes the loose foliage.
B = R.astype(np.float32)
K = np.tile(loose, (1, 2, 1))[:H, :W]
for dst in ((-3.5, 3.7, 1.4, 2.56), (-7.7, 3.6, 2.0, 2.6)):
    patch(B, dst, (-5.5, dst[1]), False)
# The ends of the half dome are seen at a glancing angle and would smear.
turn = np.degrees(az)[None] + nz * 4
t = cv2.GaussianBlur((np.abs(turn) > 66).astype(np.float32), (0, 0), 1)[..., None]
D = D * (1 - t) + cv2.resize(np.tile(loose, (2, 1, 1))[:1638, :1638], (n, n), interpolation=cv2.INTER_AREA) * t

sides = [panel(3.36, 5.8, window, 3).transpose(1, 0, 2), panel(1.58, 2.46, bay, 4)]


def finish(a, chroma=1.9, gam=1.15, birds=()):
    """Silver leaves stay grey. Only real colour, birds and fruit, is lifted."""
    m = a.mean(-1, keepdims=True)
    d = a - m
    # Judged against the tone, or the dark bodies of the birds would turn grey.
    strong = cv2.GaussianBlur(np.abs(d).max(-1) / (m[..., 0] + 0.06), (0, 0), 2.5)[..., None]
    keep = np.clip((strong - 0.15) / 0.12, 0, 1)
    # The large birds keep the plate's faint colour too: rust bellies, olive wings.
    # Its starch grains are averaged out first.
    if birds:
        near = np.zeros(a.shape[:2], np.float32)
        for x0, y0, x1, y1 in birds:
            near[y0:y1, x0:x1] = 1
        near = cv2.GaussianBlur(near, (0, 0), 9)[..., None]
        soft = cv2.GaussianBlur(d, (0, 0), 3)
        dark = np.clip((0.42 - cv2.GaussianBlur(m[..., 0], (0, 0), 2)) / 0.12, 0, 1)[..., None]
        d = d * (1 - near) + soft * near
        keep = np.maximum(keep, near * dark)
        chroma = chroma * (1 - 0.2 * near)
    d *= keep
    return np.clip(m**gam + d * chroma, 0, 1.1)


at = np.ones((3072, 2048, 3), np.float32) * 0.8
at[:944] = finish(B, birds=[(480, 590, 750, 860), (795, 590, 1010, 860), (1225, 225, 1345, 315)])
at[1024:2048, :1024] = finish(D.astype(np.float32), 0.7)
at[1024:1536, 1024:] = finish(BF.astype(np.float32), 1.6, 1.2)
at[2048:] = finish(loose)
x = 1024
for w in sides:
    at[1536 : 1536 + w.shape[0], x : x + w.shape[1]] = finish(w.astype(np.float32), 0.35)
    print("side", x, w.shape)
    x += w.shape[1] + 8
out = (np.clip(at * 0.8, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
cv2.imwrite(sys.argv[2], out[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90])
