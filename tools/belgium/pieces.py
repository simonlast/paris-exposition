"""pieces.py : the frieze as five casts, cut where one group's rock meets the next."""

import cv2, numpy as np, sys

d = np.load('frieze.npz')
h, m, n, who = d['h'], d['m'], d['n'].astype('f4'), d['who']
k = 2
S = 440 / k
H, W = h.shape
n = cv2.resize(n, (W, H), interpolation=cv2.INTER_AREA)
n /= np.linalg.norm(n, axis=2, keepdims=True)
OUT = 0.35  # metres the field's zero lies behind the wall line
# turn the outline round: pictures of facing flatten out just before the edge
E = cv2.distanceTransform(np.pad(m.astype('u1'), 40, mode='edge'), cv2.DIST_L2, 5)[40:-40, 40:-40] / S
r = 0.05
t = np.clip(1 - E / r, 0, 1)
o_ = cv2.GaussianBlur(np.pad(m.astype('f4'), 40, mode='edge'), (0, 0), 4)
gy, gx = np.gradient(o_)
gx, gy = gx[40:-40, 40:-40], gy[40:-40, 40:-40]
g = np.sqrt(gx * gx + gy * gy) + 1e-6
o_ = np.dstack([-gx / g, gy / g, np.full_like(g, 0.08)])
u = (t**2.5 * np.clip(g * 60, 0, 1))[..., None]
n = n * (1 - u) + o_ * u
n /= np.linalg.norm(n, axis=2, keepdims=True)
h = h - m * r * (1 - np.sqrt(1 - t * t * 0.98))
# beside the raised middle of the wall the lowest 15 cm stay flush with it
u = np.abs((np.arange(W) + 0.5) / S - 3.95)[None]
v = (H - np.arange(H))[:, None] / S
h = np.where(m, np.minimum(h, OUT + 0.03 + np.maximum(v - 0.1, 0) * 1.5 + np.clip(2.4 - u, 0, 0.3) * 2), h)
# height of the nearest outline, eased inwards, so that back and front meet there in a thin edge
rim = m & (cv2.erode(m.astype('u1'), np.ones((3, 3)), borderValue=1) == 0)
rimh = np.zeros((H, W), 'f4')
w8 = np.zeros((H, W), 'f4')
for sg in (2, 6, 20, 60, 150):
    a = cv2.GaussianBlur((h * rim).astype('f4'), (0, 0), sg)
    c = cv2.GaussianBlur(rim.astype('f4'), (0, 0), sg)
    f = np.clip(1 - w8, 0, 1) * np.clip(c * sg * 5, 0, 1)
    rimh += f * a / np.maximum(c, 1e-9)
    w8 += f
rimh /= np.maximum(w8, 1e-6)
rimh = np.minimum(rimh, np.where(m, h, 9))
names = ['labourers', 'reclining', 'seated', 'greeting', 'elders']
for i, nm in enumerate(names):
    if len(sys.argv) > 1 and nm not in sys.argv[1:]:
        continue
    q = (who == i) & m
    q = cv2.dilate(q.astype('u1'), np.ones((5, 5))) > 0
    q &= m
    c, l, s, _ = cv2.connectedComponentsWithStats(q.astype('u1'))
    q = np.isin(l, [j for j in range(1, c) if s[j, 4] > 9000])
    y, x = np.where(q)
    x0, x1 = max(x.min() - 3, 0), min(x.max() + 4, W)
    y0 = max(y.min() - 3, 0)
    e = np.minimum(
        cv2.distanceTransform(np.pad(m.astype('u1'), 40, mode='edge'), cv2.DIST_L2, 5)[40:-40, 40:-40] / S, 0.3
    )
    b = OUT - rimh + 0.03 + np.sqrt(np.maximum(0.3**2 - (0.3 - e) ** 2, 0)) * 0.75
    R = cv2.GaussianBlur(
        cv2.dilate(np.minimum(E, 0.3).astype('f4'), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27))), (0, 0), 6
    )
    b = np.minimum(b, OUT - np.where(m, h, 0) + 2.2 * R + 0.03)  # a hand or a stick is no deeper than it is wide
    s_ = np.s_[y0:H, x0:x1]
    z = np.where(m, h, 0)
    np.savez(f'p-{nm}.npz', h=(z - OUT)[s_], n=n[s_], mask=q[s_].astype('u1'), behind=b[s_], metres=(x1 - x0) / S)
    print(
        nm,
        'across',
        round((x0 + x1) / 2 / S - 3.95, 3),
        'up',
        round(12.95 - 1010 / 440 - 10.676, 3),
        'size',
        round((x1 - x0) / S, 2),
        round((H - y0) / S, 2),
        'front',
        round(float((h[q]).max() - OUT), 2),
    )
