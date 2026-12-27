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


def smin(a, b, k):
    return np.minimum(a, b) - np.maximum(k - abs(a - b), 0) ** 2 / (4 * k)


def smax(a, b, k):
    return -smin(-a, -b, k)


def one_skin(parts, shaft, floor, step=0.00095, close=0.004):
    """The first part is the carved figure down to her breast, the others lie on her head.
    The sides of the shaft go up past her shoulders and cut them, as on any herm."""
    CREST = 1.54  # the shaft's upper edge, where the head comes free of it
    TOP = 1.592  # her shoulders are cut off at the sides up to here
    ARRIS = 1.452
    BLOCK = 1.42  # up to here the shaft is solid, then plain planes take over
    every = np.vstack([v[v[:, 1] > CREST - 0.02] for v, _ in parts])
    lo, hi = np.minimum(every.min(0), [-0.145, floor, -0.125]), np.maximum(every.max(0), [0.145, 0, 0.125])
    lo = lo - 12 * step
    n = np.ceil((hi - lo) / step).astype(int) + 12
    body = np.zeros(n, bool)
    for part in parts:
        body |= solid(*part, lo, n, step)

    def depth(x, reach=0.08):
        d = ndimage.distance_transform_edt(~x).astype(np.float32) - ndimage.distance_transform_edt(x).astype(np.float32)
        return np.clip(d * step, -reach, reach)

    grown = ndimage.distance_transform_edt(~body) * step <= close
    filled = body | (ndimage.distance_transform_edt(grown) * step > close + 0.4 * step)
    del grown
    filled = ndimage.binary_fill_holes(filled)
    print('one skin', n, 'filled', int(filled.sum() - body.sum()), 'of', int(body.sum()))
    figure = depth(filled)
    side = depth(solid(*shaft, lo, n, step))
    y = (lo[1] + step * np.arange(n[1], dtype=np.float32))[None, :, None]
    # Higher up plain planes take over from the worked stone, so nothing nibbles their edges.
    w, z = (abs(lo[k] + step * np.arange(n[k], dtype=np.float32)) for k in (0, 2))
    out = 1 - np.exp(-np.maximum(y - 1.36, 0) / 0.06)
    w, z = w[:, None, None] - 0.13025 - 0.00235 * out, z[None, None, :] - 0.1111 - 0.00185 * out
    k = ease((y - BLOCK + 0.015) / 0.08)
    side = side * (1 - k) + smax(w, z, 0.016) * k
    # Its front and back are bevelled off with a sharp arris, and her breast stands on the bevel
    # with a clear line, as a mason leaves it. Its sides stay upright and cut her shoulders.
    # Behind, the arris lies higher, over the hollow beside her spine.
    lean = 1.05
    behind = (lo[2] + step * np.arange(n[2], dtype=np.float32) < 0)[None, None, :]
    top = smax((z + lean * (y - np.where(behind, ARRIS + 0.034, ARRIS))) / np.hypot(1, lean), y - CREST, 0.01)
    stone = smin(figure, smax(side, top, 0.004), 0.009)
    # The upper edge of the square is rounded by 4 cm, in the photographs the slope of the
    # shoulders. Only left and right: over neck and collarbones the square is open.
    R = 0.025
    a, b = w + R, np.clip(y - TOP + R, -1, R) * ease((w + 0.045) / 0.03)
    edge = np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - R
    # The chin hangs over the front, lower than the nape is free behind.
    front = (lo[2] + step * np.arange(n[2], dtype=np.float32) > 0)[None, None, :]
    limit = np.maximum(smin(side, np.where(front, 1.49, CREST) - y, 0.015), smin(edge, TOP + 0.002 - y, 0.015))
    d = smax(stone, limit, 1e-6 + 0.006 * ease((y - BLOCK) / 0.05))
    k = int(np.ceil((floor - lo[1]) / step))
    d[:, :k] = 1
    d = ndimage.gaussian_filter(np.clip(d / step, -4, 4), 0.75)
    x, t, _, _ = measure.marching_cubes(-d, 0)
    x = lo + x * step
    # Cells leave terraces. The surfaces they came from take them away again, except
    # where a slope has moved further from them than a cell.
    m = trimesh.Trimesh(*shaft, process=False).slice_plane([0, floor - 0.005, 0], [0, 1, 0])
    P, Q = [], []
    for m in [m] + [trimesh.Trimesh(v, f, process=False) for v, f in parts]:
        p, k = trimesh.sample.sample_surface(m, int(m.area * 5e6), seed=1)
        if P:  # what of her lies inside the solid block must not draw the stone to it
            k, p = k[p[:, 1] > BLOCK + 0.01], p[p[:, 1] > BLOCK + 0.01]
        P.append(p)
        Q.append(m.face_normals[k])
    first = len(P[0]) + len(P[1])
    block = cKDTree(P[0])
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
    # Above the solid block the planes are exact, and near them the carving gives way.
    y = x[near][:, 1]
    free = np.maximum(ease((block.query(x[near], distance_upper_bound=0.02, workers=-1)[0] - 0.004) / 0.008), ease((y - TOP) / 0.004))
    hold *= 1 - (1 - free) * ease((y - BLOCK) / 0.03 + 0.5)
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
    leaves[near] = i[:, 0] >= first
    far = cKDTree(x[leaves]).query(x, distance_upper_bound=0.004, workers=-1)[0]
    relax(ease((0.004 - np.minimum(far, 1)) / 0.002), 3)
    relax(loose, 6)
    # Where breast and shaft run into each other nothing holds the cells, so they are evened out.
    relax(loose * ease((CREST - x[:, 1]) / 0.02) * ease((x[:, 1] - floor - 0.048) / 0.03), 60)
    # The arrises of the shaft are worn, not nibbled.
    relax(ease((CREST - 0.02 - x[:, 1]) / 0.04) * ease((x[:, 1] - floor - 0.048) / 0.03), 14)
    return x, t[:, ::-1]
