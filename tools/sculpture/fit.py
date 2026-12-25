"""Seat a cast by its outline in a registered photograph.

  python fit.py clean.npz mask.png --rect x,y,w,h --plate W,H --camera view.json
                --base Y --start x,z,height,facing

mask.png is the figure cut out of the plate, covering rect in plate pixels. The
camera is a view from the src/*Survey.ts files with ground, the height of the
ground under it. Prints x, z, height, facing and base for src/kit/sculptureSites.ts.
"""
import argparse, json
import cv2, numpy as np, trimesh
from scipy.optimize import minimize

p = argparse.ArgumentParser()
p.add_argument('mesh'), p.add_argument('mask')
p.add_argument('--rect', required=True), p.add_argument('--plate', required=True)
p.add_argument('--camera', required=True), p.add_argument('--base', type=float, required=True)
p.add_argument('--start', required=True), p.add_argument('--rows', type=int, default=260)
p.add_argument('--lean', action='store_true'), p.add_argument('--out')
p.add_argument('--behind', help='mask of a body in front, where this outline is not known')
p.add_argument('--hold', default='', help='what is already known, such as z,facing')
a = p.parse_args()
nums = lambda s: [float(q) for q in s.split(',')]
rx, ry, rw, rh = nums(a.rect)
W, H = nums(a.plate)
c = json.load(open(a.camera))
d = np.load(a.mesh)
v, f = d['v'].astype(float), d['f']
foot = v[v[:, 1] < v[:, 1].min() + 0.03 * np.ptp(v[:, 1])]
v = (v - [(foot[:, 0].min() + foot[:, 0].max()) / 2, v[:, 1].min(), (foot[:, 2].min() + foot[:, 2].max()) / 2]) / np.ptp(v[:, 1])
rows, cols = a.rows, int(a.rows * rw / rh)
want = cv2.resize(cv2.imread(a.mask, 0), (cols, rows), interpolation=cv2.INTER_AREA) > 127
known = np.ones_like(want) if not a.behind else cv2.resize(cv2.imread(a.behind, 0), (cols, rows), interpolation=cv2.INTER_AREA) < 100
# Rays through the centre of each cell, in the walk's camera convention.
u = (rx + (np.arange(cols) + 0.5) / cols * rw) / W * 2 - 1
w = 1 - (ry + (np.arange(rows) + 0.5) / rows * rh) / H * 2
u, w = np.meshgrid(u, w)
t = np.tan(np.radians(c['fov']) / 2)
ray = np.stack([u.ravel() * t * W / H, (w.ravel() + 2 * c.get('shift', 0)) * t, -np.ones(u.size)], 1)
y, q, r = np.radians(-c['yaw']), np.radians(c['pitch']), np.radians(c.get('roll', 0))
Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
Rx = np.array([[1, 0, 0], [0, np.cos(q), -np.sin(q)], [0, np.sin(q), np.cos(q)]])
Rz = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]])
ray = ray @ (Ry @ Rx @ Rz).T
eye = np.array([c['x'], c['eye'] + c.get('ground', 0), c['z']])
cast = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v, f, process=False), scale_to_box=False)


def outline(k):
    x, z, height, facing, base = k[:5]
    s, g = np.radians(facing), 1 / height
    turn = np.array([[np.cos(s), 0, np.sin(s)], [0, 1, 0], [-np.sin(s), 0, np.cos(s)]])
    if len(k) > 5:
        turn = turn @ trimesh.transformations.euler_matrix(np.radians(k[5]), 0, np.radians(k[6]))[:3, :3]
    o = (eye - [x, base, z]) @ turn * g
    r = ray @ turn
    r = r / np.linalg.norm(r, axis=1, keepdims=True)
    return cast.intersects_any(np.tile(o, (len(r), 1)), r).reshape(rows, cols)


held = [('x', 'z', 'height', 'facing', 'base').index(q) for q in a.hold.split(',') if q]


def miss(k):
    k = np.array(k)
    k[held] = start[held]
    got = outline(k)
    return 1 - (got & want & known).sum() / ((got | want) & known).sum()


start = np.array(nums(a.start) + [a.base])
step = np.array([0.08, 0.3, 0.08, 14.0, 0.05])
if a.lean:
    start, step = np.append(start, [0, 0]), np.append(step, [2.5, 2.5])
best = None
for turn in (0,) if 3 in held else (0, -25, 25):
    s = start.copy()
    s[3] += turn
    m = minimize(miss, s, method='Nelder-Mead', options=dict(initial_simplex=np.vstack([s, s + np.diag(step)]), maxfev=260, fatol=2e-4, xatol=1e-3))
    print('from', turn, 'overlap', round(1 - m.fun, 4), m.x.round(3), flush=True)
    best = m if best is None or m.fun < best.fun else best
best.x[held] = start[held]
print('start overlap', round(1 - miss(start), 4), 'best', round(1 - best.fun, 4))
print(dict(zip(('x', 'z', 'height', 'facing', 'base', 'leanX', 'leanZ'), best.x.round(3).tolist())))
if a.out:
    got = outline(best.x)
    cv2.imwrite(a.out, np.dstack([got * 255, np.zeros_like(got), want * 255]).astype(np.uint8))
