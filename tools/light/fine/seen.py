"""What a walker can see from nearby: tiles nobody sees need no fine light."""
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
        hidden = (q['primID'] >= 0) & (q['tfar'] < far[go] - 0.15) & (C.leaf[np.maximum(q['primID'], 0)] % C.CITY == 0)
        out[go[~hidden]] = True
    return out


def shown(tris, ids, dims, lo, h, at, nn, ok, eyes, reach, tries=16):
    """Of two faces one behind the other in its tile a spot has the first it meets, and that may be one that
    nobody sees: under the rim of a relief 3 cm deep lies the top of a sign. Such a spot goes to the face
    beside it that walkers see more of. Changes `at`, `nn`, `ok`, and tells for each spot whether it moved,
    and whether it stayed on a face that nobody sees in a tile where others moved."""
    rng = np.random.default_rng(4)
    a, moved = 7 * h, np.zeros(len(ok), bool)
    cross = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    area = np.linalg.norm(cross, axis=1) / 2
    face = cross / np.maximum(2 * area, 1e-12)[:, None]
    # A wall or a road of large triangles is met by every spot. A rim a third of a step wide needs many tries.
    small = np.flatnonzero((area < 4 * a * a) & (area > 1e-7))
    who = np.repeat(small, np.clip(area[small] * 400 / a**2, 3, 1600).astype(int))
    found = []
    for s in range(0, len(who), 2000000):
        w = who[s : s + 2000000]
        r = np.sort(rng.random((len(w), 2)), 1)
        p = (tris[w] * np.stack([r[:, 0], r[:, 1] - r[:, 0], 1 - r[:, 1]], 1)[..., None]).sum(1)
        axis = np.abs(face[w]).argmax(1)
        n = np.arange(len(w))
        # The page looks 12 mm behind the face.
        c = (p - face[w] * 0.012 - lo) / a
        cell = np.floor(c).astype('i8')
        code = ((cell[:, 0] * dims[1] + cell[:, 1]) * dims[2] + cell[:, 2]) * 6 + axis * 2 + (face[w][n, axis] > 0)
        tile = np.minimum(np.searchsorted(ids, code), len(ids) - 1)
        first, second = np.where(axis == 0, 1, 0), np.where(axis == 2, 1, 2)
        u, v = ((c - cell)[n, x] * 7 for x in (first, second))
        here = np.flatnonzero((ids[tile] == code) & ((cell >= 0) & (cell < dims)).all(1))
        # A face counts for the four spots around it, as the page mixes these.
        for right in (0, 1):
            for down in (0, 1):
                i, j = (np.minimum(np.floor(x[here]).astype('i8') + y, 7) for x, y in ((u, right), (v, down)))
                spot = tile[here] * 64 + j * 8 + i
                apart = np.abs(at[spot, axis[here]] - p[here, axis[here]])
                aside = np.hypot(u[here] - i, v[here] - j)
                k = np.flatnonzero(~ok[spot] | (apart > 0.3 * h + aside * h))
                found.append((spot[k], aside[k].astype('f4'), p[here[k]].astype('f4'), face[w[here[k]]].astype('f4')))
    spot, aside, p, n = (np.concatenate(x) for x in zip(*found)) if found else (np.zeros(0, 'i8'),) * 4
    if not len(spot):
        return moved, moved.copy()
    # The five nearest candidates of a spot are tried, and its own place.
    order = np.lexsort([aside, spot])
    spot, p, n = spot[order], p[order], n[order]
    rank = np.arange(len(spot)) - np.searchsorted(spot, spot)
    spot, p, n = (x[rank < 5] for x in (spot, p, n))
    own = np.unique(spot)
    tree = cKDTree(eyes[:, [0, 2]])

    def clear(p, n):
        out = np.zeros(len(p), 'i4')
        for i in range(tries):
            r = (reach if i % 2 else 12) * np.sqrt(rng.random(len(p)))
            turn = 6.2832 * rng.random(len(p))
            q, m = p + n * 0.015, n
            _, j = tree.query(np.stack([q[:, 0] + r * np.cos(turn), q[:, 2] + r * np.sin(turn)], 1), workers=4)
            d = eyes[j] - q
            far = np.linalg.norm(d, axis=1)
            d /= far[:, None]
            go = np.flatnonzero(((d * m).sum(1) > 0.02) & (far < reach * 1.2))
            hit = C.scene.run(q[go].astype('f4'), d[go].astype('f4'), output=1)
            hidden = (hit['primID'] >= 0) & (hit['tfar'] < far[go] - 0.15) & (C.leaf[np.maximum(hit['primID'], 0)] % C.CITY == 0)
            out[go[~hidden]] += 1
        return out

    good = np.zeros(len(ok), 'i4')
    good[own] = clear(at[own], nn[own]) * ok[own]
    better = clear(p, n)
    # The tile as a whole decides too, so that one row of a rim does not differ from the next by chance.
    best = np.zeros(len(ok), 'i4')
    np.maximum.at(best, spot, better)
    mine, theirs = (np.bincount(own // 64, x[own], len(ids)) for x in (good, best))
    k = np.flatnonzero((better > 1.5 * good[spot]) | ((better > 0) & (theirs > 1.5 * mine)[spot // 64]))
    k = k[np.unique(spot[k], return_index=True)[1]]
    at[spot[k]], nn[spot[k]], ok[spot[k]], moved[spot[k]] = p[k], n[k], True, True
    print('moved to a face that shows', len(k), 'of', int(ok.sum()), 'spots', flush=True)
    stayed = np.flatnonzero(np.repeat(moved.reshape(-1, 64).any(1), 64) & ok & ~moved)
    lost = np.zeros(len(ok), bool)
    lost[stayed] = clear(at[stayed], nn[stayed]) == 0
    return moved, lost
