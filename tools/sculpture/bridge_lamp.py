"""bridge_lamp.py out.npz -- the foot of the 28 ordinary lamps of the Pont Alexandre III, up to the first leaves of the shaft.

Heights and widths come from Rol 751 (x 6000-6450, y 1980-3080), which looks at one from
afar: 192 pixels to the unit of `stem` in src/places/bridge/bridgeCandelabrum.ts. The forms
are those of the same castings today (eutouring.com, page 564, to look at only): four
scrolled consoles on lion's paws, an oval shield in a garland on each side, a ring of eight
shells with rosettes between, and a bulb in acanthus leaves. The shields carry the ship of
Paris, the eagle of Russia and the letters RF. Which shield looks which way on which lamp is
inferred, and so are the leaves behind the scrolls.

Forms are distances in a grid, joined with a narrow fillet as in cast bronze. y up. A quarter
holds a console on its middle. It is mirrored, and then each side gets its shield.
pack.py --still makes the files.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

H = 0.0028
top, reach = 1.262, 0.56
quarter = (int(reach / H), int(top / H) + 6, int(reach / H))
low = -4 * H
pi, tau = np.pi, 2 * np.pi
half = np.sqrt(0.5)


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
    """Signed distance of a polygon in a plane, sampled four times finer than the grid."""
    e = H / 2
    n = (int(size[0] / e), int(size[1] / e))
    im = Image.new('L', n[::1])
    ImageDraw.Draw(im).polygon([((x - origin[0]) / e, (y - origin[1]) / e) for x, y in points], fill=1)
    m = np.array(im, bool)
    d = (distance_transform_edt(~m) - distance_transform_edt(m)).astype(np.float32) * e
    d = gaussian_filter(d, 1.2)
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
    e = H / 2
    im = Image.new('L', (int(size[0] / e), int(size[1] / e)))
    ImageDraw.Draw(im).line([((x - origin[0]) / e, (y - origin[1]) / e) for x, y in line], fill=1)
    d = distance_transform_edt(~np.array(im, bool)).astype(np.float32) * e
    return lambda x, y: map_coordinates(d, [(y - origin[1]) / e, (x - origin[0]) / e], order=1, mode='nearest')


# ---- The quarter with a console on its middle: r outward on the diagonal, s across it.
g = Grid(quarter, (0, low, 0))
whole = ((0, low, 0), (reach, top + 0.02, reach))
plane = ((0.7, 1.4), (-0.05, -0.05))

# The slab: a square with hollow sides and cut corners, in two steps.
def slab(X, Y, Z):
    a, b = np.maximum(X, Z), np.minimum(X, Z)
    d = np.maximum((a - (0.262 + 0.62 * b * b)) * 0.93, (X + Z) * half - 0.468)
    one = np.maximum(d, np.maximum(Y - 0.02, -Y))
    two = np.maximum(d + 0.011, np.maximum(Y - 0.037, -Y))
    return melt(one, two, 0.004)


g.join(whole[0], (reach, 0.06, reach), slab)
g.egg((0, 0.037, 0.225), (0.016, 0.016, 0.011))
g.egg((0.225, 0.037, 0), (0.016, 0.016, 0.011))

# The core, turned. The space between the paws is open round its narrow stem.
line = [(0, 0.03), (0.205, 0.03), (0.207, 0.048), (0.197, 0.058), (0.183, 0.063), (0.163, 0.082), (0.143, 0.108), (0.135, 0.128), (0.14, 0.136), (0.14, 0.147), (0.125, 0.155), (0.113, 0.162), (0.108, 0.19), (0.118, 0.205), (0.15, 0.235), (0.196, 0.275), (0.219, 0.33), (0.226, 0.42), (0.224, 0.55), (0.214, 0.6), (0.216, 0.625), (0.228, 0.633), (0.229, 0.65), (0.217, 0.657), (0.221, 0.672), (0.232, 0.68), (0.232, 0.7), (0.215, 0.725), (0, 0.725)]
turned = outline(line, *plane)


def core(X, Y, Z):
    r = np.hypot(X, Z)
    a = np.arctan2(X, Z)
    # Upright tongues round the hollow of the foot.
    t = np.abs(np.sin(a * 14))
    on = step(0.062, 0.072, Y) * step(0.128, 0.118, Y)
    return turned(r - on * 0.006 * step(0.18, 0.5, t), Y)


g.join(whole[0], (0.26, 0.75, 0.26), core)

# The console. Its side shows a scroll, wound three times, that runs up into a small one.
eye, crown = np.array((0.334, 0.352)), np.array((0.292, 0.622))
big = [eye + (0.116 * (1 - t) ** 0.85 + 0.011) * np.array((np.cos(a), np.sin(a))) for t, a in zip(np.linspace(0, 1, 160), 0.35 - np.linspace(0, 1, 160) * tau * 2.35)]
small = [crown + (0.041 * (1 - t) ** 0.8 + 0.006) * np.array((np.cos(a), np.sin(a))) for t, a in zip(np.linspace(0, 1, 90), pi + 0.35 - np.linspace(0, 1, 90) * tau * 1.7)]
neck = curve([small[0], (0.256, 0.575), (0.284, 0.522), (0.345, 0.482), (0.412, 0.441), big[0]])
spiral = np.vstack([small[::-1], neck, big])
body = np.vstack([small[:58][::-1], neck, big[:62], [(0.226, 0.4), (0.218, 0.5), (0.216, 0.61), (0.24, 0.655)]])
filled, wound = outline(body, *plane), beside(spiral, *plane)
back = beside(np.vstack([neck[4:], big[:40]]), *plane)


def console(X, Y, Z):
    r, s = (X + Z) * half, np.abs(X - Z) * half
    d = filled(r, Y) - 0.011
    w = 0.066 - 0.016 * step(0.42, 0.62, Y)
    # A raised lip follows the scroll, with a hollow band beside it. The eye stands proud.
    l = wound(r, Y)
    w = w + 0.0085 * np.exp(-((l / 0.0062) ** 2)) - 0.004 * np.exp(-(((l - 0.017) / 0.008) ** 2))
    w = w + 0.012 * np.exp(-(((r - eye[0]) ** 2 + (Y - eye[1]) ** 2) / 0.013**2)) + 0.008 * np.exp(-(((r - crown[0]) ** 2 + (Y - crown[1]) ** 2) / 0.009**2))
    # The outer face carries one long leaf, ribbed, with a lobed edge.
    out = step(0.026, 0.0, back(r, Y))
    along = np.arctan2(Y - 0.36, r - 0.28)
    # Two hollow furrows lie either side of its rib, and shallow notches cut the edge.
    notch = np.abs(np.sin(along * 7 + s * 14)) ** 6
    leaf = 0.006 * np.exp(-((s / 0.008) ** 2)) - 0.0065 * np.exp(-(((s - 0.024) / 0.011) ** 2)) + 0.003 * np.exp(-(((s - 0.043) / 0.008) ** 2)) - 0.007 * notch * step(0.03, 0.058, s)
    d = d - out * leaf
    q = np.maximum(d, s - w)
    # Rounded where the face meets the side.
    return np.where((d > -0.012) & (s - w > -0.012), np.hypot(np.maximum(d + 0.012, 0), np.maximum(s - w + 0.012, 0)) - 0.012, q)


g.join((0.08, 0.18, 0.08), (0.48, 0.7, 0.48), console, 0.012)
D, S, U = np.array((half, 0, half)), np.array((half, 0, -half)), np.array((0, 1.0, 0))
at = lambda r, y, s: D * r + U * y + S * s

# The tip of that leaf turns out at the shoulder.
for e, k in ((-0.026, 0.8), (-0.009, 1), (0.009, 1), (0.026, 0.8)):
    g.limb([(*at(0.395, 0.455, e), 0.016), (*at(0.408, 0.482, e), 0.0135), (*at(0.421, 0.482 + 0.018 * k, e), 0.011), (*at(0.436, 0.482 + 0.017 * k, e), 0.0085), (*at(0.441, 0.482 + 0.006 * k, e), 0.0045)], 0.007)
for e in (-1, 1):
    # Small leaves spring from the scroll toward the shield.
    for (r0, y0), (r1, y1), wide in (((0.285, 0.47), (0.235, 0.535), 0.013), ((0.262, 0.455), (0.222, 0.49), 0.011), ((0.3, 0.49), (0.246, 0.575), 0.011), ((0.25, 0.42), (0.219, 0.44), 0.010)):
        m = ((r0 + r1) / 2 - 0.012, (y0 + y1) / 2 - 0.004)
        g.limb([(*at(r0, y0, e * 0.055), 0.006), (*at(m[0], m[1], e * 0.07), wide), (*at(r1, y1, e * 0.085), wide * 0.75), (*at(r1 - 0.002, y1 + 0.016, e * 0.098), 0.003)], 0.004)
# A frill of lobes where the scroll ends on the leg.
for i in range(18):
    a = tau * i / 18
    c = at(0.35 + 0.092 * np.cos(a), 0.226 + 0.006 * np.cos(2 * a), 0.082 * np.sin(a))
    g.egg(c, (0.026, 0.0165, 0.0125), D * np.cos(a) + S * np.sin(a) - U * 0.35, k=0.004)
g.egg(at(0.345, 0.228, 0), (0.088, 0.072, 0.02), D, U)
# The leg and the paw: four toes with claws, a heel, and tendons down to each toe.
g.limb([(*at(0.325, 0.235, 0), 0.062), (*at(0.322, 0.18, 0), 0.055), (*at(0.33, 0.125, 0), 0.056), (*at(0.35, 0.09, 0), 0.054)], 0.01)
g.egg(at(0.365, 0.078, 0), (0.092, 0.078, 0.05), D, U, 0.012)
g.egg(at(0.288, 0.066, 0), (0.035, 0.04, 0.034), D, U, 0.01)
for s, far, fan in ((-0.073, 0.392, -0.36), (-0.0255, 0.43, -0.1), (0.0255, 0.43, 0.1), (0.073, 0.392, 0.36)):
    w = D * np.cos(fan) + S * np.sin(fan)
    c = at(far, 0.082, s)
    g.egg(c - w * 0.008, (0.036, 0.024, 0.034), w - U * 0.35, k=0.004)
    g.egg(c + w * 0.02 - U * 0.022, (0.024, 0.021, 0.025), w - U * 0.3, k=0.004)
    g.limb([(*(c + w * 0.034 - U * 0.018), 0.009), (*(c + w * 0.043 - U * 0.027), 0.007), (*(c + w * 0.045 - U * 0.036), 0.004)], 0.002)
    g.limb([(*at(0.336, 0.17, s * 0.62), 0.009), (*at(0.366, 0.128, s * 0.85), 0.011), (*(c - w * 0.012 + U * 0.014), 0.012)], 0.008)

# The ring of shells. u runs round it, v over it from below.
def ring(X, Y, Z):
    r = np.hypot(X, Z)
    a = np.arctan2(X, Z)
    turn = np.arctan2(Y - 0.777, r - 0.196)
    d = np.hypot(r - 0.196, (Y - 0.777) / 1.02) - 0.074
    u = (np.mod(a / (pi / 4) + 0.5, 1) - 0.5) * (pi / 4) * 0.27
    v = turn * 0.078 + 0.098
    fan = np.arctan2(u * 0.78, np.maximum(v + 0.03, 1e-4))
    long = np.hypot(u * 0.9, v)
    lobes = np.cos(fan * 19)
    edge = 0.205 + 0.007 * lobes - 0.05 * np.abs(fan / 0.8) ** 2.5
    on = step(edge + 0.004, edge - 0.004, long) * step(1.45, 1.35, np.abs(fan)) * step(-0.02, 0.0, v)
    ribs = (0.006 - 0.0105 * np.abs(np.sin(fan * 9.5)) ** 5) * step(0.02, 0.07, v) + 0.0018 * np.sin(long * 210) * step(0.05, 0.1, long)
    return d - on * (0.0075 + ribs)


g.join((0, 0.69, 0), (0.31, 0.88, 0.31), ring, 0.004)
for i in range(2):
    a = pi / 8 + i * pi / 4
    for v, size in ((0.15, 1.35), (0.85, 0.85), (-0.62, 0.95)):
        o = np.array((np.sin(a) * np.cos(v), np.sin(v), np.cos(a) * np.cos(v)))
        c = np.array((np.sin(a) * 0.196, 0.777, np.cos(a) * 0.196)) + o * 0.08
        x = np.array((np.cos(a), 0, -np.sin(a)))
        y = np.cross(o, x)
        for j in range(6):
            t = tau * j / 6 + v
            w = x * np.cos(t) + y * np.sin(t)
            g.egg(c + w * 0.0145 * size, (0.0125 * size, 0.0082 * size, 0.0065), w + o * 0.25, o, 0.0025)
        g.egg(c + o * 0.004, 0.0066 * size, k=0.002)

# Collar and bulb. Eight leaves climb it, each curling over at its tip, eight more behind.
line = [(0, 0.84), (0.19, 0.84), (0.192, 0.857), (0.17, 0.866), (0.158, 0.872), (0.156, 0.885), (0.163, 0.891), (0.164, 0.9), (0.153, 0.906), (0.156, 0.916)] + [tuple(p) for p in curve([(0.166, 0.93), (0.186, 0.975), (0.194, 1.03), (0.186, 1.09), (0.168, 1.145), (0.15, 1.195), (0.139, 1.25), (0.136, 1.3)])] + [(0, 1.3)]
bulb = outline(line, *plane)


def leafed(X, Y, Z):
    r = np.hypot(X, Z)
    a = np.arctan2(X, Z)
    d = bulb(r, Y)
    # Flutes of the shaft begin above the leaves.
    d = d + 0.006 * (1 - np.abs(np.sin(a * 8)) ** 0.6) * step(1.15, 1.19, Y)
    for turn, foot, tip, wide, high in ((0.5, 0.915, 1.115, 0.056, 0.007), (0.0, 0.915, 1.17, 0.073, 0.013)):
        u = np.abs((np.mod(a / (pi / 4) + 0.5 + turn, 1) - 0.5) * (pi / 4) * 0.19)
        t = np.clip((Y - foot) / (tip - foot), -0.2, 1.2)
        w = wide * np.sqrt(np.clip(np.sin(pi * np.clip(0.22 + 0.76 * t, 0, 1)), 0, 1))
        # Lobes lean upward, five to a side, with a deep eye between.
        beat = (t * 3.6 - u / wide * 0.5) % 1
        w = w * (0.8 + 0.22 * np.sin(pi * beat) ** 0.55)
        on = step(0.0025, -0.0025, u - w) * step(-0.06, 0.0, t) * step(1.06, 1.0, t)
        vein = 0.005 * np.exp(-((u / 0.0045) ** 2)) + 0.0042 * (np.sin(pi * beat) ** 0.6 - 0.6) * step(0.004, 0.02, u)
        cup = 0.005 * (u / np.maximum(w, 0.004)) ** 2
        d = d - on * (high + vein + cup)
    return d


g.join((0, 0.83, 0), (0.24, top + 0.02, 0.24), leafed, 0.003)
for i in range(3):
    a = i * pi / 4
    o = np.array((np.sin(a), 0, np.cos(a)))
    x = np.array((np.cos(a), 0, -np.sin(a)))
    p = lambda r, y, s: o * r + U * y + x * s
    # The tip: a broad roll that hangs over, thinner to its sides.
    for s in np.linspace(-0.03, 0.03, 7):
        k = 1 - (s / 0.042) ** 2
        g.limb([(*p(0.176, 1.12, s), 0.01), (*p(0.18, 1.15, s), 0.0105), (*p(0.19, 1.15 + 0.033 * k, s), 0.0095), (*p(0.206, 1.15 + 0.03 * k, s), 0.0085), (*p(0.214, 1.15 + 0.012 * k, s * 0.95), 0.007), (*p(0.207, 1.15 - 0.002 * k, s * 0.9), 0.0045)], 0.004)
    b = a + pi / 8
    o = np.array((np.sin(b), 0, np.cos(b)))
    x = np.array((np.cos(b), 0, -np.sin(b)))
    for e in (-1, 1):
        # Pairs of small scrolls between the tips.
        c = o * 0.166 + U * 1.166 + x * 0.015 * e
        for t in np.linspace(0, tau * 1.3, 26):
            q = 0.013 * (1 - t / (tau * 1.75))
            g.egg(c + x * e * q * np.cos(t) + U * q * np.sin(t) + o * 0.006, 0.0046, k=0.002)
        g.limb([(*(o * 0.178 + U * 1.09 + x * 0.006 * e), 0.005), (*(o * 0.172 + U * 1.13 + x * 0.013 * e), 0.006), (*(c + o * 0.004 - U * 0.012), 0.005)], 0.003)

# ---- All four quarters, then a shield on each side.
f = g.f
del g
f = np.concatenate([f[:0:-1], f], 0)
f = np.concatenate([f[:, :, :0:-1], f], 2)
g = Grid((1, 1, 1), (-(quarter[0] - 1) * H, low, -(quarter[2] - 1) * H))
g.f = f
rng = np.random.default_rng(1900)

P = 1600  # points to a metre for the drawings on the shields
W, T = 0.2, 0.28


def drawing(paint):
    im = Image.new('L', (int(W * P), int(T * P)))
    pen = ImageDraw.Draw(im)
    paint(pen, lambda x, y: ((x + W / 2) * P, (T / 2 - y) * P))
    return np.array(im, np.float32) / 255


def rounded(m, wide):
    """A drawing as relief: rises from its edge like modelled wax."""
    d = distance_transform_edt(m > 0.5) / P
    return np.sqrt(np.clip(1 - (1 - np.clip(d / wide, 0, 1)) ** 2, 0, 1))


def stroke(pen, at, points, w):
    q = curve(points, 10)
    r = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(w)), w)
    for (x, y), e in zip(q, r):
        X, Y = at(x, y)
        pen.ellipse([X - e * P, Y - e * P, X + e * P, Y + e * P], fill=255)


def letters():
    def name(pen, at):
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', int(0.125 * P))
        pen.text(at(-0.022, -0.026), 'R', 255, font, anchor='mm')

    def second(pen, at):
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', int(0.125 * P))
        pen.text(at(0.016, 0.026), 'F', 255, font, anchor='mm')

    def leaves(pen, at):
        for e in (-1, 1):
            stem = curve([(0.0, -0.103), (0.04 * e, -0.08), (0.068 * e, -0.025), (0.064 * e, 0.035), (0.036 * e, 0.09)])
            stroke(pen, at, stem[::6], (0.0022, 0.0016))
            for i in range(5, len(stem) - 2, 5):
                t = stem[i + 1] - stem[i - 1]
                t /= np.linalg.norm(t)
                n = np.array((-t[1], t[0]))
                for s in (-1, 1):
                    a = stem[i]
                    b = a + t * 0.017 + n * s * 0.013
                    stroke(pen, at, [a, (a + b) / 2, b], (0.0012, 0.0052, 0.0012))

    return 0.0045 * rounded(drawing(leaves), 0.005) + 0.0065 * rounded(drawing(name), 0.004), 0.011 * rounded(drawing(second), 0.004)


def ship():
    def hull(pen, at):
        pen.polygon([at(*p) for p in curve([(-0.062, -0.012), (-0.05, -0.04), (-0.02, -0.056), (0.03, -0.054), (0.056, -0.028), (0.07, 0.012), (0.052, -0.004), (0.02, -0.016), (-0.03, -0.014), (-0.062, -0.012)])], fill=255)
        stroke(pen, at, [(0.064, 0.0), (0.078, 0.014), (0.074, 0.028)], (0.005, 0.004, 0.002))
        stroke(pen, at, [(-0.058, -0.018), (-0.074, -0.004), (-0.066, 0.012)], (0.005, 0.004, 0.002))

    def sail(pen, at):
        pen.polygon([at(*p) for p in curve([(-0.034, 0.052), (0.0, 0.058), (0.04, 0.05), (0.05, 0.028), (0.044, 0.002), (0.004, -0.006), (-0.034, 0.0), (-0.022, 0.026), (-0.034, 0.052)])], fill=255)
        stroke(pen, at, [(0.004, -0.02), (0.004, 0.09)], (0.0026, 0.002))
        stroke(pen, at, [(0.004, 0.086), (0.022, 0.092), (0.036, 0.084)], (0.004, 0.005, 0.002))
        for x in (-0.055, 0.058):
            stroke(pen, at, [(0.004, 0.08), (x * 0.6, 0.04), (x, -0.012)], (0.0013, 0.0013))

    def sea(pen, at):
        for j in range(4):
            y = -0.062 - 0.0125 * j
            wide = 0.082 - 0.013 * j
            x = np.arange(-wide, wide, 0.011)
            stroke(pen, at, [(a, y + 0.0036 * (-1) ** i) for i, a in enumerate(x)], (0.0026, 0.0036, 0.0026))

    return 0.0055 * rounded(drawing(sea), 0.004), 0.011 * rounded(drawing(hull), 0.013) + 0.0085 * rounded(drawing(sail), 0.016)


def eagle():
    def wings(pen, at):
        for e in (-1, 1):
            for i in range(7):
                a = 1.02 - 0.31 * i
                r = 0.078 - 0.0035 * i
                q = np.array((0.02 * e, 0.012))
                m = q + 0.6 * r * np.array((np.cos(a + 0.35) * e, np.sin(a + 0.35)))
                stroke(pen, at, [q, m, q + r * np.array((np.cos(a) * e, np.sin(a)))], (0.004, 0.0058, 0.003))
        for i in range(-2, 3):
            stroke(pen, at, [(0, -0.04), (0.011 * i, -0.07), (0.017 * i, -0.1 + 0.004 * abs(i))], (0.004, 0.0065, 0.003))

    def body(pen, at):
        stroke(pen, at, [(0, 0.03), (0, -0.01), (0, -0.05)], (0.016, 0.026, 0.01))
        for e in (-1, 1):
            stroke(pen, at, [(0.006 * e, 0.03), (0.018 * e, 0.06), (0.022 * e, 0.076)], (0.011, 0.007, 0.0085))
            stroke(pen, at, [(0.026 * e, 0.077), (0.036 * e, 0.075), (0.04 * e, 0.068)], (0.005, 0.0035, 0.0014))
            stroke(pen, at, [(0.012 * e, -0.035), (0.032 * e, -0.058), (0.046 * e, -0.056)], (0.007, 0.005, 0.003))
            for x in (-0.008, 0, 0.008):
                stroke(pen, at, [(0.022 * e + x, 0.09), (0.022 * e + x * 1.3, 0.101)], (0.0035, 0.0022))
            stroke(pen, at, [(0.022 * e - 0.011, 0.089), (0.022 * e + 0.011, 0.089)], (0.0028, 0.0028))
        for x in (-0.012, 0, 0.012):
            stroke(pen, at, [(x, 0.105), (x * 1.3, 0.121)], (0.0055, 0.003))
        stroke(pen, at, [(-0.017, 0.104), (0.017, 0.104)], (0.0035, 0.0035))

    def arms(pen, at):
        pen.polygon([at(*p) for p in curve([(-0.017, 0.022), (0.017, 0.022), (0.018, -0.012), (0, -0.032), (-0.018, -0.012), (-0.017, 0.022)])], fill=255)

    return 0.007 * rounded(drawing(wings), 0.005), 0.0105 * rounded(drawing(body), 0.009) + 0.004 * rounded(drawing(arms), 0.003)


middle, front = 0.468, 0.224
for turn, emblem in enumerate((ship, eagle, letters, eagle)):
    c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][turn]
    # Out of the side: (x, z) of the side to (X, Z) of the lamp.
    place = lambda x, y, z: (c * x + s * z, y, -s * x + c * z)
    under, over = [gaussian_filter(h, 0.0008 * P) for h in emblem()]
    picture = np.maximum(under, over)

    def shield(X, Y, Z):
        x, z, y = c * X - s * Z, s * X + c * Z, Y - middle
        q = np.sqrt((x / 0.097) ** 2 + (y / 0.131) ** 2)
        d = (q - 1) * 0.1 / np.maximum(1, q)
        dome = front + 0.03 * np.sqrt(np.clip(1 - 0.8 * np.minimum(q, 1) ** 2, 0, 1))
        rim = 0.006 * np.exp(-(((q - 0.95) / 0.04) ** 2))
        h = map_coordinates(picture, [(T / 2 - y) * P, (x + W / 2) * P], order=1, mode='constant')
        return np.maximum(np.maximum(d, z - dome - rim - h * step(0.97, 0.9, q)), 0.12 - z)

    a, b = np.array(place(-0.13, 0.31, 0.1)), np.array(place(0.13, 0.62, 0.3))
    g.join(np.minimum(a, b), np.maximum(a, b), shield, 0.003)
    # The garland: buds in threes that hang down both sides, and meet below.
    for e in (-1, 1):
        for i in range(8):
            t = 0.26 + i * 0.365
            o = np.array((np.sin(t) * e, np.cos(t)))
            way = np.array((np.cos(t) * e, -np.sin(t)))
            x, y = o * (0.123, 0.161)
            y += middle
            z = front + 0.012 - 0.35 * max(0, abs(x) - 0.06) ** 1.2
            size = 1.5 * (0.74 + 0.42 * np.sin(pi * min(1, (i + 1.2) / 7.5))) * rng.uniform(0.94, 1.06)
            for lean, lift, long in ((-0.62, 0.004, 0.85), (0.62, 0.004, 0.85), (0.0, 0.014, 1.0)):
                w = way * np.cos(lean) + o * np.sin(lean)
                p = np.array((x, y)) + w * 0.012
                g.egg(place(p[0], p[1], z + lift), (0.0215 * size * long, 0.0098 * size, 0.0095 * size), place(w[0], w[1], 0.12), place(0, 0, 1), 0.0025)
            g.egg(place(x - way[0] * 0.012, y - way[1] * 0.012, z + 0.006), 0.0088 * size, k=0.003)
        # The ribbon loops away from the knot, over the small scrolls.
        g.limb([(*place(0.012 * e, 0.648, front + 0.018), 0.008), (*place(0.035 * e, 0.664, front + 0.02), 0.013), (*place(0.062 * e, 0.652, front + 0.012), 0.012), (*place(0.075 * e, 0.63, front + 0.004), 0.008), (*place(0.094 * e, 0.634, front - 0.006), 0.011), (*place(0.112 * e, 0.62, front - 0.018), 0.004)], 0.003, 0.45, place(0, 0, 1))
        g.limb([(*place(0.01 * e, 0.645, front + 0.016), 0.006), (*place(0.03 * e, 0.63, front + 0.022), 0.01), (*place(0.05 * e, 0.618, front + 0.016), 0.004)], 0.003, 0.45, place(0, 0, 1))
        # Below, two scrolls back to back, and a leaf that runs from them to the consoles.
        for t in np.linspace(0, tau * 1.6, 44):
            q = 0.027 * (1 - t / (tau * 1.95))
            g.egg(place(0.0285 * e - e * q * np.cos(t), 0.268 + q * np.sin(t), 0.207 + 0.004 * t / tau), 0.0056, k=0.002)
        g.egg(place(0.0285 * e, 0.268, 0.2), (0.027, 0.027, 0.012), place(1, 0, 0), place(0, 0, 1), 0.004)
        g.limb([(*place(0.03 * e, 0.297, 0.206), 0.009), (*place(0.07 * e, 0.309, 0.208), 0.014), (*place(0.115 * e, 0.318, 0.206), 0.013), (*place(0.158 * e, 0.338, 0.2), 0.004)], 0.005, 0.7, place(0, 0, 1))
        g.limb([(*place(0.045 * e, 0.287, 0.204), 0.006), (*place(0.082 * e, 0.284, 0.203), 0.011), (*place(0.118 * e, 0.288, 0.203), 0.004)], 0.005, 0.7, place(0, 0, 1))
    g.egg(place(0, 0.652, front + 0.021), 0.0175, k=0.002)
    g.limb([(*place(0, 0.262, 0.212), 0.005), (*place(0, 0.236, 0.196), 0.012), (*place(0, 0.214, 0.166), 0.004)], 0.004)

# Cast, chased and worn: nothing left truly sharp. Flat below, open nowhere.
f = gaussian_filter(g.f, 0.5)
for a in range(3):
    for e in (0, -1):
        f[tuple(e if k == a else slice(None) for k in range(3))] = 0.05
v, t, _, _ = marching_cubes(f, 0.0, allow_degenerate=False)
v = (g.lo + v * H).astype(np.float32)
import trimesh

m = trimesh.Trimesh(v, t[:, ::-1], process=False)
parts = m.split(only_watertight=False)
m = max(parts, key=lambda q: len(q.faces))
if m.volume < 0:
    m.invert()
print(len(m.faces), 'faces', m.bounds.round(3).tolist(), 'closed', m.is_watertight, 'parts', len(parts))
np.savez(sys.argv[1], v=m.vertices.astype(np.float32), f=m.faces.astype(np.int32), up=1)
