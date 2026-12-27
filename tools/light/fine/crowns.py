"""How much of the sun gets past everything else to the leaves of each tree: python3 crowns.py OUT [X Z]

A leaf knows its own crown (`beam` in src/plants/treeCrown.ts). What stands outside it, other crowns and
buildings, changes slowly from leaf to leaf, so a grid of a few cells for each tree says it, in the
space of the tree itself. The rays start where they leave the crown, as `vExit` does.
"""
import gzip
import json
import multiprocessing as mp
import os
import sys
import time

import numpy as np

import common as C
from common import S, rise, side
from square import near

GRID = np.array([12, 10, 12])
# The grid reaches this much past the crown, whose leaves sway and hang out.
WIDE = np.array([1.15, 1.1, 1.15])
RAYS = 24


def look(job):
    p, away, seed = job
    rng = np.random.default_rng(seed)
    e = np.zeros(len(p), 'f4')
    for _ in range(RAYS):
        r, b = 0.00465 * np.sqrt(rng.random(len(p))), 6.2832 * rng.random(len(p))
        d = S + (r * np.cos(b))[:, None] * side + (r * np.sin(b))[:, None] * rise
        from_ = p + (rng.random((len(p), 3)) - 0.5) * 0.5 + d * away[:, None]
        e += C.scene.run(from_.astype('f4'), d.astype('f4'), query='OCCLUDED') < 0
    return e / RAYS


def cells(crown, matrix):
    """The middles of a tree's cells in the world, and how far the crown reaches from there to the sun."""
    middle, radius, half = crown[:3]
    box = np.array([radius, half, radius]) * WIDE
    g = np.stack(np.meshgrid(*[(np.arange(n) + 0.5) / n * 2 - 1 for n in GRID], indexing='ij'), -1).reshape(-1, 3)
    local = g * box + [0, middle, 0]
    m = np.array(matrix).reshape(4, 4).T
    place, stretch = m[:3, :3], (m[:3, :3] ** 2).sum(0)
    girth = np.array([1.2 * radius, 1.1 * half, 1.2 * radius])
    inside, onward = (local - [0, middle, 0]) / girth, (S @ place) / stretch / girth
    a, b = onward @ onward, inside @ onward
    out = np.sqrt(np.maximum(0, b * b - a * ((inside**2).sum(1) - 1))) - b
    return local @ place.T + m[:3, 3], np.maximum(0, out / a) + 1.5


def main(out, *at):
    forms = json.load(open(os.environ.get('CROWNS', ''))) if 'CROWNS' in os.environ else C.info['crowns']
    trees = [(f, i, form['crown'], m) for f, form in enumerate(forms) for i, m in enumerate(form['trees'])]
    spot = np.array([[m[12], m[14]] for *_, m in trees])
    square = np.floor((spot - [-816, -800]) / 67.2).astype(int)
    result = {f: np.full((len(form['trees']), *GRID), 255, 'u1') for f, form in enumerate(forms)}
    for x, z in np.unique(square, axis=0):
        if at and (x, z) != tuple(map(int, at)):
            continue
        t = time.time()
        C.load(near(x, z, 160))
        mine = np.flatnonzero((square == [x, z]).all(1))
        p, away = (np.concatenate(v) for v in zip(*[cells(*trees[k][2:]) for k in mine]))
        with mp.get_context('fork').Pool(4) as pool:
            e = np.concatenate(pool.map(look, [(p[a : a + 20000], away[a : a + 20000], a) for a in range(0, len(p), 20000)], chunksize=1))
        for k, part in zip(mine, e.reshape(len(mine), -1)):
            result[trees[k][0]][trees[k][1]] = np.rint(part.reshape(GRID) * 255)
        print(x, z, len(mine), 'trees, sun', e.mean().round(2), round(time.time() - t), 's', flush=True)
    os.makedirs(out, exist_ok=True)
    # Read by src/renderer/crownSun.ts.
    at = np.rint(spot * 100).astype('<i4')
    sun = np.concatenate([result[f] for f in range(len(forms))])
    with open(f'{out}/crowns.fine', 'wb') as file:
        file.write(gzip.compress(np.int32([len(at)]).tobytes() + at.tobytes() + sun.tobytes(), 9, mtime=0))


if __name__ == '__main__':
    main(*sys.argv[1:])
