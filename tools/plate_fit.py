"""Fit plate cameras and a parametrised building together.

Each photograph contributes a camera (x, z, eye, yaw, pitch, roll, fov, shift).
Building dimensions are shared between the photographs. Coordinates follow the
walk: x east, y up, z south, yaw 0 facing north, 90 facing east. Pixels are
measured from the upper left of the complete scan. Weak priors keep poorly
observed quantities near their starting values, so read the residuals before
trusting an individual dimension.
"""
import numpy as np

NAMES = ('x', 'z', 'eye', 'yaw', 'pitch', 'roll', 'fov', 'shift')
SIGMA = dict(x=8, z=8, eye=.12, yaw=30, pitch=.6, roll=.6, fov=10, shift=.2)


def project(cam, size, q):
    """Pixel position of world points, matching world.ts and matches.ts."""
    w, h = size
    x, z, eye, yaw, pitch, roll, fov, shift = cam
    a, b, c = np.radians([-yaw, pitch, roll])
    ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    rx = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]])
    rz = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    p = (np.asarray(q, float) - [x, eye, z]) @ (ry @ rx @ rz)
    f = h / 2 / np.tan(np.radians(fov) / 2)
    d = np.maximum(-p[..., 2], .05)
    return np.stack([w / 2 + f * p[..., 0] / d, h / 2 + shift * h - f * p[..., 1] / d], -1)


def fit(cameras, params, sigma, points, seen, pixel=4, rounds=80, quiet=False):
    """cameras: id -> (size, start dict). params/sigma: name -> value.
    points(P) returns name -> xyz. seen: id -> name -> (px, py), None to skip an axis."""
    ids = list(cameras)
    keys = list(params)
    x0 = np.array([params[k] for k in keys] + [cameras[i][1][n] for i in ids for n in NAMES], float)
    s = np.array([sigma.get(k, .5) for k in keys] +
                 [cameras[i][1].get('sigma', {}).get(n, SIGMA[n]) for i in ids for n in NAMES], float)

    def split(v):
        P = dict(zip(keys, v))
        cams = {i: v[len(keys) + 8 * k:len(keys) + 8 * k + 8] for k, i in enumerate(ids)}
        return P, cams

    def residual(v):
        P, cams = split(v)
        Q = points(P)
        r = []
        for i in ids:
            names = list(seen[i])
            uv = project(cams[i], cameras[i][0], [Q[n] for n in names])
            for n, (px, py) in zip(names, uv):
                a, b = seen[i][n]
                if a is not None: r.append((px - a) / pixel)
                if b is not None: r.append((py - b) / pixel)
        r = np.array(r)
        # Pseudo-Huber: one misread corner must not steer the whole plate.
        r = np.sign(r) * np.sqrt(2 * 9 * (np.sqrt(1 + (r / 3) ** 2) - 1))
        return np.concatenate([r, (v - x0) / s])

    v, lam = x0.copy(), 1e-2
    r = residual(v)
    for _ in range(rounds):
        J = np.stack([(residual(v + e) - r) / 1e-4 / k for k, e in
                      zip(s, np.eye(len(v)) * s * 1e-4)], 1) * s
        A, g = J.T @ J, J.T @ r
        for _ in range(8):
            step = np.linalg.solve(A + lam * np.diag(np.diag(A)), -g) * s
            t = residual(v + step)
            if t @ t < r @ r:
                gain = r @ r - t @ t
                v, r, lam = v + step, t, lam / 4
                break
            lam *= 5
        else:
            break
        if gain < 1e-7: break
    P, cams = split(v)
    Q = points(P)
    if not quiet:
        print({k: round(float(a), 3) for k, a in P.items()})
        for i in ids:
            names = list(seen[i])
            uv = project(cams[i], cameras[i][0], [Q[n] for n in names])
            e = [(n, *(None if o is None else round(float(o - p), 1) for o, p in zip(seen[i][n], q)))
                 for n, q in zip(names, uv)]
            worst = [max(abs(t) for t in q[1:] if t is not None) for q in e]
            print(i, {n: round(float(a), 4) for n, a in zip(NAMES, cams[i])},
                  'median', round(float(np.median(worst)), 1), 'px')
            print('   observed − model', e)
    return P, cams
