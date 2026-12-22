"""Bend a coarse scan to surface directions read from sharp close-ups (after Nehab 2005).
Shapes wider than the crossover come from the scan, finer ones from the pictures."""

import sys

from rays import *
import scipy.sparse as sp, time, os
from scipy.sparse.linalg import cg

t0 = time.time()
log = lambda *a: print(round(time.time() - t0), *a, flush=True)
src, out, only = sys.argv[1], sys.argv[2], None
EDGE = float(os.environ.get('EDGE', '.0032'))
CROSS = float(os.environ.get('CROSS', '.08'))
w = np.load(src)
v, f = w['v'].astype(float), w['f']
box = os.environ.get('BOX')
if box:
    b = np.array(list(map(float, box.split(',')))).reshape(2, 3)
    k = ((v > b[0]) & (v < b[1])).all(1)[f].all(1)
    rest = (v.copy(), f[~k])
    m = trimesh.Trimesh(v, f[k], process=False)
    m.remove_unreferenced_vertices()
    v, f = np.asarray(m.vertices), np.asarray(m.faces)


def split(v, f):
    m = trimesh.Trimesh(v, f, process=False)
    a, b = trimesh.remesh.subdivide(m.vertices, m.faces)
    return a, b


while np.median(np.linalg.norm(v[f[:, 0]] - v[f[:, 1]], axis=1)) > EDGE:
    last = (v, f)
    v, f = split(v, f)
# fair the scan's own lumps a little before measuring its directions
E = np.unique(np.sort(np.vstack([f[:, :2], f[:, 1:], f[:, [2, 0]]]), 1), axis=0)
n = len(v)
A = sp.coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr()
dg = np.asarray(A.sum(1)).ravel()
M = sp.diags(1 / np.maximum(dg, 1)) @ A
el = np.linalg.norm(v[E[:, 0]] - v[E[:, 1]], axis=1).mean()
log('skin', n, len(f), 'edge', el)


def fair(x, sig):
    k = max(1, int((sig / el) ** 2 * 2))
    for _ in range(min(k, 400)):
        x = 0.5 * x + 0.5 * (M @ x)
    return x


vs = v.copy()
for _ in range(12):
    vs = vs + 0.5 * (M @ vs - vs)
    vs = vs - 0.53 * (M @ vs - vs)
nv = np.asarray(trimesh.Trimesh(vs, f, process=False).vertex_normals)
if box:
    S = Scan(np.vstack([vs, rest[0]]), np.vstack([f, rest[1] + n]))
    nv_all = np.vstack([nv, np.asarray(trimesh.Trimesh(*rest, process=False).vertex_normals)])
elif len(f) > 4e6:
    # rays only need the coarser level, whose points come first in the finer one
    a_, b_ = last
    cv = vs[: len(a_)].copy()
    S = Scan(cv, b_)
    nv_all = nv[: len(a_)].copy()
else:
    S = Scan(vs, f)
    nv_all = nv
z = np.load('views2.npz')
SN = np.zeros((n, 3))
SW = np.zeros(n)
zp = np.load('viewsp.npz')
tiles = [(f't/{j:03d}.npy', *a, None) for j, a in enumerate(zip(z['c'], z['b'], z['h']))] + [
    (f't/p{j:02d}.npy', *a, f't/m{j:02d}.png') for j, a in enumerate(zip(zp['c'], zp['b'], zp['h']))
]
for p, c, b, H, mask in tiles:
    if not os.path.exists(p[:-4] + '.jpg'):
        continue
    x = v - c
    zz = x @ b
    a = np.degrees(np.arctan2(b[0], b[2]))
    r = np.array([np.cos(np.radians(a)), 0, -np.sin(np.radians(a))])
    u = np.cross(b, r)
    X, Y = x @ r, x @ u
    near = np.where((abs(X) < H) & (abs(Y) < H) & (zz < 0.32) & (zz > -0.6))[0]
    if len(near) < 50:
        continue
    P = np.load(p).astype('f4')
    N = P.shape[0]
    # what the scan itself shows in this view
    o, q, R = ortho(a, np.degrees(np.arcsin(b[1])), c, H, N // 2)
    o = o - 3.68 * b
    t, B, HP = S.cast(o, q)
    h = t >= 0
    g = np.zeros((len(t), 3))
    g[h] = S.at(nv_all, t, B)[h] @ R.T
    fn = np.zeros(len(t), bool)
    fn[h] = S.m.face_normals[t[h]] @ b > 0
    h &= fn
    dep = np.where(h, (HP - c) @ b, -9).reshape(N // 2, -1)
    g = g.reshape(N // 2, N // 2, 3).astype('f4')
    hh = h.reshape(N // 2, -1).astype('f4')
    px = 2 * H / N
    P2 = cv2.resize(P, (N // 2, N // 2), interpolation=cv2.INTER_AREA)
    s = CROSS / 2.2 / (2 * px)

    def low(a):
        d = cv2.GaussianBlur(a * hh[..., None], (0, 0), s)
        d /= np.maximum(np.linalg.norm(d, axis=2, keepdims=True), 1e-6)
        return d

    lp, lg = low(P2), low(g)

    # turn that carries the picture's broad direction onto the scan's
    def turn(vv, A_, B_):
        cr = np.cross(A_, B_)
        dt = (A_ * B_).sum(-1, keepdims=True)
        return vv * dt + np.cross(cr, vv) + cr * (cr * vv).sum(-1, keepdims=True) / np.maximum(1 + dt, 0.2)

    up = lambda a: cv2.resize(a, (N, N), interpolation=cv2.INTER_LINEAR)
    A_, B_ = up(lp), up(lg)
    nrm = lambda a: a / np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6)
    Q = nrm(turn(P, nrm(A_), nrm(B_)))
    # Carved strands: old paint stays in the grooves and wears off the ridges, so light is high and dark is deep.
    im = cv2.imread(p[:-4] + '.png').astype('f4')
    im = cv2.resize(im, (N, N)) if im.shape[0] != N else im
    hi, lo = im.max(2), im.min(2)
    lu = cv2.cvtColor(im / 255, cv2.COLOR_BGR2GRAY)
    st = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    on = (hi > 6).astype('f4')
    pa = st((hi - lo) / np.maximum(hi, 1), 0.3, 0.42) * st(hi, 40, 80) + (1 - st(lu, 0.12, 0.36))
    pa = np.clip(pa, 0, 1) * on
    g_ = lambda a, m: cv2.GaussianBlur(a, (0, 0), max(m / px, 0.6))
    hair = st(g_(pa, 0.012) / np.maximum(g_(on, 0.012), 0.05), 0.42, 0.62)
    ll = np.log(lu + 0.06)
    bp = lambda a, b: (
        g_(ll * on, a) / np.maximum(g_(on, a), 0.05) - g_(ll * on, b) / np.maximum(g_(on, b), 0.05)
    )
    ht = (
        (
            bp(0.0007, 0.0055) * 0.0016 * hair
            + np.clip(bp(0.0012, 0.011), -0.08, 0.08)
            * 0.012
            * (1 - hair)
            * (1 - st(g_(pa, 0.003), 0.08, 0.3))
        )
        * on
        * cv2.erode(on, np.ones((9, 9)))
    )
    gx = cv2.Sobel(ht, cv2.CV_32F, 1, 0, ksize=3) / 8 / px
    gy = -cv2.Sobel(ht, cv2.CV_32F, 0, 1, ksize=3) / 8 / px
    Q = nrm(Q - np.dstack([gx, gy, gx * 0]) * np.maximum(Q[..., 2:], 0.3))
    ix = ((X[near] / H * 0.5 + 0.5) * N - 0.5).astype('f4')
    iy = ((0.5 - Y[near] / H * 0.5) * N - 0.5).astype('f4')

    def samp(im, x, y):
        im = im if im.ndim == 3 else im[..., None]
        return np.vstack(
            [
                cv2.remap(im, x[i : i + 30000, None], y[i : i + 30000, None], cv2.INTER_LINEAR).reshape(
                    -1, im.shape[2]
                )
                for i in range(0, len(x), 30000)
            ]
        )

    dz = samp(dep.astype('f4'), (ix + 0.5) / 2 - 0.5, (iy + 0.5) / 2 - 0.5)[:, 0]
    cs = nv[near] @ b
    vis = (abs(dz - zz[near]) < 0.007) & (cs > 0.3)
    m_ = near[vis]
    if len(m_) < 20:
        continue
    qn = samp(Q.astype('f4'), ix[vis], iy[vis]) @ R
    rim = np.clip(np.minimum(1 - abs(X[m_]) / H, 1 - abs(Y[m_]) / H) * 2.8, 0, 1)
    rim = rim * rim * (3 - 2 * rim)
    # steep depth steps in the picture are unsafe
    wt = (cs[vis] ** 3) * rim * (0.3 / H) ** 1.5
    if mask:
        M_ = cv2.distanceTransform(
            np.pad((cv2.imread(mask, 0) > 200).astype('u1'), 1)[1:-1, 1:-1], cv2.DIST_L2, 5
        )
        M_ = np.clip(M_ / 130, 0, 1)
        M_ = M_ * M_ * (3 - 2 * M_)
        wt = (
            wt
            * (M_[iy[vis].round().astype(int).clip(0, N - 1), ix[vis].round().astype(int).clip(0, N - 1)])
            * 2.2
        )
    k = wt**2
    SN[m_] += qn * k[:, None]
    SW[m_] += k
log('read')
have = SW > 1e-3
SN += nv * 0.02
SW += 0.02
T = np.where(have[:, None], SN / np.maximum(np.linalg.norm(SN, axis=1, keepdims=True), 1e-9), nv)
log('seen', have.mean())
# solve: every edge should lie across the wanted direction; stay near the scan
L = None
wn = 1.0
x = vs.copy()
ei, ej = E[:, 0], E[:, 1]
ne = T[ei] + T[ej]
ln = np.linalg.norm(ne, axis=1, keepdims=True)
ne /= np.maximum(ln, 1e-6)
we = np.where(ln[:, 0] > 0.8, 1.0, 0.05)
import gc

S = None
M = A = None
gc.collect()
lam = (2 * np.pi * el / float(os.environ.get('HOLD', '.11'))) ** 2
# move along the scan normal only: one height for each vertex
di = (nv[ei] * ne).sum(1)
dj = (nv[ej] * ne).sum(1)
rhs = -((vs[ei] - vs[ej]) * ne).sum(1)
G = sp.coo_matrix(
    (np.r_[di, -dj], (np.r_[np.arange(len(E)), np.arange(len(E))], np.r_[ei, ej])), (len(E), n)
).tocsr()
W = sp.diags(we)
K = (G.T @ W @ G + lam * sp.identity(n) * 3).tocsr()
J = sp.diags(1 / K.diagonal())
hgt, info = cg(K, G.T @ (we * rhs), rtol=1e-4, maxiter=400, M=J)
log('heights', info, 'mm', np.percentile(abs(hgt), [50, 95, 99.9]).round(5) * 1000)
hgt = np.clip(hgt, -0.012, 0.012)
x = vs + hgt[:, None] * nv
np.savez(out, v=x.astype('f4'), f=f.astype('i4'), up=1, n=T.astype('f4'), have=have)
log('done')
