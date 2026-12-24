"""Tiles of the next layer, with twice the step, from traced ones: python3 coarser.py FINE.npz COARSE.npz"""
import sys

import numpy as np

from layers import ORIGIN, parted


def coarser(z):
    ids, dims, T = z['ids'], z['dims'].astype('i8'), z['T']
    side = float(z['h']) * 7
    # The cubes of a layer count from the corner of the fair, so the first may be an odd one.
    odd = np.rint((z['lo'] - ORIGIN) / side).astype('i8') % 2
    cells, way = parted(ids, dims)
    cells = cells + odd
    dims2 = (dims + odd + 1) // 2
    up = cells // 2
    code = ((up[:, 0] * dims2[1] + up[:, 1]) * dims2[2] + up[:, 2]) * 6 + way
    ids2, to = np.unique(code, return_inverse=True)
    n, axis = np.arange(len(ids)), way // 2
    first, second = np.where(axis == 0, 1, 0), np.where(axis == 2, 1, 2)
    u, v, deep = cells[n, first] % 2, cells[n, second] % 2, cells[n, axis] % 2
    # Of two faces one behind the other the one that can be seen is kept, or else the one in front. Each
    # quarter of a tile chooses by itself: a wall a little out of true changes over within one.
    clear = np.zeros(len(ids)) if 'clear' not in z else z['clear']
    order = np.lexsort([np.where(way % 2 == 1, deep, 1 - deep), clear])
    out = np.empty((len(ids2), 8, 8, T.shape[-1]), 'f2')
    order = order[np.argsort(to[order], kind='stable')]
    starts = np.searchsorted(to[order], np.arange(len(ids2) + 1))
    for a in range(0, len(ids2), 15000):
        b = min(a + 15000, len(ids2))
        k = order[starts[a] : starts[b]]
        G = np.zeros((b - a, 15, 15, T.shape[-1]), 'f4')
        ok = np.zeros((b - a, 15, 15), bool)
        for i in (0, 1):
            for j in (0, 1):
                some = k[(u[k] == i) & (v[k] == j)]
                G[to[some] - a, j * 7 : j * 7 + 8, i * 7 : i * 7 + 8] = T[some]
                ok[to[some] - a, j * 7 : j * 7 + 8, i * 7 : i * 7 + 8] = True
        while not ok.all():
            total, count = np.zeros_like(G), np.zeros(ok.shape, 'f4')
            for y, x in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                to_, from_ = ([slice(max(0, -d), 15 - max(0, d)) for d in (s * y, s * x)] for s in (-1, 1))
                total[:, to_[0], to_[1]] += G[:, from_[0], from_[1]] * ok[:, from_[0], from_[1], None]
                count[:, to_[0], to_[1]] += ok[:, from_[0], from_[1]]
            new = ~ok & (count > 0)
            G[new] = total[new] / count[new][:, None]
            ok |= new
        # Sun and light within half a coarse step count towards its spot. The outer row stays as it is,
        # or two tiles side by side would not agree on it.
        S = G.copy()
        S[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
        F = S.copy()
        F[:, :, 1:-1] = (S[:, :, :-2] + 2 * S[:, :, 1:-1] + S[:, :, 2:]) / 4
        out[a:b] = F[:, ::2, ::2]
    lo = z['lo'] - odd * side
    none = np.zeros(0, 'i8'), np.zeros((0, 29, 29), 'u1')
    return dict(ids=ids2, dims=dims2, lo=lo, h=2 * float(z['h']), T=out, crossed=none[0], sun=none[1])


if __name__ == '__main__':
    np.savez(sys.argv[2], **coarser(np.load(sys.argv[1])))
