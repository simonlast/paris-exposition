"""Stand the rebuilt figures of the Belgian frieze where the plate shows them.

  python frieze.py figures.json name public/sculpture/out [--faces 22000] [--map 1024] [--look out.png]
  python frieze.py figures.json rock public/sculpture/out

Every shape is written in one frame: x across the opening, y up from a line
32 cm under the sill, z out of the wall with 0 at the front of the upper hall. The
figure's own outline in the restored picture gives its place and size.
"""
import argparse, json
from pathlib import Path
import numpy as np, trimesh, xatlas, fast_simplification
from PIL import Image
from scipy import fft, ndimage
from scipy.spatial import cKDTree
from skimage import measure
import far
import pack

p = argparse.ArgumentParser()
p.add_argument('figures'), p.add_argument('name'), p.add_argument('out')
p.add_argument('--faces', type=int, default=22000)
p.add_argument('--far', type=int, default=6000)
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


def facing(v, seen):
    """Degrees to turn the figure so that its outline is the one in the picture.

    trellis.py often turns a figure seen from the side to face the front."""
    ys, xs = np.nonzero(seen)
    n = 140
    want = np.zeros((n, n), bool)
    size = (ys.max() - ys.min() + 1) / (n - 1)
    want[((ys - ys.min()) / size).astype(int), np.clip(((xs - (xs.min() + xs.max()) / 2) / size + n / 2).astype(int), 0, n - 1)] = True
    p = v[:: max(1, len(v) // 200000)]

    def score(deg):
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        x = p[:, 0] * c + p[:, 2] * s
        k = np.ptp(p[:, 1]) / (n - 1)
        got = np.zeros((n, n), bool)
        got[((p[:, 1].max() - p[:, 1]) / k).astype(int), np.clip(((x - (x.min() + x.max()) / 2) / k + n / 2).astype(int), 0, n - 1)] = True
        got = ndimage.binary_closing(got, iterations=2)
        return (got & want).sum() / (got | want).sum()

    best = max(range(0, 360, 10), key=score)
    # A figure and its back have one outline, so the picture's own side is
    # taken to be the one within a quarter turn of the front.
    best = max(range(best - 8, best + 9, 2), key=score)
    pack.log('turn', best, 'match', round(float(score(best)), 3), 'behind', round(float(score(best + 180)), 3))
    return best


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
    seen = np.asarray(Image.open(spec['cut']))[..., 3] > 128
    deg = np.radians(spec['turn'] if 'turn' in spec else facing(v, seen))
    c, s = np.cos(deg), np.sin(deg)
    v = v @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
    lo, hi = v.min(0), v.max(0)
    if 'height' in spec:
        # The side openings are seen too steeply to measure one figure in them.
        size = spec['height'] / (hi[1] - lo[1])
        deep = min(size, spec.get('depth', 1.0) / (hi[2] - lo[2]))
        return (v - [(lo[0] + hi[0]) / 2, lo[1], lo[2]]) * [size, size, deep] + [0, 0, spec.get('back', -0.74)], f
    x0, y0, x1, y1 = spec['crop']
    ys, xs = np.nonzero(seen)
    h, w = seen.shape
    left, top = metres(x0 + xs.min() / w * (x1 - x0), y0 + ys.min() / h * (y1 - y0))
    right, low = metres(x0 + xs.max() / w * (x1 - x0), y0 + ys.max() / h * (y1 - y0))
    k = np.array([(right - left) / (hi[0] - lo[0]), (top - low) / (hi[1] - lo[1])])
    # Heads must stay below the blocks over them, so a broad figure goes by height.
    size = float(k[1] if spec.get('fit') == 'height' else np.sqrt(k.prod()))
    deep = min(size, spec.get('depth', 1.0) / (hi[2] - lo[2]))
    pack.log('across, up', k.round(3), 'deep', round(deep / size, 2))
    v = (v - [(lo[0] + hi[0]) / 2, lo[1], lo[2]]) * [size, size, deep]
    v += [(left + right) / 2, low, spec.get('back', -0.74)]
    if 'sill' in spec:
        # Its own rock must not hang down before the wall under the figures.
        # The sill lies lower over the name, up to 2.4 m from the middle.
        sill = np.where(np.abs(v[:, 0]) > 2.42, *spec['sill'])
        low = (v[:, 2] > -0.06) & (v[:, 1] < sill + 0.06)
        # Pressed quite flat it folds, and the simplifier stops early.
        out, down = v[low, 2] - 0.13, v[low, 1] - sill[low]
        v[low, 2] = 0.13 + np.where(out > 0, 0.3, 1) * out
        v[low, 1] = sill[low] + np.where(down < 0, 0.3, 1) * down
    return v, f


def ground(under, x, z):
    """Height of the ground the figures stand on, and how far it comes forward.

    Each figure brings a slab of rock of its own. Their low parts are taken as
    one ground, filled in under the figures and across the gaps between them."""
    step = x[1] - x[0]
    high = np.full((len(z), len(x)), -9.0)
    front = np.full(len(x), -9.0)
    rng = np.random.default_rng(0)
    for path, across, up in under:
        v, f = far.read(Path(path))['near']
        t = np.asarray(v, float)[np.asarray(f).reshape(-1, 3)]
        area = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1)
        u = np.sort(rng.random((400000, 2)), 1)
        w = np.stack([u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]], 1)[..., None]
        q = (t[rng.choice(len(t), len(w), p=area / area.sum())] * w).sum(1) + [across, up, 0]
        i = ((q[:, 0] - x[0]) / step).round().astype(int).clip(0, len(x) - 1)
        k = ((q[:, 2] - z[0]) / step).round().astype(int).clip(0, len(z) - 1)
        top = np.full(high.shape, -9.0)
        np.maximum.at(top, (k, i), q[:, 1])
        # Higher than this it is a figure, not the ground.
        top[top > up + 0.2] = -9
        high = np.maximum(high, top)
        low = q[:, 1] < up + 0.1
        np.maximum.at(front, i[low], q[low, 2])
    known = high > -1
    # Feet and hems lie on the ground, so the lower half of what is near counts.
    floor = np.where(known, high, 9.0)
    floor = ndimage.percentile_filter(floor, 25, size=int(0.1 / step))
    known = floor < 5
    out, seen = np.zeros(high.shape), np.zeros(high.shape)
    for blur in (0.03, 0.09, 0.27, 0.8):
        weight = ndimage.gaussian_filter(known * 1.0, blur / step) + 1e-9
        fill = ndimage.gaussian_filter(np.where(known, floor, 0), blur / step) / weight
        share = (1 - seen) * np.clip(weight * 2.5, 0, 1)
        out, seen = out + share * fill, seen + share
    out = out / np.maximum(seen, 1e-6)
    front = ndimage.grey_closing(front, int(0.7 / step))
    front = ndimage.gaussian_filter1d(ndimage.maximum_filter1d(np.maximum(front, 0.1), int(0.12 / step)), 0.06 / step)
    return out, front


def rock(spec):
    """Broken ground under the figures: flat faces at odd angles, softened by the clay."""
    rng = np.random.default_rng(5)
    X, Y = 1540, 260
    x = np.linspace(-3.86, 3.86, X)
    z0 = np.arange(-0.8, 0.45, x[1] - x[0])
    high, front = ground(spec['under'], x, z0)
    front = np.clip(front + 0.015, 0.1, 0.34)
    base = np.interp(x, [-2.425, -2.4, 2.4, 2.425], [0.3, 0.05, 0.05, 0.3])
    t = np.linspace(0, 1, Y)[:, None]
    # t runs up the face and then back over the top.
    # It starts under the overhang, so no gap shows from the street.
    under = np.clip(1 - t / 0.06, 0, 1)
    up = np.clip((t - 0.06) / 0.24, 0, 1)
    back = np.clip((t - 0.3) / 0.7, 0, 1)
    z = front + (-0.79 - front) * back - 0.03 * (1 - np.cos(up * np.pi / 2)) * (1 - back) - 0.3 * under
    column = np.broadcast_to(np.arange(X), z.shape)
    y = ndimage.map_coordinates(high, [(z - z0[0]) / (z0[1] - z0[0]), column], order=1, mode='nearest')
    y = y + sum(h * np.exp(-(((x - c) / w) ** 4)) for c, w, h in spec['seats']) * np.clip((back - 0.35) / 0.3, 0, 1)
    y = base + np.maximum(y - base, 0.03) * np.sin(up * np.pi / 2)
    pts = np.stack([np.broadcast_to(x, y.shape).ravel(), y.ravel(), z.ravel()], 1)
    lump = np.zeros(len(pts))
    for cell, size in ((0.6, 0.09), (0.3, 0.07), (0.12, 0.03), (0.05, 0.012)):
        n = int(7.7 * 1.2 / cell**2 * 1.4)
        c = rng.uniform([-4, -0.2, -1], [4, 1.3, 0.4], (n, 3))
        tilt = rng.normal(0, 0.34, (n, 3))
        i = cKDTree(c).query(pts)[1]
        lump += size * rng.uniform(-0.5, 0.5, n)[i] + np.clip(((pts - c[i]) * tilt[i]).sum(1), -0.2 * cell, 0.2 * cell) * 0.55
    lump = ndimage.gaussian_filter(lump.reshape(y.shape), (1.3, 1.1))
    lump *= np.clip(np.minimum(t - 0.06, 1 - t) / 0.05, 0, 1)
    y = np.maximum(y + (lump * 0.4 - 0.008) * back.clip(0, 0.1) * 10, base + 0.02 * t)
    z = z + lump * (1 - back) ** 3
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
score, fv, ff, _ = far.coarse((lv, lf.astype(np.int32)), a.far)
pack.log('far shape', round(float(score), 3))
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
