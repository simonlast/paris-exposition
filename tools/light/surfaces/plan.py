"""Chooses the points whose light the surfaces of a place keep.

    HAND=<shapes> ONLY=<x,z,x,z> node tools/makeLibrary.mjs
    python3 tools/light/surfaces/plan.py <shapes> <eyes.npy> <folder>

Writes `points.npz` for trace.py, and `plan.pkl` for pack.py, which says what each point is for. Every patch
of every copy is asked once, as finely as that copy needs it. Tiles are asked at each level by themselves.
"""
import pickle
import sys
import time

import numpy as np
from scipy.spatial import cKDTree

from demand import TILE, Shape
from samples import PATCH, STEP, numbers_of
from shapes import moved, shapes, turned

MARK = np.array([.31, .47, .73])
# A picture has at least so many spots along its longer side, or samples serve as well.
LEAST = 2
COARSEST = 4


def copy_points(shape, copy, out):
    """Points for the samples of a copy. Returns the level that each patch is asked at."""
    wants = shape.patch_wants(copy)
    M = shape.M[copy]
    for level in np.unique(wants):
        if level not in shape.cache:
            many, p, w = shape.looks(level)
            shape.cache[level] = many, np.append(0, np.cumsum(many)), p, w
        many, begin, p, w = shape.cache[level]
        per = PATCH // 4 ** level
        words = (np.flatnonzero(wants == level)[:, None] * per + np.arange(per)).ravel()
        words = words[words < len(many)]
        n = many[words]
        i = np.repeat(begin[words], n) + np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n)
        out.add(moved(M, p[i] / shape.size), turned(M, w[i] * shape.size), n)
    return wants


def tile_points(shape, copy, out):
    """Points for the pictures of a copy. Returns its tiles: face, level, x, y, and spots along both."""
    M, tiles = shape.M[copy], []
    if not shape.faces:
        return tiles
    for number, (f, wants) in enumerate(zip(shape.faces, shape.tile_wants(copy))):
        way = turned(M, (f['m'] * shape.size)[None])[0]
        for level in range(COARSEST + 1):
            if f['spots'].max() < LEAST * 2**level:
                break
            if wants.size == 1:
                names = [(0, 0)] if wants[0, 0] <= level else []
            else:
                x, y = np.nonzero(wants <= level)
                names = sorted(set(zip((x >> level).tolist(), (y >> level).tolist())))
            if not names:
                continue
            unit = STEP * 2**level
            for (x, y), laid in zip(names, shape.tiles_at(number, level, names)):
                if laid is None:
                    continue
                w, h, p, ok = laid
                out.add(moved(M, p[ok] / shape.size), np.broadcast_to(way, (ok.sum(), 3)), ok.sum(-1).ravel())
                corner = (f['lo'][0] + x * TILE * unit) * f['u'] + (f['lo'][1] + y * TILE * unit) * f['v']
                corner = corner + f['d'] * f['m']
                at = moved(M, np.stack([corner, corner + f['u'] * unit, corner + f['v'] * unit]) / shape.size)
                tiles.append((number, level, x, y, w, h))
                out.frames.append(np.concatenate([at[0], at[1] - at[0], at[2] - at[0], way]))
                out.begins.append((out.groups - w * h, w, h, level))
    return tiles


class Points:
    def __init__(self):
        self.P, self.N, self.many, self.groups = [], [], [], 0
        self.frames, self.begins = [], []

    def add(self, P, N, many):
        self.P.append(P.astype('f4'))
        self.N.append(N.astype('f4'))
        self.many.append(np.asarray(many, 'u1'))
        self.groups += len(many)


def main(source, eyes, folder):
    start, rng = time.time(), np.random.default_rng(1)
    eyes = cKDTree(np.load(eyes))
    out, plan = Points(), []
    for i, told in enumerate(shapes(source)):
        shape = Shape(told, eyes, rng)
        shape.cache = {}
        copies = []
        for copy in range(len(shape.M)):
            before = out.groups
            wants = copy_points(shape, copy, out)
            middle = out.groups
            copies.append((before, wants.astype('u1'), middle, tile_points(shape, copy, out)))
        M = shape.M
        low, high = shape.low, shape.high
        plan.append(dict(
            mark=told['mark'], many=shape.many, size=shape.size, low=low, high=high, kinds=shape.kinds,
            at=(shape.at / shape.size).astype('f4'), way=(shape.way * shape.size).astype('f4'), M=M.astype('f4'),
            marks=np.stack([moved(m, low + MARK * (high - low)) for m in M]).astype('f4'),
            faces=np.array([numbers_of(f, shape.size) for f in shape.faces], 'f4').reshape(-1, 14), copies=copies,
        ))
        if i % 100 == 99:
            print(f'{time.time() - start:.0f} s: {i + 1} shapes, {sum(map(len, out.P)) / 1e6:.2f} M points', flush=True)
    P, N = np.concatenate(out.P), np.concatenate(out.N)
    np.savez(f'{folder}/points.npz', position=P, normal=N, many=np.concatenate(out.many),
             frames=np.array(out.frames, 'f4').reshape(-1, 12), begins=np.array(out.begins, 'i8').reshape(-1, 4))
    pickle.dump(plan, open(f'{folder}/plan.pkl', 'wb'))
    levels = np.bincount([b[3] for b in out.begins], minlength=5)
    print(f'{time.time() - start:.0f} s: {len(plan)} shapes, {sum(len(s["copies"]) for s in plan)} copies,'
          f' {len(P) / 1e6:.2f} M points, tiles at each level {levels.tolist()}')


if __name__ == '__main__':
    main(*sys.argv[1:4])
