"""Light that arrives at points: from the sky, from the sun, and thrown back by everything round them.

A path tracer on the rays, meshes and finishes of Mitsuba 3. Sky and sun stay apart, so that the look
(src/light/look.ts) can change without a new trace. The unit is that of src/light/look.ts: a level place under the
open sky gets 1 from the sky, and a face turned to the sun gets 1 from the sun.
"""
import drjit as dr
import mitsuba as mi
import numpy as np

import finish

DEEPEST = 16


class Place:
    """The solid scene, its panes, the sky and the sun, ready for rays."""

    def __init__(self, solid, panes, store, sky, sun, disc):
        self.solid, self.panes = solid, panes
        self.sky = mi.Texture2f(mi.TensorXf(sky), wrap_mode=dr.WrapMode.Repeat)
        self.sun = dr.normalize(mi.Vector3f(np.asarray(sun, 'f4')))
        self.frame, self.disc = mi.Frame3f(self.sun), np.tan(disc)
        # A shape is shared by many places, numbered from 1 in the order of the scene, each with its tint.
        tints = store.tints
        placed = [shape.id() for shape in solid.shapes() if shape.id() in tints]
        self.tints = mi.Color3f(np.array([(1, 1, 1), *(tints[k] for k in placed)], 'f4').T)
        # The number that Mitsuba gives a mesh leads to its finish and to its first paint.
        ids = [dr.reinterpret_array(mi.UInt32, mi.ShapePtr(m))[0] for m, *_ in store.rows]
        table = np.zeros((4, max(ids) + 1), 'f8')
        for one, (_, look, first) in zip(ids, store.rows):
            table[:, one] = *look[:3], first
        self.kind, self.rough, self.metal = mi.UInt32(table[0].astype('u4')), mi.Float(table[1]), mi.Float(table[2])
        self.first = mi.Int32(table[3].astype('i4'))
        self.paints = mi.UInt32(np.concatenate(store.paints))
        store.paints.clear()

    def finish(self, si, active):
        """What the ray met there."""
        one = dr.reinterpret_array(mi.UInt32, si.shape)
        first = dr.gather(mi.Int32, self.first, one, active)
        where = dr.select(first < 0, mi.UInt32(-1 - first), mi.UInt32(first) + si.prim_index)
        c = dr.gather(mi.UInt32, self.paints, where, active)
        paint = dr.square(mi.Color3f(c & 255, (c >> 8) & 255, (c >> 16) & 255) / 255)
        paint = dr.minimum(paint * dr.gather(mi.Color3f, self.tints, si.instance_index, active), 0.92)
        rough, metal = (dr.gather(mi.Float, a, one, active) for a in (self.rough, self.metal))
        return dr.gather(mi.UInt32, self.kind, one, active), rough, metal, paint

    def shine(self, d):
        """The sky in a direction. The map runs from the top down and once round."""
        u = dr.atan2(d.z, d.x) * dr.inv_two_pi
        v = dr.safe_acos(d.y) * dr.inv_pi
        return mi.Color3f(self.sky.eval(mi.Point2f(u, v)))

    def towards_sun(self, r):
        p = mi.warp.square_to_uniform_disk_concentric(r) * self.disc
        return dr.normalize(self.frame.to_world(mi.Vector3f(p.x, p.y, 1)))

    def through(self, ray, active):
        """What is left of light after the clear panes on its way, two at most."""
        left = mi.Float(1)
        if self.panes is None:
            return left
        ray = mi.Ray3f(ray)
        for _ in range(2):
            si = self.panes.ray_intersect(ray, mi.RayFlags.Minimal, coherent=False, active=active)
            met = active & si.is_valid()
            # Fresnel at both faces of a sheet of window glass, with all that is thrown to and fro in it.
            c = dr.abs(dr.dot(si.n, ray.d))
            f = 0.04 + 0.96 * (1 - c) ** 5
            left = dr.select(met, left * 0.97 * (1 - f) / (1 + f), left)
            ray.o = dr.select(met, si.p + ray.d * 1e-3, ray.o)
            ray.maxt = dr.select(met, ray.maxt - si.t - 1e-3, ray.maxt)
            active = met
        return left

    def sunlit(self, o, d, active):
        ray = mi.Ray3f(o, d)
        ray.maxt = 4000
        free = active & ~self.solid.ray_test(ray, coherent=False, active=active)
        return dr.select(free, self.through(ray, free), 0)


def arriving(at, o, d):
    """The light that comes to `o` out of the direction `d`: from the sky and lamps, and thrown back from the sun.

    One turn of the paths at a time, and those that ended are taken out. Kept in, a single long path
    holds up the fifteen beside it.
    """
    n = dr.width(o)
    out = [dr.zeros(mi.Color3f, n), dr.zeros(mi.Color3f, n)]
    who, left = dr.arange(mi.UInt32, n), dr.ones(mi.Color3f, n)
    ray = mi.Ray3f(o, d)
    for depth in range(1, DEEPEST + 1):
        si = at.solid.ray_intersect(ray, mi.RayFlags.Minimal, coherent=False, active=True)
        hit = si.is_valid()
        seg = mi.Ray3f(ray)
        seg.maxt = dr.select(hit, si.t, 4000)
        left *= at.through(seg, mi.Bool(True))
        kind, rough, metal, paint = at.finish(si, hit)
        # The page draws lamps in their own light.
        lamp = hit & (kind == finish.LAMP)
        sky = dr.select(hit, dr.select(lamp, left * paint * 0.825, 0), left * at.shine(ray.d))
        dr.scatter_add(out[0], sky, who, ~hit | lamp)
        hit &= ~lamp
        dr.eval(out[0], si, hit, left, kind, rough, metal, paint)
        # Where the paths go on from.
        k = dr.compress(hit)
        if not dr.width(k):
            break
        p, normal, wi = dr.gather(mi.Point3f, si.p, k), dr.gather(mi.Normal3f, si.n, k), dr.gather(mi.Vector3f, -ray.d, k)
        who, left = dr.gather(mi.UInt32, who, k), dr.gather(mi.Color3f, left, k)
        made = finish.Finish(
            dr.gather(mi.UInt32, kind, k), dr.gather(mi.Float, rough, k),
            dr.gather(mi.Float, metal, k), dr.gather(mi.Color3f, paint, k),
        )
        rng = fresh(dr.width(k))
        frame = mi.Frame3f(normal)
        wi = frame.to_local(wi)
        s = at.towards_sun(rng.next_2d())
        f, _ = made.eval(wi, frame.to_local(s))
        ask = dr.max(f) > 0
        start = p + normal * dr.mulsign(mi.Float(2e-3), dr.dot(normal, s))
        dr.scatter_add(out[1], left * f * dr.pi * at.sunlit(start, s, ask), who, ask)
        wo, w = made.sample(wi, rng.next_1d(), rng.next_2d())
        left *= w
        way = frame.to_world(wo)
        stay = dr.minimum(dr.max(left), 0.95) if depth > 2 else mi.Float(1)
        go = (dr.max(left) > 0) & (rng.next_1d() < stay)
        left /= dr.maximum(stay, 1e-6)
        ray = mi.Ray3f(p + normal * dr.mulsign(mi.Float(1e-3), dr.dot(normal, way)), way)
        dr.eval(out[1], left, ray, who, go)
        k = dr.compress(go)
        if not dr.width(k):
            break
        who, left = dr.gather(mi.UInt32, who, k), dr.gather(mi.Color3f, left, k)
        ray = mi.Ray3f(dr.gather(mi.Point3f, ray.o, k), dr.gather(mi.Vector3f, ray.d, k))
    return out


def fresh(n):
    """Chance for `n` paths, never the same twice."""
    fresh.turn += 1
    rng = mi.load_dict({'type': 'independent'})
    rng.seed(fresh.turn, n)
    return rng


fresh.turn = 0
# Steps that fill a square evenly, however many are taken.
EVEN = 0.7548776662466927, 0.5698402909980532


def gather(at, P, N, thin, rays, seed=0, size=12_000_000, basis=False, say=None, placed=None, one=None):
    """Light on points `P` that face `N`. `thin` says how much of what falls on the back shows in front:
    three colours a point, nothing for what is solid. `placed` is 1 where a point lies as the eye sees it, before
    the exported shape, and 2 where page and export agree on it, so that it lies under nothing.

    `one` has for each point which number it is for and how many points of that come before it. The rays of
    one number then fill the half sphere evenly together, which calms the light more than twice as many would.

    Gives the means of sky, sun by itself and sun thrown back, and how far each strays by chance.
    """
    n = len(P)
    each = max(1, min(rays // 4, size // n))
    turns = max(2, round(rays / each))
    fresh.turn = seed * 1_000_003
    P, N, thin = mi.Point3f(P.T.astype('f4')), mi.Normal3f(N.T.astype('f4')), mi.Color3f(thin.T.astype('f4'))
    leaf = dr.max(thin) > 0
    placed = np.zeros(n, 'u4') if placed is None else np.asarray(placed, 'u4')
    placed, sure = mi.Bool(placed > 0), mi.Bool(placed > 1)
    P = at_surface(at, P, N, ~leaf & ~sure, placed)
    clear = dr.select(leaf, 0.012, dr.select(placed, 0.0005, 0.003))
    total = [np.zeros((n, 3), 'f8') for _ in range(3)]
    square = [np.zeros(n, 'f8') for _ in range(3)]
    moments = np.zeros((n, 2, 4, 3), 'f8') if basis else None
    who = dr.repeat(dr.arange(mi.UInt32, n), each)
    if one is not None:
        # Each number turns the same even set of ways by its own chance.
        whose, before = (np.asarray(a, 'i8') for a in one)
        own_turn = np.random.default_rng(seed).random((2, whose.max() + 1))[:, whose] if n else np.zeros((2, 0))
        at_first = before * each * turns
        shifts = [mi.Float(((own_turn[k] + at_first * step) % 1).astype('f4')) for k, step in enumerate(EVEN)]
        ways = np.arange(each * turns)
        ways = np.stack([(ways * step) % 1 for step in EVEN]).astype('f4')
    for turn in range(turns):
        rng = fresh(n * each)
        p, m, two = dr.gather(mi.Point3f, P, who), dr.gather(mi.Normal3f, N, who), dr.gather(mi.Bool, leaf, who)
        # Half the rays of a leaf leave from its back, each for two.
        back = two & (rng.next_1d() < 0.5)
        m = dr.select(back, -m, m)
        w = dr.select(two, 2, 1) * dr.select(back, dr.gather(mi.Color3f, thin, who), 1)
        # Every point spreads its own rays evenly over the half sphere.
        if one is None:
            r = rng.next_2d()
            r.x = (dr.arange(mi.UInt32, n * each) % each + r.x) / each
        else:
            nth = turn * each + dr.arange(mi.UInt32, n * each) % each
            r = mi.Point2f(*(dr.gather(mi.Float, mi.Float(ways[k]), nth) + dr.gather(mi.Float, shifts[k], who) for k in range(2)))
            r -= dr.floor(r)
        frame = mi.Frame3f(m)
        local = mi.warp.square_to_cosine_hemisphere(r)
        d = frame.to_world(local)
        off = p + m * dr.gather(mi.Float, clear, who)
        sky, thrown = arriving(at, off, d)
        s = at.towards_sun(rng.next_2d())
        c = dr.dot(m, s)
        own = mi.Color3f(dr.maximum(c, 0) * at.sunlit(off, s, c > 0))
        parts = [w * sky, w * own, w * thrown]
        means = [dr.block_reduce(dr.ReduceOp.Add, a, each) / each for a in parts]
        if basis:
            for k, a in enumerate((parts[0], parts[2])):
                for j, b in enumerate((mi.Float(1), local.x, local.y, local.z)):
                    moments[:, k, j] += np.array(dr.block_reduce(dr.ReduceOp.Add, a * b, each) / each).T
        dr.eval(means)
        for k, a in enumerate(means):
            a = np.array(a).T
            total[k] += a
            square[k] += a.mean(1, dtype='f8') ** 2
        if say:
            say(turn + 1, turns)
    mean = [a / turns for a in total]
    stray = [np.sqrt(np.maximum(0, b / turns - a.mean(1) ** 2) / (turns - 1)) for a, b in zip(mean, square)]
    out = [a.astype('f4') for a in (*mean, *stray)]
    return (out, (moments / turns).astype('f4')) if basis else out


def at_surface(at, P, N, active, clear=False):
    """A point of the page can lie a little inside the exported shape. It starts from the outside of that.

    Walls are often built of skins some millimetres apart. What the page shows is the outermost.
    A place that is `clear`, as the eye sees it before the export, only rises through what it lies under,
    such as the skin of a lawn, a few centimetres. It never goes through a surface that faces it, such as the next step.
    """
    clear = mi.Bool(clear)
    for turn in range(4):
        si = at.solid.ray_intersect(mi.Ray3f(P, N), mi.RayFlags.Minimal, coherent=False, active=active)
        c = dr.dot(si.n, N)
        deep = si.is_valid() & (((c > 0.7) & (si.t < dr.select(clear, 0.1, 0.03 if turn else 0.3))) | (~clear & (dr.abs(c) > 0.5) & (si.t < 0.03)))
        active = active & deep
        P = dr.select(active, P + N * (si.t + 1e-4), P)
        dr.eval(P, active)
    return P
