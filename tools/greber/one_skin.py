"""Joins head, wreath and hair of the herm and the shoulders of its shaft into one solid,
so that no slit, seam or pinhole stays between them. Gaps narrower than 8 mm are filled."""
import numpy as np
import trimesh
from scipy import ndimage
from scipy import sparse as sp
from scipy.spatial import cKDTree
from skimage import measure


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
    wide = high - low
    size = wide.max(1)
    # Small faces together, large ones apart, or each small one is asked for the largest's cells.
    for floor, top in ((-1, 3), (3, 12), (12, 60), (60, 1 << 30)):
        pick = np.flatnonzero((size > floor) & (size <= top))
        if not len(pick):
            continue
        A, P, Q, T = low[pick], high[pick], (p[pick], q[pick], r[pick]), t[pick]
        depth = [e[pick, 2] for e in (a, b, c)]
        for i in range(wide[pick, 0].max() + 1):
            for j in range(wide[pick, 1].max() + 1):
                g = A + [i, j]
                w = [(e[:, 0] - d[:, 0]) * (g[:, 1] - d[:, 1]) - (e[:, 1] - d[:, 1]) * (g[:, 0] - d[:, 0])
                     for d, e in ((Q[1], Q[2]), (Q[2], Q[0]), (Q[0], Q[1]))]
                k = np.all([x * np.sign(T) > 0 for x in w], 0) & np.all(g <= P, 1)
                z = sum(x[k] * d[k] for x, d in zip(w, depth)) / T[k]
                at = np.clip(np.ceil((z - lo[2]) / step).astype(int), 0, n[2])
                np.add.at(cross, (g[k, 0], g[k, 1], at), 1)
    return np.cumsum(cross, 2)[:, :, :-1] % 2 == 1


def ease(u):
    return np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))


def one_skin(parts, shaft, floor, joint, step=0.00095, close=0.004):
    every = np.vstack([v for v, _ in parts])
    lo, hi = np.minimum(every.min(0), [-0.15, floor, -0.13]), np.maximum(every.max(0), [0.15, 0, 0.13])
    lo = lo - 12 * step
    n = np.ceil((hi - lo) / step).astype(int) + 12
    body = np.zeros(n, bool)
    for part in parts:
        body |= solid(*part, lo, n, step)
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
    d = ndimage.gaussian_filter(np.clip(d, -4, 4), 0.75)
    x, t, _, _ = measure.marching_cubes(d, 0)
    print('one skin', n, 'filled', int(filled.sum() - body.sum()), 'of', int(body.sum()))
    x = lo + x * step
    # Cells leave terraces. The surfaces they came from take them away again, except
    # where the fillet has moved further from them than a cell.
    m = trimesh.Trimesh(*shaft, process=False).slice_plane([0, floor - 0.005, 0], [0, 1, 0])
    P, Q = [], []
    for m in [m] + [trimesh.Trimesh(v, f, process=False) for v, f in parts]:
        p, k = trimesh.sample.sample_surface(m, int(m.area * 5e6), seed=1)
        P.append(p)
        Q.append(m.face_normals[k])
    block, neck = cKDTree(P[0]), cKDTree(P[1])
    count = sum(map(len, P[2:-1]))  # the last part is the solid neck
    first = len(P[0]) + len(P[1])
    P, Q = np.vstack(P), np.vstack(Q)
    far, i = cKDTree(P).query(x, k=6, distance_upper_bound=0.003, workers=-1)
    near = np.isfinite(far[:, -1])
    far, i = far[near], i[near]
    w = np.exp(-((far / 0.0006) ** 2)) + 1e-9
    # Only samples that face the same way: a leaf has two sides.
    w *= np.einsum('ijk,ik->ij', Q[i], Q[i[:, 0]]) > 0.5
    w /= w.sum(1)[:, None]
    q = (Q[i] * w[..., None]).sum(1)
    q /= np.linalg.norm(q, axis=1)[:, None]
    off = ((x[near] - (P[i] * w[..., None]).sum(1)) * q).sum(1)
    hold = ease((0.0024 - abs(off)) / 0.0012)
    x[near] -= (off * hold)[:, None] * q
    def relax(w, times):
        e = t[(w[t] > 0).any(1)]
        e = np.vstack([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]])
        A = sp.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(x),) * 2).tocsr()
        k = np.flatnonzero(w)
        A = sp.diags(1 / np.asarray(A[k].sum(1)).ravel()) @ A[k]
        for _ in range(times):
            x[k] += w[k, None] * (A @ x - x[k])

    # The chisel's edge on the leaves is a millimetre round.
    loose = np.ones(len(x))
    loose[near] = 1 - hold
    leaves = np.zeros(len(x), bool)
    leaves[near] = (i[:, 0] >= first) & (i[:, 0] < first + count)
    far = cKDTree(x[leaves]).query(x, distance_upper_bound=0.004, workers=-1)[0]
    relax(np.maximum(loose, ease((0.004 - np.minimum(far, 1)) / 0.002)), 6)
    # The arrises of the shaft are worn, not nibbled.
    relax((x[:, 1] < joint - 0.01) * ease((x[:, 1] - floor - 0.048) / 0.03), 14)
    # Neck and shoulders meet in a crease. Evened out over 3 cm in front and 4 behind, it becomes the slope of a carved herm.
    foot = np.flatnonzero((x[:, 1] > joint - 0.16) & (x[:, 1] < joint + 0.05))
    crease = foot[(block.query(x[foot], workers=-1)[0] < 0.0025) & (neck.query(x[foot], workers=-1)[0] < 0.0025)]
    far = cKDTree(x[crease]).query(x[foot], workers=-1)[0]
    w = np.zeros(len(x))
    reach = 0.03 + 0.014 * ease((0.02 - x[foot, 2]) / 0.05)
    w[foot] = ease((reach - far) / (reach - 0.008))
    relax(w, 500)
    return x, t[:, ::-1]
