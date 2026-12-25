"""Chooses the points whose light the surfaces of a place keep.

    HAND=<shapes> ONLY=<x,z,x,z> node tools/makeLibrary.mjs
    python3 tools/light/surfaces/plan.py <shapes> <eyes.npy> <folder>

Writes `points.npz` for trace.py, and `plan.pkl` for pack.py, which says what each point is for. Every patch
of every copy is asked once, as finely as that copy needs it. Tiles are asked at each level by themselves.
"""
import pickle
import sys
import time
from multiprocessing import Pool

import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

from demand import LEAST, TILE, Shape
from samples import PATCH, STEP, numbers_of
from shapes import moved, shapes, turned

MARK = np.array([.31, .47, .73])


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
        those = np.flatnonzero(wants == level)
        size = np.minimum(per, len(many) - those * per)
        words = words[words < len(many)]
        n = many[words]
        space = STEP * 2.0 ** (shape.kinds[those] + level + shape.less[copy])
        out.blocks.append(np.stack([out.groups + np.cumsum(size) - size, size, np.full(len(size), level), space], 1))
        i = np.repeat(begin[words], n) + np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n)
        out.add(moved(M, p[i] / shape.size), turned(M, w[i] * shape.size), n)
    return wants


def grid_of(p, ways, ok):
    """One place and way for each spot of a bent tile. What lies on nothing takes the nearest."""
    # What is just past the end of a triangle has a place close by.
    use = np.where(ok[..., 2], 2, 0)[..., None, None]
    grid = np.concatenate([np.take_along_axis(a, use, 2)[:, :, 0] for a in (p, ways)], -1)
    there = ok[..., 2] | ok[..., 0]
    if not there.all():
        grid = grid[tuple(distance_transform_edt(~there, return_distances=False, return_indices=True))]
    return grid.astype('f4')


def tile_points(shape, copy, out):
    """Points for the pictures of a copy. Returns its tiles: face, level, x, y, and spots along both. And the
    numbers of its faces."""
    M, tiles, numbers = shape.M[copy], [], {}
    for face, unit, spots, fine, wants in shape.pictures(copy):
        f = shape.faces[face]
        way = turned(M, (f['m'] * shape.size)[None])[0]
        for level in range(5 - fine):
            if spots.max() < LEAST * 2**level:
                break
            if wants.size == 1:
                names = [(0, 0)] if wants[0, 0] <= level else []
            else:
                x, y = np.nonzero(wants <= level)
                names = sorted(set(zip((x >> level).tolist(), (y >> level).tolist())))
            if not names:
                continue
            # Whether a coarser picture lies under this one.
            coarser = int(level + 1 < 5 - fine and spots.max() >= LEAST * 2 ** (level + 1))
            du, dv = f['u'] * unit[0] * 2**level, f['v'] * unit[1] * 2**level
            for (x, y), laid in zip(names, shape.tiles_at(face, unit, spots, level, names)):
                if laid is None:
                    continue
                w, h, p, ok, ways = laid
                if ways is None:
                    own = np.broadcast_to(way, (ok.sum(), 3))
                else:
                    # The edges of the sun are looked for on the surface itself.
                    ways = turned(M, ways.reshape(-1, 3) * shape.size).reshape(p.shape)
                    out.bent.append((len(out.frames), grid_of(moved(M, p.reshape(-1, 3) / shape.size).reshape(p.shape), ways, ok)))
                    p, ok, ways = p[:, :, :2], ok[..., :2], ways[:, :, :2]
                    own = ways[ok]
                out.add(moved(M, p[ok] / shape.size), own, ok.sum(-1).ravel())
                corner = f['lo'][0] * f['u'] + f['lo'][1] * f['v'] + f['d'] * f['m'] + x * TILE * du + y * TILE * dv
                at = moved(M, np.stack([corner, corner + du, corner + dv]) / shape.size)
                tiles.append((int(face), level, x, y, w, h))
                out.frames.append(np.concatenate([at[0], at[1] - at[0], at[2] - at[0], way]))
                out.begins.append((out.groups - w * h, w, h, fine + level, coarser))
                if face not in numbers:
                    numbers[int(face)] = numbers_of(f, shape.size, unit, spots)
    return tiles, numbers


class Points:
    def __init__(self):
        self.P, self.N, self.many, self.groups = [], [], [], 0
        self.frames, self.begins, self.blocks, self.bent = [], [], [], []

    def add(self, P, N, many):
        self.P.append(P.astype('f4'))
        self.N.append(N.astype('f4'))
        self.many.append(np.asarray(many, 'u1'))
        self.groups += len(many)


def begin(eyes):
    global TREE
    TREE = cKDTree(np.load(eyes))


def ask(given):
    """All points for one shape, and what they are for."""
    i, told = given
    shape, out = Shape(told, TREE, np.random.default_rng(i)), Points()
    shape.cache, copies = {}, []
    for copy in range(len(shape.M)):
        before = out.groups
        wants = copy_points(shape, copy, out)
        copies.append((before, wants.astype('u1'), out.groups, *tile_points(shape, copy, out)))
    M, low, high = shape.M, shape.low, shape.high
    about = dict(
        marks=told['marks'], many=shape.many, size=shape.size, low=low, high=high, kinds=shape.kinds, less=shape.less,
        at=(shape.at / shape.size).astype('f4'), way=(shape.way * shape.size).astype('f4'), M=M.astype('f4'),
        known=np.stack([moved(m, low + MARK * (high - low)) for m in M]).astype('f4'), faces=len(shape.faces), copies=copies,
    )
    about['bent'] = [corners_of(shape, f) for f in shape.faces[:shape.bent]]
    blocks = np.concatenate(out.blocks)
    return about, np.concatenate(out.P), np.concatenate(out.N), np.concatenate(out.many), out.frames, out.begins, blocks, out.bent


def corners_of(shape, face):
    """What the page is told of the corners of a bent face: places as the shape has them, ways, and how far
    round each lies."""
    i, first = np.unique(shape.I[face['j']], return_index=True)
    round_ = face['uv'][..., 0].ravel()[first] / face['wide'][0] if face['rolled'] else np.zeros(len(i))
    # On a ring the end is the beginning.
    return dict(place=shape.told['P'][i].astype('f4'), way=shape.told['N'][i], round=round_ % 1 if face['round'] else round_)


def main(source, eyes, folder):
    start, plan, parts = time.time(), [], []
    groups, points, frames, begins, blocks, bent = 0, 0, [], [], [], []
    with Pool(4, begin, [eyes]) as pool:
        for i, (about, P, N, many, f, b, own, round_) in enumerate(pool.imap(ask, enumerate(shapes(source)))):
            about['copies'] = [(a + groups, wants, b_ + groups, *rest) for a, wants, b_, *rest in about['copies']]
            bent += [(a + len(frames), grid) for a, grid in round_]
            frames += f
            begins += [(a + groups, *rest) for a, *rest in b]
            own[:, 0] += groups
            blocks.append(own)
            groups, points = groups + len(many), points + len(P)
            parts.append((P, N, many))
            plan.append(about)
            if len(P) > 5e5:
                print(about['marks'][0]['name'], len(about['copies']), 'copies', len(P) / 1e6, 'M points,', about['many'], 'samples,', about['faces'], 'faces')
            if i % 200 == 199:
                print(f'{time.time() - start:.0f} s: {i + 1} shapes, {points / 1e6:.2f} M points', flush=True)
    P, N, many = (np.concatenate([p[k] for p in parts]) for k in range(3))
    np.savez(f'{folder}/points.npz', position=P, normal=N, many=many,
             frames=np.array(frames, 'f4').reshape(-1, 12), begins=np.array(begins, 'i8').reshape(-1, 5), blocks=np.concatenate(blocks),
             bent=np.array([a for a, _ in bent], 'i8'), grids=np.concatenate([g.reshape(-1, 6) for _, g in bent] or [np.zeros((0, 6), 'f4')]))
    pickle.dump(plan, open(f'{folder}/plan.pkl', 'wb'))
    levels = np.bincount([b[3] for b in begins], minlength=5)
    print(f'{time.time() - start:.0f} s: {len(plan)} shapes, {sum(len(s["copies"]) for s in plan)} copies,'
          f' {len(P) / 1e6:.2f} M points for {groups / 1e6:.2f} M numbers, tiles of each fineness {levels.tolist()}')


if __name__ == '__main__':
    main(*sys.argv[1:4])
