"""Where each shape keeps its light: flat faces with pictures, and samples for everything else.

All of this is in the shape's own space with its axes stretched to metres. docs/light-on-surfaces.md.
"""
import numpy as np
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components

STEP = 0.05
PATCH = 256


def corners_as_one(P, grain):
    _, one = np.unique(np.round(P / grain).astype('i8'), axis=0, return_inverse=True)
    return one.ravel()


def lying(q, m, edges):
    """How a picture with the normal `m` lies on places `q`: along that edge with which it is smallest. The longest
    edge of a box is where its two triangles meet, and copies that are stretched would skew a picture along that."""
    edges = edges - (edges @ m)[:, None] * m
    long = np.linalg.norm(edges, axis=1)
    some = np.argsort(-long, kind='stable')
    some = some[long[some] > 1e-3 * long.max()]
    # One of each degree, as a wall of many boards has the same three ways over and over.
    x = edges[some[0]] / long[some[0]]
    way = np.round(np.degrees(np.arctan2(edges[some] @ np.cross(m, x), edges[some] @ x))) % 180
    some = some[np.sort(np.unique(way, return_index=True)[1])[:32]]
    u = edges[some] / long[some, None]
    v = np.cross(m, u)
    a, b = np.ptp(q @ u.T, axis=0), np.ptp(q @ v.T, axis=0)
    # Of as small ones the one with its longer side across the first.
    k = np.argmin(np.round(a * b / max((a * b).min(), 1e-12), 3) + (a < b) * 1e-4)
    return u[k]


def flat_faces(P, N, I):
    """Triangles that share an edge and a plane, and whose corners say the same. Tells the faces that a
    picture serves better than their few corners, and for each triangle which it belongs to, or -1."""
    T = P[I]
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    twice = np.linalg.norm(n, axis=1)
    n = n / np.maximum(twice, 1e-20)[:, None]
    area = twice / 2
    ways = N[I]
    # Some shapes are built inside out. Their corners know which side shows.
    n *= np.where((ways.sum(1) * n).sum(1) < 0, -1, 1)[:, None]
    same = ((ways * n[:, None]).sum(-1) > 0.99).all(1) & (area > 1e-9)
    w = corners_as_one(P, 5e-4)[I]
    e = np.sort(np.stack([w[:, [0, 1]], w[:, [1, 2]], w[:, [2, 0]]], 1).reshape(-1, 2), 1)
    who = np.repeat(np.arange(len(I)), 3)
    key = e[:, 0] * (w.max() + 1) + e[:, 1]
    o = np.argsort(key, kind='stable')
    s = key[o][1:] == key[o][:-1]
    a, b = who[o[:-1][s]], who[o[1:][s]]
    s = ((n[a] * n[b]).sum(1) > 0.9998) & same[a] & same[b]
    a, b = a[s], b[s]
    group = connected_components(
        sp.csr_matrix((np.ones(len(a), 'i1'), (a, b)), (len(I),) * 2), directed=False
    )[1]
    order = np.argsort(group, kind='stable')
    starts = np.searchsorted(group[order], np.arange(group.max() + 2))
    sums = np.bincount(group, area * same)
    longest = np.zeros(len(starts) - 1)
    edge = np.linalg.norm(T - T[:, [1, 2, 0]], axis=-1).max(1)
    np.maximum.at(longest, group, edge)
    of = np.full(len(I), -1)
    faces = []
    for g in np.flatnonzero((sums > 0.004) & (longest > 0.12)):
        j = order[starts[g]:starts[g + 1]]
        if not same[j[0]]:
            continue
        m = (n[j] * area[j, None]).sum(0)
        m /= np.linalg.norm(m)
        if (n[j] @ m).min() < 0.997:
            continue
        q = T[j].reshape(-1, 3)
        u = lying(q, m, (T[j] - T[j][:, [1, 2, 0]]).reshape(-1, 3))
        v = np.cross(m, u)
        c = np.stack([q @ u, q @ v], 1)
        lo, hi = c.min(0), c.max(0)
        d = np.sort(q @ m)
        # What bends away from its plane is no face.
        if d[-1] - d[0] > 0.05:
            continue
        of[j] = len(faces)
        faces.append(dict(m=m, d=d[len(d) // 2], u=u, v=v, lo=lo, wide=hi - lo, j=j))
    return faces, of, n, area


def numbers_of(face, size, unit, spots):
    """The fourteen numbers of src/marquetry/samples.ts, for places in the shape's own space. `unit` is how
    long a spot is along both sides, in the metres of the shape."""
    if 'bent' in face:
        # No plane tells which corners are its own: the first three are nought, and the fourth says that it
        # is a ring. Across what is rolled out each corner knows its place by itself.
        u, v = (face[k] * size / unit[i] for i, k in enumerate('uv'))
        lo = face['lo'] / unit
        across = np.zeros(4) if face['rolled'] else np.append(u, -lo[0])
        return np.concatenate([[0, 0, 0, face['round']], across, v, [-lo[1]], spots]).astype('f4')
    m = face['m'] * size
    long = np.linalg.norm(m)
    u, v = face['u'] * size / unit[0], face['v'] * size / unit[1]
    lo = face['lo'] / unit
    return np.concatenate([m / long, [face['d'] / long], u, [-lo[0]], v, [-lo[1]], spots]).astype('f4')


def strewn(T, W, area, space, rng, per=5):
    """Places on triangles, about `space` apart (one number for each triangle). `W` has the ways of the corners."""
    share = area * per / space ** 2
    many = np.floor(share + rng.random(len(area))).astype('i8')
    t = np.repeat(np.arange(len(area)), many)
    b = rng.random((len(t), 2))
    b = np.where(b.sum(1)[:, None] > 1, 1 - b, b)
    p = T[t, 0] + b[:, :1] * (T[t, 1] - T[t, 0]) + b[:, 1:] * (T[t, 2] - T[t, 0])
    w = W[t, 0] * (1 - b.sum(1))[:, None] + W[t, 1] * b[:, :1] + W[t, 2] * b[:, 1:]
    w /= np.maximum(np.linalg.norm(w, axis=1), 1e-9)[:, None]
    # Corners stand for the smallest things, which chance would pass over.
    return p, w, t


def thinned(p, w, space, rng):
    """One of all that share a cell and a side of a die. Tells which stay, and for each whom it joined."""
    side = np.argmax(np.abs(w), 1) * 2 + (w[np.arange(len(w)), np.argmax(np.abs(w), 1)] > 0)
    cell = np.floor(p / space[:, None] + rng.random(3)).astype('i8')
    key = np.stack([cell[:, 0], cell[:, 1], cell[:, 2], side, np.round(space / STEP).astype('i8')], 1)
    _, first, join = np.unique(key, axis=0, return_index=True, return_inverse=True)
    join = join.ravel()
    # The one nearest to the middle of them all.
    many = np.bincount(join)
    mid = np.stack([np.bincount(join, p[:, k]) for k in range(3)], 1) / many[:, None]
    far = ((p - mid[join]) ** 2).sum(1)
    o = np.lexsort((far, join))
    best = o[np.searchsorted(join[o], np.arange(len(many)))]
    return best, join


def in_patches(p, w, space):
    """An order in which every 4, 16, 64 and 256 in a row lie close together and look the same way."""
    order = np.arange(len(p))

    def halved(a, b, unit):
        i = order[a:b]
        six = np.concatenate([p[i], w[i] * (1.5 * space * np.sqrt(b - a))], 1)
        k = np.argmax(six.max(0) - six.min(0))
        order[a:b] = i[np.argpartition(six[:, k], unit)]

    parts = [(0, len(p))]
    while parts:
        a, b = parts.pop()
        n = b - a
        if n <= PATCH:
            continue
        unit = PATCH * 2 ** (int(np.ceil(np.log2(n / PATCH) - 1e-9)) - 1)
        halved(a, b, unit)
        parts += [(a, a + unit), (a + unit, b)]
    # Whole patches all at once, by halves of halves.
    whole = len(p) // PATCH * PATCH
    many = PATCH
    while whole and many > 2:
        i = order[:whole].reshape(-1, many)
        six = np.concatenate([p[i], w[i] * (1.5 * space * np.sqrt(many))], 2)
        k = np.argmax(np.ptp(six, 1), 1)
        value = np.take_along_axis(six, k[:, None, None], 2)[..., 0]
        order[:whole] = np.take_along_axis(i, np.argpartition(value, many // 2, 1), 1).ravel()
        many //= 2
    # And the rest of the last one.
    parts = [(whole, len(p))]
    while parts:
        a, b = parts.pop()
        n = b - a
        if n <= 2:
            continue
        unit = 2 ** (int(np.ceil(np.log2(n) - 1e-9)) - 1)
        halved(a, b, unit)
        parts += [(a, a + unit), (a + unit, b)]
    return order


def means(values, level):
    """Every 4 ** level in a row, or as many as there are."""
    each = 4 ** level
    starts = np.arange(0, len(values), each)
    many = np.diff(np.append(starts, len(values)))
    return np.add.reduceat(values, starts, axis=0) / many.reshape(-1, *[1] * (values.ndim - 1))
