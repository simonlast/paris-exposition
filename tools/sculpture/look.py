"""Clay render of a mesh from several sides, for judging form without a GPU.

  python look.py mesh.npz out.png [--turn 0,45,90,180] [--size 700] [--zoom y0,y1]
"""
import argparse
import numpy as np, trimesh
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument('mesh'), p.add_argument('out')
p.add_argument('--turn', default='0,45,90,180,270')
p.add_argument('--size', type=int, default=700)
p.add_argument('--zoom', help='vertical part of the height to fill the frame, such as 0.8,1')
p.add_argument('--light', default='-0.5,0.75,0.55')
a = p.parse_args()
d = np.load(a.mesh)
v, f = d['v'].astype(float), d['f']
if 'up' not in d:
    v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)  # TRELLIS is z up, facing -y
lo, hi = v.min(0), v.max(0)
v = v - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
h = hi[1] - lo[1]
y0, y1 = (float(q) * h for q in a.zoom.split(',')) if a.zoom else (0, h)
S = 2
tall = a.size * S
light = np.array([float(q) for q in a.light.split(',')])
light /= np.linalg.norm(light)
frames = []
for deg in map(float, a.turn.split(',')):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    q = v @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
    m = trimesh.Trimesh(q, f, process=False)
    half = (y1 - y0) * (0.5 if a.zoom else min(0.6, np.abs(q[:, 0]).max() / h * 1.05))
    wide = int(tall * half * 2 / (y1 - y0))
    if a.zoom:
        near = q[(q[:, 1] > y0) & (q[:, 1] < y1)]
        mid = (near[:, 0].min() + near[:, 0].max()) / 2
    else:
        mid = 0
    x, y = np.meshgrid(mid + (np.arange(wide) + 0.5) / wide * 2 * half - half, y1 - (np.arange(tall) + 0.5) / tall * (y1 - y0))
    o = np.stack([x.ravel(), y.ravel(), np.full(x.size, 9.0)], 1)
    cast = trimesh.ray.ray_pyembree.RayMeshIntersector(m, scale_to_box=False)
    tri = cast.intersects_first(o, np.tile([0, 0, -1.0], (len(o), 1)))
    n = m.face_normals[tri]
    n = n * np.where(n[:, 2:] < 0, -1, 1)
    hit = tri >= 0
    t = m.triangles[tri]
    fn = m.face_normals[tri]
    z = t[:, 0, 2] - ((o[:, 0] - t[:, 0, 0]) * fn[:, 0] + (o[:, 1] - t[:, 0, 1]) * fn[:, 1]) / np.where(np.abs(fn[:, 2]) < 1e-3, 1e-3, fn[:, 2])
    at = np.stack([o[:, 0], o[:, 1], z], 1) + n * 0.004 * h
    dark = np.zeros(len(o), bool)
    dark[hit] = cast.intersects_any(at[hit], np.tile(light, (hit.sum(), 1)))
    lum = 0.25 + 0.15 * n[:, 1] + 0.75 * np.clip(n @ light, 0, 1) * ~dark
    img = np.where(hit, np.clip(lum, 0, 1) ** 0.75 * 235, 40).reshape(x.shape).astype(np.uint8)
    frames.append(np.asarray(Image.fromarray(img).resize((wide // S, a.size), Image.BOX)))
Image.fromarray(np.hstack(frames)).save(a.out)
