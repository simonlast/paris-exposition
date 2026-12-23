"""join.py : all parts of the frieze as one field of heights, then cut in pieces for the walk."""

import cv2, numpy as np, os
from build import solve, S
from fit import fit
from parts import lean, seat

W, H = 3476, 1008
part = dict(A=(0, 1104), B=(840, 1056), C=(1870, 848), F=(2500, 976), R=(1450, 704), W=(1870, 848))
N = np.zeros((H, W, 3), 'f4')
N[..., 2] = 1
P = np.full((H, W), 30, 'f4')


def poly(*q):
    m = np.zeros((H, W), 'u1')
    for p in q:
        cv2.fillPoly(m, [np.array(p) - [0, 2]], 255)
    return m


right = [(2700, 0), (2600, 560), (2575, 760), (2545, 870), (2600, 1012), (3476, 1012), (3476, 0)]
own = dict(
    A=255 - poly(lean, right, [(1100, 0), (3476, 0), (3476, 1012), (1100, 1012)]),
    W=poly([(1870, 0), (2717, 0), (2717, 1012), (1870, 1012)]) & (255 - poly(right)),
    F=poly(right),
    B=poly(lean),
    R=poly(
        [
            (1500, 130),
            (1500, 560),
            (1545, 640),
            (1545, 1012),
            (2085, 1012),
            (2020, 880),
            (2030, 800),
            (1985, 620),
            (1955, 500),
            (1900, 360),
            (1900, 130),
        ]
    ),
)
seen = {}
for k in 'AWFBR':
    if not os.path.exists(k + 'n.npy'):
        continue
    x, w = part[k]
    n = np.load(k + 'n.npy').astype('f4')
    if n.shape[:2] != (H, w):
        n = cv2.resize(n, (w, H))
    n = np.dstack([cv2.medianBlur(n[..., i], 5) for i in range(3)])
    p = cv2.resize(cv2.imread(k + '.png', 0), (w, H)).astype('f4')
    if os.path.exists(k + 's.png'):
        q = cv2.imread(k + 's.png', 0) * 0.4
        e = q[:600].copy()
        q[:600] = 0
        q[190:385, 335:414] = e[190:385, 335:414] * (k == 'R')
        p = np.maximum(p, q)  # shadows on the block are not holes
    n, p = fit(k, n, p)
    if k == 'W' and os.path.exists('Cn.npy'):  # the first drawing had the raised hand right on the plate
        g = np.zeros((H, w), 'f4')
        g[:165, 300:420] = 1
        g[:130, 270:420] = 1
        g = cv2.GaussianBlur(g, (0, 0), 5)
        c = cv2.resize(np.load('Cn.npy').astype('f4'), (w, H))
        e = cv2.resize(cv2.imread('C.png', 0), (w, H)).astype('f4')
        n = n * (1 - g[..., None]) + c * g[..., None]
        p = p * (1 - g) + e * g
    if k == 'W':  # the rock was drawn as a cut box: ease it and give it the rough planes of its neighbours
        r = cv2.erode(cv2.imread('Wk.png', 0), np.ones((9, 9))) / 255.0
        r = cv2.GaussianBlur(r.astype('f4'), (0, 0), 4)[..., None]
        c = cv2.GaussianBlur(n * r, (0, 0), 45) / np.maximum(cv2.GaussianBlur(r, (0, 0), 45)[..., None], 1e-3)
        g = np.random.default_rng(3)
        q = g.uniform([0, 0], [w, H], (70, 2)).astype('f4')
        Y, X = np.mgrid[:H, :w].astype('f4')
        wx = cv2.resize(g.normal(0, 26, (16, 14)).astype('f4'), (w, H), interpolation=cv2.INTER_CUBIC)
        i = np.argmin([(X + wx - u) ** 2 + (Y - wx * 0.7 - v) ** 2 for u, v in q], 0)
        t = g.normal(0, 0.17, (70, 2)).astype('f4')[i]
        t = (
            cv2.GaussianBlur(t, (0, 0), 5)
            + cv2.GaussianBlur(g.normal(0, 1.1, (H, w, 2)).astype('f4'), (0, 0), 4) * 0.35
        )
        c[..., :2] += t
        c /= np.linalg.norm(c, axis=2, keepdims=True)
        n = n * (1 - r) + c * r
    a = cv2.GaussianBlur(own[k][:, x : x + w].astype('f4') / 255, (0, 0), 4 if k != 'F' else 8)
    # a dark spot of a later part does not cut what an earlier part shows there
    a = a * np.clip((cv2.GaussianBlur(p, (0, 0), 2) - 50) / 30, 0, 1) if k in 'BR' else a
    seen[k] = a > 0.5
    N[:, x : x + w] = N[:, x : x + w] * (1 - a[..., None]) + n * a[..., None]
    P[:, x : x + w] = P[:, x : x + w] * (1 - a) + p * a
N /= np.linalg.norm(N, axis=2, keepdims=True)
m = (cv2.GaussianBlur(P, (0, 0), 1.5) > 33).astype('u1')
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7)))
m[985:] = 1
c = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
m[660:] = c[660:]
c, l, s, _ = cv2.connectedComponentsWithStats(m)
m = np.isin(l, [i for i in range(1, c) if s[i, 4] > 8000])
c, l, s, _ = cv2.connectedComponentsWithStats((~m).astype('u1'))
m |= np.isin(l, [i for i in range(1, c) if s[i, 4] < (3000 if s[i, 1] > 800 else 500)])
who = np.zeros((H, W), 'u1')
for i, k in zip((0, 3, 4, 1), 'AWFB'):
    who[own[k] > 0] = i
q = own['R'] > 0
q[:640, 1450:2154] &= seen['R'][:640] | (own['B'][:640, 1450:2154] == 0)
who[q] = 2  # above the block only where he himself is
q = poly([(1030, 700), (1110, 660), (1110, 1012), (860, 1012), (890, 960), (940, 900)]) > 0
who[q & (who == 0)] = 1  # the dark gap behind the bearded man goes with the rock beside it
m[:, :44] = 0
m[:, 3432:] = 0
h, M = solve(N, m, hold=0.003, foot=0.4)
print('depth', np.percentile(h[M], [1, 25, 50, 75, 99]).round(3))
np.savez(
    'frieze.npz', h=h, m=M, n=N.astype('f2'), who=cv2.resize(who, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST)
)
cv2.imwrite('all.png', P)
dy, dx = np.gradient(h * S / 2)
q = np.dstack([-dx, dy, np.ones_like(h)])
q /= np.linalg.norm(q, axis=2, keepdims=True)
s = np.clip(q @ np.array([-0.5, 0.55, 0.67]), 0, 1) ** (1 / 2.2) * 225 * M + 20 * ~M
g = np.clip(h / 0.6, 0, 1) * 255
cv2.imwrite('v.jpg', np.vstack([cv2.resize(P, (1738, 504)), s, g]).astype('u1'))
