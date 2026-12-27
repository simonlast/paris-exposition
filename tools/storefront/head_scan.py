"""The head of the shop mannequins, from the Smithsonian's open scan of Hiram
Powers's Greek Slave (CC0, see heads/README.md). Writes heads/*.bin.

    python tools/storefront/head_scan.py <scan.zip> <work folder>

The bands and curls of the marble's hair are taken off, the bun is closed over
with the strands beside it, and the neck is made straight. The face is made
in face_shape.py after figures of 1925. Needs numpy, scipy and fast_simplification, and about 6 GB."""

import gzip
import sys
import zipfile
from pathlib import Path

import fast_simplification as fs
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl
from scipy.ndimage import gaussian_filter, label, map_coordinates
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

from face_shape import face as shape
from face_shape import step

heads = Path(__file__).with_name('heads')
scan, work = sys.argv[1], Path(sys.argv[2])
work.mkdir(parents=True, exist_ok=True)


def normals(v, f):
    n = np.zeros_like(v, dtype=np.float64)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        for a in range(3):
            n[:, a] += np.bincount(f[:, k], c[:, a], len(v))
    return (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-20)).astype(np.float32)


def read():
    """Head and shoulders, in metres. The scan is in inches."""
    v, f, kept = [], [], {}
    with zipfile.ZipFile(scan) as z:
        name = next(n for n in z.namelist() if n.endswith('.obj'))
        count = 0
        for line in z.open(name):
            if line[:2] == b'v ':
                p = [float(q) for q in line.split()[1:4]]
                if p[1] > 26.5:
                    kept[count] = len(v)
                    v.append(p)
                count += 1
            elif line[:2] == b'f ':
                t = [kept.get(int(q.split(b'/')[0]) - 1) for q in line.split()[1:4]]
                if None not in t:
                    f.append(t)
    np.savez(work / 'raw.npz', v=np.float32(np.array(v) * 0.0254), f=np.int32(f))


def straighten():
    """The plane in which the face mirrors itself becomes x = 0."""
    z = np.load(work / 'raw.npz')
    v = z['v'].astype(float)
    f = z['f']
    V, F = fs.simplify(z['v'], f, target_count=60000)
    a = np.radians(135)
    fw = np.array([np.sin(a), 0, np.cos(a)])
    c = np.array([0.10, 0.95, -1.1])
    d = (V - c) @ fw
    # head only, front half and sides
    S = V[(V[:, 1] > 0.86) & (d > -0.06)]
    T = cKDTree(V)

    def plane(p):
        q = np.array([np.sin(p[0]) * np.cos(p[1]), np.sin(p[1]), np.cos(p[0]) * np.cos(p[1])])
        return q

    def res(p):
        n = plane(p)
        R = S - 2 * ((S - c) @ n - p[2])[:, None] * n
        return np.minimum(T.query(R)[0], 0.01)

    best = min(
        (
            least_squares(res, [np.radians(y), r, 0], diff_step=1e-3, loss='soft_l1', f_scale=0.002)
            for y in (215, 225, 235)
            for r in (-0.1, 0.1)
        ),
        key=lambda o: o.cost,
    )
    n = plane(best.x)
    o = c + n * best.x[2]
    # x axis to the figure's left (viewer's right)
    up = np.array([0, 1, 0])
    x = n
    g = np.cross(x, up)
    g /= np.linalg.norm(g)
    if g @ fw < 0:
        x = -x
        g = -g
    u = np.cross(g, x)
    M = np.stack([x, u, g])
    w = (v - o) @ M.T
    # Then the head is tipped until the face stands upright.
    a = np.radians(-15)
    v = (
        w.astype(np.float32).astype(float)
        @ np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]).T
    )
    n = normals(v, f)
    v = v.astype(np.float32).astype(float) + [0, 0.012, -0.094]
    np.savez(work / 'c2.npz', v=v.astype(np.float32), f=f, n=n)


def clean():
    """Curls, bands and marks of the moulds are evened out, one by one."""
    z = np.load(work / 'c2.npz')
    v = z['v'].astype(float)
    f = z['f']
    Cz = -0.075
    th = np.degrees(np.arctan2(v[:, 0], v[:, 2] - Cz))
    rr = np.hypot(v[:, 0], v[:, 2] - Cz)
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr()
    A = ((A + A.T) > 0).astype(float)
    D = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1))
    L = sp.identity(len(v)) - D @ A
    marks = [
        (-25.3, 1.9, 3),
        (30, 1.7, 3),
        (-49, -3.2, 3),
        (56, -3.4, 3),
        (-41, -4.8, 3),
        (1, 6.65, 3),
        (-138, -10.3, 4),
        (119, -9.8, 4),
        (-49, 8.4, 8),
        (136, 8.5, 8),
        (-141, 5.2, 7),
        (-153, 10.75, 7),
        (141, 10.7, 7),
        (-94, 2.7, 4.5),
        (-87.5, 1.6, 4),
        (-10, 7.8, 3),
        (16, 7.8, 3),
        (24, 9.7, 3),
        (-67, 10.8, 3),
        (-22, 9.6, 3),
        (70, 10.5, 3.5),
        (116, 9.9, 3),
    ]
    T = cKDTree(v)
    for t, y, r in marks:
        q = (np.abs(th - t) < 2.5) & (np.abs(v[:, 1] - y / 100) < 0.0025)
        if not q.any():
            print('none', t, y)
            continue
        i = np.where(q)[0]
        c = np.median(v[i], 0)
        # centre on the greatest departure from the smooth surroundings
        I = np.array(T.query_ball_point(c, r / 1000 * 1.6))
        v[I].mean(0)
        B = np.array(T.query_ball_point(c, r / 1000))
        B = B[(np.abs(th[B] - t) < 25) & ((r < 11) | (np.abs(th[B]) > 119))]
        s = np.zeros(len(v), bool)
        s[B] = True
        K = sp.csr_matrix(L)
        LL = K[B] @ K  # bilaplacian rows
        M = LL[:, B].tocsc()
        rhs = -(LL @ np.where(s[:, None], 0, v))
        v[B] = sl.spsolve(M, rhs)

    def even(B):
        s = np.zeros(len(v), bool)
        s[B] = True
        K = sp.csr_matrix(L)
        M = K[B] @ K
        v[B] = sl.spsolve(M[:, B].tocsc(), -(M @ np.where(s[:, None], 0, v)))

    for side in (-1, 1):
        w = np.where((side * th > 116) & (side * th < 134) & (v[:, 1] > -0.034) & (v[:, 1] < 0.004))[0]
        c = v[w[np.argmax(np.abs(v[w, 0]))]]
        B = np.array(T.query_ball_point(c, 0.019))
        B = B[(side * th[B] > 119.5)]
        even(B)
        # the loose curl before the ear, which would be skin on a painted head
        B = np.where(
            (side * th > 80)
            & (side * th < 98)
            & (v[:, 1] > -0.026)
            & (v[:, 1] < 0.0035)
            & (np.abs(v[:, 0]) > 0.04)
            & (rr > 0.05)
        )[0]
        even(B)
    n = normals(v, f)
    np.savez(work / 'c3.npz', v=v.astype(np.float32), f=f, n=n)


def sample():
    """Distance to the skin on a grid of 0.8 mm."""
    z = np.load(work / 'c3.npz')
    v = z['v'].astype(float)
    n = z['n']
    z['f']
    h = 0.0008
    lo = np.array([-0.095, -0.2, -0.215])
    N = np.array([238, 406, 300])
    g = np.stack(np.meshgrid(*[lo[k] + h * np.arange(N[k]) for k in range(3)], indexing='ij'), -1).astype(
        np.float32
    )
    _x, _y, _zz = g[..., 0], g[..., 1], g[..., 2]
    T = cKDTree(v)
    d, i = T.query(g.reshape(-1, 3), k=1, workers=-1, distance_upper_bound=0.012)
    S = np.full(d.shape, 0.012)
    ok = np.isfinite(d)
    P = g.reshape(-1, 3)
    s = np.einsum('ij,ij->i', P[ok] - v[i[ok]], n[i[ok]])
    S[ok] = np.where(s > 0, 1, -1) * d[ok]
    S = S.reshape(N)
    # far inside: flood from known sign
    far = ~ok.reshape(N)
    lab, k = label(far)
    outside = lab[0, -1, 0]
    S[far & (lab != outside)] = -0.012
    np.save(work / 'S.npy', S.astype(np.float32))


def compose(kinds, face):
    """Skin, neck and the ways to wear the hair, with one of the faces of face_shape.py."""
    h = 0.0008
    # Hair stands wider than the scan was sampled.
    wide = 15
    lo = np.array([-0.095 - wide * h, -0.2, -0.215])
    N = np.array([238 + 2 * wide, 406, 300])
    S = np.pad(np.load(work / 'S.npy'), ((wide, wide), (0, 0), (0, 0)), 'reflect', reflect_type='odd')
    S0 = gaussian_filter(S, 1.6)

    X, Y, Z = np.meshgrid(
        *[(lo[k] + h * np.arange(N[k])).astype(np.float32) for k in range(3)], indexing='ij'
    )

    def smin(a, b, k):
        q = np.maximum(k - np.abs(a - b), 0) / k
        return np.minimum(a, b) - q * q * k / 4

    def smax(a, b, k):
        return -smin(-a, -b, k)

    def cap(a, b, r, s):
        a = np.array(a)
        b = np.array(b)
        ab = b - a
        t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1] + (Z - a[2]) * ab[2]) / (ab @ ab), 0, 1)
        return np.sqrt(
            (X - a[0] - t * ab[0]) ** 2 + (Y - a[1] - t * ab[1]) ** 2 + (Z - a[2] - t * ab[2]) ** 2
        ) - (r + (s - r) * t)

    def egg(c, r):
        return (
            np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2) - 1
        ) * min(r)

    TH = np.degrees(np.arctan2(X, Z + 0.075))
    # The marble's own face gives way to a shop figure's, joined before the ears.
    ray = np.stack(np.meshgrid(np.radians([-66, 66]), lo[1] + h * np.arange(N[1]), np.arange(0.03, 0.1, 0.0005), indexing='ij'))
    look = [(ray[2] * np.sin(ray[0]) - lo[0]) / h, (ray[1] - lo[1]) / h, (ray[2] * np.cos(ray[0]) - 0.075 - lo[2]) / h]
    beside = np.where(map_coordinates(S0, look, order=1) < 0, ray[2], 0).max(2).mean(0)
    beside = gaussian_filter(np.maximum(beside, 0.035), 9)
    angle, high = np.radians(np.arange(-90, 90.1, 0.4)), lo[1] + h * np.arange(N[1])
    made = shape(*np.meshgrid(angle, high, indexing='ij'), beside[None].repeat(len(angle), 0), face)
    made = gaussian_filter(made, (0.5, 0.45)).astype(np.float32)
    mask = (step(80, 62, np.abs(TH)) * step(-0.106, -0.094, Y) * step(0.085, 0.07, Y)).astype(np.float32)
    # The plain of cheek, brow and neck is evened out. Lids, nostrils, lips and ears keep every line.
    fine = (
        np.maximum.reduce(
            [
                np.exp(-(((np.abs(X) - 0.031) / 0.022) ** 2) - ((Y + 0.002) / 0.014) ** 2),
                np.exp(-((X / 0.020) ** 2) - ((Y + 0.045) / 0.014) ** 2),
                np.exp(-((X / 0.030) ** 2) - ((Y + 0.066) / 0.012) ** 2),
                np.exp(-(((np.abs(X) - 0.075) / 0.016) ** 4) - ((Y + 0.02) / 0.034) ** 4),
            ]
        )
        * 1.6
    )
    fine = np.clip(fine, 0, 1)
    S = S0 + (S - S0) * np.where(
        (Y * 100 > 7) | (np.abs(TH) > 60) & (Y > -0.02) & (np.abs(X) > 0.05), 1, fine
    )
    radius = map_coordinates(made, [(TH + 90) / 0.4, (Y - lo[1]) / h], order=1, mode='nearest')
    S = S * (1 - mask) + np.clip(0.9 * (np.hypot(X, Z + 0.075) - radius), -0.012, 0.012) * mask
    # hairline: lowest height of the hair for each direction
    HL = np.array(
        [
            (-180, -6.2),
            (-165, -6),
            (-150, -5),
            (-140, -3.9),
            (-128, -3),
            (-121, -2.0),
            (-113, -1.4),
            (-103, -1.5),
            (-93, -1.4),
            (-86, -0.9),
            (-78, 0.1),
            (-70, 1.5),
            (-62, 2.9),
            (-50, 4.2),
            (-35, 5.3),
            (-23, 6.0),
            (-10, 5.7),
            (0, 5.3),
            (15, 4.6),
            (30, 4.0),
            (45, 3.4),
            (58, 2.6),
            (69, 1.4),
            (78, 0.1),
            (86, -0.9),
            (93, -1.4),
            (103, -1.5),
            (113, -1.4),
            (121, -2.2),
            (128, -3.2),
            (138, -4.2),
            (142, -5.0),
            (155, -6),
            (180, -6.2),
        ]  # fmt: skip
    )

    def hairline(t):
        # Locks end unevenly on the brow.
        uneven = 0.0008 * np.sin(t * 0.36) + 0.0003 * np.sin(t * 0.83 + 1)
        return np.interp(t, HL[:, 0], HL[:, 1]) / 100 + uneven * (np.abs(t) < 66)

    # The hair is combed away from a parting on its right side, which runs from the
    # brow to the crown. How far a point lies from it, and where along the comb.
    def unit(q):
        return np.array(q) / np.linalg.norm(q)

    size = np.array([0.076, 0.098, 0.098])
    brow = unit(np.array([-0.028, 0.061, 0.062]) / size)
    crown = unit(np.array([-0.012, 0.094, -0.035]) / size)
    side = unit(np.cross(brow, crown))
    along = np.cross(side, brow)
    end = np.arctan2(crown @ along, crown @ brow)

    def comb(x, y, z):
        p = np.stack([x / size[0], y / size[1], (z + 0.08) / size[2]], -1)
        p = p / np.linalg.norm(p, axis=-1, keepdims=True)
        turn = np.clip(np.arctan2(p @ along, p @ brow), 0, end)
        near = np.cos(turn)[..., None] * brow + np.sin(turn)[..., None] * along
        far = np.arccos(np.clip((p * near).sum(-1), -1, 1)) * 0.09
        # Behind the crown and before the brow the strands fan out.
        aside = np.abs(p @ side) + 1e-6
        behind = np.arctan2(p @ np.cross(side, crown), aside) * (turn >= end - 1e-6)
        before = np.arctan2(-(p @ along), aside) * (turn <= 1e-6)
        return far, turn * 0.09 + (np.maximum(behind, 0) - np.maximum(before, 0)) * 0.055

    def ridges(far, lane, length, first):
        # Crests keep about the same distance and wander, each in step with the last.
        start = np.clip((far - first) / 0.02, 0, 1)
        swing = 0.95 * np.sin(lane * 88 + 0.6) + 0.35 * np.sin(lane * 39 + 2)
        return 2 * np.pi * (far - first) / length + swing, start * start * (3 - 2 * start)

    # the neck of the scan turns, so it gives way to a straight slim one
    # the ends of the bands that held the hair stand out behind the ears
    lim = (
        np.interp(Z, [-0.2, -0.127, -0.112], [0.074, 0.0755, 0.0795]).astype(np.float32)
        + np.maximum(np.abs(Y + 0.018) - 0.007, 0) * 1.1
    )
    S = np.where(Z < -0.112, smax(S, (np.abs(X) - lim) * 0.8, 0.005), S)
    # The back of the skull runs into the nape at a slant, with no shelf.
    clip = (
        np.interp(
            Z,
            [-0.2, -0.165, -0.13, -0.105, -0.05, -0.03, 0.02],
            [-0.022, -0.044, -0.064, -0.074, -0.088, -0.103, -0.113],
        ).astype(np.float32)
        - Y
    )
    clip = gaussian_filter(clip, 6)
    head = smax(S, clip * 0.85, 0.03)
    neck = smin(
        cap((0, -0.03, -0.086), (0, -0.165, -0.080), 0.045, 0.0425),
        cap((0, -0.165, -0.080), (0, -0.24, -0.072), 0.044, 0.092),
        0.03,
    )
    # The bun goes. Distance from the axis as a map of direction and height, with the
    # bun left out and closed over from its rim, then the strands beside it carried on.
    vz = np.load(work / 'c3.npz')
    vv = vz['v'].astype(float)
    t = np.degrees(np.arctan2(vv[:, 0], vv[:, 2] + 0.075))
    r = np.hypot(vv[:, 0], vv[:, 2] + 0.075)
    q = (np.abs(t) > 95) & (vv[:, 1] > -0.075) & (vv[:, 1] < 0.09)
    A = np.where(t[q] < 0, t[q] + 360, t[q])
    yy = vv[q, 1]
    r = r[q]
    ga = np.arange(96, 265, 0.5)
    gy = np.arange(-0.072, 0.088, 0.0008)
    ia = ((A - 96) / 0.5).round().astype(int)
    iy = ((yy + 0.072) / 0.0008).round().astype(int)
    k = (ia >= 0) & (ia < len(ga)) & (iy >= 0) & (iy < len(gy))
    M = np.full((len(gy), len(ga)), np.nan)
    o = np.argsort(r[k])
    M[iy[k][o], ia[k][o]] = r[k][o]
    foot = np.hypot((ga[None] - 180) / 30, (gy[:, None] - 0.006) / 0.053) < 1
    known = ~np.isnan(M) & ~foot

    def fillin(M, known, it=1500):
        from scipy.interpolate import griddata

        p = np.argwhere(known)
        np.where(known, M, 0)
        a = griddata(p[::3], M[known][::3], tuple(np.mgrid[: M.shape[0], : M.shape[1]]), 'nearest')
        a = np.where(known, M, a)
        for s_ in (30, 16, 8, 4, 2, 1):
            for _ in range(it // 20):
                a = np.where(known, M, gaussian_filter(a, s_))
        return a

    # close it as a round skull: least squares on low waves of the surroundings
    u, w_ = np.meshgrid((ga - 180) / 85, (gy - 0.006) / 0.08)

    def basis(u, w):
        return np.stack([u**i * w**j for i in range(5) for j in range(5) if i + j < 5], -1)

    hair = known & (w_ > -0.75)
    B = basis(u[hair], w_[hair])
    co = np.linalg.lstsq(B, M[hair], rcond=None)[0]
    low = basis(u, w_) @ co
    full = fillin(M, known)
    base = gaussian_filter(full, (7, 7))
    gaussian_filter((~foot).astype(float), 6)
    base = np.where(foot, low, base)
    base = base * 1.0
    off = fillin(np.where(foot, np.nan, gaussian_filter(full, 7) - low), ~foot)
    smooth = low + gaussian_filter(np.where(foot, off, gaussian_filter(full, 7) - low), 4)
    det = full - gaussian_filter(full, 7)
    # strands: taken from beyond the rim, mirrored about it
    wL = np.clip((180 - ga) / 14 + 0.5, 0, 1)
    wL = wL * wL * (3 - 2 * wL)
    lim = 30 * np.sqrt(np.clip(1 - ((gy - 0.006) / 0.053) ** 2, 0, 1))
    D = np.zeros_like(det)
    for row in range(len(gy)):
        a = 180 - lim[row]
        b = 180 + lim[row]
        L = np.interp(np.where(ga > a, 2 * a - ga, ga), ga, det[row])
        Rr = np.interp(np.where(ga < b, 2 * b - ga, ga), ga, det[row])
        D[row] = L * wL + Rr * (1 - wL)
    bare = smooth + np.where(foot, D, det)

    def back(m):
        a = np.where(TH < 0, TH + 360, TH)
        R = np.hypot(X, Z + 0.075)
        q = map_coordinates(m, [(Y + 0.072) / 0.0008, (a - 96) / 0.5], order=1, mode='nearest').astype(
            np.float32
        )
        return (R - q) * 0.93

    (np.abs(TH) > 140) & (Y > -0.055) & (Y < 0.068)
    w0 = np.hypot((np.where(TH < 0, TH + 360, TH) - 180) / 36, (Y - 0.006) / 0.058)
    w0 = np.clip((1.02 - w0) / 0.14, 0, 1)
    w0 = w0 * w0 * (3 - 2 * w0) * (Z < -0.075)

    def body(skull):
        return smin(skull, neck, 0.016)

    def nets(F):
        F = F.astype(np.float32)
        n = F.shape
        ins = F < 0
        c = np.zeros([k - 1 for k in n] + [3], np.float32)
        cnt = np.zeros([k - 1 for k in n], np.float32)
        sl = lambda o: tuple(slice(o[k], n[k] - 1 + o[k]) for k in range(3))
        for a in range(3):
            for o in np.ndindex(2, 2, 2):
                if o[a]:
                    continue
                p = list(o)
                p[a] = 1
                A = F[sl(o)]
                B = F[sl(p)]
                m = (A < 0) != (B < 0)
                t = np.where(m, A / np.where(m, A - B, 1), 0)
                cnt += m
                for k in range(3):
                    c[..., k] += m * (o[k] + (t if k == a else 0))
        m = cnt > 0
        idx = -np.ones(cnt.shape, int)
        idx[m] = np.arange(m.sum())
        w = np.argwhere(m)
        V = lo + h * (w + c[m] / cnt[m][:, None])
        fs_ = []
        for a in range(3):
            b, d = (a + 1) % 3, (a + 2) % 3
            A = np.moveaxis(ins, a, 0)
            m = A[:-1] != A[1:]
            m = np.moveaxis(m, 0, a)
            q = np.argwhere(m)
            q = q[(q[:, b] > 0) & (q[:, d] > 0) & (q[:, b] < n[b] - 1) & (q[:, d] < n[d] - 1)]
            flip = ~ins[tuple(q.T)]
            eb = np.eye(3, dtype=int)[b]
            ed = np.eye(3, dtype=int)[d]
            r = [idx[tuple((q - j).T)] for j in (eb + ed, ed, 0 * eb, eb)]
            r = np.stack(r, 1)
            r[flip] = r[flip][:, ::-1]
            fs_.append(np.vstack([r[:, [0, 1, 2]], r[:, [0, 2, 3]]]))
        return V.astype(np.float32), np.vstack(fs_).astype(np.int32)

    def make(kind, skull, nhair=8000, wave=(0.029, 0.026, 0.0065)):
        name = kinds.get(kind)
        if not name:
            return
        cut(name, skull, 11000, nhair, 1.5, 2.6, wave)
        cut(name + '-small', skull, 4200, 2800, 3, 4, wave)

    def strand(far, lane, length, first, sway):
        # Which strand passes here, as it swings one way over a crest and back through the hollow.
        phase, weight = ridges(far, lane, length, first)
        return lane + sway * weight * np.sin(phase)

    # A wave of hair lies over the top of each ear, as it was worn in 1925.
    def over_ear(x, y, z):
        q = ((np.abs(x) - 0.066) / 0.0165, (y - 0.006 - 0.12 * (z + 0.1)) / 0.021, (z + 0.1) / 0.033)
        d = (np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2) - 1) * 0.0165
        return d + 0.0008 * np.sin(y * 620 - 190 * z) + 0.0004 * np.sin((y - 0.3 * z) * 1700)

    def cut(name, skull, nskin, nhair, ga1, ga2, wave, lift=0.0004):
        F = body(skull)
        V, Fc = nets(F)
        t = np.degrees(np.arctan2(V[:, 0], V[:, 2] + 0.075))
        over = V[:, 1] - hairline(t)
        ear = (
            (np.abs(V[:, 0]) > 0.066)
            & (V[:, 1] < -0.013)
            & (V[:, 1] > -0.05)
            & (V[:, 2] > -0.115)
            & (np.abs(t) < 124)
        )
        over = np.where(
            (np.abs(t) > 119) & (np.abs(t) < 126) & (V[:, 1] > -0.02), np.maximum(over, 0.003), over
        )
        ear &= np.abs(t) < 119.5
        over = np.where(ear & (over > -0.004), np.minimum(over, -0.001), over)
        n = normals(V, Fc)
        A = V + n * lift
        hair = over[Fc].min(1) > 0
        skin = over[Fc].min(1) < 0.004
        out = {}
        for k, m, W, c in (
            ('skin', skin, V - n * 0.0016 * np.clip(over / 0.002, 0, 1)[:, None], nskin),
            ('hair', hair, A, nhair),
        ):
            q = Fc[m]
            u, j = np.unique(q, return_inverse=True)
            if k == 'hair':
                # The edge follows the hairline, not the steps of the grid.
                W = W.copy()
                edges, times = np.unique(
                    np.sort(np.vstack([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 0]]])), axis=0, return_counts=True
                )
                rim = np.unique(edges[times == 1])
                W[rim, 1] -= np.clip(over[rim], 0, 0.0016)
            a, b = fs.simplify(
                W[u].astype(np.float32),
                j.reshape(-1, 3).astype(np.int32),
                target_count=c * 2,
                agg=ga1 if k == 'skin' else ga2,
            )
            out[k] = (a, b)
        T = cKDTree(V)
        Nf = n
        look = lambda p, k: (
            lambda d, i: (lambda m: m / np.linalg.norm(m, axis=1, keepdims=True))(
                (Nf[i] * np.exp(-((d / 0.0007) ** 2))[..., None] + 1e-9).sum(1)
            )
        )(*T.query(p, k=k))
        sn = look(out['skin'][0], 6)
        hn = look(out['hair'][0], 6)
        far, lane = comb(*out['hair'][0].T)
        raw = b''.join(
            [
                np.array(
                    [len(out['skin'][0]), len(out['skin'][1]), len(out['hair'][0]), len(out['hair'][1])],
                    '<u4',
                ).tobytes()
            ]
            + [
                q.tobytes()
                for k, m in (('skin', sn), ('hair', hn))
                for q in (
                    np.round(out[k][0] * 1e5).astype('<i2'),
                    np.round(m * 32000).astype('<i2'),
                    out[k][1].astype('<u2'),
                )
            ]
            # How the hair is combed, for its print: along the parting and away from it.
            + [np.round(np.stack([far, strand(far, lane, *wave)], 1) * 1e5).astype('<i2').tobytes()]
        )
        (heads / f'{name}.bin').write_bytes(gzip.compress(raw, 9, mtime=0))

    waved = head * (1 - w0) + back(bare) * w0
    waved = smin(waved, over_ear(X, Y, Z), 0.012)
    over = np.clip((Y - hairline(TH)) / 0.012, 0, 1)
    ear = (np.abs(X) > 0.064) & (Y < -0.012) & (np.abs(TH) < 121)
    over = gaussian_filter(np.where(ear, 0, over).astype(np.float32), 2)
    calm = gaussian_filter(gaussian_filter(waved, 7), 5)
    slabs = [comb(X[i : i + 20], Y[i : i + 20], Z[i : i + 20]) for i in range(0, len(X), 20)]
    far, lane = (np.concatenate(q).astype(np.float32) for q in zip(*slabs))
    del slabs
    # The parting is a sharp furrow from which the hair rises.
    root = 0.0035 * np.exp(-far / 0.009) + 0.0016 * np.exp(-((far / 0.0016) ** 2))

    # It lies close to the temples and over the ears.
    volume = np.interp(far, [0.03, 0.085], [0.0042, 0.0012]).astype(np.float32)

    def locks(*wave):
        q = strand(far, lane, *wave)
        return 0.00026 * np.sin(q * 820) + 0.00016 * np.sin(q * 1370 + 1.3)

    # Water waves, set with the fingers.
    phase, weight = ridges(far, lane, 0.029, 0.026)
    crest = (0.5 + 0.5 * np.cos(phase)) ** 1.5
    set_ = calm - (volume - root + 0.0034 * weight * (crest - 0.35) + locks(0.029, 0.026, 0.0065))
    set_ = waved * (1 - over) + set_ * over
    make('waved', set_)
    # Combed flat with oil: one long wave from the parting to the temple, as on Siegel's figure.
    phase, weight = ridges(far, lane, 0.05, 0.03)
    slick = calm - (0.7 * volume - root + 0.0013 * weight * np.cos(phase) + 0.6 * locks(0.05, 0.03, 0.003))
    make('slick', waved * (1 - over) + slick * over, 6000, (0.05, 0.03, 0.003))
    # drawn back to a low knot
    c = (0, -0.030, -0.172)
    R = np.hypot(X, (Y - c[1]) * 1.15)
    A = np.arctan2(X, Y - c[1])
    coil = 0.0016 * np.sin(2 * A + R * 330) + 0.0006 * np.sin(5 * A + R * 900)
    knot = smin(set_, egg(c, (0.041, 0.034, 0.027)) + coil * np.clip(R / 0.012, 0, 1), 0.007)
    make('knot', knot)


for stage, made in ((read, 'raw'), (straighten, 'c2'), (clean, 'c3'), (sample, 'S')):
    if not list(work.glob(made + '.np*')):
        stage()
# One face for each run, by its place in this list, or all of them.
faces = (
    ('worth', {'waved': 'waved'}),
    ('madrid', {'waved': 'waved-madrid'}),
    ('suzy', {'slick': 'slick', 'knot': 'knot-suzy'}),
    ('peche', {'knot': 'knot'}),
)
for face, kinds in [faces[int(k)] for k in sys.argv[3:]] or faces:
    compose(kinds, face)
