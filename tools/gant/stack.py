"""Read the pressed tile of the Ganterie through the grain of three plates.

  python tools/gant/stack.py out.png --plates FOLDER [FOLDER]

Every visible half tile is laid flat, moved onto the mean of the others, and
averaged. Repeats hidden by foliage match badly and drop out. src/places/gant/gantTile.ts
is drawn over the result. Needs numpy, scipy and opencv-python-headless. The
plates are the museum's scans: A47968S 2000 px wide, the other two 2560 px.
"""

import argparse, os
import cv2, numpy as np
from scipy.optimize import least_squares

parser = argparse.ArgumentParser()
parser.add_argument("out")
parser.add_argument("--plates", nargs="+", default=["public/photos/full"])
args = parser.parse_args()


def plate(name):
    for folder in args.plates:
        if os.path.exists(os.path.join(folder, name)):
            return os.path.join(folder, name)
    raise SystemExit("No " + name + " in " + " ".join(args.plates))


h0 = 0.43
# panel: file, crop offset, scale, lattice window (u0,u1,v0,v1), picks (x,y,flute,side,row)
P = {
    "a": (
        plate("A47968S.jpg"),
        980,
        590,
        2.5,
        (-2.9, 0.95, 0, 8),
        [
            (122, 208, -2, -1, 0),
            (205, 200, -2, 1, 0),
            (125, 365, -2, -1, 1),
            (205, 355, -2, 1, 1),
            (313, 197, 0, -1, 0),
            (395, 185, 0, 1, 0),
            (315, 348, 0, -1, 1),
            (397, 342, 0, 1, 1),
            (317, 503, 0, -1, 2),
            (398, 490, 0, 1, 2),
            (317, 657, 0, -1, 3),
            (398, 650, 0, 1, 3),
            (317, 812, 0, -1, 4),
            (400, 808, 0, 1, 4),
            (318, 968, 0, -1, 5),
            (400, 965, 0, 1, 5),
            (318, 1122, 0, -1, 6),
            (402, 1120, 0, 1, 6),
            (318, 1278, 0, -1, 7),
            (402, 1278, 0, 1, 7),
        ],
    ),
    "b": (
        plate("A47967S.jpg"),
        1200,
        740,
        2,
        (-2.9, 0.95, 0, 8),
        [
            (203, 240, -2, -1, 0),
            (280, 232, -2, 1, 0),
            (393, 225, 0, -1, 0),
            (480, 215, 0, 1, 0),
            (203, 395, -2, -1, 1),
            (283, 388, -2, 1, 1),
            (396, 380, 0, -1, 1),
            (480, 373, 0, 1, 1),
            (287, 543, -2, 1, 2),
            (397, 540, 0, -1, 2),
            (480, 533, 0, 1, 2),
            (395, 700, 0, -1, 3),
            (480, 695, 0, 1, 3),
            (397, 862, 0, -1, 4),
            (480, 857, 0, 1, 4),
            (397, 1018, 0, -1, 5),
            (480, 1015, 0, 1, 5),
            (398, 1180, 0, -1, 6),
            (482, 1175, 0, 1, 6),
            (398, 1335, 0, -1, 7),
            (482, 1333, 0, 1, 7),
        ],
    ),
    "c": (
        plate("A47096S.jpg"),
        250,
        680,
        3,
        (-1.95, 0.95, -0.6, 5),
        [
            (1712, 195, 0, -1, 0),
            (1710, 375, 0, -1, 1),
            (1705, 552, 0, -1, 2),
            (1708, 735, 0, -1, 3),
            (1570, 200, -2, 1, 0),
            (1570, 375, -2, 1, 1),
            (1560, 545, -2, 1, 2),
            (1820, 195, 0, 1, 0),
            (1820, 375, 0, 1, 1),
            (1815, 552, 0, 1, 2),
            (1815, 735, 0, 1, 3),
        ],
    ),
    "d": (
        plate("A47096S.jpg"),
        250,
        680,
        3,
        (-0.95, 1.9, -1.4, 3),
        [
            (830, 858, 0, -1, 0),
            (955, 858, 0, 1, 0),
            (1115, 855, 2, -1, 0),
            (832, 1048, 0, -1, 1),
            (955, 1050, 0, 1, 1),
            (1113, 1045, 2, -1, 1),
            (832, 1238, 0, -1, 2),
            (952, 1238, 0, 1, 2),
            (1113, 1235, 2, -1, 2),
        ],
    ),
}
S = 80  # px per half tile across; row = 150
V = 150
out = {}


def cost(p, pk):
    H = np.append(p[:8], 1).reshape(3, 3)
    h = p[8]
    r = []
    for x, y, f, s, k in pk:
        q = H @ [f + s * h, k + 0.35, 1]
        r += [q[0] / q[2] - x, q[1] / q[2] - y]
    return np.array(r + [(h - h0) * 30])


for n, (f, ox, oy, sc, win, pk) in P.items():
    pk = [(x / sc + ox, y / sc + oy, a, b, c) for x, y, a, b, c in pk]
    r = least_squares(
        cost,
        [40, 0, pk[4][0], 0, 62, pk[4][1], 0, 0, h0],
        args=(pk,),
        x_scale=[1, 1, 10, 1, 1, 10, 0.01, 0.01, 0.1],
        loss="soft_l1",
    )
    H = np.append(r.x[:8], 1).reshape(3, 3)
    print(n, "pick rms", round(np.sqrt(np.mean(cost(r.x, pk) ** 2)), 2), "h", round(r.x[8], 3))
    img = cv2.imread(f).astype(np.float32)
    img = np.log(img[..., 1] * 0.6 + img[..., 2] * 0.4 + 4)
    u0, u1, v0, v1 = win
    w, hh = int((u1 - u0) * S), int((v1 - v0) * V)
    A = np.array([[1 / S, 0, u0], [0, 1 / V, v0], [0, 0, 1]])  # out px -> lattice
    M = H @ A
    ix = np.rint((np.arange(w) + u0 * S)).astype(int) % (2 * S)
    iy = np.rint(np.arange(hh) + v0 * V).astype(int) % V
    W = np.eye(3, dtype=np.float32)

    def rect(M):
        g = cv2.warpPerspective(img, M, (w, hh), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
        return g - cv2.GaussianBlur(g, (0, 0), 45)

    def fold(g):
        m = np.full((V, 2 * S), np.nan, np.float32)
        L = []
        for j in range(V):
            jj = np.where(iy == j)[0]
            for i in range(2 * S):
                q = g[np.ix_(jj, np.where(ix == i)[0])].ravel()
                m[j, i] = np.median(q)
        return m

    for it in range(6):
        g = rect(M.astype(np.float64))
        m = fold(g)
        t = m[np.ix_(iy, ix)]
        bl = max(1.2, 4 - it)
        try:
            cc, W = cv2.findTransformECC(
                cv2.GaussianBlur(t, (0, 0), bl),
                cv2.GaussianBlur(np.clip(g, -0.25, 0.25), (0, 0), bl),
                np.eye(3, dtype=np.float32),
                cv2.MOTION_HOMOGRAPHY,
                (3, 60, 1e-6),
                None,
                5,
            )
        except cv2.error as e:
            print(n, "ecc fail")
            break
        M = M @ W
        print(n, it, round(cc, 3), end=" ")
    print()
    g = rect(M)
    out[n] = (g, fold(g), ix, iy)


def show(m, k=4):
    a = np.clip((m - np.percentile(m, 1)) / (np.percentile(m, 99) - np.percentile(m, 1)), 0, 1) * 255
    return cv2.resize(
        np.tile(a.astype(np.uint8), (1, 1)), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC
    )


# all half tiles of all panels, each registered on its own, foliage thrown out
cells = []
pad = 8
for n, (g, m, ix, iy) in out.items():
    u0, u1, v0, v1 = P[n][4]
    for j in range(int(np.ceil(v0)), int(np.floor(v1))):
        for i in range(-3, 2):
            x0 = int(round((i - u0) * S)) - pad
            y0 = int(round((j - v0) * V)) - pad
            x1 = x0 + S + 2 * pad
            y1 = y0 + V + 2 * pad
            G = np.full((V + 2 * pad, S + 2 * pad), np.nan, np.float32)
            a0, b0 = max(0, y0), max(0, x0)
            a1, b1 = min(g.shape[0], y1), min(g.shape[1], x1)
            if a1 - a0 < V * 0.8 or b1 - b0 < S * 0.85:
                continue
            G[a0 - y0 : a1 - y0, b0 - x0 : b1 - x0] = g[a0:a1, b0:b1]
            if i % 2:
                G = G[:, ::-1]  # flute joint always on the left
            cells.append((n, i, j, G))
print(len(cells), "cells")


def ncc(a, b):
    k = np.isfinite(a) & np.isfinite(b)
    a = a[k] - a[k].mean()
    b = b[k] - b[k].mean()
    return (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-9)


bl = lambda a, s: cv2.GaussianBlur(np.nan_to_num(a), (0, 0), s)
mean = np.nanmedian(np.array([c[3] for c in cells if c[0] in "cd"]), 0)
for it in range(6):
    acc = []
    wt = []
    tag = []
    t = bl(mean, 1.5)
    for n, i, j, G in cells:
        q = bl(np.clip(G, -0.4, 0.4), 1.5)
        best = (-1, 0, 0)
        core = t[pad + 4 : -pad - 4, pad + 4 : -pad - 4]
        r = cv2.matchTemplate(q.astype(np.float32), core.astype(np.float32), cv2.TM_CCOEFF_NORMED)
        c0 = pad + 4
        w = r[max(0, c0 - 7) : c0 + 8, max(0, c0 - 7) : c0 + 8]
        y, x = np.unravel_index(w.argmax(), w.shape)
        cc = w[y, x]
        dy = y + max(0, c0 - 7) - c0
        dx = x + max(0, c0 - 7) - c0
        if cc < 0.3:
            continue
        T = np.float32([[1, 0, -dx], [0, 1, -dy]])
        A = cv2.warpAffine(
            np.where(np.isfinite(G), G, np.nan), T, (G.shape[1], G.shape[0]), borderValue=np.nan
        )
        sd = np.nanstd(A)
        acc.append(A / sd)
        wt.append(cc**2)
        tag.append(n)
    acc = np.array(acc)
    wt = np.array(wt)[:, None, None]
    # robust weighted mean
    med = np.nanmedian(acc, 0)
    ww = wt * np.isfinite(acc) * (np.abs(acc - med) < 2.2)
    mean = (np.nan_to_num(acc) * ww).sum(0) / ww.sum(0)
    print(it, len(acc), {k: tag.count(k) for k in "abcd"}, wt.mean())
e = mean[pad:-pad, pad:-pad]
full = np.hstack([e[:, ::-1], e])
cv2.imwrite(args.out, show(full, 8))
