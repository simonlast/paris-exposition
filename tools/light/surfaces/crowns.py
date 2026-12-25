"""The light that reaches the leaves of each tree, in a small block of cells in the space of the tree itself.

    python3 tools/light/surfaces/crowns.py <eyes.npy> <folder> --square=<x>,<z>,<side>     the trees of a square
    python3 tools/light/surfaces/crowns.py join <file> <folder> ...                         all in one file

A leaf knows how deep it hangs in its own crown towards the sun (`beam` in src/plants/treeCrown.ts). So a cell
says how much of the sun gets past everything else. All other light, of the sky, thrown back, and let through by
other leaves, comes whole, as what a leaf there takes on both its sides. src/light/crowns.ts reads the file.
"""
import gzip
import json
import os
import subprocess
import sys

import numpy as np
from scipy.ndimage import distance_transform_edt

GRID = np.array([8, 6, 8])
# So many leaves of a cell are asked, with so many rays each.
LEAVES, RAYS, SUNS = 6, 32, 24
# Light is kept as a logarithm: this many stops below 1, of so many.
DARK, STOPS = 9.0, 12.0


def begun(L):
    """Of each form its box, and for each cell some leaves with their middle and the way they face."""
    rng, forms = np.random.default_rng(1), []
    for tree in L.info['trees']:
        P, N = [], []
        for V, F in ((L.corners(s), L.faces(s)) for s in tree['leaves']):
            a, b, c = (V[F[:, k]] for k in range(3))
            P.append((a + b + c) / 3)
            N.append(np.cross(b - a, c - a))
        P, N = np.concatenate(P), np.concatenate(N)
        low, high = P.min(0) - .15, P.max(0) + .15
        cell = np.minimum(((P - low) / (high - low) * GRID).astype(int), GRID - 1) @ [GRID[1] * GRID[2], GRID[2], 1]
        # Chance orders them, and then the first of each cell are taken.
        order = rng.permutation(len(P))
        order = order[np.argsort(cell[order], kind='stable')]
        first = np.searchsorted(cell[order], np.arange(GRID.prod()))
        many = np.minimum(np.bincount(cell, minlength=GRID.prod()), LEAVES)
        take = np.concatenate([order[f:f + n] for f, n in zip(first, many)])
        forms.append(dict(low=low, high=high, P=P[take], N=N[take], cell=np.repeat(np.arange(GRID.prod()), many)))
    return forms


def way_out(form, M, sun):
    """How far it is from the middle of each cell to the rim of the crown, towards the sun. As `vExit` has it."""
    g = np.stack(np.meshgrid(*[(np.arange(n) + .5) / n * 2 - 1 for n in GRID], indexing='ij'), -1).reshape(-1, 3)
    half, middle = (form['high'] - form['low']) / 2, (form['high'] + form['low']) / 2
    girth = half * 1.05
    onward = np.linalg.solve(M[:, :3], sun) / girth
    inside = g * half / girth
    a, b = onward @ onward, inside @ onward
    out = np.sqrt(np.maximum(0, b * b - a * ((inside**2).sum(1) - 1))) - b
    return (g * half + middle) @ M[:, :3].T + M[:, 3], np.maximum(0, out / a) + 1.5


def main(eyes, folder):
    from trace import LEAVES as MOST, LUMA, SAY, SKY, SUN, cKDTree, fair, light, mi, photo, sky

    from finish import LEAF, LEAVES as THROUGH

    walk = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))
    sun = np.asarray(walk['sun'])
    L = fair.Lists()
    told = photo.option('square', '')
    around = told.startswith('round:')
    x, z, side = map(float, told.removeprefix('round:').split(','))
    trees = []
    for f, tree in enumerate(L.info['trees']):
        for row in tree['places']:
            M = np.array(row[:16], 'f8').reshape(4, 4).T[:3]
            if (x <= M[0, 3] < x + side and z <= M[2, 3] < z + side) != around:
                trees.append((f, M, row[17]))
    if not trees:
        return print('No trees')
    forms, half = begun(L), side / 2**.5
    beside = cKDTree(np.load(eyes)[:, [0, 2]]).query([x + side / 2, z + side / 2])[0] < half + 40
    near = half + 15 if beside and side < 100 else 0
    solid, panes, store = fair.load([x + side / 2, 1.6, z + side / 2], near=near, mid=max(near, half) + 60, whole=max(near, half) + 90, bends=4, most=MOST)
    at = light.Place(solid, panes, store, sky(walk['sun'], walk['cloud']), walk['sun'], np.radians(.2666))
    cells = GRID.prod()
    blocks = np.zeros((len(trees), cells, 4), 'u1')
    for part in np.array_split(np.arange(len(trees)), -(-len(trees) // 150)):
        P, N, to, spots, ways = [], [], [], [], []
        for k, t in enumerate(part):
            f, M, habit = trees[t]
            form = forms[f]
            P.append(fair.bent(form['P'], habit) @ M[:, :3].T + M[:, 3])
            n = form['N'] @ np.linalg.inv(M[:, :3])
            N.append(n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None])
            to.append(form['cell'] + k * cells)
            p, way = way_out(form, M, sun)
            spots.append(p)
            ways.append(way)
        P, N, to, spots, ways = (np.concatenate(a) for a in (P, N, to, spots, ways))
        got = light.gather(at, P.astype('f4'), N.astype('f4'), np.broadcast_to(np.float32(THROUGH), P.shape), RAYS, seed=int(part[0]) + 1)
        back = got[2] * SUN
        E = got[0] * SKY + (back + (back @ LUMA)[:, None]) / 2
        many = np.bincount(to, minlength=len(part) * cells)
        E = np.stack([np.bincount(to, E[:, c], len(many)) for c in range(3)], -1) / np.maximum(many, 1)[:, None]
        # The sun beyond the crown, from places all through a cell.
        rng = np.random.default_rng(int(part[0]))
        o = np.repeat(spots, SUNS, 0) + rng.uniform(-.5, .5, (len(spots) * SUNS, 3)) + np.repeat(ways, SUNS)[:, None] * sun
        s = at.towards_sun(mi.Point2f(rng.random((2, len(o))).astype('f4')))
        own = np.array(at.sunlit(mi.Point3f(o.T.astype('f4')), s, mi.Bool(True))).reshape(-1, SUNS).mean(1)
        code = np.log2(np.maximum(E, 2**-DARK)).reshape(len(part), *GRID, 3)
        # A cell without leaves has the light of the nearest that has some, for those that sway into it.
        for k, has in enumerate((many > 0).reshape(len(part), *GRID)):
            code[k] = code[k][tuple(distance_transform_edt(~has, return_distances=False, return_indices=True))]
        blocks[part, :, :3] = np.rint(np.clip((code + DARK) / STOPS, 0, 1) * 255).reshape(len(part), cells, 3)
        blocks[part, :, 3] = np.rint(own.reshape(len(part), cells) * 255)
    print(len(trees), 'trees, light', np.round(np.percentile(2 ** (blocks[..., 1] / 255 * STOPS - DARK), [10, 50, 90]), 3), 'sun beyond', round(blocks[..., 3].mean() / 255, 2))
    os.makedirs(folder, exist_ok=True)
    np.savez(f'{folder}/crowns.npz', at=np.array([M[[0, 2], 3] for _, M, _ in trees]), blocks=blocks,
             boxes=np.array([[*f['low'], *f['high']] for f in forms], 'f4'), names=[t['form'] for t in L.info['trees']])


def join(file, *folders):
    parts = [np.load(f'{f}/crowns.npz') for f in folders if os.path.exists(f'{f}/crowns.npz')]
    at, blocks = (np.concatenate([p[k] for p in parts]) for k in ('at', 'blocks'))
    names, boxes = parts[0]['names'], parts[0]['boxes']
    head = np.array([len(at), len(names), *GRID], '<i4')
    # Each of the four numbers of all cells by itself packs a third smaller.
    raw = head.tobytes() + names.astype('<i4').tobytes() + boxes.astype('<f4').tobytes() + np.rint(at * 100).astype('<i4').tobytes()
    raw += np.ascontiguousarray(blocks.transpose(2, 0, 1)).tobytes()
    with open(file, 'wb') as out:
        out.write(gzip.compress(raw, 9, mtime=0))
    print(len(at), 'trees', round(os.path.getsize(file) / 1e6, 2), 'MB')


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    join(*given[1:]) if given[0] == 'join' else main(*given)
