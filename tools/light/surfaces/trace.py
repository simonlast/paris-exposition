"""Traces the points that plan.py chose, and the edges of the sun on the pictures of flat faces.

    node tools/fair.mjs                                       the fair, once
    python3 tools/light/surfaces/trace.py <layout> <folder> [--square=<x>,<z>,<side>] [--rays=96] [--masks for the edges alone]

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
from scipy.ndimage import maximum_filter, minimum_filter
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tracer'))
import photo  # noqa: E402  chooses the kind of Mitsuba

import drjit as dr  # noqa: E402, isort: skip
import mitsuba as mi  # noqa: E402, isort: skip
import fair  # noqa: E402
import light  # noqa: E402
from points import SAY  # noqa: E402
from sky import sky  # noqa: E402

LUMA = np.array([.2126, .7152, .0722])
# The colours of the walk's sun and sky as `dayLight` in src/light/look.ts gives them.
SUN, SKY = np.array([5.312, 4.639, 3.679]), np.array([.909, 1., 1.172])
SOME = 500_000


def coloured(at_sky, at_sun):
    """What ground and walls throw back keeps half of its colour, as on the plates of 1925."""
    back = at_sun * SUN
    return at_sky * SKY + (back + (back @ LUMA)[..., None]) / 2


def free(at, P, N, rays=16):
    """How far a point is from being shut in: nought if all round it something stands within half a metre, or
    if it mostly sees the backs of things. That is so inside a body, however wide it is."""
    n = len(P)
    who = dr.repeat(dr.arange(mi.UInt32, n), rays)
    p, m = dr.gather(mi.Point3f, mi.Point3f(P.T), who), dr.gather(mi.Normal3f, mi.Normal3f(N.T), who)
    r = light.fresh(n * rays).next_2d()
    r.x = (dr.arange(mi.UInt32, n * rays) % rays + r.x) / rays
    d = mi.Frame3f(m).to_world(mi.warp.square_to_uniform_hemisphere(r))
    ray = mi.Ray3f(p + m * 3e-3, d)
    ray.maxt = 100
    si = at.solid.ray_intersect(ray, mi.RayFlags.Minimal, coherent=False, active=True)
    back = si.is_valid() & (dr.dot(si.n, d) > 0)
    backs = np.array(dr.block_reduce(dr.ReduceOp.Add, dr.select(back, mi.Float(1), 0), rays)) / rays
    t = dr.minimum(dr.select(si.is_valid(), si.t, 0.6), 0.6)
    far = np.array(dr.block_reduce(dr.ReduceOp.Max, t, rays))
    clear = np.array(dr.block_reduce(dr.ReduceOp.Add, dr.minimum(t / 0.05, 1), rays)) / rays
    return np.where((far < 0.55) | (backs > 0.6), SHUT, np.maximum(clear, 0.02)).astype('f4')


def round_about(at, P, N, rays=12, reach=3.0):
    """How far away the things round a point are, as a harmonic mean: light changes over such a distance."""
    n = len(P)
    who = dr.repeat(dr.arange(mi.UInt32, n), rays)
    p, m = dr.gather(mi.Point3f, mi.Point3f(P.T), who), dr.gather(mi.Normal3f, mi.Normal3f(N.T), who)
    r = light.fresh(n * rays).next_2d()
    r.x = (dr.arange(mi.UInt32, n * rays) % rays + r.x) / rays
    ray = mi.Ray3f(p + m * 3e-3, mi.Frame3f(m).to_world(mi.warp.square_to_cosine_hemisphere(r)))
    ray.maxt = reach
    si = at.solid.ray_intersect(ray, mi.RayFlags.Minimal, coherent=False, active=True)
    t = dr.maximum(dr.select(si.is_valid(), si.t, reach), 0.01)
    return rays / np.array(dr.block_reduce(dr.ReduceOp.Add, 1 / t, rays))


def seen(at, P, N, starts, many, eyes, tries=64):
    """For each stretch of points whether one of those who stand near sees any of it."""
    rng, tree = np.random.default_rng(3), cKDTree(eyes)
    out = np.zeros(len(starts), bool)
    for i in range(0, tries, 8):
        left = np.repeat(np.flatnonzero(~out), 8)
        if not len(left):
            break
        k = starts[left] + (rng.random(len(left)) * many[left]).astype('i8')
        p, m = P[k] + N[k] * 0.02, N[k]
        # Someone close by, or someone a little farther on.
        far = np.exp(rng.uniform(np.log(.5), np.log(25)))
        turn = rng.random(len(left)) * 2 * np.pi
        to = np.stack([p[:, 0] + far * np.cos(turn), p[:, 1] + rng.normal(0, 1.5, len(left)), p[:, 2] + far * np.sin(turn)], 1)
        d = eyes[tree.query(to, workers=4)[1]] - p
        long = np.linalg.norm(d, axis=1)
        d /= np.maximum(long, 1e-6)[:, None]
        go = np.flatnonzero((d * m).sum(1) > 0.01)
        if not len(go):
            continue
        ray = mi.Ray3f(mi.Point3f(p[go].T.astype('f4')), mi.Vector3f(d[go].T.astype('f4')))
        ray.maxt = mi.Float(np.maximum(long[go] - .1, .01).astype('f4'))
        # Leaves move, and hide nothing: what stands behind them counts as hidden all the same, in one try of many.
        free_ = ~np.array(at.solid.ray_test(ray, coherent=False, active=True))
        out[left[go[free_]]] = True
    return out


# Two spots may be so far apart, as a share of how far away the things round them are.
APART = 0.5
# Square metres of leaf over each of ground, as in a real chestnut walk. Ours have 19 to 24 in the groves, and with
# all of them the ground is black, where A46147S and A46201 show it clearly.
LEAVES = 5
# What a point counts that is shut in.
SHUT = 0.01
# A spot of at most so many metres is asked for itself only where something stands near.
SPACES = np.array([.05, .1, .2, .4, .8])


def sifted(at, P, N, many, begins, blocks, eyes, say):
    """What need not be traced. Gives for each number the one whose light it shares or -1 for one that is mixed
    from the coarser picture, and which tiles and patches somebody sees."""
    first = np.cumsum(many, dtype='i8') - many
    there = many > 0
    who = np.arange(len(many))
    # Whom nobody sees. The coarse pictures stay in any case.
    points = lambda a, n: np.add.reduceat(np.append(many, 0).astype('i8'), np.stack([a, a + n], 1).ravel())[::2]
    a, n = begins[:, 0], begins[:, 1] * begins[:, 2]
    # A stretch that lies last ends at the end.
    tile_seen = (begins[:, 3] > 2) | seen(at, P, N, first[a], points(a, n), eyes)
    b, bn, level, space = blocks[:, 0].astype('i8'), blocks[:, 1].astype('i8'), blocks[:, 2].astype(int), blocks[:, 3]
    block_seen = (level > 2) | seen(at, P, N, first[b], points(b, bn), eyes)
    say(f'{tile_seen.mean():.2f} of the tiles and {block_seen.mean():.2f} of the patches are seen')
    # How far away things are, asked once a number.
    ask = np.zeros(len(many), bool)
    for start, long, ok in zip(a, n, tile_seen & (begins[:, 3] < 4)):
        ask[start:start + long] = ok
    for start, long, ok in zip(b, bn, block_seen & (level < 4)):
        ask[start:start + long] = ok
    ask &= there
    k = np.flatnonzero(ask)
    near = np.full(len(many), 9., 'f4')
    for some in np.array_split(k, max(1, len(k) // 1_500_000)) if len(k) else []:
        near[some] = round_about(at, P[first[some]], N[first[some]])
    say(len(k) / 1e6, 'M numbers looked at')
    mixed = np.zeros(len(many), bool)
    kept = tile_seen.copy()
    for i in np.flatnonzero(begins[:, 3] < 4):
        start, w, h, fine, under = begins[i]
        k = slice(start, start + w * h)
        if not tile_seen[i]:
            mixed[k] = True
            continue
        # The nearest of nine, as twelve rays miss some things.
        close = minimum_filter(near[k].reshape(w, h), 3, mode='nearest').ravel()
        if under:
            mixed[k] = close * APART > 2 * SPACES[fine]
    coarser = np.zeros(len(blocks), int)
    for i in range(len(blocks)):
        start, long, l, s_ = b[i], bn[i], level[i], space[i]
        if not block_seen[i]:
            coarser[i] = 4 - l
        else:
            close = near[start:start + long]
            while l + coarser[i] < 4 and np.quantile(close, .05) * APART > s_ * 2 ** (coarser[i] + 1):
                coarser[i] += 1
        # Neighbours share their light where that is so for all of them.
        c = coarser[i]
        if block_seen[i]:
            close = near[start:start + long]
            share = np.arange(long)
            for up in range(1, 5 - l):
                of = np.arange(long) >> (2 * up)
                least = np.minimum.reduceat(close, np.arange(0, long, 4 ** up))[of]
                share = np.where(least * APART > s_ * 2 ** up, of << (2 * up), share)
        else:
            share = np.zeros(long, 'i8')
        who[start:start + long] = start + share
    return who, mixed, tile_seen, coarser


def sunlit(at, P, N, rays, kind):
    """How much of the sun some places see. All ask the same parts of it, by `kind`, so that no two beside each
    other differ by chance: an edge would get teeth."""
    who = dr.repeat(dr.arange(mi.UInt32, len(P)), rays)
    n = mi.Normal3f(N.T)
    p = light.at_surface(at, mi.Point3f(P.T), n, mi.Bool(True))
    nth = dr.gather(mi.UInt32, mi.UInt32(kind.astype('u4')), who) * rays + dr.arange(mi.UInt32, len(P) * rays) % rays
    a, b = mi.Float(nth) * 0.7548777 + .5, mi.Float(nth) * 0.5698403 + .5
    s = at.towards_sun(mi.Point2f(a - dr.floor(a), b - dr.floor(b)))
    m = dr.gather(mi.Normal3f, n, who)
    seen = at.sunlit(dr.gather(mi.Point3f, p, who) + m * 3e-3, s, dr.dot(m, s) > 0)
    return np.array(dr.block_reduce(dr.ReduceOp.Add, seen, rays)) / rays


def edges(at, frames, begins, seen, sun, bent):
    """The sun in quarters of a spot, for tiles where it is neither all there nor all gone. First a look at each
    spot tells which those are, and then a few for each dot which of its dots need many."""
    def dots(i, each, some=None):
        """Places and ways of the dots of a tile, or of some of them, by number. And which part of the sun each asks."""
        w, h = begins[i, 1:3]
        W, H = each * (w - 1), each * (h - 1)
        x, y = np.divmod(np.arange(W * H) if some is None else some, H)
        kind = x % 2 * 2 + y % 2
        x, y = (x + .5) / each, (y + .5) / each
        if i in bent:
            k, l = x.astype(int), y.astype(int)
            s, t, g = (x - k)[:, None], (y - l)[:, None], bent[i]
            both = (g[k, l] * (1 - s) + g[k + 1, l] * s) * (1 - t) + (g[k, l + 1] * (1 - s) + g[k + 1, l + 1] * s) * t
            return both.astype('f4'), kind
        p = frames[i, :3] + x[:, None] * frames[i, 3:6] + y[:, None] * frames[i, 6:9]
        return np.concatenate([p, np.broadcast_to(frames[i, 9:], p.shape)], -1).astype('f4'), kind

    def of(asked, rays):
        """The sun on dots, some tiles at a time. Each asks with its number, dots for a spot, and which dots."""
        some, size = [], 0
        for n, one in enumerate(asked):
            some.append((one[0], *dots(*one)))
            size += len(some[-1][1])
            if size > 1_500_000 or n == len(asked) - 1:
                P = np.concatenate([p for _, p, _ in some])
                N = P[:, 3:] / np.maximum(np.linalg.norm(P[:, 3:], axis=1), 1e-9)[:, None]
                got, to = sunlit(at, P[:, :3], N, rays, np.concatenate([k for *_, k in some])), 0
                for i, p, _ in some:
                    yield i, got[to:to + len(p)]
                    to += len(p)
                some, size = [], 0

    turned = frames[:, 9:] @ sun > .02
    for i, grid in bent.items():
        turned[i] = (grid[..., 3:] @ sun > .02).any()
    ask = np.flatnonzero(seen & turned & (begins[:, 3] < 4) & (begins[:, 1:3].min(1) > 1))
    # A board of a fence has ten spots, and flecks of sun under trees fall between them.
    many = np.prod(begins[ask, 1:3] - 1, axis=1)
    looks = np.where(many < 64, 4, np.where(many < 256, 2, 1))
    crossed = [i for i, got in of(list(zip(ask, looks)), 2) if .003 < got.mean() < .997]
    masks, fine = {}, []
    for i, got in of([(i, 4) for i in crossed], 4):
        masks[i] = got = got.reshape(4 * (begins[i, 1:3] - 1))
        x, y = np.nonzero(maximum_filter(got, 3) != minimum_filter(got, 3))
        if len(x):
            H = 2 * got.shape[1]
            fine.append((i, 8, np.stack([2 * x * H + 2 * y, 2 * x * H + 2 * y + 1, (2 * x + 1) * H + 2 * y, (2 * x + 1) * H + 2 * y + 1], 1).ravel()))
    for (i, _, some), (_, got) in zip(fine, of(fine, 12)):
        x, y = np.divmod(some[::4], 2 * masks[i].shape[1])
        masks[i][x // 2, y // 2] = got.reshape(-1, 4).mean(1)
    return list(masks), [np.round(255 * m).astype('u1') for m in masks.values()]


def main(home, folder):
    start = time.time()
    say = lambda *a: print(f'{time.time() - start:.0f} s:', *a, flush=True)
    given = np.load(f'{folder}/points.npz')
    P, N, many = given['position'], given['normal'], given['many']
    N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    eyes = np.load(f'{home}/eyes.npy')
    x, z, side = map(float, photo.option('square', '0,0,0').removeprefix('round:').split(','))
    # Leaves count one by one as far as their shade falls on what people come close to.
    middle = [x + side / 2, 1.6, z + side / 2]
    half = side / 2 ** .5
    beside = cKDTree(eyes[:, [0, 2]]).query([middle[0], middle[2]])[0] < half + 18
    near = float(photo.option('near', half + 25 if beside else 0))
    far = max(near, half) + 90
    solid, panes, store = fair.load(middle, near=near, mid=far, whole=far, bends=4, most=LEAVES, say=say)
    walk = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))
    at = light.Place(solid, panes, store, sky(walk['sun'], walk['cloud']), walk['sun'], np.radians(0.2666))
    say('scene ready,', len(P), 'points')
    if '--masks' in sys.argv:
        return suns(folder, given, at, np.load(f'{folder}/light.npz')['seen'], np.asarray(walk['sun']), say)
    rays = int(photo.option('rays', 96))
    # Walls are often made of skins some millimetres apart, and only the outermost shows.
    for k in np.array_split(np.arange(len(P)), max(1, len(P) // 4_000_000)):
        P[k] = np.array(light.at_surface(at, mi.Point3f(P[k].T), mi.Normal3f(N[k].T), mi.Bool(True))).T
    begins, blocks = given['begins'], given['blocks']
    who, mixed, tile_seen, coarser = sifted(at, P, N, many, begins, blocks, eyes, say)
    # Which number each point is for, and which points are asked: of a number that others share a few.
    of = np.repeat(np.arange(len(many)), many)
    nth = np.arange(len(of)) - np.repeat(np.cumsum(many, dtype='i8') - many, many)
    # The finest have but one, and those beside them help. Those narrower than a spot need all of theirs.
    finest = np.zeros(len(many), bool)
    for first, w, h, *_ in begins[begins[:, 3] == 0]:
        finest[first:first + w * h] = True
    asked = ~mixed[of] & ~(finest[of] & (nth > 0) & (many[of] <= 2))
    of = who[of]
    keep = np.flatnonzero(asked)
    # Eight of a crowd are enough.
    crowd = np.bincount(of[keep], minlength=len(many))
    rng = np.random.default_rng(2)
    keep = keep[rng.random(len(keep)) < 8 / np.maximum(crowd[of[keep]], 8)]
    say(f'{len(keep) / 1e6:.2f} M of {len(P) / 1e6:.2f} M points are traced')
    P, N = P[keep], N[keep]
    # Only what is asked is kept, once: `lies` tells where the light of each number is, or -1.
    names, of = np.unique(of[keep], return_inverse=True)
    lies = np.full(len(many), -1, 'i4')
    lies[names] = np.arange(len(names))
    lies = np.where(mixed, -1, lies[who])
    some = len(names)
    del asked, nth, keep, crowd, names, who, finest
    total = {k: np.zeros((some, n), 'f4') for k, n in dict(light=3, way=3, sun=1, weight=1, plain=1, stray=1, place=3).items()}
    # What is shut in counts for nothing beside others, and paths in there never end. Ground under slabs is half of all.
    clear = np.concatenate([free(at, P[k], N[k]) for k in np.array_split(np.arange(len(P)), max(1, len(P) // 1_000_000))]) if len(P) else np.zeros(0, 'f4')
    shut = clear <= SHUT
    to = of[shut]
    for name, v in dict(weight=np.full(shut.sum(), SHUT), plain=np.ones(shut.sum()), **{f'place{c}': P[shut, c] * SHUT for c in range(3)}).items():
        c = int(name[5:]) if name[:5] == 'place' else 0
        total[name.rstrip('012')][:, c] += np.bincount(to, v, len(total['weight']))
    say(f'{shut.mean():.2f} of them are shut in')
    order = np.lexsort(np.floor(P / 2).T)
    order = order[~shut[order]]
    # Those that make up one number share its rays, and each goes on where the one before it stopped.
    by = order[np.argsort(of[order], kind='stable')]
    turn_of = np.zeros(len(of), 'i8')
    turn_of[by] = np.arange(len(by)) - np.searchsorted(of[by], of[by])
    shares = np.minimum(np.bincount(of)[of[order]], 8)
    chunks = [(k, each) for least, most in ((1, 1), (2, 2), (3, 4), (5, 8)) for each in [max(12, rays // most)]
              for some in [order[(shares >= least) & (shares <= most)]] if len(some)
              for k in np.array_split(some, max(1, round(len(some) * each / rays / SOME)))]
    say(f'{sum(len(k) * each for k, each in chunks) / 1e6:.0f} M paths')
    for i, (k, each) in enumerate(chunks):
        n = N[k]
        out, w = light.gather(at, P[k], n, np.zeros((len(k), 3), 'f4'), each, seed=i + 1, basis=True, one=(np.unique(of[k], return_inverse=True)[1], turn_of[k]))
        frame = mi.Frame3f(mi.Normal3f(n.T))
        E = coloured(w[:, 0], w[:, 1])
        bright = E @ LUMA
        way = (bright[:, 1, None] * np.array(frame.s).T + bright[:, 2, None] * np.array(frame.t).T)
        way /= np.maximum(bright[:, 0], 1e-6)[:, None]
        facing = n @ np.asarray(walk['sun'])
        seen = np.where(facing > 1e-3, out[1][:, 0] / np.maximum(facing, 1e-3), 0)
        # Nothing in the open is as dark as what no ray at all gets to.
        open_ = np.where(bright[:, 0] > 1e-5, clear[k], SHUT).astype('f4')
        parts = dict(light=E[:, 0], way=way, sun=np.clip(seen, 0, 1), weight=1, stray=(out[3] ** 2 + (out[5] * 4.6) ** 2), place=P[k])
        to, own = np.unique(of[k], return_inverse=True)
        for name, v in parts.items():
            v = np.broadcast_to(np.asarray(v, 'f8').reshape(len(v), -1) if np.ndim(v) else v, (len(k), total[name].shape[1]))
            for c in range(v.shape[1]):
                total[name][to, c] += np.bincount(own, v[:, c] * open_)
        total['plain'][to, 0] += np.bincount(own)
        if i % 5 == 4 or i + 1 == len(chunks):
            say(f'{i + 1} of {len(chunks)} parts')
    weight = np.maximum(total['weight'], 1e-9)
    done = {k: (total[k] / weight).astype('f4') for k in ('light', 'way', 'sun', 'place')}
    done['stray'] = (np.sqrt(total['stray'] / weight / np.maximum(total['plain'], 1))).astype('f4')[:, 0]
    done['open'] = (total['weight'] / np.maximum(total['plain'], 1)).astype('f4')[:, 0]
    done['sun'] = done['sun'][:, 0]
    done['lies'], done['mixed'], done['seen'], done['coarser'] = lies, mixed, tile_seen, coarser.astype('u1')
    np.savez(f'{folder}/light.npz', **done)
    suns(folder, given, at, tile_seen, np.asarray(walk['sun']), say)


def suns(folder, given, at, tile_seen, sun, say):
    begins, grids, to, bent = given['begins'], given['grids'], 0, {}
    for i in given['bent'].tolist():
        w, h = begins[i, 1:3]
        bent[i] = grids[to:to + w * h].reshape(w, h, 6)
        to += w * h
    names, masks = edges(at, given['frames'], begins, tile_seen, sun, bent)
    np.savez(f'{folder}/masks.npz', names=np.array(names, 'i8'), sizes=np.array([m.shape for m in masks], 'i8').reshape(-1, 2),
             dots=np.concatenate([m.ravel() for m in masks]) if masks else np.zeros(0, 'u1'))
    say(f'{len(masks)} of {len(given["begins"])} tiles have an edge of the sun')


if __name__ == '__main__':
    main(*[a for a in sys.argv[1:] if not a.startswith('--')])
