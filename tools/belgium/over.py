import cv2, numpy as np, sys

T = dict(
    A=(0, 1104), B=(840, 1056), C=(1870, 848), D=(2500, 976), S=(1450, 704), R=(1450, 704), W=(1870, 848), F=(2500, 976)
)
f = np.load('fig.npy')
k = sys.argv[1]
x, w = T[k]
p = cv2.resize(cv2.imread(k + '.png'), (w, 1008))
q = cv2.imread('clear.png')[2:1010, x : x + w]
m = (cv2.GaussianBlur(p[..., 0], (0, 0), 2) > 70).astype('u1')
c, _ = cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
o = q.copy()
cv2.drawContours(o, c, -1, (0, 0, 255), 2)
cv2.imwrite('v.jpg', np.hstack([o, p]))
