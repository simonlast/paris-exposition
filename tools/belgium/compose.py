"""compose.py seat|wave : the fitted bodies, smooth and lit, with hair, block and rock, as the picture to draw over"""

import sys, json, cv2, numpy as np

k = sys.argv[1]
H, W = 1008, dict(seat=704, wave=848)[k]
Y, X = np.mgrid[:H, :W].astype('f4')
Z = np.full((H, W), -400.0, 'f4')
T = np.zeros((H, W), 'f4')


def body(name, tone=1.0, cut=None):
    global Z, T
    d = np.load(name + '.npz')
    v = d['v'] @ d['turn'].T + d['place']
    b = d['b'] @ d['turn'].T + d['place']
    f = 1 / np.tan(np.radians(7) / 2) * H / 2
    px = np.c_[W / 2 + v[:, 0] / -v[:, 2] * f, H / 2 - v[:, 1] / -v[:, 2] * f]
    s = f / -d['place'][2]
    z = (v[:, 2] - b[0, 2]) * s
    F = d['f']
    if cut is not None:
        F = F[~cut(px[F].mean(1))]
    D = np.full((H, W), -400.0, 'f4')
    for a, bb, c in F:
        A, B, C = px[a], px[bb], px[c]
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(A, B), C)).astype(int), 0)
        x1 = min(int(max(A[0], B[0], C[0])) + 2, W)
        y1 = min(int(max(A[1], B[1], C[1])) + 2, H)
        det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
        if x1 <= x0 or y1 <= y0 or det >= 0 and False or abs(det) < 1e-6:
            continue
        gx, gy = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]
        u = ((gx - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (gy - A[1])) / det
        w = ((B[0] - A[0]) * (gy - A[1]) - (gx - A[0]) * (B[1] - A[1])) / det
        q = (u >= -0.02) & (w >= -0.02) & (u + w <= 1.02)
        h = z[a] + u * (z[bb] - z[a]) + w * (z[c] - z[a])
        r = D[y0:y1, x0:x1]
        r[...] = np.where(q & (h > r), h, r)
    T = np.where(D > Z, tone, T)
    Z = np.maximum(Z, D)
    return D, px, z


def poly(q, z, tone, soft=14):
    global Z, T
    m = np.zeros((H, W), 'u1')
    cv2.fillPoly(m, [np.array(q)], 1)
    e = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    h = np.where(m > 0, z + np.minimum(e, soft) * 1.0, -400)
    T = np.where(h > Z, tone, T)
    Z = np.maximum(Z, h)


def lock(P, tone=0.82):
    global Z, T
    for (x0, y0, z0, r0), (x1, y1, z1, r1) in zip(P[:-1], P[1:]):
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1)
        r = r0 + t * (r1 - r0)
        d2 = (X - x0 - t * dx) ** 2 + (Y - y0 - t * dy) ** 2
        z = np.where(d2 < r * r, z0 + t * (z1 - z0) + np.sqrt(np.maximum(r * r - d2, 0)), -400)
        T = np.where(z > Z, tone, T)
        Z = np.maximum(Z, z)


if k == 'seat':
    D, px, z = body('seat')
    top = D[180:240, 330:380].max()
    cy = int(172)
    lock([(325, cy + 45, top - 75, 52), (280, cy + 90, top - 90, 38), (258, 365, top - 110, 36)])
    lock([(365, cy + 42, top - 75, 44), (388, 290, top - 100, 24), (394, 350, top - 110, 22)])
    lock([(335, cy + 36, top - 62, 48), (362, cy + 36, top - 62, 44)])
    poly([(98, 645), (558, 645), (560, 1008), (98, 1008)], -150, 0.8)
    poly([(95, 985), (610, 985), (615, 1008), (95, 1008)], 60, 0.95)
else:
    D, px, z = body('wave')
    top = D[260:330, 290:330].max()
    lock([(290, 262, top - 60, 42), (268, 300, top - 75, 28), (262, 345, top - 80, 22)])
    lock([(335, 265, top - 60, 36), (352, 310, top - 80, 24), (350, 345, top - 85, 20)])
    lock([(300, 258, top - 52, 40), (330, 258, top - 52, 38)])
    body('boy', cut=lambda c: c[:, 1] > 838)
    poly(
        [
            (110, 640),
            (260, 610),
            (420, 640),
            (560, 752),
            (640, 818),
            (705, 832),
            (712, 870),
            (770, 1008),
            (190, 1008),
            (135, 880),
        ],
        -60,
        0.8,
        40,
    )
    poly([(165, 955), (740, 955), (775, 1008), (190, 1008)], 50, 0.95, 30)
g = Z > -300
h = np.where(g, Z, -110)
h = cv2.GaussianBlur(h, (0, 0), 3.2)
gy, gx = np.gradient(h)
n = np.dstack([-gx, -gy, np.ones_like(h)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
s = np.clip(n @ np.array([-0.42, -0.5, 0.76]), 0, 1) * 0.75 + 0.28
ao = np.clip(1 - (cv2.GaussianBlur(h, (0, 0), 22) - h) / 220, 0.55, 1.05)
o = np.where(cv2.GaussianBlur(g.astype('f4'), (0, 0), 1.5) > 0.5, s * ao * T * 225, 30)
o = cv2.GaussianBlur(o.astype('f4'), (0, 0), 1.5).clip(0, 245)
O = dict(seat='R', wave='W')[k]
cv2.imwrite(O + '0.png', o.astype('u1'))
cv2.imwrite(O + 'm.png', np.full((H, W), 255, 'u1'))
q = cv2.imread(f't-{k}.png')
c, _ = cv2.findContours(g.astype('u1'), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
cv2.drawContours(q, c, -1, (0, 0, 255), 2)
cv2.imwrite(f'v-{k}.jpg', np.hstack([q, cv2.imread(O + '0.png')]))
cv2.imwrite(O + 's.png', cv2.erode(g.astype('u1') * 255, np.ones((5, 5))))
cv2.imwrite(O + 'k.png', (g & ((T == np.float32(0.8)) | (T == np.float32(0.95)))).astype('u1') * 255)
