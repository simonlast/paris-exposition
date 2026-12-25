"""Which light of a shape is needed how finely, and which points tell it.

A visitor stands at `eyes`. What none of them comes near gets few samples and small pictures.
"""
import numpy as np
from scipy.ndimage import minimum_filter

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
# So many copies of a wide shape are looked at one by one.
NEAREST = 8


def fineness(far):
    """How fine it has to be at a distance: 0 to 4, or 5 for nothing."""
    return np.searchsorted(REACH, far)


class Shape:
    """One shape with its flat faces and its samples, which lie closer where a visitor comes near a copy."""

    def __init__(self, told, eyes, rng):
        self.told, self.size, self.M, self.eyes, self.rng = told, told['size'], told['M'], eyes, rng
        P, I = told['P'] * self.size, told['I']
        N = told['N'] / self.size
        N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
        self.P, self.I = P, I
        self.low, self.high = told['P'].min(0), told['P'].max(0)
        self.faces, of, n, area = flat_faces(P, N, I)
        T, W = P[I], N[I]
        mid = T.mean(1)
        reach = np.linalg.norm(T - mid[:, None], axis=-1).max(1)
        kind = np.minimum(fineness(self.near(mid, reach)), 3)
        # The corners of a flat face need a few samples, for when no picture of it is there.
        long = np.array([f['spots'].max() for f in self.faces] + [0])[of] * STEP
        space = STEP * 2.0 ** np.where(of >= 0, np.maximum(kind, np.where(long > 1.6, 3, 2)), kind)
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
        for k in range(4):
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
        self.tiles, self.spread = {}, None

    def near(self, mid, reach):
        """How near a visitor comes to parts of the shape in any of its copies."""
        low, high = self.low * self.size, self.high * self.size
        wide = np.linalg.norm(high - low) / 2
        middle = (self.low + self.high) / 2
        far = self.eyes.query(np.stack([moved(m, middle) for m in self.M]))[0] - wide
        if wide < 3 and len(self.M) > 1:
            return np.full(len(mid), max(0, far.min()))
        near = np.full(len(mid), np.inf)
        order = np.argsort(far)
        for m in self.M[order[:NEAREST]]:
            near = np.minimum(near, self.eyes.query(moved(m, mid / self.size), workers=4 if len(mid) > 2e4 else 1)[0] - reach)
        if len(order) > NEAREST:
            near = np.minimum(near, np.maximum(far[order[NEAREST]], near.min()))
        return np.maximum(near, 0)

    def patch_wants(self, copy):
        """The finest level of each patch that this copy needs. 4 is there for all."""
        step = 8 if self.many > 4 * PATCH else 1
        far = self.eyes.query(moved(self.M[copy], self.at[::step] / self.size), workers=4 if self.many > 2e4 else 1)[0]
        far = np.minimum.reduceat(far, np.arange(0, len(far), PATCH // step))
        return np.clip(fineness(far) - self.kinds, 0, 4)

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

    def tile_wants(self, copy):
        """How fine the finest tiles of all faces have to be, one grid for each face."""
        if self.spread is None:
            self.spread = [], []
            for f in self.faces:
                many = np.maximum(np.ceil(f['spots'] / TILE), 1).astype(int)
                # Where the edges and the middles of tiles are.
                k = np.stack(np.meshgrid(*[np.arange(2 * n + 1) for n in many], indexing='ij'), -1)
                uv = np.minimum(k * TILE / 2, f['spots']) * STEP + f['lo']
                p = uv[..., :1] * f['u'] + uv[..., 1:] * f['v'] + f['d'] * f['m']
                self.spread[0].append(p.reshape(-1, 3) / self.size)
                self.spread[1].append(k.shape[:2])
            self.spread = np.concatenate(self.spread[0]), self.spread[1]
        far = self.eyes.query(moved(self.M[copy], self.spread[0]), workers=4 if len(self.spread[0]) > 2e4 else 1)[0]
        to = 0
        for shape in self.spread[1]:
            some = far[to:to + shape[0] * shape[1]].reshape(shape)
            to += some.size
            least = np.array([[some.min()]]) if some.size == 9 else minimum_filter(some, 3, mode='nearest')[1::2, 1::2]
            yield fineness(np.maximum(least - .5, 0))

    def tiles_at(self, number, level, names):
        """Places on some tiles of a face: `faces_at` for those that are not known yet."""
        known = self.tiles.setdefault((number, level), {})
        new = [name for name in names if name not in known]
        if new:
            known.update(faces_at(self.faces[number], self.P[self.I[self.faces[number]['j']]], level, new, TILE))
        return [known[name] for name in names]
