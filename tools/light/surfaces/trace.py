"""Traces the points that plan.py chose, and the edges of the sun on the pictures of flat faces.

    node tools/fair.mjs                                       the fair, once
    python3 tools/light/surfaces/trace.py <folder> [--rays=128]

Writes `light.npz` beside `points.npz`. For each number that is kept: the light with the colours of the
look, where it comes from, how much of the sun is seen, how far the light strays by chance, and how much of
its places lies in the open. `masks` has the sun in quarters of a spot for tiles that an edge of it crosses.
"""
import json
import os
import subprocess
import sys
import time

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tracer'))
import photo  # noqa: E402  chooses the kind of Mitsuba

import drjit as dr  # noqa: E402, isort: skip
import mitsuba as mi  # noqa: E402, isort: skip
import fair  # noqa: E402
import light  # noqa: E402
from points import SAY  # noqa: E402
from sky import sky  # noqa: E402

LUMA = np.array([.2126, .7152, .0722])
# The colours of the walk's sun and sky as `dayLight` in src/look.ts gives them.
SUN, SKY = np.array([5.312, 4.639, 3.679]), np.array([.909, 1., 1.172])
SOME = 500_000


def coloured(at_sky, at_sun):
    """What ground and walls throw back keeps half of its colour, as on the plates of 1925."""
    back = at_sun * SUN
    return at_sky * SKY + (back + (back @ LUMA)[..., None]) / 2


def free(at, P, N, rays=16):
    """How far a point is from being shut in: nought if all round it something stands within half a metre."""
    n = len(P)
    who = dr.repeat(dr.arange(mi.UInt32, n), rays)
    p, m = dr.gather(mi.Point3f, mi.Point3f(P.T), who), dr.gather(mi.Normal3f, mi.Normal3f(N.T), who)
    r = light.fresh(n * rays).next_2d()
    r.x = (dr.arange(mi.UInt32, n * rays) % rays + r.x) / rays
    d = mi.Frame3f(m).to_world(mi.warp.square_to_uniform_hemisphere(r))
    ray = mi.Ray3f(p + m * 3e-3, d)
    ray.maxt = 0.6
    si = at.solid.ray_intersect(ray, mi.RayFlags.Minimal, coherent=False, active=True)
    t = dr.select(si.is_valid(), si.t, 0.6)
    far = np.array(dr.block_reduce(dr.ReduceOp.Max, t, rays))
    clear = np.array(dr.block_reduce(dr.ReduceOp.Add, dr.minimum(t / 0.05, 1), rays)) / rays
    return np.where(far < 0.55, 0.01, np.maximum(clear, 0.02)).astype('f4')


def sunlit(at, P, N, rays=16):
    who = dr.repeat(dr.arange(mi.UInt32, len(P)), rays)
    n = mi.Normal3f(N.T)
    p = light.at_surface(at, mi.Point3f(P.T), n, mi.Bool(True))
    s = at.towards_sun(light.fresh(len(P) * rays).next_2d())
    m = dr.gather(mi.Normal3f, n, who)
    seen = at.sunlit(dr.gather(mi.Point3f, p, who) + m * 3e-3, s, dr.dot(m, s) > 0)
    return np.array(dr.block_reduce(dr.ReduceOp.Add, seen, rays)) / rays


def edges(at, frames, begins, seen, weight, places, sun):
    """The sun in quarters of a spot, for tiles where it is neither all there nor all gone."""
    names, masks = [], []
    rng = np.random.default_rng(5)
    P, N, sizes = [], [], []

    def go():
        if P:
            got = sunlit(at, np.concatenate(P).astype('f4'), np.concatenate(N).astype('f4'))
            to = 0
            for w, h in sizes:
                masks.append(np.round(255 * got[to:to + w * h]).astype('u1').reshape(w, h))
                to += w * h
        P.clear(), N.clear(), sizes.clear()

    for i, (first, w, h, level) in enumerate(begins):
        k = slice(first, first + w * h)
        own = seen[k][weight[k] > .3]
        way = frames[i, 9:]
        if level > 3 or w < 2 or h < 2 or not len(own) or way @ sun < .02 or np.ptp(own) < .1:
            continue
        W, H = 4 * (w - 1), 4 * (h - 1)
        x, y = np.meshgrid(np.arange(W), np.arange(H), indexing='ij')
        x, y = (x + rng.random(x.shape)) / 4, (y + rng.random(y.shape)) / 4
        p = frames[i, :3] + x[..., None] * frames[i, 3:6] + y[..., None] * frames[i, 6:9]
        # On the real surface, which can lie off the plane by some millimetres.
        off = ((places[k] - frames[i, :3]) @ way).reshape(w, h)
        p = p + off[x.astype(int), y.astype(int)][..., None] * way
        P.append(p.reshape(-1, 3)), N.append(np.broadcast_to(way, (W * H, 3))), sizes.append((W, H)), names.append(i)
        if sum(map(len, P)) > 1_000_000:
            go()
    go()
    return names, masks


def main(folder):
    start = time.time()
    say = lambda *a: print(f'{time.time() - start:.0f} s:', *a, flush=True)
    given = np.load(f'{folder}/points.npz')
    P, N, many = given['position'], given['normal'], given['many']
    N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    eyes = np.load(f'{folder}/eyes.npy')
    middle, near = (eyes.min(0) + eyes.max(0)) / 2, float(photo.option('near', 45))
    solid, panes, store = fair.load(middle, near=near, mid=near + 90, whole=near + 90, say=say)
    walk = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))
    at = light.Place(solid, panes, store, sky(walk['sun'], walk['cloud']), walk['sun'], np.radians(0.2666))
    say('scene ready,', len(P), 'points')
    rays = int(photo.option('rays', 128))
    # Which number each point is for.
    of = np.repeat(np.arange(len(many)), many)
    total = {k: np.zeros((len(many), n)) for k, n in dict(light=3, way=3, sun=1, weight=1, plain=1, stray=1, place=3).items()}
    order = np.lexsort(np.floor(P / 2).T)
    for i, k in enumerate(np.array_split(order, max(1, round(len(P) / SOME)))):
        n = N[k]
        out, w = light.gather(at, P[k], n, np.zeros((len(k), 3), 'f4'), rays, seed=i + 1, basis=True)
        frame = mi.Frame3f(mi.Normal3f(n.T))
        E = coloured(w[:, 0], w[:, 1])
        bright = E @ LUMA
        way = (bright[:, 1, None] * np.array(frame.s).T + bright[:, 2, None] * np.array(frame.t).T)
        way /= np.maximum(bright[:, 0], 1e-6)[:, None]
        facing = n @ np.asarray(walk['sun'])
        seen = np.where(facing > 1e-3, out[1][:, 0] / np.maximum(facing, 1e-3), 0)
        open_ = free(at, P[k], n)
        parts = dict(light=E[:, 0], way=way, sun=np.clip(seen, 0, 1), weight=1, stray=(out[3] ** 2 + (out[5] * 4.6) ** 2), place=P[k])
        for name, v in parts.items():
            v = np.broadcast_to(np.asarray(v, 'f8').reshape(len(v), -1) if np.ndim(v) else v, (len(k), total[name].shape[1]))
            for c in range(v.shape[1]):
                total[name][:, c] += np.bincount(of[k], v[:, c] * open_, len(many))
        total['plain'][:, 0] += np.bincount(of[k], minlength=len(many))
        say(f'{i + 1} of {max(1, round(len(P) / SOME))} parts')
    weight = np.maximum(total['weight'], 1e-9)
    done = {k: (total[k] / weight).astype('f4') for k in ('light', 'way', 'sun', 'place')}
    done['stray'] = (np.sqrt(total['stray'] / weight / np.maximum(total['plain'], 1))).astype('f4')[:, 0]
    done['open'] = (total['weight'] / np.maximum(total['plain'], 1)).astype('f4')[:, 0]
    done['sun'] = done['sun'][:, 0]
    np.savez(f'{folder}/light.npz', **done)
    names, masks = edges(at, given['frames'], given['begins'], done['sun'], done['open'], done['place'], np.asarray(walk['sun']))
    np.savez(f'{folder}/masks.npz', names=np.array(names, 'i8'), sizes=np.array([m.shape for m in masks], 'i8').reshape(-1, 2),
             dots=np.concatenate([m.ravel() for m in masks]) if masks else np.zeros(0, 'u1'))
    say(f'{len(masks)} of {len(given["begins"])} tiles have an edge of the sun')


if __name__ == '__main__':
    main(next(a for a in sys.argv[1:] if not a.startswith('--')))
