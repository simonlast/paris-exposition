"""Where the eyes of a visitor can be: a metre apart on open ground.

    python3 tools/light/surfaces/eyes.py <folder> <x,z,x,z>        writes eyes.npy
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tracer'))
import photo  # noqa: E402, F401  chooses the kind of Mitsuba

import mitsuba as mi  # noqa: E402, isort: skip
import fair  # noqa: E402

EYE = 1.62


def main(folder, place):
    x0, z0, x1, z1 = map(float, place.split(','))
    reach = np.hypot(x1 - x0, z1 - z0) / 2 + 5
    solid, _, _ = fair.load([(x0 + x1) / 2, 1, (z0 + z1) / 2], near=1, mid=1, whole=reach)
    at = np.stack(np.meshgrid(np.arange(x0, x1 + .5), np.arange(z0, z1 + .5), indexing='ij'), -1).reshape(-1, 2)
    found = []
    # The esplanade and the bridge first, then the quays below. Nobody stands on the river.
    for start, low, high in ((2.6, -.8, 1.6), (-1.2, -4.6, -1.4)):
        o = np.stack([at[:, 0], np.full(len(at), start), at[:, 1]]).astype('f4')
        si = solid.ray_intersect(mi.Ray3f(mi.Point3f(o), mi.Vector3f(0, -1, 0)))
        y = start - np.array(si.t)
        ok = np.isfinite(y) & (y > low) & (y < high)
        found.append(np.stack([at[ok, 0], y[ok] + EYE, at[ok, 1]], 1))
    out = np.concatenate(found)
    os.makedirs(folder, exist_ok=True)
    np.save(f'{folder}/eyes.npy', out)
    print(len(out), 'places to stand, heights', np.percentile(out[:, 1], [0, 50, 100]).round(2))


if __name__ == '__main__':
    main(*sys.argv[1:3])
