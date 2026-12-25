"""Which light of a shape is needed how finely, and the points to trace for it."""
import numpy as np
from scipy.spatial import cKDTree

from samples import PATCH, STEP, flat_faces, in_patches, numbers_of, strewn, thinned
from shapes import moved, turned

# A spot each 5 cm up to so many metres from where a visitor can stand, then each 10, 20, 40 and 80 cm.
# That is about 30 dots of a wide picture, and the edges of the sun are four times as fine.
REACH = np.array([6, 14, 32, 80, 700.0])
# Side of the cells that are fetched together.
SIDES = [8, 16, 32, 64, 256]
TILE = 63
# Faces shorter than this are samples and no pictures where a spot is this large.
POINTS = 2


def fineness(far):
    """How fine it has to be at a distance: 0 to 4, or 5 for nothing but the coarsest."""
    return np.searchsorted(REACH, far)


class Shape:
    """One shape: its faces and samples, by how near a visitor comes to any of its copies."""

    def __init__(self, told, eyes, rng, most_copies=400):
        self.told, self.size, self.M = told, told['size'], told['M']
        P = told['P'] * self.size
        N = told['N'] / self.size
        N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
        I = told['I']
        self.P, self.N = P, N
        self.eyes, self.rng = eyes, rng
        self.faces, of, n, area = flat_faces(P, N, I)
        self.n, self.I, self.area = n, I, area
        T, W = P[I], N[I]
        # How near a visitor comes to each triangle in the copy that is nearest to any.
        near = np.full(len(I), np.inf)
        mid = T.mean(1)
        many = len(self.M)
        reach = np.linalg.norm(T - mid[:, None], axis=-1).max(1)
        centre = (P.min(0) + P.max(0)) / 2 / self.size
        wide = np.linalg.norm(P.max(0) - P.min(0)) / 2
        far = eyes.query(np.stack([moved(m, centre) for m in self.M]))[0] - wide
        self.far = np.maximum(far, 0)
        if many == 1 or wide > 8:
            for m in self.M[np.argsort(far)[:8]]:
                near = np.minimum(near, eyes.query(moved(m, mid / self.size), workers=4)[0] - reach)
        else:
            near[:] = self.far.min()
        kind = np.minimum(fineness(np.maximum(near, 0)), 3)
        # The corners of flat faces need a few samples, for the time before their picture comes.
        flat = of >= 0
        long = np.array([f['spots'].max() for f in self.faces] + [0])[of] * STEP
        space = STEP * 2.0 ** np.where(flat, np.where(long > 1.6, 3, 2), kind)
        p, w, t = strewn(T, W, area, space, rng)
        # Everything has at least one, however small.
        i = rng.permutation(len(I))[:64]
        p, w, t = np.concatenate([mid[i], p]), np.concatenate([W[i].mean(1), w]), np.concatenate([i, t])
        w /= np.maximum(np.linalg.norm(w, axis=1), 1e-9)[:, None]
        best, join = thinned(p, w, space[t], rng)
        # Which places of the surface each stands for.
        by = np.argsort(join, kind='stable')
        starts = np.searchsorted(join[by], np.arange(len(best) + 1))
        kinds = np.round(np.log2(space[t[best]] / STEP)).astype('i8')
        if len(best) <= PATCH:
            kinds[:] = kinds.min()
        order = []
        for k in range(4):
            some = np.flatnonzero(kinds == k)
            if not len(some):
                continue
            some = some[in_patches(p[best[some]], w[best[some]], STEP * 2**k)]
            # Every patch but the last has all its samples.
            rest = -len(some) % PATCH
            order.append((k, some, rest))
        chosen, self.kinds = [], []
        for i, (k, some, rest) in enumerate(order):
            if i + 1 < len(order):
                some = np.concatenate([some, np.full(rest, some[-1])])
            chosen.append(some)
            self.kinds += [k] * -(-len(some) // PATCH)
        chosen = np.concatenate(chosen)
        self.kinds = np.array(self.kinds)
        self.at, self.way = p[best[chosen]], w[best[chosen]]
        # Two places each to look from, itself and another that it stands for.
        a, b = starts[chosen], starts[chosen + 1]
        other = by[a + (rng.random(len(a)) * (b - a)).astype('i8')]
        self.beside, self.beside_way = p[other], w[other]
        self.patches = len(self.kinds)

    @property
    def many(self):
        return len(self.at)

    def patch_wants(self, copy):
        """For each patch the finest level that this copy needs. 4 is for the coarsest alone."""
        m = self.M[copy]
        starts = np.arange(0, self.many, PATCH)
        some = moved(m, self.at / self.size)
        if self.many > 4 * PATCH:
            some = some[:: 8]
            starts = np.arange(0, len(some), PATCH // 8)
        far = self.eyes.query(some, workers=4)[0]
        return np.clip(fineness(np.minimum.reduceat(far, starts)) - self.kinds, 0, 4)

    def tile_wants(self, copy, face):
        """How finely each tile of the finest level has to be known: a grid of finenesses."""
        f = self.faces[face]
        many = np.maximum(np.ceil(f['spots'] / TILE), 1).astype(int)
        # Nine places of each tile.
        k = np.stack(np.meshgrid(np.arange(2 * many[0] + 1), np.arange(2 * many[1] + 1), indexing='ij'), -1)
        uv = np.minimum(k * TILE / 2, f['spots']) * STEP + f['lo']
        p = uv[..., :1] * f['u'] + uv[..., 1:] * f['v'] + f['d'] * f['m']
        far = self.eyes.query(moved(self.M[copy], p.reshape(-1, 3) / self.size), workers=4)[0].reshape(k.shape[:2])
        # Between those nine the distance can be less by a quarter of a tile.
        step = np.minimum(TILE, f['spots']).max() * STEP / 2 * 0.7
        far = np.min([far[a:a + 2 * many[0]:2, b:b + 2 * many[1]:2] for a in range(3) for b in range(3) if True]
                     if False else [far[a:, b:][: 2 * many[0] : 2, : 2 * many[1] : 2][: many[0], : many[1]] for a in range(2) for b in range(2)]
                     + [far[2::2, 2::2], far[2::2, 1::2], far[1::2, 2::2], far[2::2, 0:-1:2], far[0:-1:2, 2::2]], axis=0)
        return fineness(np.maximum(far - step, 0))
