"""Path trace the light that should reach every pixel of the captured views.

Run node tools/bounce.mjs and node tools/light/capture.mjs first, then
  python3 tools/light/reference.py [view ...] [--paths=64] [--live=DIR] [--out=DIR]
Needs numpy, scipy and embreex. Points and paint come from the live frame, so
the only difference left is light. Rays meet every triangle of the site, and
follow six bounces. Sun and sky are the same as in tools/bounce.py.
"""
import json, multiprocessing as mp, os, sys, time
import numpy as np

sys.path.insert(0, 'tools')
import embreeMesh

opt = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))
views = [a for a in sys.argv[1:] if not a.startswith('--')] or list(json.load(open('tools/light/views.json')))
live, out = opt.get('live', '.test/light/live'), opt.get('out', '.test/light/reference')
PATHS, STEP, BOUNCES = int(opt.get('paths', 64)), int(opt.get('step', 2)), 6
os.makedirs(out, exist_ok=True)
grid = json.load(open('src/baked/bounceGrid.json'))
info = json.load(open('.test/bounce/scene.json'))
sun_dir = np.array(info['sun'], 'f4')
SUN, SKY = np.array(grid['sun'], 'f4'), np.array(grid['sky'], 'f4')
tris = np.memmap('.test/bounce/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
albedo = np.memmap('.test/bounce/colours.bin', 'u1', 'r').reshape(-1, 3)
leaf = np.memmap('.test/bounce/leaves.bin', 'u1', 'r')
# As in tools/bounce.py: leaves, then leaded glass.
PASS = np.array([[0, 0, 0], [1.1, 1.3, 0.6], [1, 1, 1]], 'f4')
scene = embreeMesh.open_scene(tris)
scene.run(np.zeros((1, 3), 'f4'), np.array([[0, 1, 0]], 'f4'), query='OCCLUDED')
side = np.cross(sun_dir, [0, 1, 0]).astype('f4')
side /= np.linalg.norm(side)
rise = np.cross(side, sun_dir).astype('f4')


def sky(d):
    # The live light treats the clear sky as brighter around the sun.
    return SKY / np.pi * (1 + 0.51 * (d @ sun_dir))[:, None]


def sun(p, n, rng):
    """Sunlight reaching p, with the soft edge of a disc half a degree wide."""
    lit = n @ sun_dir
    e = np.zeros(len(p), 'f4')
    k = np.flatnonzero(lit > 0)
    if len(k):
        r, a = 0.00465 * np.sqrt(rng.random(len(k), 'f4')), 6.2832 * rng.random(len(k), 'f4')
        d = sun_dir + (r * np.cos(a))[:, None] * side + (r * np.sin(a))[:, None] * rise
        blocked = scene.run(p[k], d.astype('f4'), query='OCCLUDED')
        e[k] = np.where(blocked >= 0, 0, lit[k])
    return e


def scatter(n, rng):
    u, a = rng.random(len(n), 'f4'), 6.2832 * rng.random(len(n), 'f4')
    z = 1 - 2 * rng.random(len(n), 'f4')
    s = np.sqrt(np.maximum(0, 1 - z * z))
    d = n + np.stack([s * np.cos(a), s * np.sin(a), z], 1)
    return (d / np.maximum(1e-6, np.linalg.norm(d, axis=1))[:, None]).astype('f4')


def trace(job):
    p, n, seed, paths = job
    rng = np.random.default_rng(seed)
    direct = np.zeros(len(p), 'f4')
    total = np.zeros((len(p), 3), 'f4')
    for _ in range(paths):
        direct += sun(p, n, rng)
        q, m, who = p, n, np.arange(len(p))
        weight = np.ones((len(p), 3), 'f4')
        for bounce in range(BOUNCES):
            d = scatter(m, rng)
            hit = scene.run(q, d, output=1)
            prim, far = hit['primID'], hit['tfar']
            miss = prim < 0
            up = miss & (d[:, 1] > 0)
            np.add.at(total, who[up], weight[up] * sky(d[up]) * np.pi)
            low = miss & ~up
            total[who[low]] += weight[low] * 0.35 * (SUN * sun_dir[1] + SKY)
            k = np.flatnonzero(~miss)
            if not len(k):
                break
            prim, d = prim[k], d[k]
            t = tris[prim]
            m = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
            m /= np.maximum(1e-12, np.linalg.norm(m, axis=1))[:, None]
            m[(m * d).sum(1) > 0] *= -1
            q = q[k] + d * far[k, None]
            who = who[k]
            paint = albedo[prim].astype('f4') / 255
            # Leaves send part of the light on through.
            green = leaf[prim] > 0
            through = green & (rng.random(len(k)) < 0.5)
            paint = np.where(green[:, None], paint * 2, paint)
            paint = np.where(through[:, None], paint * PASS[leaf[prim]], paint)
            m = np.where(through[:, None], -m, m).astype('f4')
            q = (q + 0.012 * m).astype('f4')
            weight = weight[k] * paint
            total[who] += weight * SUN * sun(q, m, rng)[:, None]
            if bounce > 1:
                keep = np.clip(weight.max(1) * 1.5, 0.05, 1)
                live_on = rng.random(len(k)) < keep
                q, m, who = q[live_on], m[live_on], who[live_on]
                weight = weight[live_on] / keep[live_on, None]
                if not len(q):
                    break
    return direct / paths, total / paths


def smooth(e, depth, n, good):
    """Average neighbours on the same surface. Light changes slowly in shade."""
    for reach in (1, 2, 4):
        acc, w = e.copy() * good[..., None], good.astype('f4')
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):
            s = (dy * reach, dx * reach)
            z, m = np.roll(depth, s, (0, 1)), np.roll(n, s, (0, 1))
            v = np.exp(-np.abs(z - depth) / (0.02 * depth + 0.02)) * np.clip((n * m).sum(-1), 0, 1) ** 24
            v *= np.roll(good, s, (0, 1))
            acc += np.roll(e, s, (0, 1)) * v[..., None]
            w += v
        e = acc / np.maximum(w, 1e-6)[..., None]
    return e


def load(folder, name):
    meta = json.load(open(f'{folder}/{name}.json'))
    shape = (meta['height'], meta['width'], 4)
    # The first row read back from the renderer is the bottom one.
    read = lambda k: np.fromfile(f'{folder}/{name}-{k}.bin', 'f4').reshape(shape)[::-1]
    return meta, {k: np.nan_to_num(read(k)) for k in ('radiance', 'paint', 'direct', 'indirect', 'place')}


def points(meta, place):
    h, w = place.shape[:2]
    m, u = np.array(meta['world']).reshape(4, 4).T, np.array(meta['unproject']).reshape(4, 4).T
    x, y = (np.arange(w) + 0.5) / w * 2 - 1, 1 - (np.arange(h) + 0.5) / h * 2
    d = np.stack([u[0, 0] * x[None] + u[0, 3] + 0 * y[:, None], u[1, 1] * y[:, None] + u[1, 3] + 0 * x[None], -np.ones((h, w))], -1)
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    d = d @ m[:3, :3].T
    n = place[..., :3] / np.maximum(1e-6, np.linalg.norm(place[..., :3], axis=-1, keepdims=True))
    n = np.where(((n * d).sum(-1) > 0)[..., None], -n, n)
    return np.array(meta['eye']) + d * place[..., 3:], n


if __name__ == '__main__':
    with mp.get_context('fork').Pool(4) as pool:
        for name in views:
            start = time.time()
            meta, f = load(live, name)
            f = {k: v[STEP // 2 :: STEP, STEP // 2 :: STEP] for k, v in f.items()} if STEP > 1 else f
            full = load(live, name)[1]['place']
            p, n = points(meta, full)
            p, n = (a[STEP // 2 :: STEP, STEP // 2 :: STEP] for a in (p, n))
            depth = f['place'][..., 3]
            good = (f['paint'][..., 3] == 77) & (depth > 0) & (depth < 400)
            at = (p + n * (0.012 + 0.0004 * depth[..., None]))[good].astype('f4')
            facing = n[good].astype('f4')
            order = np.arange(len(at))
            chunks = np.array_split(order, max(1, len(at) // 3000))
            done = pool.map(trace, [(at[c], facing[c], i, PATHS) for i, c in enumerate(chunks)], chunksize=1)
            direct = np.zeros(good.shape + (1,), 'f4')
            indirect = np.zeros(good.shape + (3,), 'f4')
            direct[good] = np.concatenate([d[0] for d in done])[:, None]
            indirect[good] = np.concatenate([d[1] for d in done])
            indirect = smooth(indirect, depth, n, good)
            np.savez(f'{out}/{name}.npz', direct=direct[..., 0].astype('f2'), indirect=indirect.astype('f2'), good=good)
            a, b = f['indirect'][..., :3][good], indirect[good]
            print(f'{name:16} live/true indirect {np.median(a.mean(1) / b.mean(1).clip(1e-3)):.2f}  colour {np.round(a.mean(0) / b.mean(0), 2)}  {time.time() - start:.0f}s', flush=True)
