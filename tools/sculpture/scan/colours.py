"""col.py out.jpg N az,el,x,y,z,half[,roll] ... the scan's own colours; also saves hit points for picking"""

import sys

from rays import *

d = np.load('scan.npz')
S = Scan(d['v'], d['f'], d['uv'], cv2.imread('tex.png'))
N = int(sys.argv[2])
r = []
H = []
for a in sys.argv[3:]:
    az, el, x, y, z, h = map(float, a.split(','))
    o, q, R = ortho(az, el, (x, y, z), h, N)
    t, B, P = S.cast(o, q)
    P[t < 0] = np.nan
    r.append(S.colour(t, B).reshape(N, N, 3))
    H.append(P.reshape(N, N, 3))
im = np.hstack(r).astype('u1')
for i in range(0, im.shape[1], 100):
    cv2.line(im, (i, 0), (i, im.shape[0]), (90, 160, 90), 1)
for i in range(0, im.shape[0], 100):
    cv2.line(im, (0, i), (im.shape[1], i), (90, 160, 90), 1)
cv2.imwrite(sys.argv[1], im)
np.save(sys.argv[1][:-4] + '.npy', np.hstack(H).astype('f4'))
