"""Cut square close-ups out of the museum photographs, as seen straight on to the carving.
Small remaining shifts against the scan are taken out with optical flow; what a photograph cannot see keeps the scan's colour.
"""

import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from rays import *
import json

d = np.load('scan.npz')
S = Scan(d['v'], d['f'], d['uv'], cv2.imread('tex.png'))
C = {}
for c in ('cams3.json',):
    C |= json.load(open(c))
G = 'src/The_Gulbenkian_Museum_%s_.jpg'
W3 = W = sys.argv[1:]
T = [
    (
        '41744316224',
        (0.43, 0.37, 0.15),
        (0.72, 0.47, 0.14),
        (0.24, 0.63, 0.13),
        (0.43, 0.12, 0.13),
        (0.79, 0.85, 0.12),
    ),
    ('41744313684', (0.455, 0.345, 0.13), (0.56, 0.145, 0.12), (0.53, 0.67, 0.17), (0.87, 0.56, 0.13)),
    (
        '41744317964',
        (0.49, 0.38, 0.12),
        (0.83, 0.31, 0.12),
        (0.2, 0.28, 0.16),
        (0.49, 0.81, 0.15),
        (0.75, 0.78, 0.13),
    ),
    (
        '40658602060',
        (0.5, 0.667, 0.15),
        (0.63, 0.45, 0.14),
        (0.38, 0.37, 0.14),
        (0.17, 0.4, 0.16),
        (0.17, 0.8, 0.16),
        (0.93, 0.58, 0.12),
        (0.88, 0.22, 0.15),
    ),
    ('40658608100', (0.45, 0.42, 0.13), (0.75, 0.22, 0.13)),
    (
        '40658609740',
        (0.364, 0.5, 0.15),
        (0.41, 0.79, 0.14),
        (0.12, 0.45, 0.13),
        (0.21, 0.26, 0.13),
        (0.82, 0.5, 0.13),
        (0.66, 0.18, 0.13),
    ),
]
z = np.load('views2.npz')
cc, bb, hh, nm = [], [], [], []
num = 0
NN = 768
for k, *ts in T:
    c = C[G % k]
    im0 = cv2.imread(G % k)
    s = c['s']
    K = np.array(c['K'])
    ds = np.array(c['d'])
    r = np.array(c['r'])
    t = np.array(c['t'])
    W, H = c['wh']
    R = cv2.Rodrigues(r)[0]
    eye = -R.T @ t
    X, Y = np.meshgrid(np.arange(0, W, 2), np.arange(0, H, 2))
    p = cv2.undistortPoints(np.stack([X, Y], -1).reshape(-1, 1, 2).astype('f8'), K, ds)[:, 0]
    q = np.c_[p, np.ones(len(p))] @ R
    q /= np.linalg.norm(q, axis=1, keepdims=True)
    tt, B, P = S.cast(np.tile(eye, (len(q), 1)), q)
    ren = S.colour(tt, B).reshape(*X.shape, 3).astype('u1')
    h = (tt >= 0).reshape(X.shape)
    ph = cv2.resize(im0, (X.shape[1], X.shape[0]), interpolation=cv2.INTER_AREA)
    dep = np.where(h, np.linalg.norm(P.reshape(*X.shape, 3) - eye, axis=2), 0).astype('f4')
    cl = cv2.createCLAHE(3, (10, 10))
    g = lambda a: cl.apply(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY))
    a, b = g(ren), g(ph)
    b = np.where(h, b, 0).astype('u1')
    a = np.where(h, a, 0).astype('u1')
    fl = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    fl.setVariationalRefinementAlpha(60.0)
    F = fl.calc(a, b, None)
    F = np.clip(F, -14, 14)
    w = h.astype('f4')
    F = (
        cv2.GaussianBlur(F * w[..., None], (0, 0), 9)
        / np.maximum(cv2.GaussianBlur(w, (0, 0), 9), 0.02)[..., None]
    )
    print(
        k,
        'shift px of',
        W,
        'median',
        np.median(np.linalg.norm(F[h], axis=1) * 2).round(1),
        '95%',
        np.percentile(np.linalg.norm(F[h], axis=1) * 2, 95).round(1),
    )
    P0 = P.reshape(*X.shape, 3).copy()
    for x, y, half in ts:
        ce = P0[int(y * X.shape[0]), int(x * X.shape[1])]
        if not h[int(y * X.shape[0]), int(x * X.shape[1])]:
            print('off', k, x, y)
            continue
        b = eye - ce
        b /= np.linalg.norm(b)
        az, el = np.degrees(np.arctan2(b[0], b[2])), np.degrees(np.arcsin(b[1]))
        o, q, RR = ortho(az, el, ce, half, NN)
        tt, B, P = S.cast(o, q)
        hh_ = tt >= 0
        base = S.colour(tt, B).reshape(NN, NN, 3).astype('f4')
        uv = cv2.projectPoints(P, r, t, K, ds)[0][:, 0].astype('f4')
        dd = np.linalg.norm(P - eye, axis=1)
        m = lambda a, x, y: cv2.remap(
            a, x.reshape(NN, NN).astype('f4'), y.reshape(NN, NN).astype('f4'), cv2.INTER_LINEAR
        )
        D = m(dep, uv[:, 0] / 2, uv[:, 1] / 2)
        f = m(F.astype('f4'), uv[:, 0] / 2, uv[:, 1] / 2) * 2
        vis = (
            hh_.reshape(NN, NN)
            & (abs(D - dd.reshape(NN, NN)) < 0.02)
            & (uv[:, 0].reshape(NN, NN) > 4)
            & (uv[:, 0].reshape(NN, NN) < W - 5)
            & (uv[:, 1].reshape(NN, NN) > 4)
            & (uv[:, 1].reshape(NN, NN) < H - 5)
        )
        sm = max(1, 2 * half / NN / (np.linalg.norm(ce - eye) / (K[0, 0] / s)))
        src = cv2.GaussianBlur(im0, (0, 0), 0.4 * sm) if sm > 1.3 else im0
        col = m(
            src,
            ((uv[:, 0].reshape(NN, NN) + f[..., 0] + 0.5) / s - 0.5),
            ((uv[:, 1].reshape(NN, NN) + f[..., 1] + 0.5) / s - 0.5),
        ).astype('f4')
        w = cv2.GaussianBlur(cv2.erode(vis.astype('u1'), np.ones((5, 5))).astype('f4'), (0, 0), 3)
        w = np.minimum(w, vis)
        # bring the scan's colour to the photograph's level where they meet
        vv = vis & (base.sum(2) > 90)
        gain = np.median(col[vv], axis=0) / np.maximum(np.median(base[vv], axis=0), 1)
        base = np.clip(base * gain, 0, 255)
        out = col * w[..., None] + base * (1 - w[..., None])
        out[~hh_.reshape(NN, NN)] = 0
        cv2.imwrite(f't/m{num:02d}.png', (cv2.erode(w, np.ones((9, 9))) * 255).astype('u1'))
        cc.append(ce)
        bb.append(b)
        hh.append(half)
        num += 1
np.savez('viewsp.npz', c=np.array(cc), b=np.array(bb), h=np.array(hh))
sys.exit()
while len(r) % 6:
    r.append(r[0] * 0)
cv2.imwrite('s5.jpg', np.vstack([np.hstack(r[i : i + 6]) for i in range(0, len(r), 6)]))
