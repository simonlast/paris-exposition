"""Joins head, wreath and hair of the herm and the shoulders of its shaft into one solid,
so that no slit, seam or pinhole stays between them. Gaps narrower than 8 mm are filled."""
import sys
from pathlib import Path
import numpy as np
import trimesh
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage import measure
sys.path.insert(0, str(Path(__file__).parents[1] / 'sculpture'))


def solid(v, f, lo, n, step):
    """Voxels inside a closed skin, from its crossings along z."""
    a, b, c = (v[f[:, k]] for k in range(3))
    cross = np.zeros(n + [0, 0, 1], np.int8)
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    odd = np.array([3.1e-7, 5.3e-7])
    p, q, r = ((k[:, :2] - lo[:2] + odd) / step for k in (a, b, c))
    low = np.maximum(0, np.floor(np.minimum(np.minimum(p, q), r)).astype(int))
    high = np.minimum(n[:2] - 1, np.ceil(np.maximum(np.maximum(p, q), r)).astype(int))
    t = area / step**2
    for i in range((high - low)[:, 0].max() + 1):
        for j in range((high - low)[:, 1].max() + 1):
            g = low + [i, j]
            w = [(e[:, 0] - d[:, 0]) * (g[:, 1] - d[:, 1]) - (e[:, 1] - d[:, 1]) * (g[:, 0] - d[:, 0])
                 for d, e in ((q, r), (r, p), (p, q))]
            k = np.all([x * np.sign(t) > 0 for x in w], 0) & np.all(g <= high, 1)
            z = sum(x[k] * d[k, 2] for x, d in zip(w, (a, b, c))) / t[k]
            at = np.clip(np.ceil((z - lo[2]) / step).astype(int), 0, n[2])
            np.add.at(cross, (g[k, 0], g[k, 1], at), 1)
    return np.cumsum(cross, 2)[:, :, :-1] % 2 == 1


def one_skin(parts, shaft, floor, joint, step=0.0011, close=0.004):
    from pack import skin

    o, V, F = 0, [], []
    for v, f in parts:
        V.append(v)
        F.append(f + o)
        o += len(v)
    v, f = skin(np.vstack(V), np.vstack(F), 300)
    lo, hi = np.minimum(v.min(0), [-0.15, floor, -0.13]), np.maximum(v.max(0), [0.15, 0, 0.13])
    lo = lo - 12 * step
    n = np.ceil((hi - lo) / step).astype(int) + 12
    body = solid(v, f, lo, n, step)
    block = solid(*shaft, lo, n, step)
    k = int(np.ceil((floor - lo[1]) / step))
    block[:, :k] = False
    body |= block
    grown = ndimage.distance_transform_edt(~body) * step <= close
    filled = body | (ndimage.distance_transform_edt(grown) * step > close + 0.4 * step)
    filled = ndimage.binary_fill_holes(filled)
    filled[:, :k] = False
    d = ndimage.distance_transform_edt(filled) - ndimage.distance_transform_edt(~filled)
    d = np.clip(d, -20, 20).astype(np.float32)
    # Over the 5 cm below the chin the round neck melts into the square shoulders.
    y = lo[1] + step * np.arange(n[1])
    ease = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
    melt = (ease((y - joint + 0.055) / 0.02) * ease((joint - y) / 0.014)).astype(np.float32)
    p, q = np.flatnonzero(melt)[[0, -1]] + [-24, 25]
    soft = ndimage.gaussian_filter(d[:, p:q], 6)
    fine = ndimage.gaussian_filter(np.clip(d, -4, 4), 0.75)
    # Behind, only the lowest centimetre of the hair joins in, so that its ends rest on the stone.
    rear = (ease((y - joint + 0.07) / 0.02) * ease((joint - 0.01 - y) / 0.014)).astype(np.float32)
    z = lo[2] + step * np.arange(n[2])
    front = ease((z + 0.05) / 0.03).astype(np.float32)
    w = melt[p:q][None, :, None] * front + rear[p:q][None, :, None] * (1 - front)
    fine[:, p:q] = fine[:, p:q] * (1 - w) + soft * w
    d = fine
    x, t, _, _ = measure.marching_cubes(d, 0)
    print('one skin', n, 'filled', int(filled.sum() - body.sum()), 'of', int(body.sum()))
    x = lo + x * step
    # Cells leave terraces on the block's long slopes. Its own faces take them away.
    m = trimesh.Trimesh(*shaft, process=False).slice_plane([0, floor - 0.005, 0], [0, 1, 0])
    p, k = trimesh.sample.sample_surface(m, 600000, seed=1)
    q = m.face_normals[k]
    far, i = cKDTree(p).query(x, distance_upper_bound=0.003, workers=-1)
    near = np.isfinite(far)
    off = ((x[near] - p[i[near]]) * q[i[near]]).sum(1)
    hold = np.clip((0.0022 - abs(off)) / 0.001, 0, 1) * (1 - ease((x[near, 1] - joint + 0.058) / 0.02))
    x[near] -= (off * hold)[:, None] * q[i[near]]
    return x, t[:, ::-1]
