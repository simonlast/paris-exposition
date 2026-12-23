"""The low relief over the front doors of the Cour des Métiers, 3.76 by 1.39 m.

python tools/court_relief.py A45561S.jpg 00159320.jpg WORK, then
panel.py WORK/court-relief.npz public/sculpture/court-relief --faces 24000 --far 1500 --map 1536 --back 0.005

Two photographs show the eastern one, both under 180 pixels wide: the museum's at 2,000 pixels and the ministry's.
Both are laid flat and over each other, the grain is calmed, and what is left leans the stone by up to 3 cm: dark is
low, pale is high. Bodies can be made out but no face or hand, so nothing is traced. Tracing them gave dolls.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

W, H, size = 1182, 438, 3.756
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def flat(path, corners):
    a = cv2.imread(path, 0)
    q = np.float32(corners) * [a.shape[1], a.shape[0]]
    M = cv2.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    return cv2.warpPerspective(a, M, (W, H), flags=cv2.INTER_CUBIC).astype('f4')


def even(a, s):
    b = blur(a, s) - blur(a, 40)
    c = b[30:-30, 30:-30]
    return (b - c.mean()) / c.std()


if __name__ == '__main__':
    a = flat(sys.argv[1], [(0.28817, 0.41600), (0.37433, 0.44913), (0.37433, 0.51033), (0.28817, 0.48900)])
    b = flat(sys.argv[2], [(0.45282, 0.40110), (0.57556, 0.43110), (0.57556, 0.50010), (0.45282, 0.47460)])
    work = Path(sys.argv[3])
    way, inside = np.eye(2, 3, dtype='f4'), np.zeros((H, W), 'u1')
    inside[25:-25, 25:-25] = 1
    score, way = cv2.findTransformECC(even(a, 9), even(b, 9), way, cv2.MOTION_AFFINE, (3, 400, 1e-7), inside, 5)
    print('they agree by', round(score, 2))
    b = cv2.warpAffine(even(b, 6), way, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    f = even(a, 6) + 0.8 * b
    f = cv2.fastNlMeansDenoising(np.clip(150 + f * 32, 0, 255).astype('u1'), None, 60, 15, 61).astype('f4')
    v = np.clip((blur(f, 4) - 85) / 95, 0, 1)
    z = 8 + 32 * np.sin(v * np.pi / 2) ** 1.5
    # Its own dark edge is the frame's shadow, not carving.
    x = np.minimum.reduce([*np.meshgrid(np.arange(W), np.arange(H)), *np.meshgrid(np.arange(W)[::-1], np.arange(H)[::-1])])
    near = np.clip((x - 22) / 22, 0, 1)
    z = z * near + 34 * (1 - near)
    z[(x > 8) & (x < 13)] = 16
    fit = lambda q: cv2.resize(blur(q.astype('f4'), 1.2), (2 * W, 2 * H), interpolation=cv2.INTER_CUBIC)
    z = fit(z / 1000)
    gy, gx = np.gradient(z, size / (2 * W))
    n = np.dstack([-gx, gy, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.savez(work / 'court-relief.npz', h=z, n=n.astype('f4'), metres=size)
    lit = np.clip(n @ np.float32([-0.5, 0.5, 0.7]), 0, 1) * 220
    cv2.imwrite(str(work / 'court-relief.png'), lit[::2, ::2].astype('u1'))
