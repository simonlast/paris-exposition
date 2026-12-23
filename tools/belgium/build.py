"""build.py part : heights in metres of one part, from its picture's facing. Free outlines stand at the wall line."""

import sys, cv2, numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve

S = 440.0


def solve(n, m, edge=0.03, hold=0.0008, k=2, foot=None):
    H, W = m.shape
    h, w = H // k, W // k
    M = cv2.resize(m.astype('f4'), (w, h), interpolation=cv2.INTER_AREA) > 0.5
    N = cv2.resize(n, (w, h), interpolation=cv2.INTER_AREA)
    z = np.clip(N[..., 2], 0.28, 1)
    gx = -N[..., 0] / z * k / S
    gy = N[..., 1] / z * k / S
    at = np.full((h, w), -1)
    c = int(M.sum())
    at[M] = np.arange(c)
    R, C, V, b, r = [], [], [], [], 0
    for dy, dx, g in ((0, 1, gx), (1, 0, gy)):
        p = M[: h - dy, : w - dx] & M[dy:, dx:]
        i = at[: h - dy, : w - dx][p]
        j = at[dy:, dx:][p]
        v = ((g[: h - dy, : w - dx] + g[dy:, dx:]) / 2)[p]
        q = len(i)
        e = np.arange(q) + r
        R += [e, e]
        C += [j, i]
        V += [np.ones(q), -np.ones(q)]
        b.append(v)
        r += q
    rim = M & (cv2.erode(M.astype('u1'), np.ones((3, 3)), borderValue=1) == 0)
    i = at[rim]
    e = np.arange(len(i)) + r
    R.append(e)
    C.append(i)
    V.append(np.full(len(i), 0.12))
    b.append(np.full(len(i), 0.12 * edge))
    r += len(i)
    if foot is not None:  # the rock's lower edge stands in one line with the wall
        i = at[-30:][M[-30:]]
        R.append(np.arange(len(i)) + r)
        C.append(i)
        V.append(np.full(len(i), 0.04))
        b.append(np.full(len(i), 0.04 * foot))
        r += len(i)
    i = np.arange(c)
    R.append(i + r)
    C.append(i)
    V.append(np.full(c, hold))
    b.append(np.full(c, hold * 0.18))
    r += c
    A = sparse.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), (r, c))
    x = spsolve((A.T @ A).tocsc(), A.T @ np.concatenate(b))
    o = np.zeros((h, w), 'f4')
    o[M] = x
    return o, M


if __name__ == '__main__':
    k = sys.argv[1]
    n = np.load(k + 'n.npy').astype('f4')
    p = cv2.imread(k + '.png', 0)
    H, W = n.shape[:2]
    p = cv2.resize(p, (W, H))
    n = np.dstack([cv2.medianBlur(n[..., i], 5) for i in range(3)])
    m = cv2.GaussianBlur(p, (0, 0), 1.5) > 70
    m = cv2.morphologyEx(m.astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5)))
    c, l, s, _ = cv2.connectedComponentsWithStats(m)
    m = np.isin(l, [i for i in range(1, c) if s[i, 4] > 8000])
    h, M = solve(n, m)
    print(k, 'depth', np.percentile(h[M], [1, 25, 50, 75, 99]).round(3))
    np.savez(k + 'h.npz', h=h, m=M)
    dy, dx = np.gradient(h * S / 2)
    q = np.dstack([-dx, dy, np.ones_like(h)])
    q /= np.linalg.norm(q, axis=2, keepdims=True)
    s = np.clip(q @ np.array([-0.5, 0.55, 0.67]), 0, 1) ** (1 / 2.2) * 225 * M + 20 * ~M
    g = np.clip(h / 0.6, 0, 1) * 255
    cv2.imwrite('v.jpg', np.hstack([s, g]).astype('u1'))
