"""Close-up photographs onto the scan: a few points picked by eye, then matched against the scan's own colours."""

import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from rays import *
import json

d = np.load('scan.npz')
S = Scan(d['v'], d['f'], d['uv'], cv2.imread('tex.png'))
c1, c2 = np.load('c1.npy'), np.load('c2.npy')
G = 'src/The_Gulbenkian_Museum_%s_.jpg'
A = {
    G
    % '41744313684': (
        c1,
        [
            (230, 266, 480, 232),
            (352, 239, 634, 211),
            (301, 376, 576, 350),
            (287, 332, 578, 300),
            (327, 469, 570, 452),
            (328, 369, 610, 345),
            (274, 374, 540, 350),
            (381, 239, 655, 208),
            (322, 242, 613, 215),
            (213, 270, 455, 232),
            (248, 264, 508, 235),
        ],
    ),
    G
    % '41744316224': (
        c1,
        [
            (468, 329, 1411, 130),
            (702, 329, 1567, 129),
            (511, 523, 1447, 254),
            (638, 523, 1531, 252),
            (567, 566, 1488, 285),
            (567, 493, 1489, 230),
            (585, 705, 1497, 370),
            (511, 335, 1437, 133),
            (641, 333, 1533, 133),
            (429, 322, 1386, 127),
            (752, 322, 1597, 127),
        ],
    ),
    G
    % '41744317964': (
        c2,
        [
            (252, 322, 400, 290),
            (350, 299, 511, 260),
            (373, 293, 545, 252),
            (327, 303, 484, 268),
            (290, 401, 445, 408),
            (334, 395, 498, 388),
            (316, 416, 470, 425),
            (302, 385, 452, 378),
            (340, 485, 535, 515),
            (257, 712, 368, 808),
            (310, 560, 472, 600),
            (205, 180, 315, 130),
        ],
    ),
    G
    % '40658602060': (
        c2,
        [
            (309, 567, 1215, 345),
            (242, 765, 1110, 700),
            (294, 735, 1200, 650),
            (367, 452, 1303, 165),
            (392, 522, 1305, 275),
            (455, 725, 1492, 690),
            (474, 480, 1512, 210),
            (237, 800, 1115, 780),
            (202, 605, 1060, 447),
        ],
    ),
}
c3, c4 = np.load('c3.npy'), np.load('c4.npy')
A |= {G%'40658608100':(c3,[(272,183,270,352),(343,177,318,340),(423,282,372,392),(465,340,395,420),(522,410,422,462),(940,250,634,310),(812,480,583,455),(785,360,570,378),(660,320,500,390),(400,500,322,517)]),
G%'40658609740':(c4,[(73,270,141,291),(50,378,130,375),(65,443,145,415),(743,234,587,313),(898,217,678,298),(840,368,642,380),(835,330,640,365),(825,472,653,436),(665,440,565,415)])}
sift = cv2.SIFT_create(12000, contrastThreshold=0.008)
cl = cv2.createCLAHE(3, (12, 12))
out = {}


def show(K, ds, r, t, W, H):
    R = cv2.Rodrigues(r)[0]
    c = -(R.T @ t).ravel()
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    p = cv2.undistortPoints(np.stack([X, Y], -1).reshape(-1, 1, 2).astype("f8"), K, ds)[:, 0]
    q = np.c_[p, np.ones(len(p))] @ R
    q /= np.linalg.norm(q, axis=1, keepdims=True)
    T, B, P = S.cast(np.tile(c, (len(q), 1)), q)
    return S.colour(T, B).reshape(H, W, 3).astype('u1'), (T >= 0).reshape(H, W), P.reshape(H, W, 3)


FL = (
    cv2.CALIB_USE_INTRINSIC_GUESS
    | cv2.CALIB_FIX_PRINCIPAL_POINT
    | cv2.CALIB_FIX_ASPECT_RATIO
    | cv2.CALIB_ZERO_TANGENT_DIST
    | cv2.CALIB_FIX_K1
    | cv2.CALIB_FIX_K2
    | cv2.CALIB_FIX_K3
)
for f, (c, pp) in A.items():
    im = cv2.imread(f)
    k = (660 if c is c3 or c is c4 else 900) / im.shape[0]
    s = 1400 / max(im.shape)
    im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    H, W = im.shape[:2]
    pp = np.array(pp, float)
    O = np.array(
        [
            np.nanmedian(c[int(y) - 2 : int(y) + 3, int(x) - 2 : int(x) + 3].reshape(-1, 3), axis=0)
            for _, _, x, y in pp
        ]
    )
    U = pp[:, :2] * s / k
    ok = np.isfinite(O).all(1)
    O, U = O[ok], U[ok]
    best = None
    for F in (1.5, 2, 2.8, 4, 5.5):
        K = np.array([[F * 1400, 0, W / 2], [0, F * 1400, H / 2], [0, 0, 1.0]])
        try:
            o, r, t = cv2.solvePnP(O, U, K, None, flags=cv2.SOLVEPNP_EPNP)
            r, t = cv2.solvePnPRefineLM(O, U, K, None, r, t)
        except cv2.error:
            continue
        e = np.linalg.norm(cv2.projectPoints(O, r, t, K, None)[0][:, 0] - U, axis=1)
        if t[2] > 0 and (best is None or np.median(e) < best[0]):
            best = (np.median(e), K, r, t, F, e)
    print(f[-16:], 'picked: f', best[4], 'err', best[5].round(), flush=True)
    _, K, r, t = best[:4]
    ds = np.zeros(5)
    g = cl.apply(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY))
    kp, de = sift.detectAndCompute(g, None)
    pt = np.array([x.pt for x in kp])
    for it, rad in enumerate((90, 45, 20, 12)):
        q, h, P = show(K, ds, r, t, W, H)
        kq, dq = sift.detectAndCompute(
            cl.apply(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY)), cv2.erode(h.astype('u1'), np.ones((7, 7))) * 255
        )
        pq = np.array([x.pt for x in kq])
        O2 = []
        U2 = []
        D = None
        for i in range(len(pt)):
            w = np.where(D[i])[0] if D is not None else np.where(abs(pq - pt[i]).max(1) < rad)[0]
            if len(w) < 2:
                continue
            e = np.linalg.norm(dq[w] - de[i], axis=1)
            a = np.argsort(e)[:2]
            if e[a[0]] < 0.8 * e[a[1]] and e[a[0]] < 330:
                j = w[a[0]]
                x, y = pq[j].round().astype(int)
                if h[min(y, H - 1), min(x, W - 1)]:
                    O2.append(P[min(y, H - 1), min(x, W - 1)])
                    U2.append(pt[i])
        O2, U2 = np.array(O2, 'f4'), np.array(U2, 'f4')
        o, r2, t2, i = cv2.solvePnPRansac(O2, U2, K, ds, r.copy(), t.copy(), True, 8000, (12, 7, 4, 3)[it])
        if i is None or len(i) < 15:
            print('  few', len(O2))
            break
        i = i[:, 0]
        rm, K, ds, rr, tt = cv2.calibrateCamera(
            [O2[i]],
            [U2[i]],
            (W, H),
            K.astype('f4'),
            None,
            rvecs=None,
            flags=FL if len(i) < 60 else FL & ~cv2.CALIB_FIX_K1,
        )
        r, t = rr[0], tt[0]
        ds = ds.ravel()[:5]
        print(
            '  ',
            it,
            len(O2),
            'in',
            len(i),
            'rms',
            round(rm, 2),
            'f',
            round(K[0, 0] / 1400, 2),
            'eye',
            (-cv2.Rodrigues(r)[0].T @ t).ravel().round(2),
            ds[0].round(3),
            flush=True,
        )
    q = show(K, ds, r, t, W, H)[0]
    y = im.copy()
    y[::1] = im
    ch = np.indices((H, W)).sum(0) // 0x46 % 2
    b = np.where(ch[..., None] > 0, im, q)
    cv2.imwrite('r_' + f[-16:-5] + '.jpg', np.hstack([im, b.astype('u1'), q]))
    out[f] = dict(
        K=K.tolist(),
        d=np.ravel(ds).tolist(),
        r=r.ravel().tolist(),
        t=t.ravel().tolist(),
        s=s,
        n=len(i) if i is not None else 0,
        wh=[W, H],
    )
    json.dump(out, open('cams3.json', 'w'))
