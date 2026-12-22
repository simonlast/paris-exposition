"""triton.py out.npz [h] : Carl Milles's bronze triton by the Swedish basin, built from joints measured in three plates (A45691, A46147S, A45526).
x his left, y up from the block, z forward; metres."""

import sys
import numpy as np
from scipy.interpolate import PchipInterpolator as Pch, CubicSpline
from skimage.measure import marching_cubes

A = lambda *p: np.array(p, float)
h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.005
LO, HI = A(-0.42, -0.02, -0.34), A(0.50, 1.30, 0.56)
g = [np.arange(a, b, h, dtype="f4") for a, b in zip(LO, HI)]
D = np.full([len(k) for k in g], 0.05, "f4")
unit = lambda a: a / np.linalg.norm(a)


def join(a, b, k):
    t = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * t - k * t * (1 - t)


def box(lo, hi):
    c = tuple(slice(*np.searchsorted(k, (a, b))) for k, a, b in zip(g, lo, hi))
    return c, np.stack(np.meshgrid(*[k[s] for k, s in zip(g, c)], indexing="ij"), -1)


def add(fn, lo, hi, k):
    c, p = box(A(*lo) - 0.06, A(*hi) + 0.06)
    D[c] = join(D[c], fn(p).astype("f4"), k)


def cut(fn, lo, hi, k=0.006):
    c, p = box(A(*lo) - 0.03, A(*hi) + 0.03)
    D[c] = -join(-D[c], fn(p).astype("f4"), k)


def ell(p, c, r, R=None):
    q = p - A(*c)
    if R is not None:
        q = q @ np.asarray(R, "f4").T
    r = A(*r).astype("f4")
    m = np.linalg.norm(q / r, axis=-1)
    return m * (m - 1) / np.maximum(np.linalg.norm(q / r**2, axis=-1), 1e-6)


def ball(c, r, k=0.01, R=None):
    r = A(*(np.ones(3) * r))
    add(lambda p: ell(p, c, r, R), A(*c) - r.max(), A(*c) + r.max(), k)


def tube(knots, k=0.02, n=60, flat=None):
    """A swelling round form through (x, y, z, radius) knots, smooth in place and thickness. flat = (axis, ratio) squeezes it."""
    K = np.array(knots, float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K[:, :3], axis=0), axis=1))]
    t = np.linspace(0, s[-1], n)
    C = CubicSpline(s, K[:, :3])(t) if len(K) > 2 else np.linspace(K[0, :3], K[1, :3], n)
    R = Pch(s, K[:, 3])(t)

    def fn(p):
        best = np.full(p.shape[:-1], 1.0, "f4")
        for i in range(n - 1):
            a, b = C[i], C[i + 1]
            ab = b - a
            c = tuple(
                slice(
                    *np.searchsorted(
                        p[(0,) * j + (slice(None),) + (0,) * (2 - j) + (j,)], (min(a[j], b[j]) - max(R[i], R[i + 1]) - 0.05, max(a[j], b[j]) + max(R[i], R[i + 1]) + 0.05)
                    )
                )
                for j in range(3)
            )
            q = p[c] - a
            if flat is not None:
                ax, ra = flat
                ax = unit(A(*ax))
                q = q + (q @ ax)[..., None] * ax * (1 / ra - 1)
            u = np.clip((q @ ab) / (ab @ ab), 0, 1)
            best[c] = np.minimum(best[c], np.linalg.norm(q - u[..., None] * ab, axis=-1) - (R[i] + u * (R[i + 1] - R[i])))
        return best

    add(fn, C.min(0) - R.max(), C.max(0) + R.max(), k)


def loft(rows, k=0.02, sq=2.3):
    """Body from levels (y, x, half width, back z, front z): superellipse sections."""
    Q = np.array(rows, float)
    f = [Pch(Q[:, 0], Q[:, j]) for j in range(1, 5)]

    def fn(p):
        y = np.clip(p[..., 1], Q[0, 0], Q[-1, 0])
        yy = p[0, :, 0, 1]
        yc = np.clip(yy, Q[0, 0], Q[-1, 0])
        x, a, zb, zf = [m(yc).astype("f4")[None, :, None] for m in f]
        b, z = (zf - zb) / 2, (zf + zb) / 2
        u, v = np.abs(p[..., 0] - x) / a, np.abs(p[..., 2] - z) / b
        m = (u**sq + v**sq) ** (1 / sq) + 1e-6
        gr = np.sqrt((u ** (sq - 1) / a) ** 2 + (v ** (sq - 1) / b) ** 2) / m ** (sq - 1)
        d = (m - 1) / np.maximum(gr, 1e-3)
        d = np.maximum(d, -np.minimum(a, b))
        o = np.abs(p[..., 1] - y)
        return np.where(o > 0, np.hypot(np.maximum(d, 0), o) + np.minimum(d, 0) * 0, d)

    add(fn, (Q[:, 1] - Q[:, 2]).min() * A(1, 0, 0) + A(0, Q[0, 0], Q[:, 3].min()), A((Q[:, 1] + Q[:, 2]).max(), Q[-1, 0], Q[:, 4].max()), k)


from scipy import ndimage as nd

R_ = lambda x, y, z: np.stack([unit(A(*x)), unit(A(*y)), unit(A(*z))])


def frame(n, up=(0, 1, 0)):
    """Rows: across, up, normal."""
    n = unit(A(*n))
    a = unit(np.cross(A(*up), n))
    return np.stack([a, np.cross(n, a), n]).astype("f4")


def leaf(c, F, prof, thick, bend, k=0.01, vein=0.0, wave=0.0):
    """A cupped fin: prof = (height along it, half width); bend = depth of the cup across and along."""
    P = np.array(prof, float)
    H0, H1 = P[0, 0], P[-1, 0]
    w = Pch(P[:, 0], P[:, 1])
    r = max(P[:, 1].max(), abs(P[:, 0]).max()) + 0.02

    def fn(p):
        q = (p - A(*c)) @ F.T
        t = np.clip(q[..., 1], H0, H1)
        W = np.maximum(w(t.ravel()).reshape(t.shape), 0.002)
        u = q[..., 0] / W
        mid = bend[0] * np.clip(np.abs(u), 0, 1.3) ** 2 + bend[1] * ((t - H0) / (H1 - H0)) ** 2
        th = thick * (1 - 0.55 * np.clip(np.abs(u), 0, 1) ** 2)
        if vein:
            th = th + vein * np.cos(u * 14) * np.clip((t - H0) / (H1 - H0) * 2, 0, 1)
        e = np.stack([(np.abs(q[..., 0]) - W) * 0.9, np.abs(q[..., 2] - mid) - th], -1) + 0.004
        d = np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - 0.004
        return np.hypot(np.maximum(d, 0), q[..., 1] - t) + np.minimum(d, 0)

    add(fn, A(*c) - r, A(*c) + r, k)


# Torso from the buttocks to the collar bones: y, x, half width, back, front
for s_ in (-1, 1):
    ball((s_ * 0.088 - 0.005, 0.165, -0.058), (0.115, 0.150, 0.128), 0.05)
loft(
    [
        (0.09, 0, 0.10, -0.09, 0.02),
        (0.17, -0.005, 0.165, -0.165, 0.045),
        (0.26, 0, 0.178, -0.198, 0.055),
        (0.34, 0, 0.162, -0.184, 0.080),
        (0.42, 0, 0.142, -0.158, 0.075),
        (0.50, 0, 0.131, -0.154, 0.045),
        (0.58, 0.002, 0.137, -0.160, 0.040),
        (0.66, 0.005, 0.160, -0.157, 0.064),
        (0.75, 0.008, 0.173, -0.142, 0.082),
        (0.83, 0.008, 0.150, -0.118, 0.074),
        (0.88, 0.004, 0.108, -0.094, 0.056),
        (0.92, 0.0, 0.076, -0.080, 0.042),
        (0.96, -0.01, 0.04, -0.06, 0.02),
    ],
    0.02,
    2.2,
)
ball((0, 0.405, 0.042), (0.090, 0.085, 0.062), 0.04)
# Right tail: hip and thigh, first knot, second knot, stalk of the fin
tube(
    [(-0.10, 0.34, -0.06, 0.095), (-0.145, 0.23, -0.03, 0.135), (-0.185, 0.145, 0.05, 0.13), (-0.20, 0.125, 0.17, 0.108), (-0.195, 0.185, 0.30, 0.09), (-0.18, 0.27, 0.375, 0.072)],
    0.045,
    n=120,
)
tube([(-0.175, 0.285, 0.385, 0.046), (-0.148, 0.372, 0.418, 0.086), (-0.105, 0.455, 0.385, 0.050)], 0.020, n=80)
tube([(-0.11, 0.45, 0.385, 0.044), (-0.04, 0.50, 0.30, 0.071), (-0.035, 0.555, 0.26, 0.05)], 0.020, n=70)
Fr = frame((0.83, 0.5, -0.42), (-0.10, 0.25, 0.145))
fc = A(-0.055, 0.582, 0.285)


def spoon(p, c, F, w, H, d, th):
    """A cupped leaf with a pointed tip: the shell between two bowls."""
    q = (p - A(*c)) @ F.T
    y = q[..., 1]
    t = np.clip(y / H, -1, 1.2)
    W = w * (1 - 0.38 * np.clip(t, 0, 1.2) ** 2.2)
    q = np.stack([q[..., 0] * w / np.maximum(W, w * 0.3), y, q[..., 2]], -1)
    out = ell(q, (0, 0, -d * 0.55), (w, H, d))
    inn = ell(q, (0, 0, -d * 0.55 - th * 1.6), (w * 0.93, H * 0.95, d))
    rib = 0.0022 * np.cos(np.clip(q[..., 0] / w, -1, 1) * 11) * np.clip(t + 0.5, 0, 1)
    return np.maximum(np.maximum(out + rib * 0.6, -inn - rib), q[..., 2] * -1 - d * 0.62) * 0.9


add(lambda p: spoon(p, fc, Fr, 0.116, 0.170, 0.085, 0.010), fc - 0.2, fc + 0.2, 0.012)
# Left tail
tube(
    [(0.10, 0.34, -0.06, 0.095), (0.125, 0.23, -0.03, 0.13), (0.135, 0.15, 0.05, 0.128), (0.13, 0.13, 0.16, 0.112), (0.12, 0.20, 0.26, 0.094), (0.115, 0.275, 0.295, 0.074)],
    0.045,
    n=120,
)
tube([(0.115, 0.272, 0.295, 0.056), (0.108, 0.365, 0.315, 0.087), (0.135, 0.45, 0.33, 0.052)], 0.020, n=80)
tube([(0.125, 0.44, 0.32, 0.046), (0.195, 0.505, 0.37, 0.070), (0.27, 0.555, 0.405, 0.055), (0.33, 0.585, 0.425, 0.056)], 0.018, n=80)
# Its fin: two lobes folded down side by side
tube([(0.29, 0.567, 0.41, 0.054), (0.335, 0.588, 0.43, 0.064), (0.366, 0.562, 0.442, 0.066), (0.372, 0.505, 0.445, 0.054), (0.366, 0.455, 0.445, 0.030)], 0.012, n=80)
for c_, ax_, no, w_, H_ in (
    (A(0.385, 0.515, 0.478), A(-0.035, -0.165, 0.035), A(0.90, -0.10, 0.42), 0.072, 0.115),
    (A(0.360, 0.500, 0.388), A(-0.025, -0.180, -0.030), A(0.90, -0.10, -0.42), 0.068, 0.120),
):
    F_ = frame(no, ax_)
    add(lambda p: spoon(p, c_, F_, w_, H_, 0.052, 0.015), c_ - 0.17, c_ + 0.17, 0.014)


# Muscles
def groove(P, w, d):
    """A soft furrow along a line on the skin."""
    P = np.array(P, float)
    t = np.linspace(0, 1, 24)
    C = CubicSpline(np.linspace(0, 1, len(P)), P)(t)
    c, p = box(C.min(0) - 4 * w, C.max(0) + 4 * w)
    m = np.full(p.shape[:-1], 9.0, "f4")
    W = np.zeros(p.shape[:-1], "f4")
    for i, (a, b) in enumerate(zip(C, C[1:])):
        ab = b - a
        u = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
        e = np.linalg.norm(p - a - u[..., None] * ab, axis=-1)
        z = e < m
        m = np.where(z, e, m)
        W = np.where(z, np.sin(np.pi * (i + u) / 23) ** 0.7, W)
    D[c] += d * W * np.exp(-((m / w) ** 2))


for s_ in (-1, 1):
    ball((s_ * 0.074, 0.778, 0.048), (0.082, 0.058, 0.030), 0.03)  # breast
    ball((s_ * 0.118, 0.71, -0.045), (0.050, 0.11, 0.070), 0.04)  # flank under the arm
    ball((s_ * 0.036, 0.59, 0.012), (0.034, 0.085, 0.034), 0.025)  # straight muscles of the belly
    tube([(s_ * 0.055, 0.80, -0.118, 0.026), (s_ * 0.085, 0.72, -0.128, 0.024), (s_ * 0.075, 0.66, -0.138, 0.012)], 0.022, n=30)
    ball((s_ * 0.085, 0.76, -0.112), (0.055, 0.070, 0.034), 0.03)  # shoulder blade
    ball((s_ * 0.044, 0.53, -0.128), (0.044, 0.16, 0.030), 0.05)  # beside the spine
    tube([(s_ * 0.018, 0.868, 0.042, 0.009), (s_ * 0.10, 0.878, 0.012 - 0.03 * (s_ < 0), 0.009)], 0.016, n=20)  # collar bone
groove([(0, 0.83, 0.075), (0, 0.77, 0.078), (0, 0.70, 0.066), (0, 0.60, 0.046), (0, 0.51, 0.05)], 0.013, 0.007)
groove([(0, 0.87, -0.10), (0, 0.76, -0.137), (0, 0.62, -0.164), (0, 0.50, -0.158), (0, 0.40, -0.166), (0, 0.26, -0.20)], 0.024, 0.0075)
groove([(0, 0.30, -0.19), (0, 0.22, -0.195), (0, 0.13, -0.18), (0, 0.05, -0.12), (0, 0.02, -0.05)], 0.016, 0.016)
for s_ in (-1, 1):
    groove([(0, 0.715, 0.066), (s_ * 0.035, 0.69, 0.062), (s_ * 0.075, 0.635, 0.045), (s_ * 0.105, 0.58, 0.01)], 0.014, 0.006)  # arch of the ribs
    groove([(s_ * 0.012, 0.735, 0.074), (s_ * 0.065, 0.718, 0.070), (s_ * 0.115, 0.735, 0.045)], 0.013, 0.006)  # under the breast
    groove([(-0.01 * s_, 0.628, 0.05), (s_ * 0.03, 0.630, 0.05), (s_ * 0.07, 0.620, 0.035)], 0.013, 0.0035)
    groove([(-0.01 * s_, 0.568, 0.046), (s_ * 0.03, 0.570, 0.046), (s_ * 0.07, 0.562, 0.03)], 0.013, 0.0035)
    groove([(s_ * 0.125, 0.43, 0.0), (s_ * 0.10, 0.385, 0.05), (s_ * 0.05, 0.345, 0.085), (0, 0.33, 0.095)], 0.018, 0.013)  # over the groin
    ball((s_ * 0.078, 0.758, 0.076), 0.0055, 0.004)
cut(lambda p: ell(p, (0, 0.43, 0.110), (0.007, 0.010, 0.012)), (-0.01, 0.41, 0.09), (0.01, 0.45, 0.13), 0.006)  # navel
# Neck
tube([(0.0, 0.84, -0.035, 0.096), (-0.006, 0.90, -0.032, 0.076), (-0.018, 0.965, -0.032, 0.061), (-0.032, 1.03, -0.038, 0.057)], 0.035)
for s_ in (-1, 1):
    tube([(-0.03 + s_ * 0.058, 1.05, -0.065, 0.018), (-0.01 + s_ * 0.040, 0.96, 0.005, 0.017), (s_ * 0.016, 0.875, 0.042, 0.012)], 0.016, n=40)  # the cords of the throat
    tube([(-0.02 + s_ * 0.035, 1.02, -0.085, 0.035), (s_ * 0.06, 0.92, -0.075, 0.042), (s_ * 0.13, 0.865, -0.055, 0.030)], 0.04, n=40)  # up from the shoulders
ball((-0.020, 0.985, 0.030), (0.016, 0.024, 0.014), 0.03)
D = nd.gaussian_filter(D, 0.0055 / h)
# Head thrown back, cheeks full of breath
hc = A(-0.044, 1.096, -0.050)
fn_ = unit(A(-0.18, 0.80, 0.58))
fu = unit(A(0, 0.58, -0.80) - fn_ * (A(0, 0.58, -0.80) @ fn_))
fs = np.cross(fu, fn_)
HF = np.stack([fs, fu, fn_]).astype("f4")
at = lambda s, u, n: tuple(hc + fs * s + fu * u + fn_ * n)
hb = lambda s, u, n, r, k=0.008: ball(at(s, u, n), r, k, HF)
hb(0, 0.018, -0.008, (0.068, 0.078, 0.074), 0.02)
hb(0, -0.034, 0.008, (0.056, 0.050, 0.056), 0.02)
hb(0, -0.068, 0.040, (0.020, 0.017, 0.020), 0.018)  # chin


def hcut(s_, u, n, r, k):
    c = at(s_, u, n)
    cut(lambda p: ell(p, c, r, HF), A(*c) - max(r), A(*c) + max(r), k)


for s_ in (-1, 1):
    hb(s_ * 0.037, -0.026, 0.040, (0.031, 0.029, 0.030), 0.018)  # breath in the cheek
    hcut(s_ * 0.029, 0.017, 0.070, (0.018, 0.011, 0.012), 0.010)  # socket
    tube([at(s_ * 0.008, 0.030, 0.066) + (0.006,), at(s_ * 0.026, 0.037, 0.061) + (0.0075,), at(s_ * 0.046, 0.030, 0.046) + (0.005,)], 0.008, n=24)
    hb(s_ * 0.028, 0.016, 0.0545, (0.0120, 0.0080, 0.0088), 0.003)
    tube([at(s_ * 0.016, 0.014, 0.0610) + (0.0018,), at(s_ * 0.028, 0.0105, 0.0645) + (0.0022,), at(s_ * 0.041, 0.014, 0.0555) + (0.0018,)], 0.0015, n=24)  # the closed lid
    tube(
        [at(s_ * 0.069, 0.016, 0.006) + (0.0045,), at(s_ * 0.076, 0.022, -0.006) + (0.005,), at(s_ * 0.076, 0.006, -0.014) + (0.005,), at(s_ * 0.069, -0.014, -0.004) + (0.006,)],
        0.003,
        n=30,
    )
    hb(s_ * 0.067, 0.004, -0.004, (0.006, 0.016, 0.010), 0.004)
    hb(s_ * 0.0085, 0.0005, 0.0765, (0.0048, 0.0045, 0.0068), 0.003)  # wing of the nose
    hcut(s_ * 0.0052, -0.0098, 0.0775, (0.0028, 0.0022, 0.004), 0.0015)
tube([at(0, 0.044, 0.061) + (0.010,), at(0, 0.026, 0.070) + (0.0078,), at(0, 0.010, 0.0795) + (0.0072,), at(0, 0.0015, 0.0845) + (0.0074,)], 0.008, n=30)
hb(0, -0.004, 0.064, (0.010, 0.008, 0.017), 0.006)
hb(0, -0.026, 0.073, (0.015, 0.0062, 0.010), 0.005)
hb(0, -0.0385, 0.071, (0.014, 0.0066, 0.010), 0.005)  # pursed lips
hcut(0, -0.0325, 0.083, (0.012, 0.0022, 0.006), 0.002)
hcut(0, -0.052, 0.068, (0.018, 0.006, 0.006), 0.010)


# Hair: wavy locks, blown loose
def lock(P, r, amp=0.010, waves=3.0, ph=0.0, k=0.004, ax=(0, 0, 1), twist=0.8):
    P = np.array(P, float)
    s = np.linspace(0, 1, len(P))
    t = np.linspace(0, 1, 26)
    C = CubicSpline(s, P)(t)
    T = np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    B = np.cross(T, A(*ax))
    B /= np.linalg.norm(B, axis=1)[:, None]
    N = np.cross(T, B)
    e = np.sin(np.pi * np.clip(t * 1.4, 0, 0.5))
    C = C + (amp * e * np.sin(waves * 2 * np.pi * t + ph))[:, None] * B + (amp * 0.6 * e * np.cos(waves * 2 * np.pi * t + ph))[:, None] * N
    R = r * (1 - 0.6 * t**2.5)
    for j in range(3):
        a = 2 * np.pi * (j / 3 + t * twist) + ph
        off = (R * 0.62)[:, None] * (np.cos(a)[:, None] * B + np.sin(a)[:, None] * N)
        tube([tuple(c) + (q,) for c, q in zip(C + off, R * 0.56)], 0.0022, n=70)


rng = np.random.default_rng(3)
for i in range(17):  # close to the skull, from the brow back
    a = np.radians(-104 + 208 * i / 16)
    s, c = np.sin(a), np.cos(a)
    pts = [at(0.066 * s, 0.046 + 0.030 * c, 0.022), at(0.070 * s, 0.046 + 0.036 * c, 0.004), at(0.070 * s, 0.040 + 0.044 * c, -0.035), at(0.055 * s, 0.012 + 0.03 * c, -0.074)]
    lock(pts, 0.0125, 0.003, 1.4, i * 1.7, 0.004, tuple(fs * 0.3 + fn_), 0.35)
tube([(-0.03, 1.095, -0.095, 0.052), (0.0, 1.05, -0.118, 0.040), (0.01, 1.0, -0.122, 0.018)], 0.015, n=40)
tube([(0.02, 1.095, -0.095, 0.036), (0.065, 1.075, -0.108, 0.026), (0.090, 1.02, -0.110, 0.012)], 0.015, n=40)
L_ = [
    ([(0.02, 1.125, -0.085), (0.080, 1.115, -0.115), (0.125, 1.05, -0.115), (0.160, 0.965, -0.085)], 0.0135, 2.4, 0),
    ([(0.0, 1.125, -0.11), (0.055, 1.13, -0.150), (0.105, 1.075, -0.170), (0.125, 1.0, -0.150)], 0.0135, 2.2, 2.0),
    ([(0.0, 1.10, -0.13), (0.045, 1.065, -0.165), (0.080, 1.0, -0.165), (0.100, 0.925, -0.130)], 0.014, 2.2, 4.0),
    ([(-0.03, 1.10, -0.135), (0.005, 1.07, -0.185), (0.03, 1.0, -0.195), (0.05, 0.93, -0.165)], 0.014, 2.2, 1.0),
    ([(-0.05, 1.105, -0.135), (-0.035, 1.05, -0.180), (-0.015, 0.98, -0.180), (-0.005, 0.90, -0.145)], 0.014, 2.1, 3.0),
    ([(-0.085, 1.09, -0.11), (-0.085, 1.03, -0.150), (-0.070, 0.96, -0.155), (-0.06, 0.895, -0.130)], 0.013, 2.2, 5.0),
    ([(0.03, 1.12, -0.10), (0.09, 1.15, -0.13), (0.13, 1.12, -0.155), (0.15, 1.06, -0.165)], 0.011, 2.6, 2.5),
    ([(-0.01, 1.09, -0.135), (0.03, 1.02, -0.15), (0.06, 0.95, -0.14), (0.075, 0.885, -0.115)], 0.012, 2.6, 0.7),
    ([(-0.07, 1.09, -0.12), (-0.065, 1.01, -0.165), (-0.045, 0.94, -0.165), (-0.035, 0.87, -0.13)], 0.012, 2.5, 2.2),
    ([(0.03, 1.05, -0.06), (0.064, 0.99, -0.03), (0.072, 0.955, 0.03), (0.052, 0.922, 0.082)], 0.010, 2.6, 1.0),
    ([(-0.105, 1.10, -0.06), (-0.135, 1.03, -0.01), (-0.165, 0.965, 0.045), (-0.18, 0.915, 0.085)], 0.012, 2.4, 0.0),
    ([(-0.10, 1.08, -0.07), (-0.118, 1.0, -0.02), (-0.135, 0.94, 0.035), (-0.15, 0.885, 0.075)], 0.012, 2.3, 2.5),
]
for P, r, w, ph in L_:
    lock(P, r, 0.013, w, ph)
# Arms: shoulder, upper arm, elbow, forearm, wrist
tube([(0.09, 0.85, -0.015, 0.0752), (0.155, 0.815, 0.03, 0.0661), (0.215, 0.76, 0.08, 0.0570), (0.283, 0.70, 0.128, 0.0410)], 0.03, n=90)
tube([(0.283, 0.70, 0.128, 0.0410), (0.298, 0.765, 0.185, 0.0502), (0.295, 0.86, 0.255, 0.0388), (0.284, 0.945, 0.315, 0.0285)], 0.010, n=90)
ball((0.185, 0.800, 0.080), (0.030, 0.030, 0.030), 0.02)
ball((0.225, 0.738, 0.062), (0.030, 0.034, 0.034), 0.02)
ball((0.125, 0.835, 0.005), (0.058, 0.050, 0.058), 0.03)
tube([(-0.08, 0.855, -0.055, 0.0752), (-0.145, 0.85, -0.095, 0.0661), (-0.21, 0.83, -0.145, 0.0570), (-0.288, 0.815, -0.205, 0.0410)], 0.03, n=90)
tube([(-0.288, 0.815, -0.205, 0.0410), (-0.310, 0.885, -0.175, 0.0502), (-0.308, 0.99, -0.105, 0.0388), (-0.297, 1.075, -0.045, 0.0285)], 0.010, n=90)
ball((-0.195, 0.862, -0.125), (0.034, 0.030, 0.034), 0.02)
ball((-0.205, 0.800, -0.155), (0.036, 0.030, 0.036), 0.02)
ball((-0.115, 0.855, -0.075), (0.055, 0.050, 0.055), 0.03)


# The conch he holds away: a ribbed body in the palm, a spire and a flared lip
def conch(body, tip, spire, r, up, k=0.004):
    """Swelling body with knobs on its shoulder, a stepped spire, and a lip that flares toward the tip."""
    b, t, s = A(*body), A(*tip), A(*spire)
    e = unit(s - b)
    d = unit(t - b)
    H = np.linalg.norm(s - b)
    L = np.linalg.norm(t - b)
    m = unit(np.cross(e, A(*up)))
    w = np.cross(e, m)
    tube(
        [
            tuple(s) + (0.007,),
            tuple(b + (s - b) * 0.5) + (r * 0.50,),
            tuple(b) + (r,),
            tuple(b + (t - b) * 0.32) + (r * 0.80,),
            tuple(b + (t - b) * 0.68) + (r * 0.50,),
            tuple(b + (t - b) * 0.92) + (r * 0.32,),
        ],
        k,
        n=90,
    )
    n_ = 110
    f = np.linspace(-0.25, 0.92, n_)
    a = f * 2 * np.pi * 4
    q = np.where(f < 0, r, r * (1 - f * 0.95) * (1 - 0.22 * np.sin(np.pi * np.clip(f, 0, 1))))  # the step that winds up the spire
    P = b + (s - b) * f[:, None] + (np.cos(a)[:, None] * m + np.sin(a)[:, None] * w) * (q * 0.84)[:, None]
    tube([tuple(p) + (max(x * 0.24, 0.0025),) for p, x in zip(P, q)], 0.003, n=200)
    for j in range(9):  # knobs on the shoulder
        a = 2 * np.pi * j / 9
        o = np.cos(a) * m + np.sin(a) * w
        ball(b + e * r * 0.15 + o * r * 0.95, r * 0.22, 0.006)
    no = unit(A(*up) - d * (A(*up) @ d))
    F_ = frame(-no, d)
    c_ = b + d * L * 0.86  # the open lip, a scoop
    add(lambda p: spoon(p, c_, F_, r * 1.05, L * 0.44, r * 0.85, r * 0.17), c_ - 0.14, c_ + 0.14, 0.006)


conch((0.283, 1.0, 0.335), (0.272, 1.095, 0.245), (0.292, 0.955, 0.392), 0.043, (-0.3, 0.6, -0.7))
conch((-0.268, 1.135, 0.012), (-0.196, 1.205, 0.098), at(-0.004, -0.0325, 0.083), 0.042, (0.2, 0.9, -0.4))


# Hands round them
def hand(w, c, out, side, r=0.0105):
    """w wrist, c centre of what is held, out = where the back of the hand looks, side = direction of the thumb."""
    w, c, o, s = A(*w), A(*c), unit(A(*out)), A(*side)
    s = unit(s - o * (s @ o))
    f = np.cross(o, s)
    f = f if f @ (c - w) > 0 else -f
    palm = c + o * 0.044 - f * 0.012
    tube([tuple(w) + (0.025,), tuple(w + (palm - w) * 0.5) + (0.026,), tuple(palm) + (0.022,)], 0.010, n=30, flat=(tuple(o), 0.8))
    for j, u in enumerate((-0.036, -0.0125, 0.0115, 0.034)):
        q = palm - s * u * -1
        L = (0.9, 1.03, 1.0, 0.82)[j]
        tube(
            [
                tuple(q - o * 0.004) + (r * 1.1,),
                tuple(q + f * 0.026 * L - o * 0.002) + (r,),
                tuple(q + f * 0.046 * L - o * 0.022) + (r * 0.95,),
                tuple(q + f * 0.050 * L - o * 0.046) + (r * 0.75,),
            ],
            0.0012,
            n=30,
        )
    tube(
        [tuple(w + (palm - w) * 0.4 + s * 0.02) + (r * 1.2,), tuple(palm + s * 0.044 - o * 0.018) + (r * 1.1,), tuple(palm + s * 0.044 + f * 0.012 - o * 0.045) + (r * 0.9,)],
        0.004,
        n=30,
    )


hand((0.284, 0.945, 0.315), (0.283, 1.0, 0.335), (0.35, -0.35, 0.85), (0.2, 0.75, 0.3))
hand((-0.297, 1.075, -0.045), (-0.272, 1.135, 0.008), (-0.75, -0.1, -0.6), (0.2, 0.6, -0.5))

# He sits: a flat bed on the block
D = np.maximum(D, 0.014 - g[1][None, :, None])

from scipy import ndimage as nd

D = nd.gaussian_filter(D, 0.0024 / h)
v, f, _, _ = marching_cubes(np.pad(D, 1, constant_values=1.0), 0.0)
import trimesh

m = max(trimesh.Trimesh((v - 1) * h + LO, f).split(only_watertight=False), key=lambda q: len(q.faces))
if m.volume < 0:
    m.invert()
print(len(m.faces), m.bounds.round(3).tolist())
np.savez(sys.argv[1], v=np.asarray(m.vertices).astype("f4"), f=np.asarray(m.faces).astype("i4"), up=1)
