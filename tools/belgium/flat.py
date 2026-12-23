"""The Belgian frieze from A48040S and A48041S, laid flat, aligned, averaged. x 0..W = the opening."""

import cv2, numpy as np, sys

S = 440
X0, Y1 = -3.95, 12.95
W, H = 3476, 1012  # 440 pixels to the metre, left edge and top in the hall's metres


def crop(n):
    a = cv2.imread(n + '.jpg')
    Hh, Ww = a.shape[:2]
    return a, int(0.37 * Ww), int(0.27 * Hh), (int(0.63 * Ww) - int(0.37 * Ww)) / 1600


# opening corners in the 1600 px pictures: left top, right top, right bottom (wall foot of the right group), left bottom
C = {
    'A48040S': [(78, 190), (1450, 245), (1450, 490), (78, 440)],
    'A48041S': [(122, 955 - 775), (1498, 1012 - 775), (1500, 1262 - 775), (122, 1205 - 775)],
}
V = []
for n, c in C.items():
    a, x, y, k = crop(n)
    p = np.float32([(x + u * k, y + v * k) for u, v in c])
    L, R, T, B = (-3.85 - X0) * S, (3.85 - X0) * S, (Y1 - 12.42) * S, (Y1 - 11) * S
    q = np.float32([(L, T), (R, T), (R, B), (L, B)])
    M = cv2.getPerspectiveTransform(p, q)
    V.append(cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype('f4'))
g = [cv2.GaussianBlur(v.mean(2), (0, 0), 4) for v in V]
cc, M = cv2.findTransformECC(g[0], g[1], np.eye(3, dtype='f4'), cv2.MOTION_HOMOGRAPHY, (3, 300, 1e-7), None, 9)
print(cc)
b = cv2.warpPerspective(V[1], M, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
f = cv2.calcOpticalFlowFarneback(
    cv2.GaussianBlur(V[0].mean(2), (0, 0), 5).clip(0, 255).astype('u1'),
    cv2.GaussianBlur(b.mean(2), (0, 0), 5).clip(0, 255).astype('u1'),
    None,
    0.5,
    3,
    61,
    5,
    7,
    1.5,
    cv2.OPTFLOW_FARNEBACK_GAUSSIAN,
)
f = cv2.GaussianBlur(f, (0, 0), 25).clip(-12, 12)
print('flow', np.abs(f).mean(), np.abs(f).max())
Y, X = np.mgrid[:H, :W].astype('f4')
b = cv2.remap(b, X + f[..., 0], Y + f[..., 1], cv2.INTER_CUBIC)
m = (V[0] + b) / 2
cv2.imwrite('mean.png', m.clip(0, 255))
I = cv2.GaussianBlur(m.mean(2), (0, 0), 2.5).clip(0, 255).astype('u1')
I = cv2.fastNlMeansDenoising(I, None, 5, 9, 41).astype('f4')
s = cv2.GaussianBlur(I, (0, 0), 12)
I = I * 2 - s
lo, hi = np.percentile(I, [1, 99.5])
cv2.imwrite('clear.png', ((I - lo) / (hi - lo) * 235 + 10).clip(0, 255))
