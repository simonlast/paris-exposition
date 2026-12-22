"""shot.py out.jpg mesh.npz size  az,el,x,y,z,half ... clay close-ups with cast shadow"""

import sys

from rays import *

d = np.load(sys.argv[2])
S = Scan(d['v'], d['f'])
N = int(sys.argv[3])
r = []
if 'n' in d and '--bake' in sys.argv:
    S.n = d['n'].astype(float)
for a in sys.argv[4:]:
    if a[0] == '-' and a[1] == '-':
        continue
    az, el, x, y, z, h = map(float, a.split(','))
    o, q, R = ortho(az, el, (x, y, z), h, N)
    t, B, P = S.cast(o, q)
    k = t >= 0
    n = S.at(S.n, t, B)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    L = np.array([-0.55, 0.65, 0.55]) / np.linalg.norm([-0.55, 0.65, 0.55])
    Lw = L @ R
    sh = np.zeros(len(t), bool)
    sh[k] = S.I.intersects_any(P[k] + n[k] * 0.003, np.tile(Lw, (k.sum(), 1)))
    c = np.where(
        k, np.clip(0.2 + 0.13 * (n @ R.T)[:, 1] + 0.8 * np.clip(n @ Lw, 0, 1) * ~sh, 0, 1) ** 0.8 * 240, 40
    ).reshape(N, N)
    r.append(c)
c = int(__import__('os').environ.get('COLS', '6'))
while len(r) % c and len(r) > c:
    r.append(r[0] * 0)
cv2.imwrite(sys.argv[1], np.vstack([np.hstack(r[i : i + c]) for i in range(0, len(r), c)]).astype('u1'))
