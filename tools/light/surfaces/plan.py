"""Chooses the points whose light the surfaces of a square keep.

    HAND=<shapes> ONLY=<x,z,x,z> node tools/makeLibrary.mjs
    python3 tools/light/surfaces/eyes.py ... and layout.py ...      once for the whole fair
    python3 tools/light/surfaces/plan.py <layout> <folder> [--square=<x>,<z>,<side>]

Writes `points.npz` for trace.py, and `plan.pkl` for pack.py, which says what each point is for. Every patch
of every copy is asked once, as finely as that copy needs it. Tiles are asked at each level by themselves.
Whatever has its middle in the square is the square's own. Tiles beside those are asked as well, so that a
picture has no seam where two squares meet.
"""
import os
import pickle
import sys
import time
from multiprocessing import Pool

import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

from demand import LEAST, TILE
from layout import Layout
from samples import PATCH, STEP, numbers_of
from shapes import moved, turned


class Square:
    """A part of the ground, or all of it. squares.py tells which there are. The last one of a fair is what
    lies round all others, told as `round:<x>,<z>,<side>`."""

    def __init__(self, told):
        self.low, self.high, self.round = np.full(2, -np.inf), np.full(2, np.inf), bool(told) and told.startswith('round:')
        if told:
            x, z, side = map(float, told.removeprefix('round:').split(','))
            self.low = np.array([x, z])
            self.high = self.low + side

    def has(self, p):
        q = p[..., [0, 2]]
        return ((q >= self.low) & (q < self.high)).all(-1) != self.round

    def far(self, p):
        """How far places are from it, in metres."""
        q = p[..., [0, 2]]
        if self.round:
            return np.zeros(q.shape[:-1])
        return np.linalg.norm(np.maximum(np.maximum(self.low - q, q - self.high), 0), axis=-1)


# A patch that is another square's.
NONE = 9


def copy_points(shape, copy, own, out):
    """Points for the samples of a copy. Returns the level that each of its own patches is asked at."""
    wants = np.full(shape.patches, NONE)
    wants[own] = shape.patch_wants(copy, own)
    M = shape.M[copy]
    for level in np.unique(wants[own]):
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
    use = np.where(ok[..., -1], ok.shape[-1] - 1, 0)[..., None, None]
    grid = np.concatenate([np.take_along_axis(a, use, 2)[:, :, 0] for a in (p, ways)], -1)
    there = ok[..., -1] | ok[..., 0]
    if not there.all():
        grid = grid[tuple(distance_transform_edt(~there, return_distances=False, return_indices=True))]
    return grid.astype('f4')


def tile_points(shape, copy, square, out):
    """Points for the pictures of a copy. Returns its tiles: face, level, x, y, spots along both, and whether
    they are the square's own. And the numbers of its faces."""
    M, tiles, numbers = shape.M[copy], [], {}
    for face, unit, spots, fine, wants in shape.pictures(copy, square):
        f = shape.faces[face]
        way = turned(M, (f['m'] * shape.size)[None])[0]
        parents = set()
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
            step = unit * 2**level
            places = np.minimum((np.array(names) + .5) * TILE, spots / 2**level) * step + f['lo']
            inside = square.has(moved(M, shape.place(f, places) / shape.size))
            own = {name for name, yes in zip(names, inside) if yes}
            # Beside them, and below them those that they are mixed from.
            use = own | parents | {(x + i, y + j) for x, y in own for i in (-1, 0, 1) for j in (-1, 0, 1)}
            names = [name for name in names if name in use]
            # And those that these are mixed from, up to the coarsest. Where one was missing the light of its
            # rim was drawn across, and large walls had clouds and steps.
            parents = {(x >> 1, y >> 1) for x, y in names}
            if not names:
                continue
            # Whether a coarser picture lies under this one.
            coarser = int(level + 1 < 5 - fine and spots.max() >= LEAST * 2 ** (level + 1))
            # What is rolled out lies about its line.
            du, dv = f['u'] * step[0] * (not f.get('rolled')), f['v'] * step[1]
            for (x, y), laid in zip(names, shape.tiles_at(face, unit, spots, level, names)):
                if laid is None:
                    continue
                w, h, p, ok, ways = laid
                if ways is None:
                    towards = np.broadcast_to(way, (ok.sum(), 3))
                else:
                    # The edges of the sun are looked for on the surface itself.
                    ways = turned(M, ways.reshape(-1, 3) * shape.size).reshape(p.shape)
                    out.bent.append((len(out.frames), grid_of(moved(M, p.reshape(-1, 3) / shape.size).reshape(p.shape), ways, ok)))
                    p, ok, ways = p[:, :, :-1], ok[..., :-1], ways[:, :, :-1]
                    towards = ways[ok]
                out.add(moved(M, p[ok] / shape.size), towards, ok.sum(-1).ravel())
                corner = shape.place(f, f['lo'] + np.array([x, y]) * TILE * step)
                at = moved(M, np.stack([corner, corner + du, corner + dv]) / shape.size)
                tiles.append((int(face), level, x, y, w, h, (x, y) in own))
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


def begin(home, told):
    global TREE, HOME, SQUARE
    TREE, HOME, SQUARE = cKDTree(np.load(f'{home}/eyes.npy')), Layout(home), Square(told)


def ask(i):
    """All points for one shape, and what they are for."""
    head = HOME.heads[i]
    near = np.flatnonzero(SQUARE.far(head['middle']) <= head['wide'])
    if not len(near):
        return
    shape, out, copies = None, Points(), []
    for copy in near:
        own = np.flatnonzero(SQUARE.has(moved(head['M'][copy], head['middles'])))
        if not len(own) and not head['faces']:
            continue
        if not shape:
            shape = HOME.shape(i, TREE)
            shape.cache = {}
        before = out.groups
        wants = copy_points(shape, copy, own, out)
        middle = out.groups
        tiles, numbers = tile_points(shape, copy, SQUARE, out)
        if len(own) or tiles:
            copies.append((int(copy), before, wants.astype('u1'), middle, tiles, numbers))
    if not copies:
        return
    about = dict(shape=i, copies=copies)
    return about, *(np.concatenate(a) if a else np.zeros(some) for a, some in ((out.P, (0, 3)), (out.N, (0, 3)), (out.many, 0))), \
        out.frames, out.begins, np.concatenate(out.blocks) if out.blocks else np.zeros((0, 4)), out.bent


def main(home, folder):
    told = next((a.split('=')[1] for a in sys.argv if a.startswith('--square=')), None)
    start, plan, parts = time.time(), [], []
    groups, points, frames, begins, blocks, bent = 0, 0, [], [], [], []
    os.makedirs(folder, exist_ok=True)
    with Pool(4, begin, [home, told]) as pool:
        for got in pool.imap(ask, range(len(Layout(home).heads))):
            if not got:
                continue
            about, P, N, many, f, b, own, round_ = got
            about['copies'] = [(c, a + groups, wants, b_ + groups, *rest) for c, a, wants, b_, *rest in about['copies']]
            bent += [(a + len(frames), grid) for a, grid in round_]
            frames += f
            begins += [(a + groups, *rest) for a, *rest in b]
            own[:, 0] += groups
            blocks.append(own)
            groups, points = groups + len(many), points + len(P)
            parts.append((P, N, many))
            plan.append(about)
    if not points:
        return print('Nothing stands there')
    P, N, many = (np.concatenate([p[k] for p in parts]) for k in range(3))
    np.savez(f'{folder}/points.npz', position=P, normal=N, many=many,
             frames=np.array(frames, 'f4').reshape(-1, 12), begins=np.array(begins, 'i8').reshape(-1, 5), blocks=np.concatenate(blocks),
             bent=np.array([a for a, _ in bent], 'i8'), grids=np.concatenate([g.reshape(-1, 6) for _, g in bent] or [np.zeros((0, 6), 'f4')]))
    pickle.dump(plan, open(f'{folder}/plan.pkl', 'wb'))
    sizes = np.array([(b[1] * b[2], b[3]) for b in begins]).reshape(-1, 2)
    print(f'{time.time() - start:.0f} s: {len(plan)} shapes, {sum(len(s["copies"]) for s in plan)} copies,'
          f' {len(P) / 1e6:.2f} M points for {groups / 1e6:.2f} M numbers, tiles of each fineness'
          f' {[f"{(sizes[:, 1] == e).sum()} with {sizes[sizes[:, 1] == e, 0].sum() / 1e6:.2f} M" for e in range(5)]}')


if __name__ == '__main__':
    main(*[a for a in sys.argv[1:] if not a.startswith('--')])
