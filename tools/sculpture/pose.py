"""Turn a built mesh until its outline falls on its own cut-out, seen through one camera.

  python pose.py out.npz body.npz body-cut.png child.npz child-cut.png [--yaw 0,180] [--distance 3]

Every cut-out is a square RGBA picture of the same size and framing, so all the
bodies land in one space. The camera looks down -z from (0, 0, distance), in
units where the picture is 1 / 0.92 high. Nothing is bent. Writes one mesh with
`split`, the first vertex of each body, and prints each overlap: 0.93 or more
is good. Then slide the later bodies along the sight line until they stand on
the base (--slide, one share of the distance for each later body).
"""
import argparse
import cv2, numpy as np, trimesh
from scipy.optimize import minimize

p = argparse.ArgumentParser()
p.add_argument('out'), p.add_argument('pairs', nargs='+')
p.add_argument('--yaw', default='', help='first guess at each turn, in degrees')
p.add_argument('--slide', default='', help='-0.09 brings a body 9% nearer')
p.add_argument('--distance', type=float, default=3)
a = p.parse_args()
N, D, HALF = 384, a.distance, 0.5 / 0.92
meshes, cuts = a.pairs[::2], a.pairs[1::2]
listed = lambda s: [float(q) for q in s.split(',') if q] + [0.0] * len(meshes)
u, w = np.meshgrid((np.arange(N) + 0.5) / N * 2 - 1, 1 - (np.arange(N) + 0.5) / N * 2)
rays = np.stack([u.ravel() * HALF / D, w.ravel() * HALF / D, -np.ones(N * N)], 1)
eye = np.array([0, 0, D])


def upright(path):
    d = np.load(path)
    v = d['v'].astype(float)
    if 'up' not in d:
        v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)  # TRELLIS is z up
    return (v - (v.min(0) + v.max(0)) / 2) / np.ptp(v[:, 1]), d['f']


def turned(k):
    return trimesh.transformations.euler_matrix(*np.radians(k[:3]), 'sxyz')[:3, :3]


def pose(path, cut, yaw):
    v, f = upright(path)
    cast = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v, f, process=False), scale_to_box=False)
    want = cv2.resize(cv2.imread(cut, -1)[..., 3], (N, N), interpolation=cv2.INTER_AREA) / 255.0
    soft = cv2.GaussianBlur(want, (0, 0), 2)

    def outline(k):
        r = turned(k)
        o, q = (eye - [k[3], k[4], 0]) / k[5] @ r, rays @ r
        return cast.intersects_any(np.tile(o, (len(q), 1)), q / np.linalg.norm(q, axis=1, keepdims=True)).reshape(N, N)

    def miss(k):
        return abs(cv2.GaussianBlur(outline(k).astype(float), (0, 0), 2) - soft).sum() / soft.sum() + 1e-5 * np.sum(np.square(k[:3]))

    y, x = np.where(want > 0.5)
    k = np.array([0, yaw, 0, ((x.min() + x.max()) / N - 1) * HALF, (1 - (y.min() + y.max()) / N) * HALF, np.ptp(y) / N * 2 * HALF])
    for _ in range(2):
        start = np.vstack([k, k + np.diag([6, 8, 4, 0.03, 0.03, 0.04])])
        k = minimize(miss, k, method='Nelder-Mead', options=dict(initial_simplex=start, maxiter=260, xatol=1e-3, fatol=1e-5)).x
    got, w1 = outline(k), want > 0.5
    print(path, k.round(3), 'overlap', round((got & w1).sum() / (got | w1).sum(), 4), flush=True)
    return v * k[5] @ turned(k).T + [k[3], k[4], 0], f


V, F, split = [], [], [0]
for n, (m, c) in enumerate(zip(meshes, cuts)):
    v, f = pose(m, c, listed(a.yaw)[n])
    if n:
        v = eye + (v - eye) * (1 + listed(a.slide)[n - 1])
    V.append(v), F.append(f + split[-1]), split.append(split[-1] + len(v))
np.savez(a.out, v=np.vstack(V).astype('f4'), f=np.vstack(F).astype('i4'), split=split[1], starts=split, up=1)
