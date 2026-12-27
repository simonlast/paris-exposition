"""Faces for the blank heads of Bernard's outer panels.

python tools/bernard/faces.py left|right <heads.npz> <in-panel.npz> <out-panel.npz>

The photographs of the marble show where each face lies, but at some heads not its features. A really carved head
(Hiram Powers's Greek Slave, scanned by the Smithsonian, CC0) is turned and sized until its eyes, nose and chin fall on
the marks read in the photograph, pressed flat to the depth of the relief, and joined to the panel by its slopes. The
place, turn and size of a face are measured. Its features are inferred. The children take the head of our own toddler
from the Lambert group. heads.npz holds both heads: x to the head's left, y up, z forward, eyes at 0, eyes to chin = 1."""

import sys

import cv2
import numpy as np
import trimesh
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.spatial.transform import Rotation

W, H, METRES = 2074, 953, 4.57
MM = METRES / W
DEPTH = 0.33  # of the head's true depth
STEP = 0.0042  # the steepest slope kept, metres a pixel
MARKS = dict(eye=(0, 0, 0), nose=(0, -0.47, 0.32), mouth=(0, -0.73, 0.1), chin=(0, -1.03, 0.02))
E3 = np.ones((3, 3), 'u1')

# Marks in panel pixels; `eye` is the point between the eyes. Turns in degrees: yaw to the picture's right, roll in the
# picture. `size` is the length from eyes to chin, `top` and `far` say how much of the forehead and temple is taken,
# `side` the part of the width, `deep` flattens and `soft` blurs it (in pixels), `step` lowers its edge, `wide` and `jaw`
# make one head differ from the next.
child = dict(who='child', deep=0.9)
FACES = {
    'left': [
        dict(eye=(428, 103), nose=(450, 124), chin=(428, 160), yaw=65),
        dict(eye=(1356, 146), nose=(1377, 165), chin=(1360, 197), yaw=70, size=52),
        dict(eye=(1476, 143), nose=(1496, 163), chin=(1470, 196), yaw=68, size=52),
        dict(eye=(1585, 148), nose=(1589, 166), mouth=(1588, 180), chin=(1586, 201), yaw=8, size=52, wide=0.95),
        dict(eye=(1812, 122), nose=(1804, 145), chin=(1808, 180), yaw=-28, size=56, jaw=0.08),
        dict(eye=(652, 630), chin=(660, 669), yaw=-12, size=40, top=0.75, far=0.62, **child),
        dict(eye=(191, 471), chin=(193, 508), yaw=20, size=36, top=0.6, side=(-0.3, 9), **child),
    ],
    'right': [
        dict(eye=(92, 96), nose=(110, 120), mouth=(104, 134), chin=(96, 155), yaw=38, size=56, wide=0.95,
             side=(-0.62, 0.62)),
        dict(eye=(519, 72), nose=(499, 94), chin=(515, 129), yaw=-78, far=0.42, top=0.12),
        dict(eye=(1160, 88), nose=(1149, 108), chin=(1168, 139), yaw=-65, size=52, wide=1.05, jaw=0.14, deep=0.75, soft=1.5,
             step=0.3),
        dict(eye=(1243, 93), nose=(1232, 117), chin=(1243, 148), yaw=-42, size=53, wide=0.97, jaw=0.06, deep=0.75, soft=1.5,
             step=0.3),
        dict(eye=(1501, 89), nose=(1513, 110), mouth=(1508, 127), chin=(1500, 146), yaw=40, size=56, wide=0.95,
             side=(-0.62, 9)),
        dict(eye=(1558, 82), nose=(1546, 106), chin=(1562, 137), yaw=-55, size=56, wide=1.06, jaw=0.12),
        dict(eye=(1542, 308), nose=(1526, 331), chin=(1556, 362), yaw=-65, roll=16, size=56, wide=1.1, jaw=0.16),
        dict(eye=(1200, 638), chin=(1202, 674), yaw=14, size=37, top=0.75, **child),
        dict(eye=(1273, 631), chin=(1270, 663), yaw=-28, size=34, top=0.55, **child),
        dict(eye=(1329, 634), chin=(1338, 664), yaw=-52, size=34, top=0.6, **child),
    ],
}


def turn(yaw, pitch, roll):
    return Rotation.from_euler('yxz', [yaw, pitch, roll], degrees=True).as_matrix()


def fit(face):
    """Turn, size and place that put the head's marks on the face's, held near the turn read by eye."""
    names = [k for k in MARKS if k in face]
    head = np.array([MARKS[k] for k in names], float)
    seen = np.array([face[k] for k in names], float)

    def miss(x):
        p = head @ turn(*x[:3]).T * x[3]
        off = np.c_[x[4] + p[:, 0], x[5] - p[:, 1]] - seen
        near = (x[0] - face['yaw']) / 8, x[1] / 5, (x[2] - face.get('roll', 0)) / 14, (x[3] - face.get('size', 60)) / 12
        return np.r_[(off / 2).ravel(), near]

    return least_squares(miss, [face['yaw'], 0, 0, 55, *seen[0]]).x


def lay(h, face, heads):
    """The head's height on the panel, the part of it to take, and where the head goes on beyond that part: 1 beyond a
    jaw, where the join is an edge, 2 beyond a cheek or brow, where it runs on into the hair."""
    yaw, pitch, roll, size, cx, cy = fit(face)
    who, n, reach = face.get('who', 'woman'), 460, 1.9
    v, f = heads[who + '_v'].astype(float), heads[who + '_f']
    v[:, 0] *= face.get('wide', 1) * (1 + face.get('jaw', 0) * np.clip((-v[:, 1] - 0.45) / 0.5, 0, 1))
    r = turn(yaw, pitch, roll)
    mesh = trimesh.Trimesh(v @ r.T, f, process=False)
    g = (np.arange(n) / n * 2 - 1) * reach
    x, y = np.meshgrid(g, -g)
    z = np.full(n * n, np.nan)
    at, ray, _ = trimesh.ray.ray_pyembree.RayMeshIntersector(mesh).intersects_location(
        np.c_[x.ravel(), y.ravel(), np.full(n * n, 29.0)], np.tile([0, 0, -1.0], (n * n, 1)), multiple_hits=False)
    z[ray] = at[:, 2]
    z = z.reshape(n, n)
    hit = np.isfinite(z)
    own = np.dstack([x, y, np.nan_to_num(z, nan=-9)]) @ r
    side, up, front = own[..., 0], own[..., 1], own[..., 2]
    lo, hi = face.get('side', (-9, 9))
    take = hit & (front > -face.get('far', 0.5) + 0.35 * np.clip(-up - 0.75, 0, 1)) & (up > -1.16)
    take &= (up + 0.35 * side**2 < face.get('top', 0.36)) & (side > lo) & (side < hi)

    k = reach * 2 / n * size
    place = np.float64([[k, 0, cx - reach * size], [0, k, cy - reach * size]])

    def warp(a):
        return cv2.warpAffine(a.astype('f4'), place, (W, H), flags=cv2.INTER_LINEAR if k > 0.5 else cv2.INTER_AREA)

    z = np.where(hit, z, np.nanmin(z)).astype('f4')
    if who == 'child':
        z = cv2.morphologyEx(z, cv2.MORPH_CLOSE, np.ones((9, 15)))
    z = cv2.GaussianBlur(z, (0, 0), max(face.get('soft', 0.75 if who == 'child' else 1.15) / k, 0.4))
    mask = warp(cv2.morphologyEx(take.astype('u1'), cv2.MORPH_OPEN, np.ones((5, 5)))) > 0.5
    beyond = warp(cv2.erode(hit.astype('u1'), E3)) + warp(hit & (up > -0.45))
    z = warp(z) * size * MM * DEPTH * face.get('deep', 1)
    return mask, z + np.percentile(h[mask], 70) - np.percentile(z[mask], 70), beyond


def border(a, b):
    """Points of a that touch b."""
    return a & (cv2.dilate(b.astype('u1'), E3) > 0)


def distance(a):
    return cv2.distanceTransform((~a).astype('u1'), cv2.DIST_L2, 5)


def soften(u, where, wide):
    return u * (1 - where) + cv2.GaussianBlur(u, (0, 0), wide) * where


def join(h, mask, z, beyond, step):
    """One surface with the head's slopes inside, the panel's outside, a clean step at the outline and none at the hair."""
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = max(ys.min() - 26, 0), ys.max() + 26, max(xs.min() - 26, 0), xs.max() + 26
    box = slice(y0, y1), slice(x0, x1)
    old, new, a = h[box].astype(float), z[box].astype(float), mask[box]
    on, hair = beyond[box] > 0.9, beyond[box] > 1.5
    seam = border(a, ~a) & border(a, ~a & hair)
    ease = np.where(a, np.clip(distance(seam) / 15, 0, 1), 1.0) if seam.any() else np.ones_like(new)
    give = np.where(a, 1.0, 0.12 + 0.88 * np.clip(distance(border(~a, a) & on) / 16, 0, 1))
    clear = np.clip(1 - distance(border(a, ~a & ~on)) / 9, 0, 1)
    calm, both = cv2.GaussianBlur(old, (0, 0), 5), np.where(a, new, old)

    index = np.arange(a.size).reshape(a.shape)
    rows, cols, vals, want, count = [], [], [], [], 0
    for one, two in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1], np.s_[1:])):
        rise = lambda q: q[two] - q[one]
        a1, a2, e = a[one], a[two], ease[one]
        inside = np.clip(e * rise(new) + (1 - e) * rise(calm), -STEP, STEP)
        d = np.where(a1 & a2, inside, rise(old) * (1 - clear[one] * (~a1 & ~a2)))
        out = np.where(a1, -1.0, 1.0)
        edge = out * np.clip(out * rise(both), 0.004 * step, 0.012 * step)
        run = np.where(hair[one], 0.0, out * 0.0016 * step)
        cut, goes = a1 != a2, on[one] & on[two]
        d = np.where(cut, np.where(goes, run, edge), d)
        weight = np.where(cut, np.where(goes, 1.0, 0.5), give[one]).ravel()
        t = np.arange(count, count + weight.size)
        rows += [t, t]
        cols += [index[one].ravel(), index[two].ravel()]
        vals += [-weight, weight]
        want.append(d.ravel() * weight)
        count += weight.size
    hold = np.full(a.shape, 0.004)
    hold[:2] = hold[-2:] = hold[:, :2] = hold[:, -2:] = 30
    rows.append(np.arange(count, count + a.size))
    cols.append(index.ravel())
    vals.append(hold.ravel())
    want.append((hold * both).ravel())
    m = coo_matrix(tuple([np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))])).tocsr()
    u = spsolve((m.T @ m).tocsc(), m.T @ np.concatenate(want)).reshape(a.shape)

    line = cv2.morphologyEx(a.astype('u1'), cv2.MORPH_GRADIENT, E3) > 0
    near = cv2.GaussianBlur(cv2.dilate((line & on).astype('f4'), E3), (0, 0), 1.6) * 1.2
    near = np.maximum(near, cv2.GaussianBlur(cv2.dilate(seam.astype('f4'), np.ones((7, 7))), (0, 0), 3) * 1.3)
    u = soften(u, np.clip(near, 0, 1), 2.6)
    u = soften(u, np.clip(1.6 * cv2.GaussianBlur(line.astype('f4'), (0, 0), 1.3), 0, 1), 1.5)
    h = h.copy()
    h[box] = u
    return h


def main(name, heads, source, target):
    heads, d = np.load(heads), np.load(source)
    h, n, touched = d['h'].astype('f4'), d['n'].astype('f4'), np.zeros((H, W), 'f4')
    for face in FACES[name]:
        mask, z, beyond = lay(h, face, heads)
        h = join(h, mask, z, beyond, face.get('step', 1))
        touched = np.maximum(touched, cv2.GaussianBlur(cv2.dilate(mask.astype('f4'), np.ones((9, 9))), (0, 0), 1.5))
    gy, gx = np.gradient(cv2.GaussianBlur(h, (0, 0), 0.5), MM)
    own = np.dstack([-gx, gy, np.ones_like(gx)])
    own /= np.linalg.norm(own, axis=2, keepdims=True)
    t = np.clip(touched, 0, 1)[..., None]
    n = n * (1 - t) + own * t
    np.savez(target, h=h, n=(n / np.linalg.norm(n, axis=2, keepdims=True)).astype('f4'), metres=METRES)


if __name__ == '__main__':
    main(*sys.argv[1:])
