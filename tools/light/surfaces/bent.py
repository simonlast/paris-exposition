"""Surfaces that bend without an edge and have few corners: roads over a crest, flutes, columns, mouldings.

The light between two corners a metre apart is not what lies halfway between them. A flat face has a picture
for that, and so have these. What bends a little is seen from above. What was drawn along a straight line, such as
a flute, is rolled out: across it a place is told by how far round it lies. No plane tells that, so
the page is given it for each corner. docs/light-on-surfaces.md.
"""
import numpy as np
import scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

# Triangles at least so long, in metres of the largest copy, tell too little by their corners.
LONG = 0.25
# Seen from above it may lean by about 25 degrees.
LEAN = 0.9


def together(P, N, I):
    """Which triangles hang together by edges at whose ends both have the same way."""
    _, w = np.unique(np.round(P / 5e-4).astype('i8'), axis=0, return_inverse=True)
    w = w.ravel()[I]
    ends = np.array([[0, 1], [1, 2], [2, 0]])
    e = w[:, ends].reshape(-1, 2)
    turn = np.argsort(e, 1)
    v = np.take_along_axis(I[:, ends].reshape(-1, 2), turn, 1)
    e = np.take_along_axis(e, turn, 1)
    who = np.repeat(np.arange(len(I)), 3)
    o = np.lexsort((e[:, 1], e[:, 0]))
    s = (e[o][1:] == e[o][:-1]).all(1)
    a, b = o[:-1][s], o[1:][s]
    same = ((N[v[a]] * N[v[b]]).sum(-1) > 0.999).all(1)
    a, b = who[a[same]], who[b[same]]
    return connected_components(sp.csr_matrix((np.ones(len(a), 'i1'), (a, b)), (len(I),) * 2), directed=False)[1]


def seen_from_above(T, W, area):
    m = (W.sum(1) * area[:, None]).sum(0)
    m /= max(np.linalg.norm(m), 1e-9)
    if (W @ m).min() < LEAN:
        return
    q = T.reshape(-1, 3)
    # Along its longest side.
    c = q - q.mean(0)
    c = c - (c @ m)[:, None] * m
    u = np.linalg.eigh(c.T @ c)[1][:, 2]
    u -= (u @ m) * m
    u /= np.linalg.norm(u)
    v = np.cross(m, u)
    uv = np.stack([T @ u, T @ v], -1)
    lo, hi = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0)
    return dict(m=m, u=u, v=v, d=float(np.median(q @ m)), lo=lo, wide=hi - lo, uv=uv - lo, round=False, rolled=False)


def rolled_out(T, W, area):
    w = W.reshape(-1, 3)
    a = np.linalg.eigh((w * np.repeat(area, 3)[:, None]).T @ w)[1][:, 0]
    if np.abs(w @ a).max() > 0.02:
        return
    u = np.cross(a, [0, 0, 1.] if abs(a[2]) < .9 else [1., 0, 0])
    u /= np.linalg.norm(u)
    m = np.cross(u, a)
    q = T.reshape(-1, 3)
    c = np.stack([q @ u, q @ m], 1)
    # Corners behind one another along the line are one place of its outline.
    _, first, to = np.unique(np.round(c / 1e-4).astype('i8'), axis=0, return_index=True, return_inverse=True)
    pairs = cKDTree(c[first]).query_pairs(1e-3, output_type='ndarray')
    n, one = connected_components(sp.csr_matrix((np.ones(len(pairs)), pairs.T), (len(first),) * 2), directed=False)
    at = one[to.ravel()]
    if n > 400 or n < 3:
        return
    place = np.stack([np.bincount(at, c[:, k]) for k in range(2)], 1) / np.bincount(at)[:, None]
    t = at.reshape(-1, 3)
    e = np.unique(np.sort(t[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2), 1), axis=0)
    e = e[e[:, 0] != e[:, 1]]
    beside = [[] for _ in range(n)]
    for i, j in e:
        beside[i].append(j), beside[j].append(i)
    many = np.array([len(b) for b in beside])
    ends = np.flatnonzero(many == 1)
    if many.max() > 2 or many.min() < 1 or len(ends) not in (0, 2):
        return
    way = [int(ends[0]) if len(ends) else 0]
    while len(way) < n:
        on = [j for j in beside[way[-1]] if len(way) < 2 or j != way[-2]]
        if not on or on[0] in way[:1]:
            return
        way.append(int(on[0]))
    closed = not len(ends)
    line = place[way + way[:1]] if closed else place[way]
    s = np.append(0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1)))
    round_ = s[-1]
    along = np.zeros(n)
    along[way] = s[:n]
    x = along[t]
    if closed:
        # Corners of one triangle lie on the same side of where it is cut.
        x = np.where(x.max(1)[:, None] - x > round_ / 2, x + round_, x)
    y = T @ a
    lo = y.min()
    return dict(
        m=m, u=u, v=a, d=0., lo=np.array([0, lo]), wide=np.array([round_, y.max() - lo]),
        uv=np.stack([x, y - lo], -1), round=closed, rolled=True,
    )


def bent_faces(P, N, I):
    """The faces, and for each triangle which it belongs to, or -1."""
    of, faces = np.full(len(I), -1), []
    T, W = P[I], N[I]
    area = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2
    long = np.linalg.norm(T - T[:, [1, 2, 0]], axis=-1).max(1)
    if long.max() < LONG or not len(I):
        return faces, of
    group = together(P, N, I)
    all_, much = np.bincount(group, area), np.bincount(group, area * (long > LONG))
    order = np.argsort(group, kind='stable')
    starts = np.searchsorted(group[order], np.arange(len(all_) + 1))
    for g in np.flatnonzero((much > all_ / 2) & (all_ > 0.004)):
        j = order[starts[g]:starts[g + 1]]
        j = j[area[j] > 1e-9]
        if len(j) < 2:
            continue
        t, w, a = T[j], W[j], area[j]
        # What is flat has a better way.
        m = w.reshape(-1, 3).mean(0)
        if (w @ (m / max(np.linalg.norm(m), 1e-9))).min() > 0.9998:
            continue
        face = seen_from_above(t, w, a) or rolled_out(t, w, a)
        if face:
            of[j] = len(faces)
            faces.append(face | dict(j=j, bent=True))
    return faces, of
