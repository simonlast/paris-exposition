"""Lay a paleness known at every point of the fine shape on a packed cast, as its tone map.

  python tint.py shape.npz public/sculpture/name [--map 1024]

shape.npz is the one packed with --clean, with `t` beside `v` and `f`: 1 is the stone as it is,
less is darker. Name the cast in `toned` in src/kit/sculptureSites.ts.
"""
import argparse, struct
import numpy as np
import cv2
from PIL import Image
from scipy.spatial import cKDTree

p = argparse.ArgumentParser()
p.add_argument('shape'), p.add_argument('out')
p.add_argument('--map', type=int, default=1024)
a = p.parse_args()
S = a.map
raw = open(a.out + '.bin', 'rb').read()
tag, unit, nv, ni, _, _ = struct.unpack_from('<4sfIIII', raw)
at = struct.calcsize('<4sfIIII')


def take(kind, count, wide):
    global at
    q = np.frombuffer(raw, kind, count * wide, at).reshape(-1, wide)
    at += q.nbytes + (-q.nbytes) % 4
    return q


pos = take('<i2', nv, 3) / 32767 * unit
uv = np.frombuffer(raw, '<u2', nv * 2, at).reshape(-1, 2) / 65535
at += nv * 4 + (-(nv * 4 + nv * 3)) % 4 + nv * 3
f = take('<u2' if nv < 65536 else '<u4', ni, 1).reshape(-1, 3).astype(int)
z = np.load(a.shape)
v, t = z['v'].astype(float), z['t']
# The same move onto the foot that pack.py makes.
lo, hi = v.min(0), v.max(0)
foot = v[v[:, 1] < lo[1] + 0.03 * (hi[1] - lo[1])]
c = (foot.min(0) + foot.max(0)) / 2
v = (v - [c[0], lo[1], c[2]]) * np.ptp(pos[:, 1]) / (hi[1] - lo[1])
P, W = np.zeros((S, S, 3), 'f4'), np.zeros((S, S), 'f4')
for tri in f:
    q, x = uv[tri] * S - 0.5, pos[tri]
    a0, b0 = np.floor(q.min(0)).astype(int) - 1, np.ceil(q.max(0)).astype(int) + 2
    a0, b0 = np.maximum(a0, 0), np.minimum(b0, S)
    X, Y = np.meshgrid(np.arange(a0[0], b0[0]), np.arange(a0[1], b0[1]))
    e, g = q[1] - q[0], q[2] - q[0]
    d = e[0] * g[1] - e[1] * g[0]
    if abs(d) < 1e-9 or not X.size:
        continue
    r, s = X - q[0, 0], Y - q[0, 1]
    m = (r * g[1] - s * g[0]) / d
    n = (e[0] * s - e[1] * r) / d
    k = np.stack([1 - m - n, m, n], -1)
    ok = (k.min(-1) > -0.6) & (k.min(-1) > W[a0[1]:b0[1], a0[0]:b0[0]] - 2)
    b = k[ok].clip(0, 1)
    P[Y[ok], X[ok]] = b / b.sum(-1, keepdims=True) @ x
    W[Y[ok], X[ok]] = k.min(-1)[ok] + 2
d, i = cKDTree(v).query(P[W > 0], k=4, workers=-1)
w = 1 / (d + 1e-4)
T = np.full((S, S), 1, 'f4')
T[W > 0] = (t[i] * w).sum(1) / w.sum(1)
hole = (W == 0).astype(np.uint8)
T = cv2.inpaint(np.round(T * 204).clip(0, 255).astype(np.uint8), hole, 3, cv2.INPAINT_TELEA)
print('far from the shape, mm', np.percentile(d[:, 0], [50, 99]) * 1000, 'tone', np.percentile(T, [1, 50, 99]))
Image.fromarray(T).convert('RGB').save(a.out + '-tone.webp', quality=86, method=6)
