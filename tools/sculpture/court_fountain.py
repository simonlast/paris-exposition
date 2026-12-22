"""court_fountain.py out.npz [--look sheet.png] -- the small stone fountain beside the archer.

Place Clichy's court. A pillar with a rounded, overhanging head: two curled horns
with leaves in them, and under them a bearded mask. Stone water runs from its
mouth down the front and into a round basin. A45568S and A45590 were solved
together for the place and every height (about 6 mm each way). Seen: the whole
south and east side. The features of the mask are under four pixels wide, so its
expression is inferred, and the hidden north side mirrors the south.

Metres, x along the front (north), y up from 15 cm above the paving, z out.
Then: pack.py out.npz public/sculpture/court-fountain --clean out.npz --still --height 1.25 --faces 26000 --far 3500 --map 1536
"""
import sys
import numpy as np
import arcade_fruit as kit

kit.H = H = 0.003
rng = kit.rng = np.random.default_rng(45568)
unit = kit.unit


def carve():
    b = kit.Block((-0.27, -0.03, -0.17), (0.27, 1.28, 0.33))
    g = [b.lo[k] + H * np.arange(b.n[k], dtype=np.float32) for k in range(3)]
    x, y, z = np.meshgrid(*g, indexing='ij', sparse=True)
    whole = (slice(None),) * 3
    a = np.abs(x)

    def box(half, low, high, back, front, r=0.004):
        q = (a - half + r, np.maximum(low - y, y - high) + r, np.maximum(back - z, z - front) + r)
        out = np.sqrt(sum(np.maximum(k, 0) ** 2 for k in q))
        return out + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

    # The slab, a lower footing, the shaft and its foot.
    b.join(whole, box(0.19, -0.01, 0.17, -0.02, 0.25, 0.005), 0.001)
    b.join(whole, box(0.235, -0.01, 0.085, 0.0, 0.265, 0.006), 0.001)
    b.join(whole, box(0.165, -0.01, 0.98, -0.13, 0.03, 0.006), 0.001)
    b.join(whole, box(0.18, 0.16, 0.285, -0.03, 0.055, 0.004), 0.001)
    # A groove down each side, and a thin line cut round the foot.
    cut = np.maximum(np.maximum(np.abs(z + 0.012) - 0.008, 0.153 - a), np.maximum(0.285 - y, y - 0.96))
    b.f = np.maximum(b.f, -cut)
    line = np.maximum(np.abs(np.maximum(np.maximum(a - 0.168, 0.105 - a), np.maximum(0.183 - y, y - 0.272))) - 0.0022, 0.05 - z)
    b.f = np.maximum(b.f, -line)

    # The head. A ball grows out of the square pillar: only a narrow strip of the
    # flat side is left at the back, with a curved edge.
    ahead = np.maximum(z + 0.115, 0)
    wide = 0.171 + 0.2 * np.exp(-ahead / 0.022)
    ball = ((a / wide) ** 2.5 + (np.maximum(y - 1.03, 0) / (0.21 - 0.012 * (a / 0.165) ** 2)) ** 2.5 + (ahead / 0.315) ** 2.5) ** 0.4 - 1
    under = (0.93 + 0.075 * np.clip((z - 0.03) / 0.17, 0, 1) ** 0.8) - y
    parts = [ball * 0.15, under * 0.8, -0.132 - z, a - 0.168]
    head = np.maximum.reduce([np.broadcast_to(p, b.f.shape) for p in parts])
    b.join(whole, head.astype(np.float32), 0.012)

    def skin(u, h, push=0.0):
        """The place on the head at a distance along the front and a height."""
        i, j = int((u - b.lo[0]) / H), int((h - b.lo[1]) / H)
        k = np.nonzero(shape[i, j] < 0)[0]
        w = b.lo[2] + H * (k[-1] if len(k) else 60)
        return np.array([u, h, w + push])

    shape = b.f.copy()
    # Bead by bead along a path.
    def cord(path, r0, r1, k=0.004):
        for i, c in enumerate(path):
            r = r0 + (r1 - r0) * i / (len(path) - 1)
            b.lump(c, np.eye(3), [r] * 3, k)

    for s in (-1, 1):
        # The horn: from the brow out and round, one turn and a third.
        c0 = np.array([0.124 * s, 1.075, 0.098])
        u, v = unit([0.8 * s, 0, -0.62]), np.array([0, 1.0, 0])
        w = unit([0.62 * s, 0.1, 0.8])
        turn = np.linspace(0.75 * np.pi, -1.95 * np.pi, 90)
        path = [c0 + (0.062 - 0.034 * i / 89) * (u * np.cos(t) + v * np.sin(t)) + w * (0.012 + 0.012 * i / 89) for i, t in enumerate(turn)]
        # The eye of the curl is hollow and dark, with leaves lying in it.
        p = np.stack(np.broadcast_arrays(x - c0[0], y - c0[1], z - c0[2]), -1)
        hole = np.linalg.norm(p, axis=-1) - 0.043
        b.f = np.maximum(b.f, -hole.astype(np.float32))
        cord(path, 0.0195, 0.0065, 0.004)
        for i in range(0, 90, 5):
            # Rings across the horn.
            t = turn[i]
            b.lump(path[i], np.eye(3), [0.0205 - 0.0125 * i / 89] * 3, 0.0015)
        for t in (0.3, 1.5, 2.6, 3.8, 5.1):
            o = u * np.cos(t) + v * np.sin(t)
            b.pod(c0 - w * 0.012 + o * 0.004, o + w * 0.5, w, 0.034, 0.02, 0.006, 0.0015, spine=0.002)
        # Leaves behind the horn, against the side.
        for h, q, l in ((1.03, -0.5, 0.05), (1.005, -1.2, 0.055), (0.985, -2.0, 0.05)):
            b.pod([0.15 * s, h, 0.055], [0.55 * s * np.cos(q), np.sin(q), 0.35], [0.8 * s, 0, 0.6], l, 0.03, 0.008, 0.002, spine=0.003)

    # Vine leaves and berries over the brow, between the horns.
    laid = []
    for _ in range(2500):
        q, h = rng.uniform(-0.125, 0.125), rng.uniform(1.0, 1.175)
        if abs(q) > 0.13 - 0.75 * max(0, h - 1.09) or (h < 1.075 and abs(q) < 0.075) or any(np.hypot(q - m[0], h - m[1]) < 0.024 for m in laid):
            continue
        laid.append((q, h))
        c, t = skin(q, h, -0.002), rng.uniform(-0.8, 0.8)
        o = unit([q * 3, 0.5 * (h - 1.1) / 0.08, 1])
        if rng.uniform() < 0.72:
            for lobe in (-0.75, 0, 0.75):
                d = [np.sin(t + lobe), -np.cos(t + lobe), 0.12]
                b.pod(c + o * 0.004, d, o, 0.04 if lobe == 0 else 0.03, 0.021, 0.0075, 0.0012, spine=0.0025)
        else:
            for _ in range(4):
                b.fruit(c + np.array([*rng.uniform(-0.011, 0.011, 2), 0.004]), o, rng.uniform(0.008, 0.0105), k=0.0015)

    b.lo[2] -= 0.05
    # The mask: a broad low face that hangs from the brow.
    b.lump([0, 0.995, 0.066], np.eye(3), [0.088, 0.1, 0.072], 0.012)
    b.lump([0, 0.92, 0.05], np.eye(3), [0.054, 0.075, 0.05], 0.02)
    b.lump([0, 1.05, 0.105], np.eye(3), [0.078, 0.02, 0.034], 0.008)
    for s in (-1, 1):
        # Deep eyes with lids, the ridge of the brow, a round cheek.
        b.lump([0.034 * s, 1.046, 0.137], [unit([1, 0.28 * s, -0.35 * s]), unit([-0.28 * s, 1, 0]), unit([0.3 * s, 0, 1])], [0.03, 0.0085, 0.01], 0.004)
        p, d = b.near([0.033 * s, 1.022, 0.143], 0.03)
        b.f[p] = np.maximum(b.f[p], -(np.linalg.norm(d / np.array([0.018, 0.0105, 0.016]), axis=-1) - 1) * 0.0105)
        b.lump([0.032 * s, 1.021, 0.127], np.eye(3), [0.011, 0.0065, 0.0075], 0.001)
        b.lump([0.042 * s, 0.988, 0.118], np.eye(3), [0.023, 0.019, 0.017], 0.006)
        # A moustache that sweeps out and curls up.
        t = np.linspace(0, 1, 26)
        cord([np.array([s * (0.008 + 0.066 * q), 0.968 - 0.026 * np.sin(q * 2.6) + 0.02 * q ** 3, 0.146 - 0.052 * q ** 1.6]) for q in t], 0.0115, 0.005, 0.003)
    b.pod([0, 1.045, 0.13], [0, -1, 0.42], [0, 0.3, 1], 0.068, 0.025, 0.013, 0.005, -0.35)
    b.lump([0, 0.985, 0.151], np.eye(3), [0.0135, 0.011, 0.012], 0.003)
    # Locks of the beard, longer toward the middle, over the start of the water.
    for row, (h, n, wide, long) in enumerate(((0.965, 11, 0.082, 0.07), (0.935, 9, 0.066, 0.07), (0.905, 7, 0.046, 0.066))):
        for i in range(n):
            q = -1 + 2 * i / (n - 1)
            c = [wide * q, h + 0.018 * abs(q), 0.125 - 0.05 * q * q - 0.007 * row]
            t = np.linspace(0, 1, 22)
            bend = 0.012 * np.sign(q + 0.01) * (1 if (i + row) % 2 else -1)
            cord([np.array(c) + [bend * np.sin(3.1 * m) - 0.012 * q * m, -long * m, 0.006 * np.sin(3 * m) - 0.02 * m] for m in t], 0.0095, 0.0036, 0.0022)
    # The open mouth.
    p, d = b.near([0, 0.945, 0.15], 0.04)
    b.f[p] = np.maximum(b.f[p], -(np.linalg.norm(d / np.array([0.021, 0.0105, 0.03]), axis=-1) - 1) * 0.0105)

    b.lo[2] += 0.05
    # The water: a flat fall with soft strands, wider below, that runs out over the lip.
    down = np.clip((0.95 - y) / 0.65, 0, 1)
    half = 0.056 + 0.012 * down ** 2
    proud = 0.05 + 0.006 * np.cos(x * 210 + 2.2 * np.sin(y * 7)) * (1 - 0.4 * down) + 0.003 * np.cos(x * 95 - y * 11)
    fall = (np.sqrt((x / half) ** 2 + ((z - 0.025) / proud) ** 2) - 1) * 0.034
    fall = np.maximum(np.maximum(fall, y - 0.93), 0.2 - y)
    b.join(whole, np.broadcast_to(fall, b.f.shape).astype(np.float32), 0.008)
    # The basin is sunk in the slab and has a rounded edge.
    r = np.sqrt(x ** 2 + (z - 0.135) ** 2)
    bowl = np.sqrt((r / 0.098) ** 2 + (np.maximum(0, 0.178 - y) / 0.045) ** 2) - 1
    b.f = np.maximum(b.f, -(np.maximum(bowl * 0.045, y - 0.3) + (z < 0.056) * 1.0).astype(np.float32))
    # Where the fall lands it bends and spreads into the basin.
    for q in np.linspace(0, 1, 26):
        m = q ** 1.3
        b.lump([0, 0.285 - 0.128 * np.sin(q * np.pi / 2), 0.035 + 0.115 * m], np.eye(3), [0.066 + 0.014 * np.sin(q * 3.1), 0.03 - 0.011 * q, 0.03 + 0.012 * (1 - q)], 0.025)
    for i in range(7):
        # Strands over the bend.
        s = (i - 3) / 3
        cord([np.array([s * (0.05 + 0.018 * q), 0.305 - 0.133 * np.sin(q * np.pi / 2) + 0.018 * (1 - s * s) * (1 - q), 0.046 + 0.125 * q ** 1.2 * (1 - 0.18 * s * s)]) for q in np.linspace(0, 1, 30)], 0.0065, 0.0045, 0.005)
        # Limestone: flat faces with a fine tooth, and hardly any swell.
    f = kit.gaussian_filter(b.f, 0.5)
    for scale, deep in ((0.7, 0.0003), (1.6, 0.00025), (14, 0.0004)):
        n = kit.gaussian_filter(rng.standard_normal(f.shape).astype(np.float32), scale)
        f += n / n.std() * deep
    v, t, _, _ = kit.marching_cubes(f, 0.0)
    return b.lo + v * H, t


if __name__ == '__main__':
    v, f = carve()
    v[:, 1] -= v[:, 1].min()
    print('casting', len(f), v.min(0), v.max(0))
    np.savez(sys.argv[1], v=v.astype(np.float32), f=f.astype(np.int32), up=1)
    if '--look' in sys.argv:
        import trimesh
        from PIL import Image
        m = trimesh.Trimesh(v, f, process=False)
        ray = trimesh.ray.ray_pyembree.RayMeshIntersector(m, scale_to_box=False)
        sun, sheets = unit([-0.25, 0.75, 0.75]), []
        for turn in (-61, -20, 25, -100):
            c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
            right, ahead = np.array([c, 0, -s]), unit([-s, -0.1, -c])
            X, Y = np.meshgrid(np.arange(-0.3, 0.3, 0.0013), np.arange(1.33, -0.05, -0.0013))
            o = (X[..., None] * right + Y[..., None] * np.array([0, 1, 0]) - ahead * 3 + [0, 0.3, 0]).reshape(-1, 3)
            t, i, p = ray.intersects_id(o, np.tile(ahead, (len(o), 1)), multiple_hits=False, return_locations=True)
            q = m.face_normals[t]
            lit = np.clip(q @ sun, 0, 1) * ~ray.intersects_any(p + q * 0.002, np.tile(sun, (len(p), 1)))
            shade = np.full(len(o), 0.12)
            shade[i] = 0.3 + 0.18 * q[:, 1] + 0.62 * lit
            sheets.append(shade.reshape(X.shape))
        Image.fromarray((np.clip(np.hstack(sheets), 0, 1) * 255).astype(np.uint8)).save(sys.argv[sys.argv.index('--look') + 1])
