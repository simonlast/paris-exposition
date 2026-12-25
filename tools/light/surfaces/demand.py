"""Which light of a shape is needed how finely, and which points tell it.

A visitor stands at `eyes`. What none of them comes near gets few samples and small pictures.
"""
import numpy as np
from scipy.ndimage import minimum_filter

from bent import bent_faces
from raster import faces_at
from samples import PATCH, STEP, flat_faces, in_patches, strewn, thinned
from shapes import moved

# A spot each 5 cm up to so many metres from where a visitor can stand, then each 10, 20, 40 and 80 cm.
# That is about eight dots of a wide picture for one spot. The edges of the sun are four times as fine.
REACH = np.array([8, 18, 40, 100, 700.0])
# Spots along a tile. Neighbours share the last.
TILE = 63
# How many of the samples that a number stands for are looked at.
LOOKS = [1, 4, 5, 7, 12]
# Samples are at most 5 cm times two to this apart.
MOST = 12
# A picture has at least so many spots along its longer side, or samples serve as well.
LEAST = 2
# All copies of a shape have about so many patches together, or one each.
PATCHES = 4000
# A face so wide, in metres, is looked at triangle by triangle. Of one with so many tiles only those are looked at
# that lie within some metres of the square, which is as far as their coarser pictures reach.
WIDE = 150
MANY = 10_000
BESIDE = 120
# So many copies of a wide shape are looked at one by one.
NEAREST = 8


def fineness(far):
    """How fine it has to be at a distance: 0 to 4, or 5 for nothing."""
    return np.searchsorted(REACH, far)


def in_metres(P, N, size):
    """Places and ways of corners with the axes of a shape stretched to metres."""
    N = N / size
    return P * size, N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]


class Shape:
    """One shape with its flat faces and its samples, which lie closer where a visitor comes near a copy."""

    def __init__(self, told, eyes, rng):
        self.told, self.size, self.M, self.eyes, self.rng = told, told['size'], told['M'], eyes, rng
        I = told['I']
        P, N = in_metres(told['P'], told['N'], self.size)
        self.P, self.N, self.I = P, N, I
        self.low, self.high = told['P'].min(0), told['P'].max(0)
        flat, of, n, area = flat_faces(P, N, I)
        bent, own = bent_faces(P, N, I)
        # Those that bend come first, and take what is flat in them.
        self.bent, self.faces = len(bent), bent + flat
        of = np.where(own >= 0, own, np.where(of >= 0, of + len(bent), -1))
        # The same box can be a house in one place and a lath in another. `size` is that of the largest.
        # In stops, how much smaller each copy is.
        own = np.linalg.norm(self.M[:, :3, :3], axis=2)
        self.less = np.log2(np.maximum((own / self.size).max(1), 1e-6))
        T, W = P[I], N[I]
        mid = T.mean(1)
        reach = np.linalg.norm(T - mid[:, None], axis=-1).max(1)
        kind = self.nearest(mid, reach)
        # The corners of a flat face need a few samples, for when no picture of it is there.
        long = np.array([f['wide'].max() for f in self.faces] + [0])[of]
        few = np.clip(np.ceil(np.log2(np.maximum(long, .01) / 16 / STEP)), 2, 5).astype(int)
        kind = np.where(of >= 0, np.maximum(kind, few), kind)
        # Every copy has a number for each patch from the start, so what stands thousands of times has few.
        # Of the box that all laths and houses share that is right for each: its levels do the rest.
        while kind.min() < MOST and (area / (STEP * 2.0 ** kind) ** 2).sum() > PATCH * max(1, PATCHES / len(self.M)):
            kind = np.minimum(kind + 1, MOST)
        space = STEP * 2.0 ** kind
        p, w, t = strewn(T, W, area, space, rng)
        # Even the smallest shape has some.
        i = rng.permutation(len(I))[:16]
        p, w, t = np.concatenate([mid[i], p]), np.concatenate([W[i].sum(1), w]), np.concatenate([i, t])
        w /= np.maximum(np.linalg.norm(w, axis=1), 1e-9)[:, None]
        best, join = thinned(p, w, space[t], rng)
        kinds = np.round(np.log2(space[t[best]] / STEP)).astype('i8')
        # Those left over by a kind go with the next one, so that only the last patch is not full.
        if len(best) <= PATCH:
            kinds[:] = kinds.min()
        chosen, self.kinds, left = [], [], np.zeros(0, 'i8')
        for k in range(MOST + 1):
            some = np.concatenate([left, np.flatnonzero(kinds == k)])
            if len(some) < PATCH and (kinds > k).any():
                left = some
                continue
            left = np.zeros(0, 'i8')
            if not len(some):
                continue
            some = some[in_patches(p[best[some]], w[best[some]], STEP * 2**k)]
            if (kinds > k).any() and len(some) % PATCH:
                left = some[len(some) // PATCH * PATCH:]
                some = some[:len(some) // PATCH * PATCH]
            chosen.append(some)
            self.kinds += [k] * -(-len(some) // PATCH)
        chosen = np.concatenate(chosen)
        self.kinds = np.array(self.kinds)
        self.at, self.way = p[best[chosen]], w[best[chosen]]
        # And another of the places that each stands for.
        by = np.argsort(join, kind='stable')
        starts = np.searchsorted(join[by], np.arange(len(best) + 1))
        a, b = starts[chosen], starts[chosen + 1]
        other = by[a + (rng.random(len(a)) * (b - a)).astype('i8')]
        self.beside, self.beside_way = p[other], w[other]
        self.many, self.patches = len(chosen), len(self.kinds)
        # The shortest flat face that each patch lies on, or nought if some of it lies on none.
        self.flat = np.minimum.reduceat(long[t[best[chosen]]], np.arange(0, self.many, PATCH))
        self.tiles, self.about = {}, None

    def nearest(self, mid, reach):
        """How sparse samples can be on each triangle, so that they do for every copy: 0 to MOST."""
        low, high = self.low * self.size, self.high * self.size
        wide = np.linalg.norm(high - low) / 2 * 2.0 ** self.less
        middle = (self.low + self.high) / 2
        far = self.eyes.query(np.stack([moved(m, middle) for m in self.M]))[0] - wide
        all_ = fineness(np.maximum(far, 0)) - self.less
        if wide.max() < 3 and len(self.M) > 1:
            out = np.full(len(mid), all_.min())
        else:
            order = np.argsort(all_)
            out = np.full(len(mid), np.inf)
            for c in order[:NEAREST]:
                own = self.eyes.query(moved(self.M[c], mid / self.size), workers=4 if len(mid) > 2e4 else 1)[0]
                out = np.minimum(out, fineness(np.maximum(own - reach * 2.0 ** self.less[c], 0)) - self.less[c])
            if len(order) > NEAREST:
                out = np.minimum(out, np.maximum(all_[order[NEAREST]], out.min()))
        return np.clip(np.floor(out + 1e-6), 0, MOST).astype(int)

    def patch_wants(self, copy, own):
        """The finest level that this copy needs of the patches `own`. 4 is there for all."""
        if not len(own):
            return np.zeros(0, int)
        step = 8 if self.many > 4 * PATCH else 1
        k = own[:, None] * PATCH + np.arange(0, PATCH, step)
        at = self.at[np.minimum(k, self.many - 1).ravel()]
        far = self.eyes.query(moved(self.M[copy], at / self.size), workers=4 if self.many > 2e4 else 1)[0]
        fine = fineness(far.reshape(k.shape).min(1))
        wants = np.clip(np.floor(fine - self.less[copy] - self.kinds[own] + 1e-6), 0, 4).astype(int)
        # Where there are pictures, samples only serve until those come.
        drawn = self.flat[own] * 2.0 ** self.less[copy] >= LEAST * STEP * 2.0 ** fine
        return np.where(drawn & (fine < 5), np.maximum(wants, 2), wants)

    def looks(self, level):
        """Where to look for each number at a level: how many places each has, and which."""
        each = 4 ** level
        starts = np.arange(0, self.many, each)
        within = np.minimum(each, self.many - starts)
        if level == 0:
            many = np.full(len(starts), 2)
            p = np.stack([self.at, self.beside], 1).reshape(-1, 3)
            w = np.stack([self.way, self.beside_way], 1).reshape(-1, 3)
            return many, p, w
        many = np.minimum(within, LOOKS[level])
        who = np.repeat(np.arange(len(starts)), many)
        nth = np.arange(len(who)) - np.repeat(np.cumsum(many) - many, many)
        i = starts[who] + ((nth + .5) * within[who] / many[who]).astype('i8')
        return many, self.at[i], self.way[i]

    def place(self, f, uv):
        """About where a place of a picture lies. What is rolled out counts as being on its line."""
        if f.get('rolled'):
            line = self.P[self.I[f['j']]].mean((0, 1))
            return line + (uv[..., 1:] - line @ f['v']) * f['v']
        return uv[..., :1] * f['u'] + uv[..., 1:] * f['v'] + f['d'] * f['m']

    def pictures(self, copy, square):
        """The faces of a copy that somebody comes near enough to. For each its number, how long a spot
        is along both sides, how many there are, how fine it is, and the finest level that each tile needs. Only
        faces that reach into the square."""
        if not self.faces:
            return
        M = self.M[copy]
        if self.about is None:
            self.about = (
                np.stack([self.place(f, f['lo'] + f['wide'] / 2) for f in self.faces]) / self.size,
                *(np.stack([f[k] for f in self.faces]) / self.size for k in 'uv'), np.stack([f['wide'] for f in self.faces]),
            )
        middle, u, v, wide = self.about
        # Metres of this copy for one of the shape, along both.
        own = np.stack([np.linalg.norm(a @ M[:3, :3], axis=1) for a in (u, v)], 1)
        long = wide * own
        stands = moved(M, middle)
        half = np.linalg.norm(long, axis=1) / 2
        there = square.far(stands) <= half + .01
        near = np.full(len(half), np.inf)
        near[there] = self.eyes.query(stands[there])[0] - half[there]
        # The country round the fair is one piece and kilometres wide, and what lies near may be a hole in it.
        for i in np.flatnonzero((long.max(1) > WIDE) & (near < REACH[-1])):
            T = self.P[self.I[self.faces[i]['j']]]
            mid = T.mean(1)
            reach = np.linalg.norm(T - mid[:, None], axis=-1).max(1) * 2.0 ** self.less[copy]
            near[i] = (self.eyes.query(moved(M, mid / self.size))[0] - reach).min()
        fine = fineness(np.maximum(near, 0))
        for i in np.flatnonzero((fine < 5) & (long.max(1) >= LEAST * STEP * 2.0 ** fine)):
            f, e = self.faces[i], int(fine[i])
            unit = STEP * 2.0 ** e / np.maximum(own[i], 1e-9)
            spots = np.maximum(wide[i] / unit, 0.02)
            many = np.maximum(np.ceil(spots / TILE), 1).astype(int)
            wants = np.zeros(many, int)
            if many.max() > 1:
                begin, end = np.zeros(2, int), many
                if many.prod() > MANY:
                    begin, end = self.part_of(f, unit, spots, e, many, M, square)
                    if (end <= begin).any():
                        continue
                    wants[:] = 99
                # Where the edges and the middles of tiles are.
                k = np.stack(np.meshgrid(*[np.arange(2 * a, 2 * b + 1) for a, b in zip(begin, end)], indexing='ij'), -1)
                uv = np.minimum(k * TILE / 2, spots) * unit + f['lo']
                p = self.place(f, uv)
                far = self.eyes.query(moved(M, p.reshape(-1, 3) / self.size), workers=4 if p.size > 6e4 else 1)[0]
                far = minimum_filter(far.reshape(k.shape[:2]), 3, mode='nearest')[1::2, 1::2]
                # Between those places it can be a little less.
                need = fineness(np.maximum(far - TILE * STEP * 2.0 ** e / 6, 0))
                wants[begin[0]:end[0], begin[1]:end[1]] = np.where(need > 4, 99, np.maximum(need - e, 0))
            yield i, unit, spots, e, wants

    def part_of(self, f, unit, spots, e, many, M, square):
        """From where to where the tiles of a face lie near the square, along both sides."""
        # First by strides, as wide as what is looked for.
        stride = max(1, int(BESIDE / 2 / (TILE * STEP * 2 ** e)))
        ks = [np.append(np.arange(0, n, stride), n) for n in many]
        k = np.stack(np.meshgrid(*ks, indexing='ij'), -1)
        p = moved(M, self.place(f, np.minimum(k * TILE, spots) * unit + f['lo']).reshape(-1, 3) / self.size)
        near = (square.far(p) <= BESIDE).reshape(k.shape[:2])
        if not near.any():
            return np.zeros(2, int), np.zeros(2, int)
        x, y = np.nonzero(near)
        begin = np.array([ks[0][max(x.min() - 1, 0)], ks[1][max(y.min() - 1, 0)]])
        return begin, np.array([ks[0][min(x.max() + 1, len(ks[0]) - 1)], ks[1][min(y.max() + 1, len(ks[1]) - 1)]])

    def tiles_at(self, number, unit, spots, level, names):
        """Places on some tiles of a face: `faces_at` for those that are not known yet."""
        known = self.tiles.setdefault((number, level, *np.round(np.log2(unit), 3), *np.round(spots, 2)), {})
        new = [name for name in names if name not in known]
        if new:
            face = self.faces[number]
            known.update(faces_at(face, self.P[self.I[face['j']]], self.N[self.I[face['j']]], unit * 2**level, spots / 2**level, new, TILE))
        return [known[name] for name in names]
