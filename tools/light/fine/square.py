"""Trace the light of one square of 67.2 m, in all three layers:
python3 square.py X Z OUTFOLDER [--paths=64]

It reads .test/bounce, which `node tools/bounce.mjs` leaves behind, and writes the finished files of
layers 0 and 1 and `2-X-Z.npz`, a quarter of a square of layer 2 (join.py puts four together).

Layer 0 (5 cm) is traced where a walker comes close enough to see the difference, layer 1 (10 cm) on
everything, and layer 2 (20 cm) follows from layer 1.
"""
import os
import sys
import time

import numpy as np

import common as C
from air import air
from coarser import coarser
from common import S, many, settle, smooth
from layers import BLOCK, LUMA, ORIGIN, SIDE, WIDE, needed, parted, said, values, write
from look import light
from seen import seen, shown, stands
from tiles import N, behind, cells, covered, edges_of, inside, lend, spots, spread, unbury

HIGH = 78.0
# Above this only boughs, eaves and roofs are left, and nobody comes nearer than some metres.
NEAR = 4.4


def near(x, z, reach):
    """The triangles whose box comes within `reach` of the square. A road has a few huge ones."""
    lo = ORIGIN[[0, 2]] + np.array([x, z]) * SIDE * 2 * BLOCK * WIDE
    hi = lo + SIDE * 2 * BLOCK * WIDE
    corners = np.memmap(C.SRC + '/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
    kept, step = [], 4_000_000
    for a in range(0, len(corners), step):
        part = np.asarray(corners[a : a + step])
        low, up = part.min(1), part.max(1)
        away = np.maximum(np.maximum(low[:, [0, 2]] - hi, lo - up[:, [0, 2]]), 0)
        far = np.hypot(away[:, 0], away[:, 1])
        # The sun stands at 43 degrees: a thing twice as far off as it is high throws no shadow here.
        kept.append(a + np.flatnonzero((far < 25) | ((far < reach) & (up[:, 1] > far * 0.5))))
    return np.concatenate(kept)


def tiles_of(near_tris, lo, hi, h):
    ids, dims = cells(near_tris, lo, hi, h, np.random.default_rng(1))
    at, nn, ok = spots(ids, dims, lo, h)
    some = ok.reshape(-1, 64).any(1)
    k = np.repeat(some, 64)
    return ids[some], ids[~some], dims, at[k], nn[k], ok[k]


def traced(ids, dims, lo, h, at, nn, ok, moved, lost, paths):
    p = at[ok] + nn[ok] * 0.012
    n = nn[ok]
    s, sky, back, ways = many(p, n, paths, tell=f'step {h}')
    lit = ~inside(p, n, np.maximum(sky.max(1), back.max(1)) + s)
    hidden = behind((covered(ids, dims, lo, h) | lost) & ~moved, ok, light(np.concatenate([sky, back], 1)) @ LUMA)
    print('behind a face', int((hidden & lit).sum()), 'spots', flush=True)
    lit &= ~hidden
    q, m = p[lit], n[lit]
    e = np.zeros((len(p), 6), 'f4')
    both = np.concatenate([sky, back], 1)[lit]
    e[lit] = settle(q, m, smooth(q, m, both, max(0.06, 2.2 * h), 16), max(0.3, 5 * h))
    turn = np.zeros_like(ways)
    turn[lit] = smooth(q, m, ways[lit], 4 * h, 24)
    T = np.zeros((len(ok), 10), 'f4')
    g = n @ S
    T[ok, 0] = np.where(g > 0.02, s / np.maximum(g, 0.02), 0).clip(0, 1)
    T[ok, 1:7], T[ok, 7:] = e, turn
    dark = np.zeros(len(ok), bool)
    dark[ok] = ~lit
    ok = ok.reshape(-1, 8, 8)
    T = spread(T.reshape(-1, 8, 8, 10), ok, 7)
    return dict(ids=ids, dims=dims, lo=lo, h=h, rim=np.full((len(ids), 2), 3.5 * h, 'f4'), T=T), ok, dark.reshape(-1, 8, 8)


def main(x, z, out, paths=64):
    t = time.time()
    tell = lambda *a: print(f'{time.time() - t:5.0f} s', *a, flush=True)
    os.makedirs(out, exist_ok=True)
    kept = near(x, z, 160)
    if not len(kept):
        return tell('nothing here')
    C.load(kept)
    # Stones that lie loose on the road have their own light.
    C.stone = np.abs(C.albedo - np.array([0.36, 0.32, 0.26])).max(1) < 0.004
    tell(len(kept), 'triangles')
    side = SIDE * 2 * BLOCK * WIDE
    lo = np.array([ORIGIN[0] + x * side, ORIGIN[1], ORIGIN[2] + z * side])
    hi = np.array([lo[0] + side, HIGH, lo[2] + side])
    c0, c1 = C.tris.min(1), C.tris.max(1)
    mine = ((c1 > lo) & (c0 < hi)).all(1) & (C.leaf != 1) & (C.leaf != C.CITY) & ~C.stone
    own = C.tris[mine]
    if not len(own):
        return tell('nothing here')
    fronts = len(own)
    own = np.concatenate([own, C.tris[mine & C.both][:, ::-1]])
    hi[1] = min(HIGH, own[:, :, 1].max() + 0.1)
    eyes = stands(lo, hi, 85)
    tell(len(eyes), 'places to stand')

    quarters = {(i, j): (2 * x + i, 2 * z + j) for i in (0, 1) for j in (0, 1)}
    rays = air(lo[[0, 2]], quarters, out) if len(eyes) else 0
    tell('air', round(rays / 1e6, 2), 'MB')

    ids1, clipped1, dims1, at, nn, ok = tiles_of(own, lo, hi, 0.1)
    if len(own) > fronts and len(eyes):
        # The back of a sheet counts where one can see it.
        stay = np.isin(ids1, cells(own[:fronts], lo, hi, 0.1, np.random.default_rng(1))[0]) | seen(at, nn, ok, eyes, 85)
        ids1, k = ids1[stay], np.repeat(stay, 64)
        at, nn, ok = at[k], nn[k], ok[k]
    # Boughs, wires and rails high up are too thin for the difference to layer 2 to show.
    height = lo[1] + (ids1 // 6 // dims1[2] % dims1[1]) * 0.7
    thin = (height > 5) & (ok.reshape(-1, 64).mean(1) < 0.4)
    tell('layer 1:', len(ids1), 'tiles', int(ok.sum()), 'spots')
    moved, lost = shown(own, ids1, dims1, lo, 0.1, at, nn, ok, eyes, 85) if len(eyes) else np.zeros((2, len(ok)), bool)
    one, ok1, dark1 = traced(ids1, dims1, lo, 0.1, at, nn, ok, moved, lost, paths)
    # Its shadows are drawn four times finer where one can see them from the ground.
    from_far = seen(at, nn, ok, eyes, 85) if len(eyes) else np.zeros(len(ids1), bool)
    fine = from_far & (height > NEAR - 0.7) & ~thin
    one = lend(unbury(edges_of(one, only=fine, held=(at, nn, moved)), ok1, dark1), clipped1)
    tell('layer 1 done')

    zero = None
    top = np.array([hi[0], min(hi[1], NEAR), hi[2]])
    if len(eyes):
        ids0, clipped0, dims0, at, nn, ok = tiles_of(own, lo, top, 0.05)
        close = seen(at, nn, ok, eyes, 40)
        k = np.repeat(close, 64)
        tell('layer 0:', len(ids0), 'tiles,', int(close.sum()), 'seen')
        if close.any():
            at, nn, ok = at[k], nn[k], ok[k]
            moved, lost = shown(own, ids0[close], dims0, lo, 0.05, at, nn, ok, eyes, 40)
            zero, ok0, dark0 = traced(ids0[close], dims0, lo, 0.05, at, nn, ok, moved, lost, paths)
            zero = lend(unbury(edges_of(zero, held=(at, nn, moved)), ok0, dark0), clipped0)
            tell('layer 0 done')

    # `lend` and `unbury` change the list of tiles, so look up which of them can be seen.
    two = coarser(dict(one, clear=np.isin(one['ids'], ids1[from_far])))
    listed, above = [], None
    for layer, tiles in ((2, two), (1, one), (0, zero)):
        if tiles is None:
            continue
        cube = SIDE * 2**layer
        shift = np.rint((tiles['lo'] - ORIGIN) / cube).astype('i8')
        c, way = parted(tiles['ids'], tiles['dims'])
        c, V = c + shift, values(tiles['T'].astype('f4'))
        edge = np.full(len(c), -1)
        edge[tiles['crossed']] = np.arange(len(tiles['crossed']))
        if layer == 2:
            np.savez_compressed(f'{out}/2-{x}-{z}', cells=c.astype('i4'), way=way.astype('i1'), V=V.astype('f2'))
        else:
            say, known = said(c, way, above, V)
            keep = needed(V, say, known) | (edge >= 0)
            if layer == 1:
                # Boughs and wires go, but not where the coarser layer is far off, as by a hidden board.
                far = np.abs(say[..., 1] - V[..., 1]).mean((1, 2)) > 0.7
                keep &= ~np.isin(tiles['ids'], ids1[thin]) | far
            k = np.flatnonzero(keep)
            listed += write(out, layer, c[k], way[k], V[k], edge[k], tiles['sun'])
            tell('layer', layer, 'keeps', len(k), 'of', len(c), 'edges', int((edge[k] >= 0).sum()))
        above = c, way, V
    np.save(f'{out}/list-{x}-{z}', np.array([[*s['at'], s['tiles'], s['edges'], s['bytes']] for s in listed]))
    tell('to load', round(sum(s['bytes'] for s in listed) / 1e6, 2), 'MB, held', round(sum(s['held'] for s in listed) / 1e6, 1), 'MB')


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    paths = next((int(a[8:]) for a in sys.argv if a.startswith('--paths=')), 64)
    main(int(given[0]), int(given[1]), given[2], paths)
