"""Light on the surfaces of one place, sun and sky apart, traced from any points.
Paths given on the command line count from the root of the repo."""
import json, multiprocessing as mp, os, sys, time
import numpy as np
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); sys.path.insert(0, 'tools')
import embreeMesh
SRC = os.environ.get('SCENE', '.test/bounce')
grid = json.load(open('src/baked/bounceGrid.json'))
info = json.load(open(SRC + '/scene.json'))
S = np.array(info['sun'], 'f4')
SUN, SKY = np.array(grid['sun'], 'f4'), np.array(grid['sky'], 'f4')
PASS = np.array([[0, 0, 0], [1.1, 1.3, .6], [1, 1, 1], [0, 0, 0]], 'f4')
side = np.cross(S, [0, 1, 0]).astype('f4'); side /= np.linalg.norm(side)
rise = np.cross(side, S).astype('f4')
BOUNCES = 6
# A lamp is as bright as it is drawn. The bounces count in the light of the walk's sun (look.py), so this is
# what a lamp of paint 1 is worth against that, as in tools/bounce.py.
LAMP = (np.pi / (1.23 * SKY @ [.2126, .7152, .0722]) / np.array([5.312, 4.639, 3.679])).astype('f4')
# Our crowns are drawn with 9 square metres of leaf over each of ground, and the shade under
# them came out nearly black. On A46147S and A46201 the ground of the groves shows clearly, so
# the light meets four leaves in ten. The drawn shadows leave some out for the same reason.
LEAVES = .4
# Houses of the city are marked so: solid, but without stored light of their own (tools/exportBounce.js).
CITY = 4
def load(keep):
    global tris, albedo, leaf, both, scene
    k = np.load(keep) if isinstance(keep, str) else keep
    tris = np.memmap(SRC + '/positions.bin', 'f4', 'r').reshape(-1, 3, 3)[k]
    albedo = np.memmap(SRC + '/colours.bin', 'u1', 'r').reshape(-1, 3)[k].astype('f4') / 255
    leaf = np.memmap(SRC + '/leaves.bin', 'u1', 'r')[k]
    # Thin sheets, such as a canopy, are seen from behind too.
    owner = np.searchsorted([o[0] for o in info['owners']], k, 'right') - 1
    both = np.array([len(o) > 3 and o[3] for o in info['owners']], bool)[owner]
    high = np.flatnonzero((leaf == 1) & (tris[:, 0, 1] > 2.5))
    # The triangles of a leaf share their first corner. Its place decides, so that every run agrees.
    spot = np.round(tris[high, 0] * 1000).astype('i8') @ np.array([73856093, 19349663, 83492791])
    stays = np.ones(len(tris), bool)
    stays[high] = (spot.astype('u8') * np.uint64(11400714819323198485) >> np.uint64(40)) / 2**24 < LEAVES
    tris, albedo, leaf, both = tris[stays], albedo[stays], leaf[stays], both[stays]
    scene = embreeMesh.open_scene(tris)
    scene.run(np.zeros((1, 3), 'f4'), np.array([[0, 1, 0]], 'f4'), query='OCCLUDED')
def sunlight(p, n, rng):
    lit = n @ S; e = np.zeros(len(p), 'f4'); k = np.flatnonzero(lit > 0)
    if len(k):
        r, a = .00465 * np.sqrt(rng.random(len(k), 'f4')), 6.2832 * rng.random(len(k), 'f4')
        d = S + (r * np.cos(a))[:, None] * side + (r * np.sin(a))[:, None] * rise
        e[k] = np.where(scene.run(p[k], d.astype('f4'), query='OCCLUDED') >= 0, 0, lit[k])
    return e
def scatter(n, rng):
    a, z = 6.2832 * rng.random(len(n), 'f4'), 1 - 2 * rng.random(len(n), 'f4')
    s = np.sqrt(np.maximum(0, 1 - z * z))
    d = n + np.stack([s * np.cos(a), s * np.sin(a), z], 1)
    return (d / np.maximum(1e-6, np.linalg.norm(d, axis=1))[:, None]).astype('f4')
def facing(prim, d):
    t = tris[prim]; m = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    m /= np.maximum(1e-12, np.linalg.norm(m, axis=1))[:, None]
    m[(m * d).sum(1) > 0] *= -1
    return m
def tally(out, who, v):
    for c in range(v.shape[1]): out[:, c] += np.bincount(who, v[:, c], len(out)).astype('f4')
def trace(job):
    """Direct sun (cosine), light of a white sky and of a white sun after bounces, and which way the light
    comes from: the mean direction of its paths, each by its brightness. Straight ahead only is left out."""
    p, n, seed, paths = job
    rng = np.random.default_rng(seed)
    direct = np.zeros(len(p), 'f4'); fs = np.zeros((len(p), 3), 'f4'); fb = np.zeros_like(fs); ways = np.zeros_like(fs)
    luma = np.array([.2126, .7152, .0722], 'f4'); skies, suns = SKY * luma, SUN * luma
    def add(out, who, v):
        tally(out, who, v)
        tally(ways, who, begun * (v @ (skies if out is fs else suns))[:, None])
    rep = 8
    for _ in range(max(1, paths // rep)):
        q, m, who = np.repeat(p, rep, 0), np.repeat(n, rep, 0), np.repeat(np.arange(len(p)), rep)
        direct += np.bincount(who, sunlight(q, m, rng), len(p)).astype('f4')
        w = np.ones((len(q), 3), 'f4')
        for bounce in range(BOUNCES):
            d = scatter(m, rng)
            if bounce == 0: begun = first = d
            hit = scene.run(q, d, output=1); prim, far = hit['primID'], hit['tfar']
            miss = prim < 0; up = miss & (d[:, 1] > 0)
            begun = first[up]; add(fs, who[up], w[up] * (1 + .51 * (d[up] @ S))[:, None])
            low = miss & ~up
            if low.any():
                begun = first[low]; add(fs, who[low], w[low] * .35); add(fb, who[low], w[low] * .35 * S[1])
            k = np.flatnonzero(~miss)
            if not len(k): break
            prim, d = prim[k].astype('i8'), d[k]
            m = facing(prim, d); q = q[k] + d * far[k, None]; who = who[k]; first = begun = first[k]
            paint, lf = albedo[prim].copy(), leaf[prim]
            burns = lf == 3
            if burns.any(): add(fb, who, w[k] * paint * burns[:, None] * LAMP); paint[burns] = 0
            green = (lf == 1) | (lf == 2); through = green & (rng.random(len(k)) < .5)
            paint[green] *= 2; paint[through] *= PASS[lf[through]]; m[through] *= -1
            q = (q + .012 * m).astype('f4'); m = m.astype('f4')
            w = np.minimum(w[k] * paint, 1.4)
            add(fb, who, w * sunlight(q, m, rng)[:, None])
            if bounce > 0:
                keep = np.clip(w.max(1) * 1.5, .05, 1); on = rng.random(len(k)) < keep
                q, m, who, w, first = q[on], m[on], who[on], w[on] / keep[on, None], first[on]
                if not len(q): break
    c = max(1, paths // rep) * rep
    ways = ways / np.maximum(1e-9, (fs @ skies + fb @ suns))[:, None]
    return direct / c, fs / c, fb / c, ways - n * (ways * n).sum(1)[:, None]
def many(p, n, paths, size=4000, tell=''):
    t = time.time(); jobs = [(p[a:a + size].astype('f4'), n[a:a + size].astype('f4'), a, paths) for a in range(0, len(p), size)]
    with mp.get_context('fork').Pool(4) as pool: done = pool.map(trace, jobs, chunksize=1)
    print(tell, len(p), 'points', paths, 'paths', round(time.time() - t), 's', flush=True)
    return [np.concatenate(x) for x in zip(*done)]
def smooth(p, n, e, reach, k=12):
    from scipy.spatial import cKDTree
    tree = cKDTree(p); out = np.empty_like(e)
    for a in range(0, len(p), 500000):
        b = slice(a, a + 500000); q, m = p[b], n[b]
        d, i = tree.query(q, k=k, distance_upper_bound=reach, workers=4)
        ok = i < len(p); j = np.where(ok, i, 0); d = np.where(ok, d, 0).astype('f4')
        w = ok * np.exp(-2 * (d / reach) ** 2) * np.clip((n[j] * m[:, None]).sum(-1), 0, 1) ** 16
        w *= np.exp(-(np.abs(((p[j] - q[:, None]) * m[:, None]).sum(-1)) / (.25 * reach)) ** 2)
        out[b] = (e[j] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-6)[:, None]
    return out

def settle(p, n, e, reach=.3, k=40):
    """A second, wider filter that stops at real edges of light: grain differs less than they do."""
    from scipy.spatial import cKDTree
    some = np.random.default_rng(3).random(len(p)) < .3; P, N, E = p[some], n[some], e[some]
    lum = lambda v: np.log2(v @ np.array([.2, .3, .05, .4, .6, .1], 'f4') + .004)
    tree, L = cKDTree(P), lum(E); out = np.empty_like(e)
    for a in range(0, len(p), 300000):
        b = slice(a, a + 300000); q, m, own = p[b], n[b], lum(e[b])
        d, i = tree.query(q, k=k, distance_upper_bound=reach, workers=4)
        ok = i < len(P); j = np.where(ok, i, 0); d = np.where(ok, d, 0).astype('f4')
        w = ok * np.exp(-1.5 * (d / reach) ** 2) * np.clip((N[j] * m[:, None]).sum(-1), 0, 1) ** 16
        w *= np.exp(-(np.abs(((P[j] - q[:, None]) * m[:, None]).sum(-1)) / .03) ** 2) * np.exp(-((L[j] - own[:, None]) / .3) ** 2)
        out[b] = ((E[j] * w[..., None]).sum(1) + .3 * e[b]) / (w.sum(1) + .3)[:, None]
    return out
