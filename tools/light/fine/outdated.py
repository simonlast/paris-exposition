"""Which places need new light: python3 outdated.py STORE [PARTS PART]

Holds the store against light traced anew in the scene as it is now, at what is seen from walks. To compare
shapes is not enough: a new house across the street takes sky from a fence that nobody touched, and where such
old light meets new light, agree.py leaves stains. Prints each place and, for again.json, those that are off.
"""
import contextlib
import io
import json
import sys

import numpy as np

import common as C
import joints as J
from check import Store
from heal import SIZE, looks, outside, traced
from layers import ORIGIN, values
from seen import stands
from square import near

# Of the 36 parts of a place, those of which the middle one of all dots is this many stops off count.
OFF, DOTS = 0.2, 25


def parts_off(store, x, z):
    """How far new light lies above the store in each part of a place that is seen from a walk."""
    lo, rng = ORIGIN[[0, 2]] + np.array([x, z]) * SIZE, np.random.default_rng(5)
    kept = near(x, z, 160)
    if not len(kept):
        return []
    C.load(kept)
    C.stone = np.abs(C.albedo - np.array([0.36, 0.32, 0.26])).max(1) < 0.004
    eyes = stands(np.array([lo[0], 0, lo[1]]), np.array([lo[0] + SIZE, 0, lo[1] + SIZE]), 35)
    eyes = eyes[outside(eyes, rng)]
    if len(eyes) < 5:
        return []
    p, n, _ = (a[:9000].astype('f8') for a in looks(eyes, lo, lo + SIZE, rng, 40_000))
    a = J.asked(store, p, n, np.zeros(len(p), int))
    with contextlib.redirect_stdout(io.StringIO()):
        new = values(traced(p.astype('f4'), n.astype('f4'), 48)[0])[:, 1]
    known = a['tile'] >= 0
    miss, at = (new - J.read(store, a))[known], ((p[known][:, [0, 2]] - lo) / SIZE * 6).astype(int).clip(0, 5)
    part = at[:, 0] * 6 + at[:, 1]
    return [float(np.median(miss[part == i])) for i in range(36) if (part == i).sum() > DOTS]


def main(folder, parts=1, part=0):
    with open(f'{folder}/fine.json') as file:
        places = json.load(file)['traced']
    store, again = Store(folder), []
    for x, z in places[int(part) :: int(parts)]:
        off = parts_off(store, x, z)
        many = sum(abs(v) > OFF for v in off)
        print(x, z, f'from {min(off):.2f} to {max(off):.2f} stops, {many} of {len(off)} parts off' if off else 'not seen from a walk', flush=True)
        if many:
            again.append([x, z])
    print('again', json.dumps(again))


if __name__ == '__main__':
    main(*sys.argv[1:])
