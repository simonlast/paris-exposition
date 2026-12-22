"""arcade_fruit.py out.npz [--look sheet.png] -- the fruit and flowers on a pier of the Galerie des boutiques.

One worn plaster casting: the heap over the chest, its hanging bunches, and the
flowers above and below the grille. Each gourd, bloom and bunch stands where
three piers show it on Cadé's square-on plate (La Construction moderne, 6
September 1925, p. 577, 2.165 mm a pixel at seven times its size). A47099 gives
the depths and the soft edges. The small fruit between them is inferred.

Forms are distances in a grid, joined with a narrow fillet, so that they grow
out of one another as plaster does. Metres, x along the pier, y up, z out from
its face. pack.py --still makes the files.
"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

H = 0.004
rng = np.random.default_rng(1925)


def unit(a):
    a = np.asarray(a, float)
    return a / np.linalg.norm(a)


class Block:
    def __init__(self, lo, hi):
        self.lo = np.array(lo, float)
        self.n = np.ceil((np.array(hi) - self.lo) / H).astype(int)
        self.f = np.full(self.n, 0.05, np.float32)

    def near(self, c, r):
        a = np.clip(np.floor((np.asarray(c) - r - self.lo) / H).astype(int), 0, self.n)
        b = np.clip(np.ceil((np.asarray(c) + r - self.lo) / H).astype(int), 0, self.n)
        s = tuple(slice(i, j) for i, j in zip(a, b))
        g = [self.lo[k] + H * np.arange(a[k], b[k]) - c[k] for k in range(3)]
        return s, np.stack(np.meshgrid(*g, indexing='ij'), -1).astype(np.float32)

    def join(self, s, d, k):
        a = self.f[s]
        h = np.maximum(k - np.abs(a - d), 0) / k
        self.f[s] = np.minimum(a, d) - h * h * k / 4

    def lump(self, c, axes, r, k=0.005, taper=0.0, ribs=0, groove=0.1, spine=0.0):
        """Ellipsoid on three axes. taper points its far end, ribs run round axis 2."""
        r = np.asarray(r, float)
        s, p = self.near(c, r.max() * 1.15 + 0.02)
        if not p.size:
            return
        q = p @ np.asarray(axes, np.float32).T
        if taper:
            q[..., 1] /= np.clip(1 - taper * q[..., 0] / r[0], 0.3, 2)
        if spine:
            # A shallow crease along the middle.
            q[..., 2] += spine * np.exp(-((q[..., 1] / (0.16 * r[1])) ** 2))
        if ribs:
            a = np.arctan2(q[..., 1], q[..., 0])
            q = q / (1 - groove * (1 - np.abs(np.cos(a * ribs / 2)) ** 0.7))[..., None]
        k0 = np.linalg.norm(q / r, axis=-1)
        k1 = np.linalg.norm(q / (r * r), axis=-1)
        self.join(s, k0 * (k0 - 1) / np.maximum(k1, 1e-6), k)

    def pod(self, root, way, up, long, wide, high, k=0.004, taper=0.35, spine=0.0):
        x = unit(way)
        y = unit(np.cross(up, x))
        z = np.cross(x, y)
        self.lump(np.asarray(root) + x * long / 2, [x, y, z], [long / 2, wide / 2, high], k, taper, spine=spine)

    def fruit(self, c, out, r, tall=1.0, k=0.005):
        z = unit(out)
        x = unit(np.cross([0.3, 1, 0.2], z))
        self.lump(c, [x, np.cross(z, x), z], [r, r * rng.uniform(0.86, 1.08), r * tall], k)

    def gourd(self, c, axis, r, tall=1.0, ribs=9):
        z = unit(axis)
        x = unit(np.cross(z, [0, 0.2, 1]))
        self.lump(c, [x, np.cross(z, x), z], [r, r, r * tall], 0.006, ribs=ribs, groove=0.09)
        self.fruit(np.asarray(c) + z * r * tall * 0.97, z, r * 0.16)

    def bloom(self, c, axis, r, petals, tiers=2, cup=0.22, heart=0.19):
        """Petals in tiers, each a thin almond lying outward."""
        z = unit(axis)
        x = unit(np.cross([0.1, 1, 0], z))
        y = np.cross(z, x)
        spin = rng.uniform(0, 6)
        for j in range(tiers):
            n, R = max(4, (petals + 1) // 2 * 2 - 2 * j), r * (1 - 0.32 * j)
            for i in range(n):
                a = spin + (i + 0.5 * j) * 2 * np.pi / n + rng.uniform(-0.07, 0.07)
                o = x * np.cos(a) + y * np.sin(a)
                # Every other petal stands proud, so each keeps its own edge.
                up = r * (0.17 * j + 0.1 * (i % 2))
                self.pod(np.asarray(c) + z * up + o * R * 0.12, o + z * (cup + 0.4 * j + rng.uniform(-0.1, 0.1)), z + o * rng.uniform(-0.2, 0.2),
                         R * rng.uniform(0.84, 1.02), 2 * np.pi * R / n * 0.8, max(0.009, r * 0.15), 0.0012, -0.12, spine=0.005)
        self.fruit(np.asarray(c) + z * r * (0.12 + 0.14 * tiers), z, r * heart, 0.8)

    def bunch(self, u, d, top, end, wide, size, lean=0.0):
        """A hanging bunch, fullest a third of the way down. lean moves its foot along x."""
        long = top - end
        girth = lambda t: wide * np.clip(np.sin(np.pi * (0.3 + 0.7 * t) ** 1.25), 0, 1) ** 0.75 + 0.004
        middle = lambda t: np.array([u + lean * t, top - long * t, d - 0.02 * t])
        for t in np.linspace(0.05, 0.9, 12):
            self.lump(middle(t), np.eye(3), [max(0.012, girth(t) - size * 0.5)] * 3, 0.012)
        laid = []
        for i in range(2600):
            t, a = rng.uniform(0, 1) ** 0.9, rng.uniform(-2.5, 2.5)
            w = size * rng.uniform(0.72, 1.2) * (1.05 - 0.25 * t)
            o = np.array([np.sin(a), -0.1 - 0.5 * t, np.cos(a) * 0.95])
            c = middle(t * (1 - w / long)) + o * max(0.0, girth(t) - w * 0.45)
            if all(np.linalg.norm(c - q[0]) > 0.8 * (w + q[1]) for q in laid):
                laid.append((c, w))
                x = unit([rng.uniform(-0.4, 0.4), -1, rng.uniform(-0.1, 0.4)])
                y = unit(np.cross(o, x))
                self.lump(c, [x, y, np.cross(x, y)], [w * rng.uniform(1.0, 1.35), w, w * 0.95], 0.004, 0.2)

    def mesh(self):
        # Worn and washed: soft pits, and nothing left truly sharp.
        f = gaussian_filter(self.f, 0.55)
        for scale, deep in ((2.2, 0.0011), (6, 0.0016)):
            w = gaussian_filter(rng.standard_normal(f.shape).astype(np.float32), scale)
            f = f + w / w.std() * deep * 0.6
        for a in range(3):
            for e in (0, -1):
                f[tuple(e if k == a else slice(None) for k in range(3))] = 0.05
        v, t, _, _ = marching_cubes(f, 0.0)
        return self.lo + v * H, t


# From the outline on the plate: height, half width, reach.
line = np.array([(4.14, 0.02, 0.05), (4.05, 0.10, 0.12), (3.96, 0.19, 0.21), (3.86, 0.29, 0.29), (3.75, 0.35, 0.385), (3.66, 0.385, 0.425), (3.6, 0.385, 0.42)])


def on(y, a, push=0.0):
    """A place on the heap at a height and an angle from straight out, and its outward way."""
    w = np.interp(-y, -line[:, 0], line[:, 1])
    d = np.interp(-y, -line[:, 0], line[:, 2])
    o = unit([np.sin(a) * d, 0.3, np.cos(a) * w + 0.02])
    return np.array([w * np.sin(a), y, d * max(0, np.cos(a)) ** 0.8]) + o * push, o


def heap():
    b = Block((-0.6, 3.26, -0.03), (0.6, 4.2, 0.56))
    for y, w, d in zip(np.arange(4.09, 3.6, -0.02), *(np.interp(-np.arange(4.09, 3.6, -0.02), -line[:, 0], line[:, k]) for k in (1, 2))):
        b.lump([0, y, 0], np.eye(3), [max(0.02, w * 0.93), 0.045, max(0.03, d * 0.93)], 0.02)
    b.fruit([0, 4.105, 0.035], [0, 1, 0.4], 0.036, 1.1)
    taken = []

    def keep(y, a, r):
        taken.append((*on(y, a)[0], r))
        return on(y, a)

    # Gourds, ribs upright: one at either shoulder, one low left of the middle.
    for y, a, r, tall in ((3.705, 0.98, 0.112, 1.02), (3.69, -1.08, 0.098, 0.95), (3.675, -0.26, 0.098, 1.0)):
        c, o = keep(y, a, r * 1.02)
        b.gourd(c - o * r * 0.02, unit([o[0] * 0.25, 1, o[2] * 0.3]), r, tall)
    # Rosettes on the slope.
    for y, a, r, n in ((3.915, -0.62, 0.078, 7), (3.835, 0.06, 0.085, 8), (3.8, -0.7, 0.066, 6), (3.80, 0.72, 0.07, 7), (3.70, 0.36, 0.075, 7), (3.88, 1.25, 0.06, 6), (3.86, -1.3, 0.06, 6)):
        c, o = keep(y, a, r * 0.95)
        b.bloom(c + o * 0.012, o - [0, 0.25, 0], r, n)
    # Leaves lapped like scales up to the peak, and three broad ones on the right.
    for y, a, l, w in ((3.93, 0.5, 0.17, 0.10), (3.89, 0.9, 0.16, 0.09), (3.98, 0.15, 0.12, 0.08)):
        c, o = keep(y, a, 0.06)
        b.pod(c - o * 0.01, [np.cos(a), -0.35, -np.sin(a) * 0.5], o, l, w, 0.02, taper=0.3, spine=0.006)
    for y, n in ((4.115, 4), (4.07, 6), (4.02, 8), (3.97, 10)):
        for i in range(n):
            a = -1.5 + 3 * (i + 0.5 * (n % 4 == 0) + rng.uniform(0.1, 0.5)) / n
            c, o = on(y, a)
            if min((np.linalg.norm(c - t[:3]) - t[3] for t in taken), default=1) < -0.02:
                continue
            b.pod(c + o * 0.006, [np.sin(a), -1.1, np.cos(a)], o, rng.uniform(0.07, 0.09), rng.uniform(0.05, 0.062), 0.022, spine=0.003)
    # Small fruit packs what is left, the larger lower down.
    spots = []
    for _ in range(6000):
        y, a = rng.uniform(3.62, 4.06), rng.uniform(-1.52, 1.52)
        r = rng.uniform(0.019, 0.03) + 0.018 * (4.06 - y) / 0.44 * rng.uniform(0, 1)
        c, o = on(y, a)
        if all(np.linalg.norm(c - t[:3]) > 0.74 * (t[3] + r) for t in taken + spots):
            spots.append((*c, r))
            if rng.uniform() < 0.5:
                b.pod(c + [0, r, 0] + o * 0.002, [np.sin(a) + rng.uniform(-0.6, 0.6), -0.9, np.cos(a) * 0.6], o, r * 3, r * 1.7, r * 0.7, spine=0.003)
            else:
                b.fruit(c - o * r * 0.25, o, r, rng.uniform(0.95, 1.25))
    # The hanging bunches. Fingers fan out beside the right one.
    b.bunch(-0.385, 0.18, 3.70, 3.315, 0.098, 0.036, -0.05)
    b.bunch(-0.29, 0.35, 3.65, 3.40, 0.076, 0.032, -0.02)
    b.bunch(0.035, 0.43, 3.66, 3.435, 0.074, 0.030, 0.015)
    b.bunch(0.385, 0.20, 3.71, 3.305, 0.108, 0.039, 0.055)
    b.bunch(0.315, 0.36, 3.64, 3.46, 0.066, 0.031, 0.03)
    for u, d, w, l in ((0.20, 0.40, 0.25, 0.17), (0.25, 0.39, 0.45, 0.2), (0.30, 0.37, 0.7, 0.2), (-0.2, 0.41, -0.2, 0.15), (-0.24, 0.40, -0.45, 0.18), (0.13, 0.42, 0.0, 0.13), (-0.08, 0.42, 0.1, 0.12)):
        b.pod([u, 3.68, d + 0.02], [w, -1, 0.1], [w * 0.4, 0.1, 1], l, 0.066, 0.024, taper=0.45, spine=0.004)
    return b.mesh()


def flowers(low, high, blooms, pods):
    back = -0.13
    b = Block((-0.385, low - 0.02, back - 0.03), (0.385, high + 0.02, 0.05))
    # The bed they lie on.
    s, p = b.near([0, (low + high) / 2, back - 0.005], 1)
    edge = np.abs(p) - np.array([0.36, (high - low) / 2 - 0.035, 0.014], np.float32)
    b.join(s, np.linalg.norm(np.maximum(edge, 0), axis=-1) + np.minimum(edge.max(-1), 0) - 0.004, 0.004)
    taken = []
    for u, y, r, n, tiers, lift, tip in blooms:
        taken.append((u, y, r))
        b.bloom([u, y, back + lift], [tip[0], tip[1], 1], r, n, tiers)
    for u, y, a, l, w in pods:
        o = [np.cos(np.radians(a)), np.sin(np.radians(a)), 0.12]
        b.pod([u, y, back + 0.05], o, [0, 0, 1], l, w, 0.028, spine=0.004)
        taken.append((u + o[0] * l / 2, y + o[1] * l / 2, w * 0.55))
    # Leaves and buds between.
    for _ in range(2500):
        u, y, r = rng.uniform(-0.35, 0.35), rng.uniform(low + 0.02, high - 0.02), rng.uniform(0.026, 0.055)
        if all(np.hypot(u - t[0], y - t[1]) > 0.8 * t[2] + 0.62 * r for t in taken):
            taken.append((u, y, r))
            if rng.uniform() < 0.8:
                a = rng.uniform(0, 6.3)
                b.pod([u - np.cos(a) * r * 1.3, y - np.sin(a) * r * 1.3, back + 0.03], [np.cos(a), np.sin(a), 0.2], [0, 0, 1], r * 2.7, r * 1.9, r * 0.8, spine=0.004)
            else:
                b.fruit([u, y, back + 0.035], [rng.uniform(-0.3, 0.3), 0.2, 1], r, 1.1)
    return b.mesh()


def build():
    # Under the chest: a round open flower, two cups and a bud, then a bunch and leaves over the bars.
    upper = flowers(2.68, 3.24, (
        (0.145, 2.985, 0.135, 9, 3, 0.055, (0, 0.1)), (-0.05, 3.10, 0.12, 8, 2, 0.045, (0, -0.35)),
        (-0.18, 2.94, 0.105, 7, 2, 0.05, (-0.2, 0.2)), (0.28, 3.16, 0.055, 6, 1, 0.05, (0.2, 0)), (-0.29, 3.13, 0.06, 6, 2, 0.04, (-0.2, 0))),
        ((0.09, 2.86, -115, 0.13, 0.06), (0.02, 2.87, -60, 0.12, 0.055), (0.2, 2.84, -85, 0.13, 0.05), (0.25, 2.83, -70, 0.13, 0.05),
         (-0.3, 2.84, -80, 0.13, 0.05), (-0.25, 2.82, -100, 0.12, 0.05), (-0.13, 2.83, -100, 0.1, 0.05)))
    # Below: broad leaves spread from the middle, two cups, a layered rose at the foot.
    lower = flowers(1.29, 1.86, (
        (-0.01, 1.71, 0.15, 7, 2, 0.05, (0, 0.25)), (-0.17, 1.565, 0.095, 7, 2, 0.055, (-0.2, 0.1)), (0.19, 1.565, 0.105, 6, 2, 0.055, (0.15, 0)),
        (-0.15, 1.43, 0.10, 8, 2, 0.055, (0, 0.2)), (0.07, 1.40, 0.10, 11, 3, 0.05, (0, 0.1)), (0.28, 1.43, 0.065, 6, 2, 0.045, (0.2, 0))),
        ((-0.1, 1.72, 160, 0.21, 0.09), (0.1, 1.72, 20, 0.21, 0.09), (-0.24, 1.36, 230, 0.1, 0.05), (-0.17, 1.35, 255, 0.07, 0.05)))
    v, f, n = [], [], 0
    for a, t in (heap(), upper, lower):
        v.append(a), f.append(t + n)
        n += len(a)
    v = np.vstack(v)
    print('foot at', v[:, 1].min(), 'm above the floor')
    v[:, 1] -= v[:, 1].min()
    return v, np.vstack(f)


if __name__ == '__main__':
    v, f = build()
    print('casting', len(f), v.min(0), v.max(0))
    np.savez(sys.argv[1], v=v.astype(np.float32), f=f.astype(np.int32), up=1)
    if '--look' in sys.argv:
        import trimesh
        from PIL import Image
        m = trimesh.Trimesh(v, f, process=False)
        ray = trimesh.ray.ray_pyembree.RayMeshIntersector(m, scale_to_box=False)
        sun, sheets = unit([-0.45, 0.75, 0.6]), []
        n = m.vertex_normals
        for turn in (0, 40, -40):
            c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
            right, ahead = np.array([c, 0, -s]), -np.array([s, 0, c])
            X, Y = np.meshgrid(np.arange(-0.6, 0.6, 0.002), np.arange(2.93, -0.03, -0.002))
            o = X[..., None] * right + Y[..., None] * np.array([0, 1, 0]) - ahead * 3
            o = o.reshape(-1, 3)
            t, i, p = ray.intersects_id(o, np.tile(ahead, (len(o), 1)), multiple_hits=False, return_locations=True)
            q = m.face_normals[t]
            lit = np.clip(q @ sun, 0, 1) * ~ray.intersects_any(p + q * 0.002, np.tile(sun, (len(p), 1)))
            g = np.full(len(o), 0.12)
            g[i] = 0.3 + 0.18 * q[:, 1] + 0.62 * lit
            sheets.append(g.reshape(X.shape))
        Image.fromarray((np.clip(np.hstack(sheets), 0, 1) * 255).astype(np.uint8)).save(sys.argv[sys.argv.index('--look') + 1])
