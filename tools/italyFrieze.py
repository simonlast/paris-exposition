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
den = cv2.fastNlMeansDenoisingColored(raw, None, 3.4, 9, 5, 17)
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
    return np.clip(1 - (1 - c) * gain, 0.02, 1.25)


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


# lift chroma
def finish(a, chroma=1.5, gam=1.15):
    m = a.mean(-1, keepdims=True)
    return np.clip(m**gam + (a - m) * chroma, 0, 1.1)


at = np.ones((2048, 2048, 3), np.float32) * 0.8
rw = finish(R.astype(np.float32))
at[:944] = rw
at[1024:, :1024] = finish(D.astype(np.float32))
at[1024:1536, 1024:] = finish(BF.astype(np.float32), 1.6, 1.2)
out = (np.clip(at * 0.8, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
cv2.imwrite(sys.argv[2], out[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])
