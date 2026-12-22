"""Stand the rebuilt figures of the Belgian frieze where the plate shows them.

  python frieze.py figures.json name public/sculpture/out [--faces 22000] [--map 1024] [--look out.png]
  python frieze.py figures.json rock public/sculpture/out

Every shape is written in one frame: x across the opening, y up from a line
32 cm under the sill, z out of the wall with 0 at the front of the upper hall. The
figure's own outline in the restored picture gives its place and size.
"""
import argparse, json
import numpy as np, trimesh, xatlas, fast_simplification
from PIL import Image
from scipy import fft, ndimage
from scipy.spatial import cKDTree
from skimage import measure
import pack

p = argparse.ArgumentParser()
p.add_argument('figures'), p.add_argument('name'), p.add_argument('out')
p.add_argument('--faces', type=int, default=22000)
p.add_argument('--far', type=int, default=1800)
p.add_argument('--map', type=int, default=1024)
p.add_argument('--cells', type=int, default=480)
a = p.parse_args()
plan = json.load(open(a.figures))
# Reading of the sharpened plate, in its pixels at 1900 across.
scale, middle, sill, foot = plan['scale'], plan['middle'], plan['sill'], plan['foot']


def metres(u, v):
    return (u - middle) / scale, foot + (sill - v) / scale


def skin(v, f, cells):
    """One calm closed surface over a raw reconstruction.

    The raw mesh is a shell with holes and faces turned either way, and
    pack.skin leaves its doubt about the sides as pits. Here the side of a face
    that sees more of the sky is out, neighbours vote on it, and one Poisson
    solve through the turned faces gives the surface and closes the holes."""
    lo, hi = v.min(0), v.max(0)
    s = (hi - lo).max() / cells
    lo = lo - 16 * s
    n = np.array([fft.next_fast_len(int(k), real=True) for k in np.ceil((hi - lo) / s) + 16])
    m = trimesh.Trimesh(v, f, process=False)
    p, face = trimesh.sample.sample_surface(m, int(m.area / (s * s) * 8), seed=1)
    q = m.face_normals[face]
    cell = tuple(((p - lo) / s).astype(int).T)
    # Nothing is seen from below: a seated figure is open underneath.
    ray = pack.caster(v, f)
    few = np.arange(0, len(p), max(1, len(p) // 260000))
    see = np.zeros(len(few), np.float32)
    for i in range(20):
        up, round_ = 1 - (i + 0.5) / 20 * 1.05, 2.39996 * i
        flat_ = np.sqrt(1 - up * up)
        d = np.tile([flat_ * np.cos(round_), flat_ * np.sin(round_), up], (len(few), 1))
        for side in (1, -1):
            see += side * ~ray.intersects_any(p[few] + side * 1.2 * s * q[few], d)
    near, i = cKDTree(p[few]).query(p[few], k=12, workers=2)
    alike = (q[few][i] * q[few][:, None]).sum(2)
    vote = (see[i] * alike * (np.abs(alike) > 0.5)).sum(1)
    out = q[few] * np.sign(vote)[:, None]
    sure = np.abs(vote) > 3
    i = cKDTree(p[few][sure]).query(p, workers=2)[1]
    turn = (out[sure][i] * q).sum(1)
    keep = np.abs(turn) > 0.25
    q = (q * np.sign(turn)[:, None])[keep]
    cell = tuple(c[keep] for c in cell)
    pack.log('sure', sure.mean().round(2), 'kept', keep.mean().round(2))
    flat = np.ravel_multi_index(cell, n)
    count = np.bincount(flat, minlength=n.prod()).reshape(n).astype(np.float32)
    k = [2 * np.pi * (fft.rfftfreq if a == 2 else fft.fftfreq)(n[a]).astype(np.float32) for a in range(3)]
    k = [z.reshape([-1 if b == a else 1 for b in range(3)]) for a, z in enumerate(k)]
    square = sum(z**2 for z in k)
    square[0, 0, 0] = 1
    total = 0
    for a in range(3):
        w = np.bincount(flat, q[:, a], n.prod()).reshape(n).astype(np.float32) / np.maximum(count, 1)
        total = total + 1j * k[a] * fft.rfftn(w, workers=2)
    field = fft.irfftn(-total / square * np.exp(-0.5 * square), n, workers=2).astype(np.float32)
    # Far inside or outside the shell the sign is already known.
    field -= float(np.median(field[cell]))
    v, f, _, _ = measure.marching_cubes(field, 0)
    m = trimesh.Trimesh(lo + (v + 0.5) * s, f, process=False)
    m = max(m.split(only_watertight=False), key=lambda c: len(c.faces))
    if m.volume < 0:
        m.invert()
    pack.log('skin', n, len(m.faces))
    return np.asarray(m.vertices), np.asarray(m.faces)


def figure(spec):
    """Closed skin, then the size and place its outline has on the plate."""
    keep = spec['mesh'].replace('.npz', '-skin.npz')
    try:
        d = np.load(keep)
        v, f = d['v'].astype(float), d['f']
    except OSError:
        d = np.load(spec['mesh'])
        v, f = skin(d['v'].astype(float), d['f'], a.cells)
        v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
        np.savez(keep, v=v.astype(np.float32), f=f.astype(np.int32), up=1)
    lo, hi = v.min(0), v.max(0)
    if 'height' in spec:
        # The side openings are seen too steeply to measure one figure in them.
        size = spec['height'] / (hi[1] - lo[1])
        deep = min(size, spec.get('depth', 1.0) / (hi[2] - lo[2]))
        return (v - [(lo[0] + hi[0]) / 2, lo[1], lo[2]]) * [size, size, deep] + [0, 0, spec.get('back', -0.74)], f
    x0, y0, x1, y1 = spec['crop']
    seen = np.asarray(Image.open(spec['cut']))[..., 3] > 128
    ys, xs = np.nonzero(seen)
    h, w = seen.shape
    left, top = metres(x0 + xs.min() / w * (x1 - x0), y0 + ys.min() / h * (y1 - y0))
    right, low = metres(x0 + xs.max() / w * (x1 - x0), y0 + ys.max() / h * (y1 - y0))
    k = np.array([(right - left) / (hi[0] - lo[0]), (top - low) / (hi[1] - lo[1])])
    size = float(np.sqrt(k.prod()))
    deep = min(size, spec.get('depth', 1.0) / (hi[2] - lo[2]))
    pack.log('across, up', k.round(3), 'deep', round(deep / size, 2))
    v = (v - [(lo[0] + hi[0]) / 2, lo[1], lo[2]]) * [size, size, deep]
    v += [(left + right) / 2, low, spec.get('back', -0.74)]
    return v, f


def rock(spec):
    """Broken ground under the figures: flat faces at odd angles, softened by the clay."""
    rng = np.random.default_rng(5)
    X, Y = 1540, 200
    x = np.linspace(-3.86, 3.86, X)
    edge = np.interp(x, *zip(*[metres(u, v) for u, v in spec['top']]))
    base = np.interp(x, [-2.45, -2.35, 2.35, 2.45], [0.3, 0.05, 0.05, 0.3])
    t = np.linspace(0, 1, Y)[:, None]
    # t runs up the face and then back over the top.
    up = np.clip(t / 0.55, 0, 1)
    back = np.clip((t - 0.45) / 0.55, 0, 1)
    y = base + (edge - base) * np.sin(up * np.pi / 2)
    # Higher ground at the back, as a seat for each figure.
    y = y + sum(h * np.exp(-(((x - c) / w) ** 4)) for c, w, h in spec['seats']) * np.clip((back - 0.35) / 0.3, 0, 1)
    z = 0.1 - 0.16 * up**2 - 0.72 * back**1.2
    z = np.broadcast_to(z, y.shape)
    pts = np.stack([np.broadcast_to(x, y.shape).ravel(), y.ravel(), z.ravel()], 1)
    lump = np.zeros(len(pts))
    for cell, high in ((0.5, 0.11), (0.2, 0.05), (0.07, 0.014)):
        n = int(7.7 * 1.2 / cell**2 * 1.4)
        c = rng.uniform([-4, -0.2, -1], [4, 1.3, 0.3], (n, 3))
        tilt = rng.normal(0, 0.34, (n, 3))
        i = cKDTree(c).query(pts)[1]
        lump += high * rng.uniform(-0.5, 0.5, n)[i] + np.clip(((pts - c[i]) * tilt[i]).sum(1), -0.2 * cell, 0.2 * cell) * 0.6
    lump = ndimage.gaussian_filter(lump.reshape(y.shape), 1.3)
    lump += 0.004 * ndimage.gaussian_filter(rng.normal(size=y.shape), 2) * 6
    lump *= np.clip(np.minimum(t, 1 - t) / 0.05, 0, 1)
    y = np.maximum(y + lump * 0.8 * (0.35 + 0.65 * back), base + 0.02 * t)
    z = z + lump * (1 - 0.5 * back)
    z = np.where(z > 0.08, 0.08 + 0.1 * np.tanh((z - 0.08) / 0.1), z)
    v = np.stack([np.broadcast_to(x, y.shape), y, np.maximum(z, -0.79 - 0.01 * t)], -1).reshape(-1, 3)
    i = np.arange(X * Y).reshape(Y, X)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    return v, np.vstack([q[:, :3], q[:, [0, 2, 3]]])


v, f = rock(plan['rock']) if a.name == 'rock' else figure(plan['figures'][a.name])
if a.name == 'rock':
    np.savez(a.out + '-mesh.npz', v=v.astype(np.float32), f=f.astype(np.int32), up=1)
pack.log('box', v.min(0).round(2), v.max(0).round(2))
# A cast stands on the middle of its own foot. The site puts it back here.
at = [float(v[:, 0].min() + v[:, 0].max()) / 2, float(v[:, 1].min()), 0]
v = v - at
json.dump([round(q, 3) for q in at[:2]], open(a.out + '-at.json', 'w'))
lv, lf = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=a.faces, agg=4)
fv, ff = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=a.far, agg=7)
hn = pack.normals(v, f)
ln = hn[cKDTree(v).query(lv)[1]]
atlas = xatlas.Atlas()
atlas.add_mesh(lv, lf.astype(np.uint32), ln.astype(np.float32))
pk = xatlas.PackOptions()
pk.resolution, pk.padding, pk.bilinear = a.map, 3, True
atlas.generate(xatlas.ChartOptions(), pk)
vm, idx, uv = atlas[0]
low = lv[vm]
pack.write.normals = ln[vm]
N, A = pack.bake(low, uv, idx.astype(int), (v, f), a.map)
Image.fromarray(np.round((N * 0.5 + 0.5) * 255).astype(np.uint8)).save(a.out + '-normal.webp', quality=88, method=6)
Image.fromarray(np.round(A * 255).astype(np.uint8)).resize((a.map // 2,) * 2, Image.BOX).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
pack.write(a.out + '.bin', low, uv, idx, (fv, ff))
