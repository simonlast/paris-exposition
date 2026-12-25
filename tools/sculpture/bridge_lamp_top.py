"""bridge_lamp_top.py out.npz -- shaft, collar and branches of the 28 ordinary lamps of the Pont Alexandre III.

Goes on where bridge_lamp.py ends, in the same units. Heights and widths come from Rol 751
(x 6070-6370, y 1960-2520): the collar at 1.86, the plate at 2.03 and 0.43 wide, the gourd at
2.5 and the arms that sink to 2.05 before they rise to the side lanterns. The forms are those
of the same castings today (eutouring.com, page 564, to look at only): a fluted shaft with
husks, a collar of shells, a leafy bowl under a plate with eight sides, two arms wrapped in
acanthus and four bulrushes. The arms lie along z. The small leaves between are inferred.
"""
import sys
import numpy as np

from bronze import H, Grid, curve, mirrored, outline, save, step

pi, tau = np.pi, 2 * np.pi
half = np.sqrt(0.5)
base, top = 1.2, 2.67
wide, deep = 0.44, 0.8
quarter = (int(wide / H), int((top - base) / H) + 8, int(deep / H))
g = Grid(quarter, (0, base - 4 * H, 0))
rng = np.random.default_rng(1900)
U = np.array((0, 1.0, 0))
plane = ((0.4, 2.8), (-0.05, -0.05))


def unit(a):
    a = np.array(a, float)
    return a / np.linalg.norm(a)


# ---- Everything turned: the shaft, the collar, the bowl, the gourd's foot and head.
line = [(0, 1.2)] + [tuple(p) for p in curve([(0.13, 1.2), (0.135, 1.25), (0.127, 1.31), (0.11, 1.49), (0.09, 1.7), (0.083, 1.79)])]
line += [(0.098, 1.798), (0.102, 1.808), (0.098, 1.818), (0.086, 1.824), (0.09, 1.86), (0.084, 1.9), (0.097, 1.908), (0.099, 1.918), (0.09, 1.926), (0.1, 1.95), (0.13, 1.977), (0.172, 1.998), (0.172, 2.03)]
line += [(0.14, 2.036), (0.1, 2.06), (0.075, 2.12), (0.066, 2.2), (0.06, 2.3), (0.058, 2.37), (0.072, 2.378), (0.072, 2.39), (0.05, 2.4), (0.05, 2.54), (0.071, 2.548), (0.074, 2.56), (0.062, 2.571), (0.055, 2.585), (0.07, 2.6), (0.095, 2.62), (0.1, 2.635), (0.06, 2.645), (0.06, 2.7), (0, 2.7)]
turned = outline(line, *plane)


def core(X, Y, Z):
    r = np.hypot(X, Z)
    a = np.arctan2(X, Z)
    d = turned(r, Y)
    # Eight broad flutes with a fillet between, up to the husks.
    c = np.abs((np.mod(a / (pi / 4) + 0.5, 1) - 0.5) * 2)
    d = d + 0.0085 * np.sqrt(np.clip(1 - (c / 0.8) ** 2, 0, 1)) * step(1.25, 1.29, Y) * step(1.735, 1.71, Y)
    # Lobes under the plate, and on the round head below the great lantern.
    lobe = np.abs(np.sin(a * 8))
    d = d - 0.009 * (lobe**0.7 - 0.4) * step(1.945, 1.965, Y) * step(2.0, 1.99, Y)
    return d - 0.006 * np.abs(np.sin(a * 10)) ** 0.7 * step(2.595, 2.61, Y) * step(2.642, 2.635, Y)


g.join((0, 1.15, 0), (0.24, top + 0.03, 0.24), core, 0.003)


def plate(X, Y, Z):
    # Four long sides and four short, with a small step below.
    a = np.maximum(np.maximum(X, Z) - 0.202, (X + Z) * half - 0.212)
    return np.minimum(np.maximum(a, np.abs(Y - 2.022) - 0.011), np.maximum(a + 0.014, np.abs(Y - 2.005) - 0.01))


g.join((0, 1.97, 0), (0.24, 2.06, 0.24), plate, 0.003)


def gourd(X, Y, Z):
    a = np.arctan2(X, Z)
    r = np.hypot(X, Z)
    c = np.abs(np.sin(a * 6))
    k = 1 - 0.17 * (1 - c**0.6)
    q = np.sqrt((r / (0.112 * k)) ** 2 + ((Y - 2.472) / 0.082) ** 2)
    return (q - 1) * 0.08


g.join((0, 2.37, 0), (0.14, 2.58, 0.14), gourd, 0.003)


def acanthus(path, side, width, lobes=5, k=0.003):
    """A leaf along a path: a broad blade, hollow beside its rib, its edge cut into lobes that lean forward."""
    p = curve(path, 12)
    side = unit(side)
    n = len(p) - 1

    def frame(j):
        way = unit(p[min(j + 3, n)] - p[max(j - 3, 0)])
        across = unit(side - way * np.dot(side, way))
        return way, across, unit(np.cross(way, across))

    width = 1.3 * width
    broad = lambda t: width * np.clip(np.sin(pi * np.clip(0.2 + 0.74 * t, 0, 1)), 0.18, 1)
    for j in range(0, n - 2, 3):
        i = min(j + 3, n)
        g.limb([(*p[j], broad(j / n) * 0.62), (*p[i], broad(i / n) * 0.62)], k, 0.13, frame((i + j) // 2)[2])
    for i in range(lobes):
        t = (i + 0.3) / lobes
        j = int(t * n)
        way, across, face = frame(j)
        w = broad(t)
        for e in (-1, 1):
            out = across * e
            a = p[j] + out * w * 0.35
            m = a + out * w * 0.4 + way * w * 0.32 + face * 0.05 * w
            b = m + out * w * 0.12 + way * w * 0.42 - face * 0.1 * w
            g.limb([(*a, w * 0.3), (*m, w * 0.3), (*b, w * 0.1)], k, 0.24, face)
            g.limb([(*(p[j] + out * w * 0.08), 0.0022), (*(a + face * 0.004 + way * w * 0.12), 0.003), (*(m + face * 0.003), 0.0025)], 0.004)
            g.limb([(*(p[j] + out * w * 0.08), 0.0022), (*(a - face * 0.004 + way * w * 0.12), 0.003), (*(m - face * 0.003), 0.0025)], 0.004)
    g.limb([(*q, 0.0062 * (1.2 - 0.7 * i / n)) for i, q in enumerate(p) if i % 3 == 0 or i == n], k)


# ---- The collar: a shell on each side, and husks that hang down the shaft below it.
for i in range(3):
    a = i * pi / 4
    o = np.array((np.sin(a), 0, np.cos(a)))
    x = np.array((np.cos(a), 0, -np.sin(a)))
    if i % 2 == 0:

        def shell(X, Y, Z):
            u, v, w = X * x[0] + Z * x[2], Y - 1.825, X * o[0] + Z * o[2]
            fan = np.arctan2(u, np.maximum(v + 0.004, 1e-4))
            long = np.hypot(u, v)
            lobes = np.cos(fan * 13)
            edge = 0.079 + 0.004 * lobes - 0.012 * (fan / 1.2) ** 2
            d = np.maximum(long - edge, -v - 0.004)
            high = 0.094 + 0.034 * np.sin(pi * np.clip(long / 0.088, 0, 1) ** 1.2) + 0.0035 * lobes * step(0.012, 0.035, long)
            return np.maximum(np.maximum(d * 0.8, w - high), 0.05 - w)

        c = o * 0.1 + U * 1.86
        g.join(np.minimum(c - 0.1, 9), c + 0.1, shell, 0.004)
        for j in range(5):
            y = 1.79 - 0.03 * j
            r = 0.089 + 0.0055 * j
            for e in (-1, 0, 1):
                g.egg(o * (r + 0.004) + U * (y - 0.008) + x * e * 0.011 * (1 - 0.12 * j), (0.0165, 0.0082 * (1 - 0.1 * j), 0.0085), -U + x * e * 0.5, o, 0.003)
    else:
        for e in (-1, 1):
            for t in np.linspace(0, tau * 1.3, 24):
                q = 0.017 * (1 - t / (tau * 1.8))
                g.egg(o * 0.1 + U * (1.872 + q * np.sin(t)) + x * e * (0.017 - q * np.cos(t)), 0.0048, k=0.002)
        g.egg(o * 0.101 + U * 1.845, (0.02, 0.009, 0.009), U, o)
# Eight leaves carry the bowl.
for i in range(5):
    a = (i - 0.5) * pi / 4
    o = np.array((np.sin(a), 0, np.cos(a)))
    x = np.array((np.cos(a), 0, -np.sin(a)))
    acanthus([(*(o * 0.095 + U * 1.93),), (*(o * 0.12 + U * 1.957),), (*(o * 0.16 + U * 1.98),), (*(o * 0.192 + U * 1.982),), (*(o * 0.2 + U * 1.967),)], x, 0.026, 4, 0.003)

# ---- The arm: it leaves the middle over the plate, sinks, and rises to the lantern.
z = lambda r, y, s=0.0: np.array((s, y, r))
arm = [(0.04, 2.23, 0.044), (0.13, 2.145, 0.046), (0.26, 2.072, 0.043), (0.39, 2.045, 0.039), (0.51, 2.063, 0.037), (0.585, 2.125, 0.038), (0.61, 2.19, 0.043), (0.61, 2.245, 0.055)]
g.limb([(*z(r, y), w) for r, y, w in arm], 0.008)
cup = outline([(0, 2.2), (0.055, 2.2), (0.063, 2.222), (0.058, 2.232), (0.075, 2.25), (0.1, 2.266), (0.132, 2.276), (0.147, 2.288), (0.15, 2.3), (0.143, 2.311), (0.115, 2.317), (0.092, 2.33), (0.07, 2.345), (0.058, 2.365), (0.055, 2.44), (0, 2.44)], *plane)


def holder(X, Y, Z):
    r = np.hypot(X, Z - 0.61)
    a = np.arctan2(X, Z - 0.61)
    return cup(r, Y) - 0.006 * (np.abs(np.sin(a * 7)) ** 0.7 - 0.5) * step(2.235, 2.25, Y) * step(2.277, 2.268, Y)


g.join((0, 2.18, 0.42), (0.18, 2.46, 0.79), holder, 0.004)
X1 = np.array((1.0, 0, 0))
# Over the arm, under it, and up both sides of the elbow.
acanthus([z(0.1, 2.205), z(0.2, 2.145), z(0.32, 2.105), z(0.41, 2.12), z(0.445, 2.17), z(0.425, 2.205)], X1, 0.052, 6)
acanthus([z(0.36, 2.09), z(0.46, 2.1), z(0.53, 2.14), z(0.535, 2.2), z(0.505, 2.23)], X1, 0.04, 5)
acanthus([z(0.17, 2.09), z(0.28, 2.02), z(0.38, 1.995), z(0.45, 1.965), z(0.455, 1.925), z(0.43, 1.905)], X1, 0.044, 5)
acanthus([z(0.42, 2.01), z(0.53, 2.02), z(0.61, 2.05), z(0.665, 2.04), z(0.685, 2.0)], X1, 0.038, 5)
acanthus([z(0.58, 2.07), z(0.655, 2.12), z(0.675, 2.19), z(0.705, 2.235), z(0.74, 2.225)], X1, 0.036, 5)
acanthus([z(0.5, 2.05, 0.03), z(0.57, 2.1, 0.05), z(0.605, 2.17, 0.062), z(0.61, 2.225, 0.092), z(0.61, 2.22, 0.125)], (0, 0.35, 1), 0.034, 5)
acanthus([z(0.27, 2.07, 0.035), z(0.35, 2.055, 0.065), z(0.42, 2.07, 0.092), z(0.46, 2.105, 0.105), z(0.47, 2.14, 0.095)], (0.3, 1, 0), 0.032, 5)

# ---- Between the arms: a leaf over the plate on either side, and four that climb round the gourd.
acanthus([(0.055, 2.18, 0), (0.11, 2.13, 0), (0.18, 2.085, 0), (0.235, 2.075, 0), (0.262, 2.1, 0), (0.25, 2.127, 0)], (0, 0, 1), 0.05, 6)
acanthus([(0.05, 2.18, 0), (0.085, 2.26, 0), (0.105, 2.33, 0), (0.15, 2.375, 0), (0.18, 2.355, 0)], (0, 0, 1), 0.042, 5)
acanthus([z(0.05, 2.22), z(0.085, 2.29), z(0.105, 2.35), z(0.148, 2.395), z(0.176, 2.376)], X1, 0.042, 5)
D = np.array((half, 0, half))
S = np.array((half, 0, -half))
at = lambda r, y, s=0.0: D * r + U * y + S * s
acanthus([at(0.05, 2.3), at(0.085, 2.38), at(0.118, 2.44), at(0.15, 2.49), at(0.185, 2.49)], S, 0.036, 5)
acanthus([at(0.06, 2.12), at(0.12, 2.17), at(0.17, 2.24), at(0.215, 2.275), at(0.238, 2.25)], S, 0.04, 5)

# ---- The bulrush on its bent stem, with two long leaves.
g.limb([(*at(0.06, 2.13), 0.02), (*at(0.16, 2.088), 0.019), (*at(0.26, 2.085), 0.016), (*at(0.325, 2.125), 0.014), (*at(0.345, 2.19), 0.013), (*at(0.345, 2.24), 0.014)], 0.005)
g.egg(at(0.345, 2.222), (0.024, 0.02, 0.024), S, U)
for e in (-1, 1):
    g.limb([(*at(0.29, 2.09, e * 0.008), 0.012), (*at(0.33, 2.115, e * 0.034), 0.018), (*at(0.36, 2.17, e * 0.052), 0.017), (*at(0.385, 2.215, e * 0.07), 0.011), (*at(0.415, 2.218, e * 0.09), 0.003)], 0.004, 0.4, unit(D - U * 0.4))
acanthus([at(0.2, 2.07), at(0.29, 2.05), at(0.36, 2.075), at(0.405, 2.13), at(0.44, 2.13)], S, 0.028, 5)
acanthus([at(0.16, 2.08), at(0.24, 2.03), at(0.3, 1.99), at(0.335, 1.995)], S, 0.03, 4)
rush = [(0, 2.23), (0.022, 2.232), (0.03, 2.24), (0.0335, 2.26), (0.034, 2.35), (0.0325, 2.42), (0.025, 2.438), (0.008, 2.446), (0.006, 2.47), (0.002, 2.485), (0, 2.485)]
stalk = outline(rush, *plane)
c = D * 0.345


def seeds(X, Y, Z):
    r = np.hypot(X - c[0], Z - c[2])
    a = np.arctan2(X - c[0], Z - c[2])
    # Grains in crossing rows.
    row = np.sin(a * 8 + Y * 235) * np.sin(a * 8 - Y * 235)
    return stalk(r, Y) - 0.0009 * row * step(2.24, 2.25, Y) * step(2.43, 2.42, Y)


g.join(c + U * 2.2 - 0.06, c + U * 2.5 + 0.06, seeds, 0.002)

whole = Grid((1, 1, 1), (-(quarter[0] - 1) * H, base - 4 * H, -(quarter[2] - 1) * H))
whole.f = mirrored(g.f)
# It stands on the foot of `bridge_lamp.py`.
save(whole, sys.argv[1], 1.2)
