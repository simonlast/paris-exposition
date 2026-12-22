"""Recover a printed motif from a small photograph by stacking its repeats.

Every copy of a repeat lands on different pixel phases and under a different
part of the glass reflection. Folding all copies on to one cell averages the
grain and reflections away and resolves lines narrower than a pixel.

    python tools/storefront/repeats.py photo.jpg "x,y x,y x,y x,y" 560x1090 62,97 0,315 out.png

The four corners go clockwise from top left and flatten the cloth to the given
size. The two vectors are a first guess at the repeat, in flattened pixels. The
fit refines them and allows a little unevenness in the cloth. It prints the
share of the contrast that the repeat explains: about 0.7 for a good fold.
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.optimize import minimize


def flatten(image, corners, size):
    w, h = size
    rows, rhs = [], []
    for (u, v), (x, y) in zip([(0, 0), (w, 0), (w, h), (0, h)], corners):
        rows += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
        rhs += [x, y]
    return image.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(rows, float), rhs), Image.BICUBIC)


def even(a, sigma):
    """Remove reflections and shading: local mean 0, local contrast 1."""
    a = a.astype(float)
    mean = gaussian_filter(a, sigma)
    spread = np.sqrt(gaussian_filter((a - mean) ** 2, sigma)) + 4
    return np.clip((a - mean) / spread, -2.5, 2.5)


def coordinates(shape, mask, p):
    y, x = np.nonzero(mask)
    u, v = x / shape[1] * 2 - 1, y / shape[0] * 2 - 1
    bend = np.array(p[4:]) * 2
    inverse = np.linalg.inv(np.array([p[:2], p[2:4]]).T)
    a, b = inverse @ np.array([x + bend[0] * u * v + bend[1] * u * u, y + bend[2] * u * v + bend[3] * u * u])
    return a % 1, b % 1


def fold(a, b, v, nx, ny):
    k = (b * ny).astype(int) % ny * nx + (a * nx).astype(int) % nx
    n = np.bincount(k, minlength=nx * ny)
    return np.bincount(k, v, minlength=nx * ny), n


def fit(a, mask, s, t, cell=(20, 50)):
    values = a[mask]

    def loss(p):
        total, n = fold(*coordinates(a.shape, mask, p), values, *cell)
        return -(total**2 / np.maximum(n, 1)).sum() / (values**2).sum()

    best = None
    for seed in range(6):
        jitter = np.random.default_rng(seed).normal(0, 1, 8) * [1.5, 1.5, 2, 3, 2, 2, 2, 2] if seed else 0
        start = np.array([*s, *t, 0, 0, 0, 0], float) + jitter
        simplex = np.vstack([start, start + np.diag([2, 2, 3, 4, 4, 4, 4, 4])])
        r = minimize(loss, start, method='Nelder-Mead', options=dict(maxiter=1500, xatol=0.01, fatol=1e-5, initial_simplex=simplex))
        if best is None or r.fun < best.fun:
            best = r
    return best


def motif(a, mask, p, size, blur=1.2):
    """The mean cell, unfolded again into a flat piece of cloth."""
    nx, ny = (int(round(np.hypot(*v))) for v in (p[:2], p[2:4]))
    total, n = fold(*coordinates(a.shape, mask, p), a[mask], nx, ny)
    smooth = [gaussian_filter(x.reshape(ny, nx).astype(float), blur, mode='wrap') for x in (total, n)]
    mean = smooth[0] / (smooth[1] + 1e-6)
    y, x = np.mgrid[: size[1], : size[0]]
    u, v = np.einsum('ij,jkl->ikl', np.linalg.inv(np.array([p[:2], p[2:4]]).T), np.array([x, y], float)) % 1
    return map_coordinates(mean, [v * ny - 0.5, u * nx - 0.5], order=1, mode='grid-wrap')


if __name__ == '__main__':
    photo, corners, size, s, t, out = sys.argv[1:7]
    pair = lambda text: tuple(float(v) for v in text.split(','))
    size = tuple(int(v) for v in size.split('x'))
    flat = np.array(flatten(Image.open(photo).convert('L'), [pair(c) for c in corners.split()], size))
    a = even(flat, 45)
    mask = np.zeros(flat.shape, bool)
    mask[15:-15, 15:-15] = True
    r = fit(a, mask, pair(s), pair(t))
    print('explained', round(-r.fun, 3), 'repeat', r.x[:4].round(1))
    m = motif(a, mask, r.x, (320, 420))
    lo, hi = np.percentile(m, [1, 99])
    Image.fromarray(np.uint8(np.clip((m - lo) / (hi - lo), 0, 1) * 255)).resize((960, 1260), Image.BICUBIC).save(out)
