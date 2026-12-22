"""Seat separately built figures together so that they touch and never overlap.

  python join.py out.npz first.npz x,z,height,facing,base next.npz x,z,height,facing,base
                 --camera view.json [--touch 0.004]

Each figure is a closed skin from plate.py with its own place in the scene. The
first stays. The others slide along the camera's line of sight, which keeps
their outline on the photograph, to the depth where they overlap least. Skin
still inside another body is then pushed out to its surface. Prints the overlap
before and after, and writes one file in the first figure's frame for pack.py.
"""
import argparse, json
import numpy as np, trimesh
from scipy.spatial import cKDTree
from plate import seat

p = argparse.ArgumentParser()
p.add_argument('out'), p.add_argument('figures', nargs='+')
p.add_argument('--camera', required=True)
p.add_argument('--touch', type=float, default=0.004, help='gap left between skins, metres')
p.add_argument('--reach', type=float, default=0.25, help='how far a figure may slide, metres')
a = p.parse_args()
c = json.load(open(a.camera))
eye = np.array([c['x'], c['eye'] + c.get('ground', 0), c['z']])


def place(path, at):
    x, z, height, facing, base = (float(q) for q in at.split(',')[:5])
    d, s = np.load(path), np.radians(facing)
    turn = np.array([[np.cos(s), 0, np.sin(s)], [0, 1, 0], [-np.sin(s), 0, np.cos(s)]])
    foot = np.array([x, base, z])
    return seat(d['v'].astype(float), height) @ turn.T + foot, d['f'], turn, foot


def mesh(v, f):
    return trimesh.Trimesh(v, f, process=False)


def deep(m, q):
    """How far each point lies inside the mesh, and the way out."""
    lo, hi = m.bounds
    near = ((q > lo) & (q < hi)).all(1)
    inside = np.zeros(len(q), bool)
    if near.any():
        ray = trimesh.ray.ray_pyembree.RayMeshIntersector(m, scale_to_box=False)
        votes = 0
        for d in ([0.31, 0.92, 0.23], [-0.83, 0.12, 0.54], [0.2, -0.35, -0.91]):
            hit = ray.intersects_id(q[near], np.tile(np.array(d) / np.linalg.norm(d), (near.sum(), 1)), multiple_hits=True)[1]
            votes = votes + np.bincount(hit, minlength=near.sum()) % 2
        inside[near] = votes >= 2
    depth, out = np.zeros(len(q)), np.zeros((len(q), 3))
    if inside.any():
        # The skins are far finer than any overlap that matters.
        d, near = cKDTree(m.vertices).query(q[inside])
        depth[inside], out[inside] = d, m.vertices[near] - q[inside]
    return depth, out


v0, f0, turn, foot = place(*a.figures[:2])
whole = [(v0, f0)]
rng = np.random.default_rng(1)
for path, at in zip(a.figures[2::2], a.figures[3::2]):
    v, f, _, _ = place(path, at)
    base = mesh(*whole[0])
    some = rng.choice(len(v), min(6000, len(v)), False)
    far = np.linalg.norm(v.mean(0) - eye)
    best = None
    for step in np.linspace(-a.reach, a.reach, 21):
        w = eye + (v[some] - eye) * (1 + step / far)
        # Closest that hardly overlaps: overlap costs most, then distance moved.
        d = deep(base, w)[0]
        cost = d.mean() * 100 + abs(step) * 0.05
        print(f'{step:+.3f} m: inside {np.mean(d > 0):.3f}, deepest {d.max() * 1000:.0f} mm', flush=True)
        if best is None or cost < best[0]:
            best = cost, step
    v = eye + (v - eye) * (1 + best[1] / far)
    d, out = deep(base, v)
    print('slid', round(best[1], 3), 'm; overlapping skin', round(float(np.mean(d > 0)), 4), 'deepest', round(d.max() * 1000, 1), 'mm')
    # Dent the later figure where it still overlaps, softly at the rim.
    if d.any():
        length = np.maximum(d, 1e-9)[:, None]
        v = v + np.where(d[:, None] > 0, out * (1 + a.touch / length), 0)
    left = deep(base, v)[0]
    print('after', round(float(np.mean(left > 0.001)), 5), 'deepest', round(left.max() * 1000, 2), 'mm')
    whole.append((v, f))
n = np.cumsum([0] + [len(v) for v, _ in whole])
np.savez(a.out, v=((np.vstack([v for v, _ in whole]) - foot) @ turn).astype(np.float32), f=np.vstack([f + k for (_, f), k in zip(whole, n)]).astype(np.int32), up=1)
