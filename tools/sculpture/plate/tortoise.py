"""tortoise.py in.npz out.npz [h] : the girl of the water-lily arches gets the tortoise under her hand, that hand, and her outstretched foot.

The shaping model read shell, head and hand as one lump and the foot as a stub. A45501S shows a domed shell, a round head raised at the
plinth's end, and her hand laid along the far side of the shell. Outlines follow the plate. The pattern on the shell, its feet, and the
far side of the hand are inferred. Everything is written into one distance field, so there are no seams."""
import sys

import numpy as np
import trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from weldn import field

A = lambda *p: np.array(p, float)
unit = lambda a: a / np.linalg.norm(a)
TOP = -0.3295  # the plinth's upper face


def join(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def ball(p, c, r, turn=None):
    q = p - c
    if turn is not None:
        q = q @ np.asarray(turn).T
    r = np.asarray(r, float) * np.ones(3)
    m = np.linalg.norm(q / r, axis=-1)
    return m * (m - 1) / np.maximum(np.linalg.norm(q / r**2, axis=-1), 1e-6)


def limb(p, *knots, k=0.004):
    """Round limb through (point, radius) knots."""
    out = None
    for (a, ra), (b, rb) in zip(knots, knots[1:]):
        t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (ra + t * (rb - ra))
        out = d if out is None else join(out, d, k)
    return out


def tortoise(p):
    c = A(0.362, TOP + 0.008, 0.012)
    q = p - c
    shell = ball(p, c, [0.088, 0.060, 0.070])
    rim = ball(p, c + A(0, 0.002, 0), [0.094, 0.012, 0.077])
    # Plates of the shell: five along the spine, four at each side
    x, z, w = q[..., 0] / 0.088, q[..., 2] / 0.070, 0.0032
    seeds = [(-0.78, 0), (-0.42, 0), (0, 0), (0.42, 0), (0.78, 0)] + [(a, s * 0.62) for a in (-0.62, -0.21, 0.21, 0.62) for s in (-1, 1)]
    d = np.sort(np.stack([np.hypot((x - a) * 0.088, (z - b) * 0.070) for a, b in seeds]), 0)
    groove = np.exp(-(((d[1] - d[0]) / w) ** 2)) * np.clip((q[..., 1] - 0.012) / 0.01, 0, 1)
    out = join(np.maximum(shell, -q[..., 1] - 0.02) + 0.0016 * groove, rim, 0.005)
    head = A(0.476, TOP + 0.027, 0.008)
    neck = limb(p, (A(0.432, TOP + 0.014, 0.011), 0.015), (A(0.458, TOP + 0.020, 0.010), 0.0145), (head, 0.0145))
    skull = join(ball(p, head, [0.0205, 0.0185, 0.0185]), ball(p, head + A(0.012, -0.004, 0.001), [0.0125, 0.0105, 0.0125]), 0.006)
    mouth = np.abs(p[..., 1] - head[1] + 0.006) + np.clip(0.012 - (p[..., 0] - head[0]), 0, 1)
    skull = skull + 0.0014 * np.exp(-((mouth / 0.0018) ** 2))
    for s in (-1, 1):
        skull = join(skull, ball(p, head + A(0.0085, 0.0065, s * 0.0135), 0.0044), 0.0014)
    out = join(out, join(neck, skull, 0.007), 0.004)
    for x, z, s in ((0.062, 0.058, 1), (0.062, -0.058, 1), (-0.064, 0.054, -1), (-0.064, -0.054, -1)):
        a = c + A(x * 0.85, 0.0, z * 0.85)
        b = A(c[0] + x * 1.18, TOP + 0.007, c[2] + z * 1.2)
        out = join(out, limb(p, (a, 0.013), (b, 0.0105)), 0.004)
    return out


def hand(p):
    """Her left hand: the palm on the far slope of the shell, the fingers round behind the head."""
    wrist, knuckle = A(0.392, -0.250, -0.056), A(0.428, -0.285, -0.041)
    go = unit(knuckle - wrist)
    up = unit(A(0.30, 0.68, -0.66) - go * (A(0.30, 0.68, -0.66) @ go))  # out of the back of the hand
    side = np.cross(go, up)  # from the little finger to the thumb
    if side[1] < 0:
        side = -side
    out = limb(p, (A(0.325, -0.2363, -0.0819), 0.0335), (A(0.352, -0.2495, -0.0725), 0.0300), (A(0.376, -0.2605, -0.0635), 0.0215), (wrist, 0.0165), k=0.01)
    for k, r in ((-0.0125, 0.0085), (-0.004, 0.0095), (0.0045, 0.0095), (0.0125, 0.009)):
        out = join(out, limb(p, (wrist + side * k * 0.55, 0.012), (knuckle + side * k, r)), 0.008)
    for k, n, r in ((-0.0145, 0.036, 0.0052), (-0.005, 0.046, 0.0058), (0.0048, 0.050, 0.006), (0.0145, 0.044, 0.0058)):
        a = knuckle + side * k
        spread = unit(go + side * k * 4)
        b = a + spread * n * 0.42 + up * 0.002
        c = b + unit(spread - up * 0.35) * n * 0.33
        e = c + unit(spread - up * 0.75) * n * 0.25
        out = join(out, limb(p, (a, r * 1.16), (b, r), (c, r * 0.95), (e, r * 0.82), k=0.002), 0.0026)
    a = wrist + side * 0.012 + go * 0.008
    b = a + unit(go + side * 0.9) * 0.022
    return join(out, limb(p, (a, 0.009), (b, 0.0068), (b + unit(go + side * 0.35) * 0.019, 0.0056), k=0.002), 0.005)


def foot(p):
    """Her right foot, heel on the plinth's edge, toes up and turned a little to the front."""
    heel, ankle, ball_ = A(-0.456, -0.3105, 0.036), A(-0.440, -0.298, 0.030), A(-0.480, -0.281, 0.088)
    go = unit(ball_ - heel)
    leg = unit(A(-0.9, -0.12, 0.42))
    sole = unit(leg - go * (leg @ go))
    side = np.cross(go, sole)
    out = limb(p, (A(-0.388, -0.300, 0.005), 0.0335), (A(-0.418, -0.302, 0.017), 0.0275), (ankle, 0.0235), (heel, 0.0180), k=0.012)
    for k, r in ((-0.0155, 0.0095), (-0.005, 0.0105), (0.005, 0.0115), (0.0145, 0.0125)):
        out = join(out, limb(p, (heel + side * k * 0.45 - sole * 0.004, 0.0165), (ball_ + side * k, r)), 0.010)
    out = join(out, limb(p, (ankle, 0.021), ((heel + ball_) / 2 - sole * 0.010, 0.0145), (ball_ - sole * 0.001, 0.010)), 0.010)
    for k, n, r in ((-0.0205, 0.011, 0.0056), (-0.0118, 0.015, 0.006), (-0.0030, 0.018, 0.0064), (0.0060, 0.021, 0.0067), (0.0172, 0.023, 0.0092)):
        a = ball_ + side * k * 0.92 + go * 0.002 + sole * 0.001
        b = a + unit(go + side * k * 3 - sole * 0.10) * n * 0.6
        out = join(out, limb(p, (a, r), (b, r * 0.92), (b + unit(go + sole * 0.28) * n * 0.55, r), k=0.002), 0.0028)
    return out


def main():
    d = np.load(sys.argv[1])
    h = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0013
    V = d['v'].astype(float)
    D, X, Y, Z, h = field(V, d['f'], V.min(0) - 0.012, V.max(0) + 0.012, h=h, reach=0.008, N=9000000)
    D = np.asarray(D, 'f4')

    def part(lo, hi):
        s = tuple(slice(*np.searchsorted(g, (a, b))) for g, a, b in zip((X, Y, Z), lo, hi))
        return s, np.stack(np.meshgrid(X[s[0]], Y[s[1]], Z[s[2]], indexing='ij'), -1)

    # The lump of shell and hand goes; the arm stays down to the wrist, the plinth stays whole
    s, p = part(A(0.22, TOP + 0.0005, -0.14), A(0.53, -0.19, 0.17))
    along = (p - A(0.347, -0.248, -0.0745)) @ unit(A(0.80, -0.50, 0.20))
    low = p[..., 1] - TOP
    lump = ball(p, A(0.375, TOP + 0.02, 0.028), [0.125, 0.085, 0.112])
    cut = np.where((along > 0) & (low > 0) & (lump < 0.012), np.maximum(D[s], np.minimum(along, low)), D[s])
    beside = (p[..., 0] > 0.250) & (p[..., 2] > -0.045) & (low > 0) & (lump < 0.012)  # the shell's own side of the arm
    cut = np.where(beside, np.maximum(cut, np.minimum(np.minimum(p[..., 0] - 0.250, p[..., 2] + 0.045), low)), cut)
    new = tortoise(p)
    cut = np.minimum(cut, np.maximum(new, -low - 0.004))
    D[s] = np.clip(join(cut, hand(p), 0.0025), -0.008, 0.008)

    # The stub of a foot goes, up to the ankle
    s, p = part(A(-0.55, -0.37, -0.07), A(-0.32, -0.20, 0.15))
    past = (p - A(-0.424, -0.30, 0.022)) @ unit(A(-0.9, -0.1, 0.42))
    old = np.where((past > 0) & (p[..., 1] > TOP), np.maximum(D[s], np.minimum(past, p[..., 1] - TOP)), D[s])
    out = p[..., 0] < -0.4515  # past the plinth's end nothing of the stub stays, below its top either
    old = np.where(out, np.maximum(old, 0.008), old)
    D[s] = np.clip(join(old, foot(p), 0.006), -0.008, 0.008)

    # The two joins are calmed in a small ball that fades out at its edge
    for c, r in ((A(0.358, -0.248, -0.076), 0.056), (A(-0.405, -0.298, 0.012), 0.060)):
        s, p = part(c - r, c + r)
        w = np.clip((r - np.linalg.norm(p - c, axis=-1)) / (r * 0.5), 0, 1) * np.clip((p[..., 1] - TOP - 0.002) / 0.008, 0, 1)
        if c[0] > 0:
            w = w * np.clip(tortoise(p) / 0.006, 0, 1)
        for _ in range(3):
            D[s] += (nd.gaussian_filter(D[s], 0.0055 / h) - D[s]) * w

    D = nd.gaussian_filter(D, 0.4)
    v, t, _, _ = marching_cubes(np.pad(D, 1, constant_values=1.0), 0.0)
    v = (v - 1) * h + [X[0], Y[0], Z[0]]
    parts = trimesh.Trimesh(v, t).split(only_watertight=False)
    m = max(parts, key=lambda q: len(q.faces))
    print(len(parts), sorted(len(q.faces) for q in parts)[-4:], m.is_watertight, h)
    np.savez(sys.argv[2], v=np.asarray(m.vertices).astype('f4'), f=np.asarray(m.faces).astype('i4'), up=1)


if __name__ == '__main__':
    main()
