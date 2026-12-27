"""How much sun reaches each point of the air, for the rays one sees. It is kept only where something
near cuts it off: open air holds nothing, so no veil lies over the view.

square.py calls this for its four quarters. Each is one gzipped file, x fastest, then up, then z.
"""
import gzip
import multiprocessing as mp

import numpy as np
from scipy.ndimage import gaussian_filter

import common as C
from common import S, rise, side

# 120 cells along a square of layer 0, and 60 up from just below the quays.
CELL, ACROSS, UP, FOOT = 0.28, 120, 60, -5.5
RIM = 18


def look(job):
    p, seed = job
    rng = np.random.default_rng(seed)
    e = np.zeros(len(p), 'f4')
    for _ in range(8):
        r, b = 0.00465 * np.sqrt(rng.random(len(p))), 6.2832 * rng.random(len(p))
        d = S + (r * np.cos(b))[:, None] * side + (r * np.sin(b))[:, None] * rise
        from_ = p + (rng.random((len(p), 3)) - 0.5) * CELL
        e += C.scene.run(from_.astype('f4'), d.astype('f4'), query='OCCLUDED') < 0
    return e / 8


def air(corner, quarters, out):
    """`corner` is the least x and z of the whole square, `quarters` names (0 or 1, 0 or 1) of its parts."""
    n = 2 * ACROSS + 2 * RIM
    x, z = (corner[i] + (np.arange(n) - RIM + 0.5) * CELL for i in (0, 1))
    y = FOOT + (np.arange(UP) + 0.5) * CELL
    g = np.stack(np.meshgrid(x, y, z, indexing='ij'), -1).reshape(-1, 3)
    with mp.get_context('fork').Pool(4) as pool:
        v = np.concatenate(pool.map(look, [(g[a : a + 40000], a) for a in range(0, len(g), 40000)], chunksize=1))
    v = v.reshape(n, UP, n)
    about = gaussian_filter(v, 1.6 / CELL, mode='nearest')
    # Single sprinkles between leaves add up to a milky veil. Only shafts a hand wide and more count.
    q = np.clip((gaussian_filter(v, 0.3 / CELL, mode='nearest') - 0.12) / 0.4, 0, 1)
    kept = v * q * q * (3 - 2 * q) * np.clip((1 - about - 0.42) * 2.2, 0, 1)
    kept *= np.clip((UP - np.arange(UP)) * CELL / 2, 0, 1)[None, :, None]
    # 32 steps are more than an eye tells apart in dust.
    a = np.rint(np.rint(kept * 31) * 255 / 31).astype('u1')
    size = 0
    for (i, j), name in quarters.items():
        part = a[RIM + i * ACROSS :, :, RIM + j * ACROSS :][:ACROSS, :, :ACROSS]
        if part.max() == 0:
            continue
        packed = gzip.compress(part.transpose(2, 1, 0).tobytes(), 9)
        size += len(packed)
        with open(f'{out}/air-{name[0]}-{name[1]}.fine', 'wb') as file:
            file.write(packed)
    return size
