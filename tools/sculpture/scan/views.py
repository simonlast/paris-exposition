"""Choose close-up views that together see the whole skin square on, and draw them from the scan's own colours."""

import sys

from rays import *
from scipy.spatial import cKDTree
import time

t0 = time.time()
d = np.load('scan.npz')
S = Scan(d['v'], d['f'], d['uv'], cv2.imread('tex.png'))
w = np.load('scanw.npz')
W = trimesh.Trimesh(w['v'], w['f'], process=False)
rng = np.random.default_rng(1)
P, fi = trimesh.sample.sample_surface(W, 400000, seed=1)
n = W.face_normals[fi]
k = (P[:, 1] > 0.15) & (abs(P[:, 0]) < 1.3)
P, n = P[k], n[k]
P, n = P[:60000], n[:60000]
T = cKDTree(P)
H = 0.3
C = P[rng.choice(len(P), 900, replace=False)]
nb = T.query_ball_point(C, 0.18)
D = np.array([n[i][(n[i] * n[i].mean(0)).sum(1) > 0].mean(0) for i in nb])
D /= np.linalg.norm(D, axis=1, keepdims=True)
ok = D[:, 1] > -0.5
C, D = C[ok], D[ok]
W_ = []
for c, b in zip(C, D):
    e = np.degrees(np.arcsin(b[1]))
    a = np.degrees(np.arctan2(b[0], b[2]))
    q = P - c
    r = np.array([np.cos(np.radians(a)), 0, -np.sin(np.radians(a))])
    u = np.cross(b, r)
    x, y, z = q @ r, q @ u, q @ b
    cos = n @ b
    s = (abs(x) < H * 0.85) & (abs(y) < H * 0.85) & (z < 0.3) & (z > -0.5) & (cos > 0.45)
    i = np.where(s)[0]
    hit = S.I.intersects_any(P[i] + n[i] * 0.004 + b * 0.001, np.tile(b, (len(i), 1))) if 0 else None
    o = P[i] + b * (0.32 - z[i])[:, None]
    t = S.I.intersects_first(o, np.tile(-b, (len(i), 1)))
    h = t >= 0
    tr = S.v[S.f[t]]
    fn = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0])
    dz = ((tr[:, 0] - o) * fn).sum(1) / np.where(abs(-(fn @ b)) < 1e-12, 1e-12, -(fn @ b))
    vis = h & (abs(dz - (0.32 - z[i])) < 0.012)
    v = np.zeros(len(P), 'f4')
    v[i[vis]] = cos[i[vis]]
    W_.append(v)
W_ = np.array(W_)
best = np.zeros(len(P), 'f4')
sel = []
while len(sel) < 110:
    g = np.maximum(W_ - best, 0).sum(1)
    j = g.argmax()
    if g[j] < len(P) * 0.0012:
        break
    sel.append(j)
    best = np.maximum(best, W_[j])
print(len(sel), 'seen', (best > 0.45).mean(), 'well', (best > 0.75).mean(), round(time.time() - t0))
np.savez('views.npz', c=C[sel], b=D[sel], h=H)
N = 768
th = []
for j, (c, b) in enumerate(zip(C[sel], D[sel])):
    e = np.degrees(np.arcsin(b[1]))
    a = np.degrees(np.arctan2(b[0], b[2]))
    o, q, R = ortho(a, e, c, H, N)
    o = o - 3.68 * b
    t, B, _ = S.cast(o, q)
    col = S.colour(t, B)
    back = (t >= 0) & ((S.m.face_normals[t] @ b) < 0)
    col[(t < 0) | back] = 110
    im = col.reshape(N, N, 3).astype('u1')
    cv2.imwrite(f't/{j:03d}.png', im)
    th.append(cv2.resize(im, (192, 192)))
while len(th) % 14:
    th.append(th[0] * 0)
cv2.imwrite('tiles.jpg', np.vstack([np.hstack(th[i : i + 14]) for i in range(0, len(th), 14)]))
print(round(time.time() - t0))
