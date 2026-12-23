"""A face with real eyelids, nose and lips, for a figure whose own face melted.

  from visage import Face
  face = Face('woman')
  V, F = face.V, face.F                       closed at the neck, blank eyes in place
  p, off = face.seat(marks, project)          turn and size that lay its marks on the plate
  V = face.at(p)

`marks` maps names of `MARKS` to pixels of the plate. `project` takes points in the frame of the
figure and returns pixels. The six numbers of p are yaw, pitch and roll, the size, and where the
point between the eyes goes in x and y. Its depth is given apart, because one plate can't show it.
`blend` then grows it into the figure: inside a soft oval round the face the figure takes its skin,
and hair that lay in front of the old face stays only outside that oval.
"""
import numpy as np
import trimesh
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

# on the face at rest, metres: across (her left is plus), up. Depth is read off the surface.
MARKS = {
    'eye.R': (-0.032, 0.879),
    'eye.L': (0.032, 0.879),
    'bridge': (0, 0.880),
    'nose': (0, 0.846),
    'mouth': (0, 0.812),
    'corner.R': (-0.025, 0.812),
    'corner.L': (0.025, 0.812),
    'chin': (0, 0.780),
    'brow': (0, 0.915),
    'cheek.R': (-0.058, 0.850),
    'cheek.L': (0.058, 0.850),
}
O = np.array([0, 0.879, 0.135])


class Face:
    def __init__(self, kind='woman', fine=2):
        from person import Person

        who = Person(kind)
        v = who.pose({}, who.p0)[0].numpy()
        m = trimesh.Trimesh(v, who.faces, process=False)
        m.merge_vertices()
        parts = m.split(only_watertight=False)
        body = max(parts, key=lambda q: len(q.faces))
        F = body.faces[(body.vertices[body.faces][:, :, 1] > 0.70).all(1)]
        skin = trimesh.Trimesh(body.vertices, F, process=True).subdivide_loop(fine)
        whole = body.subdivide_loop(fine)
        eyes = [q.subdivide_loop(fine) for q in parts if len(q.faces) == 140]
        self.skin = skin
        self.parts = [(np.asarray(q.vertices) - O, np.asarray(q.faces)) for q in [skin, *eyes]]
        ray = trimesh.ray.ray_pyembree.RayMeshIntersector(skin, scale_to_box=False)
        self.whole = [(np.asarray(q.vertices) - O, np.asarray(q.faces)) for q in [whole, *eyes]]
        self.marks = {}
        for name, (x, y) in MARKS.items():
            hit, _, _ = ray.intersects_location([[x, y, 1.0]], [[0, 0, -1.0]], multiple_hits=False)
            z = hit[0][2] if len(hit) else 0.13
            self.marks[name] = np.array([x, y, max(z, 0.1)]) - O

    @staticmethod
    def move(p, q, depth):
        """turn by p[0:3] degrees, size p[3], to x p[4], y p[5] and the given depth"""
        return Rotation.from_euler('yxz', p[:3], degrees=True).apply(q) * p[3] + [p[4], p[5], depth]

    def seat(self, marks, project, depth, start, hold=(25, 20, 25)):
        """`hold`: degrees by which the turn may leave `start` before it costs as much as ten pixels"""
        names = list(marks)
        A = np.array([self.marks[n] for n in names])
        B = np.array([marks[n] for n in names], float)
        off = lambda p: (project(self.move(p, A, depth)) - B) / 3
        stay = lambda p: (np.asarray(p[:3]) - start[:3]) / hold * 3
        r = least_squares(lambda p: np.r_[off(p).ravel(), stay(p)], start, x_scale=[10, 10, 10, 0.1, 0.02, 0.02], loss='soft_l1')
        return r.x, {n: (o * 3).round(1).tolist() for n, o in zip(names, off(r.x))}

    def blend(self, v, f, p, depth, bend=None, h=0.0011, oval=(0.072, 0.092), rim=0.22, settle=0.012):
        """v, f: the figure, closed. `bend` moves points of the seated face, for features no head has at rest.
        `oval`: half width and half height of the part that is taken over, at rest. `settle`: how far the face
        may move in depth to lie level with the old skin along the rim. Returns the new figure."""
        import manifold3d as m3
        from scipy import ndimage as nd
        from skimage.measure import marching_cubes
        from weldn import field

        s, turn = p[3], Rotation.from_euler('yxz', p[:3], degrees=True)
        c = np.array([0, -0.030, 0.0])
        middle = turn.apply(c) * s + [p[4], p[5], depth]
        R = 0.125 * s
        lo, hi = middle - R, middle + R

        def far(D, h):  # `field` only measures close to the skin; count steps further out
            out = D > 0
            steps = np.where(out, nd.distance_transform_edt(out), -nd.distance_transform_edt(~out)) * h
            return np.where(np.abs(D) >= 0.0299, steps, D)

        D, X, Y, Z, h = field(v, f, lo, hi, h=h, reach=0.03, N=1500000)
        D = far(D, h)
        G = np.stack(np.meshgrid(X, Y, Z, indexing='ij'), -1)

        def skin(z):
            out = None
            for V, F in self.whole:
                q = self.move(p, V, z)
                q = bend(q) if bend else q
                d = far(field(q, F, lo, hi, h=h, reach=0.03, N=1500000)[0], h)
                out = d if out is None else np.minimum(out, d)
            return out

        q = turn.inv().apply((G.reshape(-1, 3) - [p[4], p[5], depth]) / s).reshape(G.shape)
        r = np.hypot(q[..., 0] / oval[0], (q[..., 1] - c[1]) / oval[1])
        ring = (np.abs(r - 1) < 0.12) & (q[..., 2] > -0.03)
        E = skin(depth)
        if settle:  # bring the new face level with the old skin along the rim
            for _ in range(2):
                on = ring & (np.abs(E) < h)
                step = float(np.clip(np.median(D[on]), -settle / 2, settle / 2))
                print('settled by', round(step, 4))
                depth = depth - step
                E = nd.shift(E, (0, 0, -step / h), order=1, mode='nearest')
        w = np.clip((1 - r) / rim, 0, 1) * np.clip((q[..., 2] + 0.045) / 0.02, 0, 1)
        w = w * w * (3 - 2 * w)
        skull = np.clip((q[..., 1] + 0.105) / 0.02, 0, 1) * np.clip((q[..., 2] + 0.12) / 0.03, 0, 1)
        skull = skull * np.clip((0.074 - np.abs(q[..., 0])) / 0.006, 0, 1)  # no ears
        both = np.minimum(D, E + (1 - skull) * 0.05 + 0.006 * s)  # the new head, a little smaller, behind the old hair
        N = both + (E - both) * w
        t, k, _, _ = marching_cubes(np.pad(N, 1, constant_values=1.0), 0.0)
        t = (t - 1) * h + [X[0], Y[0], Z[0]]
        man = lambda V, F: m3.Manifold(m3.Mesh(np.asarray(V, 'f4'), np.asarray(F, 'u4')))
        new = m3.Manifold()
        for part in trimesh.Trimesh(t, k).split(only_watertight=True):
            if len(part.faces) < 500:
                continue
            if part.volume < 0:
                part.invert()
            new = new + man(part.vertices, part.faces)
        a, b = lo + 3 * h, hi - 3 * h
        box = m3.Manifold.cube((b - a).tolist()).translate(a.tolist())
        big = m3.Manifold.cube((b - a + 0.002).tolist()).translate((a - 0.001).tolist())
        g = ((man(v, f) - box) + (new ^ big)).to_mesh()
        return np.asarray(g.vert_properties)[:, :3].astype(float), np.asarray(g.tri_verts), depth


def lock(path, wide, thick, out, twist=0.25, step=0.0015):
    """One lock of hair as a closed solid: `path` through a few points, half widths `wide` and `thick` along it,
    `out` the direction away from the head. Four grooves run along it and turn slowly."""
    from scipy.interpolate import CubicSpline

    path = np.asarray(path, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    n = max(12, int(t[-1] / step))
    u = np.linspace(0, t[-1], n)
    c, along = CubicSpline(t, path)(u), CubicSpline(t, path)(u, 1)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    k = np.linspace(0, 1, len(wide))
    a, b = np.interp(u / t[-1], k, wide), np.interp(u / t[-1], k, thick)
    side = np.cross(along, out)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    up = np.cross(side, along)
    w = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    turn = twist * np.sin(u / t[-1] * 5)[:, None]
    r = 1 - 0.20 * (0.5 + 0.5 * np.cos(4 * (w[None] + turn))) ** 4
    ring = c[:, None] + side[:, None] * (a[:, None] * np.cos(w) * r)[..., None] + up[:, None] * (b[:, None] * np.sin(w) * r)[..., None]
    V = np.vstack([ring.reshape(-1, 3), c[:1], c[-1:]])
    m = len(w)
    F = []
    for i in range(n - 1):
        for j in range(m):
            A, B, C, D = i * m + j, i * m + (j + 1) % m, (i + 1) * m + j, (i + 1) * m + (j + 1) % m
            F += [[A, B, D], [A, D, C]]
    F += [[n * m, (j + 1) % m, j] for j in range(m)] + [[n * m + 1, (n - 1) * m + j, (n - 1) * m + (j + 1) % m] for j in range(m)]
    q = trimesh.Trimesh(V, F, process=False)
    if q.volume < 0:
        q.invert()
    return np.asarray(q.vertices), np.asarray(q.faces)
