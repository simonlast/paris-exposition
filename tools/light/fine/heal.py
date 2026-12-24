"""Mend stored light where visitors see something else than it says: python3 heal.py FOLDER X Z OUT

A tile holds one face for each spot. Where two lie one behind the other in it, as in the folds of a
curtain or beside a narrow pier, the stored one may be the hidden one, and it shows as a small dark
square. This looks at a square of 67 m from everywhere a visitor can stand and from the air, traces the
light anew at what they see, and writes down the spots that differ. Where both faces show, the slice
of the cube that the other one lies in gets a tile of its own. `mended.py` puts all that in the files.
"""
import os
import sys
import time

import numpy as np

import common as C
from check import SLICES, Store
from common import S
from layers import BLOCK, LOW, LUMA, ORIGIN, SIDE, WIDE, values
from look import light
from seen import stands
from square import near
from tiles import spread

SIZE = SIDE * 2 * BLOCK * WIDE
FAR = 45.0
# A difference that shows: this many stops of brightness, or this share of the sun.
STOPS, SUN = 0.7, 0.4
# A slice gets its own tile if this share of its looks is still wrong, and there are as many looks as this.
WRONG, ENOUGH = 0.2, 12


def found(store, layer, p, n, axis):
    """For each point the file, tile, place in it and its finer edge of the sun, and whether there is one."""
    ahead = n[np.arange(len(p)), axis] > 0
    q = p.astype('f8').copy()
    q[np.arange(len(p)), axis] += np.where(ahead, -0.012, 0.012)
    r = (q - ORIGIN) / (SIDE * 2**layer)
    c = np.floor(r).astype(int)
    b = c // BLOCK
    s = b[:, [0, 2]] // WIDE
    out = dict(x=s[:, 0], z=s[:, 1], tile=np.full(len(p), -1), edge=np.full(len(p), -1), u=np.zeros(len(p)), v=np.zeros(len(p)), deep=np.zeros(len(p)))
    out.update(block=np.zeros((len(p), 3), 'i4'), bit=np.zeros(len(p), 'i4'), way=axis * 2 + ahead, own=np.zeros(len(p), bool))
    for x, z in np.unique(s, axis=0):
        one = store.square((layer, int(x), int(z)))
        if one is None:
            continue
        k = np.flatnonzero((s == [x, z]).all(1))
        y = b[k, 1] - one['ground']
        ok = (y >= 0) & (y < one['high'])
        k, y = k[ok], y[ok]
        i = (((b[k, 0] - x * WIDE) * one['high'] + y) * WIDE + b[k, 2] - z * WIDE) * 6 + axis[k] * 2 + ahead[k]
        slot = one['table'][i].astype(int)
        k, slot = k[slot > 0], slot[slot > 0]
        m = c[k] % BLOCK
        bit = (m[:, 0] * BLOCK + m[:, 1]) * BLOCK + m[:, 2]
        w = one['words'][(slot - 1) * 16 + bit // 32]
        flag = np.uint32(1) << (bit % 32).astype('u4')
        has = (w[:, 0] & flag) != 0
        k, w, flag, slot, bit = k[has], w[has], flag[has], slot[has], bit[has]
        f = r[k] - c[k]
        out['deep'][k] = f[np.arange(len(k)), axis[k]]
        out['block'][k], out['bit'][k] = b[k], bit
        w, out['own'][k] = store.second(one, w, slot, bit, flag, out['deep'][k])
        before = lambda words: np.bitwise_count(words & (flag - np.uint32(1))).astype(int)
        out['tile'][k] = w[:, 1].astype(int) + before(w[:, 0])
        out['edge'][k] = np.where((w[:, 2] & flag) != 0, w[:, 3].astype(int) + before(w[:, 2]), -1)
        out['u'][k] = np.where(axis[k] == 0, f[:, 1], f[:, 0]) * 7
        out['v'][k] = np.where(axis[k] == 2, f[:, 1], f[:, 2]) * 7
    return out


def outside(eyes, rng, ways=24):
    """Which of these places are open air. Inside a pier most of what one sees is the back of its faces."""
    way = rng.normal(size=(len(eyes) * ways, 3)).astype('f4')
    way[:, 1] *= 0.5
    way /= np.linalg.norm(way, axis=1)[:, None]
    q = C.scene.run(np.repeat(eyes, ways, 0).astype('f4'), way, output=1)
    prim = q['primID'].astype('i8')
    t = np.asarray(C.tris[np.maximum(prim, 0)], 'f8')
    back = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * way).sum(1) > 0
    back &= (prim >= 0) & ~C.both[np.maximum(prim, 0)].astype(bool)
    near = (prim >= 0) & (q['tfar'] < 1.5)
    return (back.reshape(-1, ways).mean(1) < 0.4) & (near.reshape(-1, ways).mean(1) < 0.9)


def looks(eyes, lo, hi, rng, count):
    """What visitors see of this square: half of it close by, where small things show."""
    foot = eyes[rng.integers(len(eyes), size=count)].astype('f4')
    lean = (rng.normal(0, 0.3, (count, 3)) * [1, 0.4, 1]).astype('f4')
    # Nobody leans into a wall, and from inside it everything is black.
    shut = C.scene.run(foot, lean, output=1)['tfar'] < 1.05
    eye = foot + np.where(shut, 0, 1)[:, None] * lean
    turn, tilt = 6.2832 * rng.random(count), np.radians(rng.normal(-3, 20, count))
    way = np.stack([np.cos(turn) * np.cos(tilt), np.sin(tilt), np.sin(turn) * np.cos(tilt)], 1).astype('f4')
    return met(eye.astype('f4'), way, lo, hi)


def above(lo, hi, rng, count):
    """What one sees of it from the air, up to straight below."""
    turn, tilt = 6.2832 * rng.random(count), np.arcsin(rng.uniform(0.15, 1, count))
    way = -np.stack([np.cos(turn) * np.cos(tilt), np.sin(tilt), np.sin(turn) * np.cos(tilt)], 1).astype('f4')
    aim = np.stack([rng.uniform(lo[0], hi[0], count), rng.uniform(0, 12, count), rng.uniform(lo[1], hi[1], count)], 1)
    return met((aim - way * 120).astype('f4'), way, lo, hi, 400)


def closer(eye, p, lo, hi, rng, times):
    """More looks from the same places at what lies within a hand of what was seen."""
    eye = np.repeat(eye, times, 0)
    way = np.repeat(p, times, 0) + rng.uniform(-0.17, 0.17, (len(eye), 3)).astype('f4') - eye
    return met(eye, way / np.linalg.norm(way, axis=1)[:, None], lo, hi)


def met(eye, way, lo, hi, reach=FAR):
    """Where these looks end: place, side that shows and the eye."""
    q = C.scene.run(eye, way, output=1)
    prim, far = q['primID'].astype('i8'), q['tfar']
    k = np.flatnonzero((prim >= 0) & (far < reach) & (far > 0.25))
    k = k[(C.leaf[prim[k]] == 0) & ~C.stone[prim[k]]]
    p = eye[k] + way[k] * far[k][:, None]
    own = ((p[:, [0, 2]] > lo) & (p[:, [0, 2]] < hi)).all(1)
    k, p = k[own], p[own]
    t = np.asarray(C.tris[prim[k]], 'f8')
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    # The back of a face that has none is the inside of something.
    ahead = (n * way[k]).sum(1)
    fair = (ahead < 0) | C.both[prim[k]]
    n *= -np.sign(ahead)[:, None]
    return p[fair].astype('f4'), n[fair].astype('f4'), eye[k][fair]


def traced(p, n, paths):
    """Values as a tile holds them: sun, brightness, colours, direction."""
    s, sky, back, ways = C.many(p + n * 0.012, n, paths, tell='  light of')
    g = n @ S
    T = np.concatenate([np.where(g > 0.05, s / np.maximum(g, 0.05), 0).clip(0, 1)[:, None], sky, back, ways], 1)
    return T.astype('f4'), g > 0.05


def folded(of, count, u, v, much, T, facing, fits=None):
    """Tiles from looks: which spots are known, the values of all, and where the sun could be told."""
    total, weight, sees = np.zeros((count * 64, 10)), np.zeros(count * 64), np.zeros(count * 64)
    i, j = np.minimum(u.astype(int), 6), np.minimum(v.astype(int), 6)
    # Every look counts for the four spots around it.
    for right in (0, 1):
        for down in (0, 1):
            f = np.abs(1 - right - (u - i)) * np.abs(1 - down - (v - j))
            spot = of * 64 + (j + down) * 8 + i + right
            if fits:
                f = f * fits(spot)
            weight += np.bincount(spot, f, len(weight))
            for c in range(10):
                total[:, c] += np.bincount(spot, f * T[:, c], len(weight))
            sees += np.bincount(spot, f * facing, len(weight))
    mean = (total / np.maximum(weight, 1e-6)[:, None]).astype('f4')
    # The share of the sun counts over the looks at faces turned to it.
    mean[:, 0] = total[:, 0] / np.maximum(sees, 1e-6)
    good = (weight > 0.4).reshape(-1, 8, 8)
    V = spread(np.where(good[..., None], mean.reshape(-1, 8, 8, 10), 0), good, 14)
    lit = spread(np.where(sees > 0.4, 1.0, 0.0).reshape(-1, 8, 8, 1).astype('f4'), good, 14)[..., 0] > 0.5
    return good, values(V), lit


def main(folder, x, z, out, rays=16_000_000):
    t0 = time.time()
    tell = lambda *a: print(f'{time.time() - t0:5.0f} s', *a, flush=True)
    x, z = int(x), int(z)
    store, rng = Store(folder), np.random.default_rng(7)
    lo = ORIGIN[[0, 2]] + np.array([x, z]) * SIZE
    kept = near(x, z, 160)
    if not len(kept):
        return
    C.load(kept)
    C.stone = np.abs(C.albedo - np.array([0.36, 0.32, 0.26])).max(1) < 0.004
    eyes = stands(np.array([lo[0], 0, lo[1]]), np.array([lo[0] + SIZE, 0, lo[1] + SIZE]), 35)
    eyes = eyes[outside(eyes, rng)]
    if len(eyes) < 20:
        return tell('nobody stands here')
    parts = [looks(eyes, lo, lo + SIZE, rng, 3_000_000) for _ in range(int(rays) // 3_000_000)]
    parts += [above(lo, lo + SIZE, rng, 3_000_000)]
    p, n, eye = (np.concatenate(a) for a in zip(*parts))
    # Narrow strips, as the side of a pier behind a column, get a look or two, too few to say anything.
    cube = np.floor((p - n * 0.012 - ORIGIN) / SIDE).astype('i8')
    way = np.abs(n).argmax(1) * 2 + (n[np.arange(len(n)), np.abs(n).argmax(1)] > 0)
    _, of, often = np.unique(((cube[:, 0] << 40) | (cube[:, 1] << 20) | cube[:, 2]) * 6 + way, return_inverse=True, return_counts=True)
    few = np.flatnonzero(often[of] < 60)
    few = few[rng.random(len(few)) < 1e6 / max(1, len(few))]
    more = closer(eye[few], p[few], lo, lo + SIZE, rng, 8)
    worth = np.concatenate([np.ones(len(p)), np.full(len(more[0]), 0.125)])
    p, n = np.concatenate([p, more[0]]), np.concatenate([n, more[1]])
    tell(len(p), 'looks,', len(few), 'at what few saw')
    order = np.argsort(-np.abs(n), 1, kind='stable')
    # Each layer answers for itself, by the way a face looks most, or by the next.
    hits = []
    for layer in range(3):
        a = found(store, layer, p, n, order[:, 0])
        rest = np.flatnonzero((a['tile'] < 0) & (np.abs(n[np.arange(len(p)), order[:, 1]]) > 0.35))
        b = found(store, layer, p[rest], n[rest], order[rest, 1])
        there = b['tile'] >= 0
        for key in a:
            a[key][rest[there]] = b[key][there]
        # A face on the border of two cubes is drawn a hair before or behind where it was traced, and
        # then asks the other cube. So what is seen there counts in both.
        axis = order[:, 0]
        size = SIDE * 2**layer
        behind = np.where(n[np.arange(len(p)), axis] > 0, -0.012, 0.012)
        place = p[np.arange(len(p)), axis] + behind - ORIGIN[axis]
        over = place - np.round(place / size) * size
        close = np.flatnonzero(np.abs(over) < 0.02)
        moved = p[close].astype('f8')
        moved[np.arange(len(close)), axis[close]] -= over[close] + np.where(over[close] < 0, -0.004, 0.004)
        c = found(store, layer, moved, n[close], axis[close])
        a['which'] = np.flatnonzero(a['tile'] >= 0)
        a, c['which'] = {k: v[a['which']] if k != 'which' else v for k, v in a.items()}, close
        there = c['tile'] >= 0
        hits.append({k: np.concatenate([a[k], c[k][there]]) for k in a})
    known = np.zeros(len(p), bool)
    for h in hits:
        known[h['which']] = True
    tell('without light', round(100 * (~known).mean(), 2), '%')
    # A first quick look finds the tiles that are off, a second one tells how much.
    rough, facing = traced(p, n, 8)
    rough = values(rough)
    ask = np.zeros(len(p), bool)
    for layer, h in enumerate(hits):
        said = np.zeros((len(h['tile']), 2))
        for sx, sz in np.unique(np.stack([h['x'], h['z']], 1), axis=0):
            one = store.square((layer, int(sx), int(sz)))
            k = np.flatnonzero((h['x'] == sx) & (h['z'] == sz))
            row = one['bright'].shape[1] // 8
            X, Y = h['tile'][k] % row * 8, h['tile'][k] // row * 8
            said[k, 0] = store.blend(one['bright'], X, Y, h['u'][k], h['v'][k]) * 9 + LOW
            said[k, 1] = store.blend(one['sun'], X, Y, h['u'][k], h['v'][k])
            e = np.flatnonzero(h['edge'][k] >= 0)
            if len(e):
                wide, tall = one['edge'].shape[1] // 32, one['edge'].shape[0] // 4
                at, part = h['edge'][k[e]] // 4, h['edge'][k[e]] % 4
                said[k[e], 1] = store.blend(one['edge'], at % wide * 32, part * tall + at // wide * 32, h['u'][k[e]] * 4, h['v'][k[e]] * 4)
        w = h['which']
        off = (np.abs(said[:, 0] - rough[w, 1]) > 1.1) | (facing[w] & (np.abs(said[:, 1] - rough[w, 0]) > 0.6))
        # Name each tile by one number.
        h['name'] = ((h['x'].astype('i8') << 40) | (h['z'].astype('i8') << 28)) + h['tile']
        names, of = np.unique(h['name'], return_inverse=True)
        hurt = np.bincount(of, off) > np.maximum(1.5, 0.02 * np.bincount(of))
        # Few rays are too rough for a single look, but not for all that fall on a sixteenth of the tile.
        part = of * 16 + (h['v'] * 4 / 7.001).astype(int) * 4 + (h['u'] * 4 / 7.001).astype(int)
        stored, true = (np.bincount(part, 2.0**b, len(names) * 16) for b in (said[:, 0], rough[w, 1]))
        ratio = np.maximum(stored, 1e-9) / np.maximum(true, 1e-9)
        hurt |= ((np.bincount(part, minlength=len(ratio)) >= 8) & ((ratio > 1.28) | (ratio < 0.78))).reshape(-1, 16).any(1)
        h['of'], h['names'], h['hurt'], h['said'] = of, names, hurt, said
        # Some 400 looks tell a tile. Every one of them costs 64 paths.
        ask[w[hurt[of] & (rng.random(len(of)) < 400 / np.bincount(of)[of])]] = True
        tell('layer', layer, len(names), 'tiles seen,', int(hurt.sum()), 'to look at again')
    k = np.flatnonzero(ask)
    T = np.zeros((len(p), 10), 'f4')
    tell(len(k), 'looks to trace well')
    T[k] = traced(p[k], n[k], 64)[0]
    result = {}
    for layer, h in enumerate(hits):
        mine = np.flatnonzero(h['hurt'][h['of']] & ask[h['which']])
        if not len(mine):
            continue
        used, of = np.unique(h['of'][mine], return_inverse=True)
        w, u, v = h['which'][mine], h['u'][mine], h['v'][mine]
        # Every look counts for the four spots around it.
        i, j = np.minimum(u.astype(int), 6), np.minimum(v.astype(int), 6)
        # Of faces that lie behind each other in the cube, the one that visitors see most has the spot.
        layers = np.minimum((h['deep'][mine] * 8).astype(int), 7)
        most = np.zeros((len(used) * 64, 8))
        for right in (0, 1):
            for down in (0, 1):
                f = np.abs(1 - right - (u - i)) * np.abs(1 - down - (v - j)) * worth[w]
                spot = of * 64 + (j + down) * 8 + i + right
                most += np.bincount(spot * 8 + layers, f, most.size).reshape(most.shape)
        beside = most.copy()
        beside[:, 1:] += most[:, :-1]
        beside[:, :-1] += most[:, 1:]
        most = (beside + 0.01 * most).argmax(1)
        good, V, lit = folded(of, len(used), u, v, worth[w], T[w], facing[w], lambda spot: np.abs(layers - most[spot]) < 2)
        at = lambda a, i_, j_, u, v, of: sum(a[of, j_ + down, i_ + right] * (np.abs(1 - right - (u - i_)) * np.abs(1 - down - (v - j_))) for right in (0, 1) for down in (0, 1))
        true = values(T[w])
        amiss = lambda bright, sun, k: np.minimum(np.abs(bright - true[k, 1]), 2) + np.where(facing[w[k]], np.abs(sun - true[k, 0]), 0)
        every = np.arange(len(of))
        now = amiss(at(V[..., 1], i, j, u, v, of), at(V[..., 0], i, j, u, v, of), every)
        # A tile that a new one would not better stays as it is.
        before = amiss(h['said'][mine, 0], h['said'][mine, 1], every)
        better = np.bincount(of, now) < 0.9 * np.bincount(of, before)
        # The grain of few paths hides a stain that covers part of a tile. Over a sixteenth of the tile it averages out.
        part = of * 16 + (v * 4 / 7.001).astype(int) * 4 + (u * 4 / 7.001).astype(int)
        stain = lambda bright: np.abs(np.bincount(part, np.clip(bright - true[:, 1], -2, 2), len(used) * 16)).reshape(-1, 16).sum(1)
        better |= (stain(at(V[..., 1], i, j, u, v, of)) < 0.6 * stain(h['said'][mine, 0])) & (np.bincount(of, now) < 1.02 * np.bincount(of, before))
        now = np.where(better[of], now, before)
        lies = np.clip(np.where(better[of], at(V[..., 1], i, j, u, v, of), h['said'][mine, 0]) - true[:, 1], -2, 2)
        first = np.unique(of, return_index=True)[1][better]
        good, V, lit = good[better], V[better], lit[better]
        one = mine[first]
        result.update({f'{layer}-x': h['x'][one], f'{layer}-z': h['z'][one], f'{layer}-tile': h['tile'][one], f'{layer}-edge': h['edge'][one]})
        result.update({f'{layer}-V': V.astype('f2'), f'{layer}-good': good, f'{layer}-lit': lit})
        # What is still wrong with that lies behind or before the face that has the tile.
        off = now > STOPS
        off &= ~h['own'][mine]
        # A face on the border of two slices is drawn in one or the other.
        deep, rim = h['deep'][mine] * SLICES, 0.006 * SLICES / (SIDE * 2**layer)
        slices = [np.clip(np.floor(deep + e).astype(int), 0, SLICES - 1) for e in (-rim, rim)]
        both = np.concatenate([np.arange(len(of)), np.flatnonzero(slices[0] != slices[1])])
        cut = np.concatenate([slices[0], slices[1][both[len(of) :]]])
        names, own = np.unique(of[both] * SLICES + cut, return_inverse=True)
        looked, wrong = np.bincount(own), np.bincount(own, off[both])
        # A strip along the edge of a pier is few looks, but all of them lie the same way.
        strip = own * 16 + part[both] % 16
        often = np.bincount(strip, minlength=len(names) * 16)
        mean = np.bincount(strip, np.where(h['own'][mine], 0, lies)[both], len(often)) / np.maximum(often, 1)
        stained = ((often >= 10) & (np.abs(mean) > 0.24)).reshape(-1, 16).any(1)
        some = np.flatnonzero((looked >= ENOUGH) & ((wrong > WRONG * looked) | stained))
        if len(some):
            new = np.full(len(names), -1)
            new[some] = np.arange(len(some))
            those = np.flatnonzero(new[own] >= 0)
            o, b = new[own[those]], both[those]
            good, V, lit = folded(o, len(some), u[b], v[b], worth[w[b]], T[w[b]], facing[w[b]])
            then = amiss(at(V[..., 1], i[b], j[b], u[b], v[b], o), at(V[..., 0], i[b], j[b], u[b], v[b], o), b)
            better = np.bincount(o, then) < 0.6 * np.bincount(o, now[b])
            place = o * 16 + part[b] % 16
            stain = lambda lie: np.abs(np.bincount(place, lie, len(some) * 16)).reshape(-1, 16).sum(1)
            fresh = np.clip(at(V[..., 1], i[b], j[b], u[b], v[b], o) - true[b, 1], -2, 2)
            better |= (stain(fresh) < 0.7 * stain(lies[b])) & (np.bincount(o, then) < np.bincount(o, now[b]))
            some, V, first = some[better], V[better], np.unique(o, return_index=True)[1][better]
            tell('second faces that help', int(better.sum()), 'of', len(better), 'error of all', np.bincount(o, now[b]).sum().round(), 'then', np.bincount(o, then).sum().round())
            one = mine[b[first]]
            result.update({f'{layer}-more-block': h['block'][one], f'{layer}-more-way': h['way'][one], f'{layer}-more-bit': h['bit'][one], f'{layer}-more-slice': names[some] % SLICES, f'{layer}-more-V': V.astype('f2')})
        tell('layer', layer, len(used), 'tiles traced anew,', len(some), 'second faces, for', int(off[both][np.isin(own, some)].sum()), 'of', int(off.sum()), 'looks that were still wrong')
    os.makedirs(out, exist_ok=True)
    np.savez_compressed(f'{out}/heal-{x}-{z}', **result)
    tell('done')


if __name__ == '__main__':
    main(*sys.argv[1:])
