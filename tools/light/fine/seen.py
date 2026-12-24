"""Which tiles a walker can see from nearby. The others need no fine light."""
import numpy as np
from scipy.spatial import cKDTree

import common as C

EYE = 1.62


def stands(lo, hi, reach):
    """Places on open ground, a metre apart, where the eye of a walker can be."""
    x, z = np.arange(lo[0] - reach, hi[0] + reach, 1.0), np.arange(lo[2] - reach, hi[2] + reach, 1.0)
    at = np.stack(np.meshgrid(x, z, indexing='ij'), -1).reshape(-1, 2)
    found = []
    # The esplanade and the bridge first, then the quays below. Nobody stands on the river.
    for start, low, high in ((2.6, -0.8, 1.6), (-1.2, -4.6, -1.4)):
        o = np.stack([at[:, 0], np.full(len(at), start), at[:, 1]], 1).astype('f4')
        q = C.scene.run(o, np.tile(np.array([[0, -1, 0]], 'f4'), (len(o), 1)), output=1)
        y = start - q['tfar']
        ok = (q['primID'] >= 0) & (y > low) & (y < high)
        found.append(np.stack([at[ok, 0], y[ok] + EYE, at[ok, 1]], 1))
    return np.concatenate(found)


def seen(at, nn, ok, eyes, reach, tries=28):
    """For each tile whether an eye within `reach` sees it. Leaves move, so they hide nothing."""
    rng = np.random.default_rng(3)
    ok = ok.reshape(-1, 64)
    at, nn = at.reshape(-1, 64, 3), nn.reshape(-1, 64, 3)
    n = np.arange(len(ok))
    out = np.zeros(len(ok), bool)
    tree = cKDTree(eyes[:, [0, 2]])
    for i in range(tries):
        # Another spot of the tile each time, and half of the eyes close by.
        pick = np.argmax(rng.random(ok.shape) * ok, 1)
        p, m = at[n, pick] + nn[n, pick] * 0.02, nn[n, pick]
        r = (reach if i % 2 else min(reach, 12)) * np.sqrt(rng.random(len(n)))
        a = 6.2832 * rng.random(len(n))
        _, j = tree.query(np.stack([p[:, 0] + r * np.cos(a), p[:, 2] + r * np.sin(a)], 1), workers=4)
        d = eyes[j] - p
        far = np.linalg.norm(d, axis=1)
        d /= far[:, None]
        go = np.flatnonzero(~out & ((d * m).sum(1) > 0.02) & (far < reach * 1.2))
        if not len(go):
            continue
        q = C.scene.run(p[go].astype('f4'), d[go].astype('f4'), output=1)
        hidden = (q['primID'] >= 0) & (q['tfar'] < far[go] - 0.15) & (C.leaf[np.maximum(q['primID'], 0)] == 0)
        out[go[~hidden]] = True
    return out
