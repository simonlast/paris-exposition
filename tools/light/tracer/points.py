"""Light on any points of the fair in the walk's morning, for the store that surfaces keep.

    python3 tools/light/tracer/points.py <in.npz> <out.npz> [--rays=256] [--seed=0]

In: `position` and `normal`, on the true faces, `tangent` if the frame matters, and `rays` if points need
rays of a number of their own (use few different numbers). Points within some sixty metres go together. Out, for each point and with the colours of src/light/look.ts still to be laid on:
  sky, sun        what arrives from the sky and lamps, and thrown back from the sun, as four weights in the
                  frame of the point: 1, x (tangent), y (bitangent), z (normal). Each is a mean over
                  directions spread by the cosine, so the first is the light on a plain matt face.
  seen            how much of the sun's disc is seen
  tangent, bitangent    the frame
  stray           how far the first weight of the sky, `seen` times the cosine, and that of the sun stray by chance
Run it again with another seed, and the mean of both is truer. Nothing is cleaned.
"""
import json
import subprocess
import sys
import time

import numpy as np

import photo  # noqa: F401  chooses the kind of Mitsuba

import mitsuba as mi  # isort: skip
import fair
import light
from sky import sky

SAY = """
import { parisLight } from './src/light/parisLight.ts'
import { walkWeather } from './src/light/look.ts'
console.log(JSON.stringify({ sun: parisLight('walk').sun.toArray(), cloud: walkWeather.cloud }))
"""


def main(source, target):
    start = time.time()
    given = np.load(source)
    P, N = given['position'].astype('f4'), given['normal'].astype('f4')
    N = N / np.linalg.norm(N, axis=1)[:, None]
    middle = (P.min(0) + P.max(0)) / 2
    reach = float(np.linalg.norm(P - middle, axis=1).max())
    solid, panes, store = fair.load(middle, near=30 + reach, mid=120 + reach, whole=120 + reach)
    walk = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))
    at = light.Place(solid, panes, store, sky(walk['sun'], walk['cloud']), walk['sun'], np.radians(0.2666))
    seed = int(photo.option('seed', 0))
    rays = given['rays'].astype('i4') if 'rays' in given else np.full(len(P), int(photo.option('rays', 256)))
    # Neighbours together, so that rays that lie side by side go the same way.
    order = np.lexsort((*np.floor(P / 2).T, rays))
    parts = []
    for some in np.split(order, np.flatnonzero(np.diff(rays[order])) + 1):
        for k in np.array_split(some, max(1, len(some) // 1_000_000)):
            parts.append(light.gather(at, P[k], N[k], np.zeros((len(k), 3), 'f4'), int(rays[k[0]]), seed, basis=True))
    back = np.argsort(order)
    join = lambda pick: np.concatenate([pick(*p) for p in parts])[back]
    weights = join(lambda out, w: w)
    frame = mi.Frame3f(mi.Normal3f(N.T))
    T, B = np.array(frame.s).T, np.array(frame.t).T
    if 'tangent' in given:
        own = given['tangent'].astype('f4')
        own -= N * (own * N).sum(1)[:, None]
        own /= np.maximum(np.linalg.norm(own, axis=1), 1e-9)[:, None]
        side = np.cross(N, own)
        x, y = weights[:, :, 1].copy(), weights[:, :, 2].copy()
        turn = lambda v: ((v * T).sum(1)[:, None, None], (v * B).sum(1)[:, None, None])
        for i, v in ((1, own), (2, side)):
            a, b = turn(v)
            weights[:, :, i] = a * x + b * y
        T, B = own, side
    facing = np.maximum(N @ np.asarray(walk['sun'], 'f4'), 0)
    seen = join(lambda out, w: out[1])[:, 0] / np.maximum(facing, 1e-3)
    np.savez(
        target, sky=weights[:, 0], sun=weights[:, 1], seen=np.clip(seen, 0, 1).astype('f4'), tangent=T, bitangent=B,
        stray=join(lambda out, w: np.stack(out[3:], 1)), rays=rays, seed=seed,
    )
    print(len(P), f'points, {rays.mean():.0f} rays, {time.time() - start:.0f} s')


if __name__ == '__main__':
    main(*[a for a in sys.argv[1:] if not a.startswith('--')])
