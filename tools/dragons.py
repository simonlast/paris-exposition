"""Model the glazed ridge of the porch of Indochina: two maned dragons that face a rayed sun over
rolling clouds, and a rearing beast at each end.

    python tools/dragons.py dragon|sun|beast mesh.npz [step]
    python tools/sculpture/pack.py x public/sculpture/asie-ridge-... --clean mesh.npz --height ... --faces ...

Outlines and places are read from A45446S, A45449 and A48004S, laid flat on the wall by
tools/asie.py. The three plates look from different sides, which gives the depth of heads, manes and
claws. The backs are inferred. Metres: x along the wall from the middle of the sun, y above the foot
of the ridge, z out of the wall.
"""
import sys

import numpy as np
from skimage import measure

what, target = sys.argv[1:3]
step = next((float(a) for a in sys.argv[3:] if a[0].isdigit()), 0.004)
box = {
    'dragon': [(0.24, -0.02, -0.02), (2.78, 0.93, 0.36)],
    'sun': [(-0.36, -0.02, -0.02), (0.36, 0.9, 0.36)],
    'beast': [(2.62, -0.02, -0.02), (4.72, 0.86, 0.36)],
}[what]
lo, hi = np.float32(box)
n = np.ceil((hi - lo) / step).astype(int)
axes = [np.float32(lo[a] + step * np.arange(n[a])) for a in range(3)]
field = np.full(n, 0.05, np.float32)
rng = np.random.default_rng(7)


def melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def add(shape, low, high, k=0.012, cut=False):
    """Lay one shape into the field, inside its own box only."""
    s = [slice(max(0, int((low[a] - 0.03 - lo[a]) / step)), max(0, min(n[a], int((high[a] + 0.03 - lo[a]) / step) + 2))) for a in range(3)]
    if any(q.stop <= q.start for q in s):
        return
    X, Y, Z = np.meshgrid(*[axes[a][s[a]] for a in range(3)], indexing='ij', sparse=True)
    d = np.float32(np.broadcast_to(shape(X, Y, Z), field[tuple(s)].shape))
    field[tuple(s)] = -melt(-field[tuple(s)], d, k) if cut else melt(field[tuple(s)], d, k)


def smooth(points, m=8):
    p = np.array(points, float)
    out = []
    for i in range(len(p) - 1):
        q = [p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]]
        for s in np.arange(m) / m:
            out.append(0.5 * (2 * q[1] + (q[2] - q[0]) * s + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * s**2 + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * s**3))
    return np.array([*out, p[-1]])


def limb(points, k=0.012, skin=None, cut=False, m=8):
    """A round limb through points (x, y, z, radius). skin(place, X, Y, Z, axis) adds to its surface."""
    p = smooth(points, m) if len(points) > 2 else np.array(points, float)
    long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :3], axis=0), axis=1))]

    def shape(X, Y, Z):
        best = along = up = None
        for i in range(1, len(p)):
            a, b = p[i - 1], p[i]
            d = b[:3] - a[:3]
            t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / max(d @ d, 1e-9), 0, 1)
            qx, qy, qz = X - a[0] - t * d[0], Y - a[1] - t * d[1], Z - a[2] - t * d[2]
            r = np.sqrt(qx**2 + qy**2 + qz**2) - (a[3] + t * (b[3] - a[3]))
            if best is None:
                best, along = r, long[i - 1] + t * (long[i] - long[i - 1])
                turn = np.arctan2(qz, qy * d[0] - qx * d[1]) if skin else None
            else:
                near = r < best
                along = np.where(near, long[i - 1] + t * (long[i] - long[i - 1]), along)
                if skin:
                    turn = np.where(near, np.arctan2(qz, (qy * d[0] - qx * d[1]) / np.hypot(d[0], d[1])), turn)
                best = np.minimum(best, r)
        return best - skin(along, turn) if skin else best

    r = p[:, 3].max()
    add(shape, p[:, :3].min(0) - r, p[:, :3].max(0) + r, k, cut)


def egg(c, r, k=0.012, cut=False):
    def shape(X, Y, Z):
        q = [(v - m) / s for v, m, s in zip((X, Y, Z), c, r)]
        a = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2)
        g = np.sqrt((q[0] / r[0]) ** 2 + (q[1] / r[1]) ** 2 + (q[2] / r[2]) ** 2) + 1e-6
        return a * (a - 1) / g

    add(shape, np.subtract(c, r), np.add(c, r), k, cut)


def spike(x, y, z, angle, long, wide, bend=0.0, out=0.0, k=0.008):
    """A flame: broad below, bent, drawn to a point."""
    pts = []
    for t in (0, 0.3, 0.6, 0.85, 1):
        a = np.radians(angle + bend * t)
        pts.append((x + long * t * np.cos(a), y + long * t * np.sin(a), z + out * t, max(0.0035, wide * (1 - t) ** 0.7 * (1 + 0.5 * t))))
    limb(pts, k, m=4)


def cloud(x, y, z, r, turn=1, start=0.0):
    """A rolled cloud: a coil round a boss."""
    a = start + turn * np.linspace(0, 2 * np.pi * 1.45, 15)
    q = r * np.linspace(1, 0.28, 15)
    limb([(x + q[i] * np.cos(a[i]), y + q[i] * np.sin(a[i]), z + 0.25 * r * i / 14, r * 0.27) for i in range(15)], 0.006, m=2)
    egg((x, y, z - 0.02), (r * 0.95, r * 0.95, r * 0.5), 0.01)


def bank(a, b):
    """The foot of the ridge and the clouds on it."""
    mid = 0.14
    add(lambda X, Y, Z: np.maximum(np.maximum(np.abs(Z - mid) - 0.085, np.abs(Y - 0.02) - 0.035), np.maximum(a - X, X - b)), (a, -0.02, 0.03), (b, 0.07, 0.25), 0.004)
    x, i = a + 0.05, 0
    while x < b - 0.03:
        r = 0.036 + 0.045 * rng.random() ** 1.5
        low = i % 2
        at = (x, 0.06 + 0.055 * low + 0.03 * rng.random(), mid + (0.05 if not low else -0.01) + 0.02 * rng.random())
        kind = rng.random()
        if kind < 0.5:
            cloud(*at, r, 1 if rng.random() < 0.5 else -1, 6 * rng.random())
        elif kind < 0.8:
            # A plain puff of three or four rounds.
            for _ in range(4):
                q = r * (0.45 + 0.35 * rng.random())
                egg(np.add(at, r * (rng.random(3) - 0.5) * (1.4, 1, 0.6)), (q, q * 0.9, q), 0.006)
        else:
            for a in (60, 95, 130):
                spike(at[0], at[1] - 0.03, at[2], a + 30 * rng.random() - 15, 0.07 + 0.07 * rng.random(), 0.018, 50 * rng.random() - 25)
        x += 0.05 + 0.03 * rng.random()
        i += 1


def scales(size, high, belly=True):
    """Lapping scales on the back, bars across the belly. turn is 0 along the back."""

    def skin(along, turn):
        row = along / size
        cell = turn * 2.1 / size * 0.05
        u = np.mod(cell + 0.5 * np.mod(np.floor(row), 2), 1) - 0.5
        v = np.mod(row, 1)
        scale = high * np.clip(1.15 - np.hypot(u * 1.7, v - 0.1), 0, 1) ** 0.6
        if not belly:
            return scale
        bars = high * 1.3 * np.abs(np.sin(along * np.pi / (size * 1.1))) ** 0.6
        return np.where(np.abs(turn) > 2.3, bars, scale)

    return skin


def dragon():
    bank(0.24, 2.78)
    c = 0.14
    # One long body: up from the clouds to the neck, down, over an arch, and out into the tail.
    path = [(0.62, 0.45, c + 0.02, 0.062), (0.6, 0.35, c + 0.035, 0.075), (0.66, 0.265, c + 0.04, 0.085), (0.8, 0.225, c + 0.02, 0.09), (0.95, 0.23, c, 0.088), (1.08, 0.3, c - 0.01, 0.085), (1.19, 0.395, c, 0.08), (1.31, 0.44, c + 0.01, 0.078), (1.43, 0.4, c + 0.02, 0.073), (1.54, 0.29, c + 0.02, 0.064), (1.66, 0.215, c + 0.01, 0.056), (1.8, 0.215, c, 0.049), (1.98, 0.27, c, 0.041), (2.14, 0.305, c, 0.035), (2.27, 0.3, c, 0.028)]
    limb(path, 0.01, scales(0.034, 0.0065))
    p = smooth(path, 8)
    # Fins along the back.
    for i in range(20, len(p) - 8, 2):
        d = p[i + 1, :2] - p[i - 1, :2]
        d /= np.hypot(*d)
        up = np.degrees(np.arctan2(d[0], -d[1]))
        r = p[i, 3]
        spike(p[i, 0] - d[1] * r * 0.8, p[i, 1] + d[0] * r * 0.8, p[i, 2], up - 32, 0.028 + 0.62 * r, 0.2 * r + 0.004, -18, k=0.005)
    # Head with open jaws, looking at the sun.
    hx, hy, hz = 0.615, 0.55, c + 0.05
    egg((hx, hy, hz), (0.108, 0.088, 0.08), 0.02)
    limb([(hx - 0.02, hy + 0.005, hz, 0.052), (hx - 0.09, hy - 0.022, hz, 0.041), (hx - 0.135, hy - 0.032, hz, 0.031)], 0.014)
    egg((hx - 0.145, hy - 0.012, hz), (0.024, 0.02, 0.03), 0.008)
    limb([(hx + 0.01, hy - 0.075, hz, 0.036), (hx - 0.06, hy - 0.108, hz, 0.024), (hx - 0.115, hy - 0.112, hz, 0.015)], 0.012)
    limb([(hx - 0.03, hy - 0.062, hz, 0.013), (hx - 0.13, hy - 0.08, hz, 0.012)], 0.004, cut=True)
    limb([(hx - 0.03, hy - 0.083, hz, 0.011), (hx - 0.1, hy - 0.09, hz, 0.01), (hx - 0.13, hy - 0.076, hz, 0.005)], 0.004)
    for s in (-1, 1):
        for x, q in ((-0.125, 1.5), (-0.1, 0.9), (-0.078, 0.9), (-0.056, 0.8)):
            limb([(hx + x, hy - 0.048, hz + s * 0.021, 0.006), (hx + x - 0.002, hy - 0.05 - 0.016 * q, hz + s * 0.02, 0.0022)], 0.002)
        egg((hx - 0.052, hy + 0.032, hz + s * 0.046), (0.018, 0.017, 0.015), 0.004)
        limb([(hx - 0.092, hy + 0.034, hz + s * 0.036, 0.01), (hx - 0.05, hy + 0.06, hz + s * 0.05, 0.0145), (hx - 0.005, hy + 0.05, hz + s * 0.062, 0.009)], 0.005)
        egg((hx - 0.155, hy - 0.006, hz + s * 0.016), (0.008, 0.007, 0.008), 0.004, cut=True)
        # Horns lie back in the mane. Whiskers curl from the lip.
        limb([(hx + 0.01, hy + 0.05, hz + s * 0.035, 0.018), (hx + 0.09, hy + 0.12, hz + s * 0.055, 0.015), (hx + 0.2, hy + 0.13, hz + s * 0.06, 0.006)], 0.006)
        limb([(hx - 0.13, hy - 0.03, hz + s * 0.03, 0.009), (hx - 0.17, hy - 0.075, hz + s * 0.055, 0.0075), (hx - 0.14, hy - 0.125, hz + s * 0.06, 0.0065), (hx - 0.105, hy - 0.105, hz + s * 0.055, 0.004)], 0.004)
        # Ears and cheek tufts.
        spike(hx + 0.04, hy, hz + s * 0.06, 20, 0.1, 0.02, 25, s * 0.02)
        spike(hx + 0.02, hy - 0.05, hz + s * 0.055, -25, 0.1, 0.018, 30, s * 0.015)
        spike(hx + 0.01, hy - 0.09, hz + s * 0.03, -65, 0.075, 0.014, 35, s * 0.01)
    # The mane stands round the head in three rows of flames.
    mx, my = hx + 0.105, hy
    for z, long, shift, wide in ((-0.045, 0.27, 0, 0.032), (0.0, 0.3, 7, 0.038), (0.055, 0.25, 0, 0.034), (0.09, 0.17, 7, 0.027)):
        for a in np.arange(128, -66, -15.5):
            a += shift
            f = 1 + 0.12 * np.cos(np.radians(a - 75))
            b = np.radians(a)
            spike(mx + 0.05 * np.cos(b), my + 0.05 * np.sin(b), hz - 0.02 + z, a - 9, long * f - 0.05, wide, 22, z * 0.25, 0.006)
    egg((mx - 0.01, my, hz - 0.01), (0.1, 0.1, 0.075), 0.015)
    # Fore leg stretched to the sun, and its claw.
    limb([(0.74, 0.255, c + 0.07, 0.05), (0.62, 0.2, c + 0.1, 0.042), (0.5, 0.235, c + 0.105, 0.03), (0.42, 0.24, c + 0.1, 0.026)], 0.012, scales(0.028, 0.004, False))
    for a in (150, 172, 194, 216):
        spike(0.42, 0.24, c + 0.1, a, 0.1, 0.015, 26, 0.012)
    spike(0.6, 0.21, c + 0.1, 20, 0.1, 0.018, 40)
    # Hind leg behind the arch, with flames at the hock.
    limb([(1.42, 0.35, c + 0.06, 0.056), (1.5, 0.3, c + 0.095, 0.046), (1.6, 0.345, c + 0.1, 0.032), (1.68, 0.365, c + 0.09, 0.027)], 0.012, scales(0.028, 0.004, False))
    for a, q in ((92, 0.13), (66, 0.17), (38, 0.13), (8, 0.11), (-25, 0.1)):
        spike(1.68, 0.365, c + 0.09, a, q, 0.017, 20)
    for x, y, a in ((1.3, 0.27, 100), (1.36, 0.25, 70), (1.24, 0.22, 60), (1.42, 0.22, 95)):
        spike(x, y - 0.06, c + 0.02, a, 0.13, 0.02, 30)
    # The tail opens like a flame.
    for a, q, w in ((66, 0.2, 0.021), (50, 0.27, 0.025), (30, 0.3, 0.026), (9, 0.36, 0.028), (-9, 0.31, 0.026), (-27, 0.25, 0.023), (-47, 0.2, 0.02)):
        spike(2.2, 0.302, c + 0.02 * np.sin(a), a, q, w, -14, 0.02 * np.cos(a * 3))
    for x, a in ((2.0, -40), (2.1, -52), (1.9, -30)):
        spike(x, 0.265, c, a, 0.13, 0.018, 24)


def sun():
    bank(-0.36, 0.36)
    c, y = 0.15, 0.43
    egg((0, y, c + 0.03), (0.082, 0.082, 0.06), 0.004)
    for r, w, z in ((0.108, 0.02, 0.02), (0.146, 0.024, 0)):
        a = np.linspace(0, 2 * np.pi, 33)
        limb([(r * np.cos(t), y + r * np.sin(t), c + z, w) for t in a], 0.006, m=1)
    for i in range(15):
        a = i * 24 + 6
        b = np.radians(a)
        spike(0.15 * np.cos(b), y + 0.15 * np.sin(b), c, a - 8, 0.075, 0.017, 24)
    for a, q, bend in ((92, 0.33, -8), (52, 0.24, 14), (126, 0.22, -14), (20, 0.13, 26), (160, 0.14, -26)):
        b = np.radians(a)
        spike(0.14 * np.cos(b), y + 0.14 * np.sin(b), c - 0.01, a, q, 0.031, bend)
    # Flames that lick up from the clouds on both sides.
    for s in (-1, 1):
        for x, h, a, q in ((0.17, 0.2, 75, 0.16), (0.23, 0.17, 60, 0.18), (0.28, 0.14, 88, 0.2), (0.11, 0.18, 100, 0.12)):
            spike(s * x, h, c + 0.05, a if s > 0 else 180 - a, q, 0.024, 25 * s, 0.01)
        cloud(s * 0.1, 0.2, c + 0.05, 0.062, s, 1)
        cloud(s * 0.24, 0.17, c + 0.03, 0.058, -s, 2)


def beast():
    bank(2.62, 4.6)
    c = 0.14
    # Balls of cloud and one long breaking wave before it.
    cloud(2.74, 0.19, c + 0.02, 0.085, -1, 2.4)
    limb([(2.84, 0.21, c, 0.03), (2.93, 0.15, c, 0.034), (3.05, 0.1, c, 0.036), (3.2, 0.08, c, 0.036), (3.3, 0.12, c, 0.03), (3.36, 0.17, c, 0.02)], 0.01)
    cloud(3.06, 0.185, c + 0.01, 0.055, 1, 0.5)
    path = [(3.3, 0.1, c + 0.02, 0.045), (3.46, 0.105, c + 0.03, 0.07), (3.62, 0.13, c + 0.02, 0.09), (3.8, 0.2, c, 0.102), (3.96, 0.29, c, 0.104), (4.08, 0.4, c, 0.094), (4.13, 0.51, c + 0.01, 0.078), (4.1, 0.6, c + 0.02, 0.068)]
    limb(path, 0.012, scales(0.036, 0.007))
    # Leafy frill on the breast.
    for x, y, a, q in ((3.36, 0.14, 150, 0.12), (3.4, 0.17, 122, 0.13), (3.46, 0.17, 100, 0.13), (3.53, 0.18, 118, 0.13), (3.58, 0.19, 82, 0.12), (3.66, 0.2, 96, 0.14), (3.72, 0.24, 66, 0.14), (3.33, 0.11, 172, 0.13)):
        for z in (-0.035, 0.05):
            spike(x + z * 0.4, y, c + z, a, q * 1.15, 0.031, -26, z * 0.5)
    # Head raised, beak to the middle of the roof, a crest curling back over it.
    hx, hy, hz = 4.08, 0.62, c + 0.015
    egg((hx, hy, hz), (0.095, 0.09, 0.076), 0.02)
    limb([(hx - 0.03, hy + 0.005, hz, 0.052), (hx - 0.11, hy - 0.03, hz, 0.038), (hx - 0.145, hy - 0.085, hz, 0.02), (hx - 0.13, hy - 0.115, hz, 0.008)], 0.012)
    limb([(hx - 0.01, hy - 0.06, hz, 0.03), (hx - 0.075, hy - 0.105, hz, 0.02), (hx - 0.1, hy - 0.14, hz, 0.009)], 0.008)
    limb([(hx - 0.02, hy + 0.05, hz, 0.05), (hx + 0.05, hy + 0.11, hz, 0.048), (hx + 0.09, hy + 0.165, hz, 0.036), (hx + 0.05, hy + 0.205, hz, 0.024), (hx + 0.005, hy + 0.185, hz, 0.012)], 0.012)
    for s in (-1, 1):
        egg((hx - 0.045, hy + 0.024, hz + s * 0.05), (0.018, 0.018, 0.013), 0.004)
        limb([(hx - 0.085, hy + 0.03, hz + s * 0.036, 0.009), (hx - 0.045, hy + 0.053, hz + s * 0.052, 0.014), (hx + 0.005, hy + 0.04, hz + s * 0.06, 0.009)], 0.005)
        for a, q in ((35, 0.13), (5, 0.13), (-25, 0.12), (-55, 0.1)):
            spike(hx + 0.03, hy - 0.01, hz + s * 0.045, a, q, 0.022, 24, s * 0.02)
    for i in range(24, 50, 4):
        q = smooth(path, 8)[min(i, 55)]
        d = smooth(path, 8)[min(i, 55) + 1, :2] - smooth(path, 8)[min(i, 55) - 1, :2]
        d /= np.hypot(*d)
        spike(q[0] + d[1] * q[3] * 0.85, q[1] - d[0] * q[3] * 0.85, q[2], np.degrees(np.arctan2(-d[0], d[1])) + 30, 0.075, 0.017, 20, k=0.005)
    # Behind it a great shell-shaped roll of cloud that slopes down to the hip.
    for r, y, x, z in ((0.17, 0.21, 4.35, -0.01), (0.13, 0.17, 4.47, 0.02)):
        egg((x, y, c + z), (r, r * 0.95, 0.055), 0.01)
        for q in (0.95, 0.72, 0.48, 0.25):
            a = np.radians(np.linspace(-20, 200, 13))
            limb([(x + q * r * np.cos(t), y + q * r * np.sin(t), c + z + 0.05 * np.sqrt(1.02 - q * q), 0.016) for t in a], 0.005, m=1)
    limb([(4.2, 0.1, c, 0.06), (4.4, 0.08, c, 0.055), (4.55, 0.07, c, 0.045), (4.68, 0.03, c, 0.03)], 0.014)


globals()[what]()
v, f, _, _ = measure.marching_cubes(np.pad(field, 1, constant_values=0.05), 0, spacing=(step,) * 3)
v += lo - step
f = f[:, ::-1] if np.einsum('ij,ij->', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])) < 0 else f
print(what, len(v), len(f), v.min(0).round(3), v.max(0).round(3))
np.savez(target, v=v.astype(np.float32), f=f.astype(np.int32), up=1)
