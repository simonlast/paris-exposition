import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.signal import fftconvolve

a, b = [
    np.array(Image.open(f"public/photos/full/A4558{i}S.jpg").convert("L"), float)
    for i in [7, 8]
]
xa, xb = [gaussian_filter(p, 1.25) - gaussian_filter(p, 9) for p in [a, b]]


def fit(x, y, w=120, h=120):
    q = xa[y - h : y + h, x - w : x + w]
    t = q - q.mean()
    r = xb[y - h - 48 : y + h + 48, x - w - 48 : x + w + 48]

    ones = np.ones_like(t)

    def conv(src, weight=ones):
        return fftconvolve(src, weight[::-1, ::-1], mode="valid")

    corr = conv(r, t) / np.sqrt((conv(r * r) - conv(r) ** 2 / t.size) * (t * t).sum())
    j, i = np.unravel_index(corr.argmax(), corr.shape)

    def shift(a, b, c):
        return 0.5 * (a - c) / (a - 2 * b + c)

    dx = i - 48 + shift(*corr[j, i - 1 : i + 2])
    dy = j - 48 + shift(*corr[j - 1 : j + 2, i])
    print(f"({x},{y}) {dx:5.2f} {dy:5.2f} / {corr[j, i]:.3f}")
    return dx, dy


rows = np.array(
    [
        (x, y, *fit(x, y))
        for x, y in [
            (229, 364),
            (675, 249),
            (1230, 530),
            (495, 644),
            (1452, 1086),
            (1831, 1153),
            (2162, 1112),
            (2272, 1396),
            (1549, 1473),
            (1731, 1630),
            (1887, 1620),
            (724, 1611),
            (1272, 1480),
            (275, 1480),
        ]
    ]
)
xy = np.c_[rows[:, :2], np.ones(len(rows))]
M = np.linalg.lstsq(xy, rows[:, 2:], rcond=None)[0]
res = rows[:, 2:] - xy @ M
print(
    "affine displacement",
    M,
    "rms",
    np.sqrt((res**2).sum(1).mean()),
    "max",
    np.sqrt((res**2).sum(1).max()),
)
print("crown", fit(1825, 860, 165, 88), "predict", np.array([1825, 860, 1]) @ M)
