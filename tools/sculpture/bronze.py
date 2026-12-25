"""Shapes for bronze castings as distances in a grid, joined with a narrow fillet. Used by bridge_lamp.py
and bridge_lamp_top.py. Metres, y up."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

H = 0.0028


def melt(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Grid:
    """Distances on a box. Points are x, y, z in arrays."""

    def __init__(self, n, origin):
        self.lo = np.array(origin, float)
        self.f = np.full(n, 0.05, np.float32)

    def box(self, a, b):
        i = np.clip(np.floor((np.array(a) - self.lo) / H).astype(int), 0, self.f.shape)
        j = np.clip(np.ceil((np.array(b) - self.lo) / H).astype(int), 0, self.f.shape)
        s = tuple(slice(p, q) for p, q in zip(i, j))
        return s, np.meshgrid(*[(self.lo[k] + H * np.arange(i[k], j[k])).astype(np.float32) for k in range(3)], indexing='ij', copy=False)

    def join(self, a, b, shape, k=0.006, cut=False):
        s, p = self.box(a, b)
        if not p[0].size:
            return
        d = shape(*p).astype(np.float32)
        self.f[s] = -melt(-self.f[s], d, k) if cut else melt(self.f[s], d, k)

    def egg(self, c, r, way=None, up=(0, 1, 0), k=0.005):
        """An ellipsoid, its first radius along `way`, its third along `up`."""
        c, r = np.array(c, float), np.array(np.broadcast_to(r, 3), float)
        x = np.array(way if way is not None else (1, 0, 0), float)
        x /= np.linalg.norm(x)
        z = np.array(up, float) - np.dot(up, x) * x
        if np.linalg.norm(z) < 1e-3:
            z = np.cross(x, (0.3, 0.1, 1))
        z /= np.linalg.norm(z)
        y = np.cross(z, x)

        def shape(X, Y, Z):
            q = [(X - c[0]) * a[0] + (Y - c[1]) * a[1] + (Z - c[2]) * a[2] for a in (x, y, z)]
            a = np.sqrt(sum((v / w) ** 2 for v, w in zip(q, r)))
            b = np.sqrt(sum((v / w**2) ** 2 for v, w in zip(q, r)))
            return a * (a - 1) / np.maximum(b, 1e-5)

        m = r.max() + k + 2 * H
        self.join(c - m, c + m, shape, k)

    def limb(self, points, k=0.005, flat=1.0, up=(0, 0, 1)):
        """A tapering stroke through (x, y, z, r). flat thins it along `up`."""
        p = np.array(points, float)
        t = np.linspace(0, len(p) - 1, max(2, 7 * (len(p) - 1)))
        i = np.clip(t.astype(int), 0, len(p) - 2)
        u = (t - i)[:, None]
        a, b, c, d = p[np.maximum(i - 1, 0)], p[i], p[i + 1], p[np.minimum(i + 2, len(p) - 1)]
        q = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u**2 + (3 * b - a - 3 * c + d) * u**3)
        q[:, 3] = np.maximum(q[:, 3], 0.0012)
        z = np.array(up, float) / np.linalg.norm(up)
        m = q[:, 3].max() + k + 2 * H

        def shape(X, Y, Z):
            best = np.full(X.shape, 1.0, np.float32)
            for v, w in zip(q[:-1], q[1:]):
                e = w[:3] - v[:3]
                P = [X - v[0], Y - v[1], Z - v[2]]
                s = np.clip(sum(a * b for a, b in zip(P, e)) / max(e @ e, 1e-9), 0, 1)
                P = [a - s * b for a, b in zip(P, e)]
                h = sum(a * b for a, b in zip(P, z))
                rr = sum(a * a for a in P)
                if flat != 1:
                    rr = rr + h * h * (1 / flat**2 - 1)
                best = np.minimum(best, np.sqrt(rr) - (v[3] + s * (w[3] - v[3])))
            return best

        self.join(q[:, :3].min(0) - m, q[:, :3].max(0) + m, shape, k)


def outline(points, size, origin):
    """Signed distance of a polygon in a plane, drawn finer than the grid, or a straight side shows steps."""
    e = H / 6
    n = (int(size[0] / e), int(size[1] / e))
    im = Image.new('L', n[::1])
    ImageDraw.Draw(im).polygon([((x - origin[0]) / e, (y - origin[1]) / e) for x, y in points], fill=1)
    m = np.array(im, bool)
    d = (distance_transform_edt(~m) - distance_transform_edt(m)).astype(np.float32) * e
    d = gaussian_filter(d, 4)
    return lambda x, y: map_coordinates(d, [(y - origin[1]) / e, (x - origin[0]) / e], order=1, mode='nearest')


def curve(points, n=14):
    p = np.array(points, float)
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for u in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u**2 + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out + [p[-1]])


def beside(line, size, origin):
    """Distance to a line in a plane."""
    e = H / 4
    im = Image.new('L', (int(size[0] / e), int(size[1] / e)))
    ImageDraw.Draw(im).line([((x - origin[0]) / e, (y - origin[1]) / e) for x, y in line], fill=1)
    d = gaussian_filter(distance_transform_edt(~np.array(im, bool)).astype(np.float32), 1.5) * e
    return lambda x, y: map_coordinates(d, [(y - origin[1]) / e, (x - origin[0]) / e], order=1, mode='nearest')


def mirrored(f):
    """A quarter, x and z from 0, made whole."""
    f = np.concatenate([f[:0:-1], f], 0)
    return np.concatenate([f[:, :, :0:-1], f], 2)


def save(g, target, foot=0.0):
    """Cast, chased and worn: nothing left truly sharp. The largest closed skin is kept.

    `foot` is the height that becomes the ground of the casting."""
    import trimesh

    f = gaussian_filter(g.f, 0.5)
    for a in range(3):
        for e in (0, -1):
            f[tuple(e if k == a else slice(None) for k in range(3))] = 0.05
    v, t, _, _ = marching_cubes(f, 0.0, allow_degenerate=False)
    m = trimesh.Trimesh((g.lo + v * H).astype(np.float32), t[:, ::-1], process=False)
    parts = m.split(only_watertight=False)
    m = max(parts, key=lambda q: len(q.faces))
    if m.volume < 0:
        m.invert()
    m.apply_translation([0, -foot, 0])
    print(len(m.faces), 'faces', m.bounds.round(3).tolist(), 'closed', m.is_watertight, 'loose', sorted(len(q.faces) for q in parts)[:-1][-5:])
    np.savez(target, v=m.vertices.astype(np.float32), f=m.faces.astype(np.int32), up=1)
