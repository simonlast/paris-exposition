"""heads_check.py : every head, plate above, our outline on it, ours below. One line is 20 pixels, 4.5 cm."""

import cv2, numpy as np

d = np.load('frieze.npz')
h = d['h']
m = d['m'].astype('u1')
S = 220
dy, dx = np.gradient(h * S)
q = np.dstack([-dx, dy, np.ones_like(h)])
q /= np.linalg.norm(q, axis=2, keepdims=True)
s = (np.clip(q @ np.array([-0.5, 0.55, 0.67]), 0, 1) ** (1 / 2.2) * 225 * m + 20 * (1 - m)).astype('u1')
s = cv2.cvtColor(cv2.resize(s, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), 8)
p = cv2.imread('clear.png')[2:1010]
o = p.copy()
M = cv2.resize(m, (3476, 1008))
c, _ = cv2.findContours(M, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
cv2.drawContours(o, c, -1, (0, 0, 255), 1)
H = dict(
    labourer=(320, 230),
    beard=(670, 240),
    behind=(790, 295),
    recl=(1350, 205),
    seat=(1690, 155),
    woman=(2090, 215),
    boy=(2310, 320),
    old=(2880, 280),
    man=(3080, 250),
)
row = []
for k, (x, y) in H.items():
    t = np.vstack(
        [
            cv2.resize(z[y - 10 : y + 190, x - 20 : x + 200], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
            for z in (p, o, s)
        ]
    )
    for i in range(0, 1200, 40):
        t[i] = (0, 200, 255) if i % 200 == 0 else t[i] // 2 + 60
    row.append(t)
cv2.imwrite('v.jpg', np.vstack([np.hstack(row[:5]), np.hstack(row[5:] + [row[0] * 0])]))
cv2.imwrite('w.jpg', np.vstack([cv2.imread('mean.png')[2:1010], o, s]))
