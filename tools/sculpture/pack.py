"""Turn a raw reconstruction into files the walk can load.

  python pack.py raw.npz public/sculpture/name --height 2.42 [--faces 24000]
                 [--turn 0] [--map 1024] [--clean clean.npz] [--guide coarse.npz]

Rebuilds one closed skin, reduces it, unwraps it, and bakes the lost detail to
an object-space normal map and an occlusion map. Writes name.bin,
name-normal.webp and name-shade.webp. src/kit/sculpture.ts reads them.
"""
import argparse, struct, time
import numpy as np, trimesh, xatlas, fast_simplification
from unfold import unfold
from PIL import Image
from scipy import fft, ndimage
from scipy.spatial import cKDTree
from skimage import measure

t0 = time.time()


def log(*a):
    print(f'{time.time() - t0:5.0f}s', *a, flush=True)


def caster(v, f):
    return trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v, f, process=False), scale_to_box=False)


def membrane(p, q, s):
    """Smooth closed surface through oriented samples, by one Poisson solve."""
    lo = p.min(0) - 24 * s
    n = np.array([fft.next_fast_len(int(k), real=True) for k in np.ceil((p.max(0) - lo) / s) + 24])
    at = tuple(((p - lo) / s).astype(int).T)
    flat = np.ravel_multi_index(at, n)
    count = np.bincount(flat, minlength=n.prod()).reshape(n).astype(np.float32)
    k = [2 * np.pi * (fft.rfftfreq if a == 2 else fft.fftfreq)(n[a]).astype(np.float32) for a in range(3)]
    k = [z.reshape([-1 if b == a else 1 for b in range(3)]) for a, z in enumerate(k)]
    square = sum(z ** 2 for z in k)
    square[0, 0, 0] = 1
    total = 0
    for a in range(3):
        w = np.bincount(flat, q[:, a], n.prod()).reshape(n).astype(np.float32) / np.maximum(count, 1)
        total = total + 1j * k[a] * fft.rfftn(w, workers=-1)
    field = fft.irfftn(-total / square * np.exp(-0.5 * square), n, workers=-1).astype(np.float32)
    v, f, _, _ = measure.marching_cubes(field, float(np.median(field[at])))
    m = trimesh.Trimesh(lo + (v + 0.5) * s, f, process=False)
    m = max(m.split(only_watertight=False), key=lambda c: c.area)
    if m.volume < 0:
        m.invert()
    gp, gf = trimesh.sample.sample_surface(m, int(m.area / (s * s) * 32), seed=1)
    log('membrane', n, len(m.faces))
    return gp, m.face_normals[gf]


def skin(v, f, cells=900, guide=None):
    """One closed surface. The raw mesh has unsigned faces, pinholes and inner shells.

    guide is a coarser closed skin that covers the raw one's holes."""
    lo, hi = v.min(0), v.max(0)
    s = (hi - lo).max() / cells
    lo = lo - 6 * s
    n = np.ceil((hi - lo) / s).astype(int) + 7
    tri = v[f]
    a = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) / 2
    fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]) / np.maximum(2 * a, 1e-20)[:, None]
    rng = np.random.default_rng(1)
    k = np.maximum(1, np.ceil(a / (0.12 * s * s))).astype(int)
    which = np.repeat(np.arange(len(f)), k)
    r = rng.random((len(which), 2))
    r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]
    p = tri[which, 0] + r[:, :1] * (tri[which, 1] - tri[which, 0]) + r[:, 1:] * (tri[which, 2] - tri[which, 0])
    q = fn[which]

    raw = caster(v, f)

    def facing(p, q):
        """Samples that reach open air, turned to face it."""
        wall = np.zeros(n, bool)
        wall[tuple(((p - lo) / s).astype(int).T)] = True
        wall = ndimage.binary_dilation(wall, np.ones((3, 3, 3)))
        # Raw skins have holes several cells wide. Flood past a thicker wall,
        # then let the air back up to the skin.
        region, _ = ndimage.label(~ndimage.binary_dilation(wall, np.ones((3, 3, 3)), iterations=2))
        outside = ndimage.binary_dilation(region == region[0, 0, 0], np.ones((3, 3, 3)), iterations=2, mask=~wall)
        # The thick wall also seals a narrow gap, such as between an arm and a
        # hip. There, unlike inside the body, many lines of sight reach the sky.
        near = ndimage.binary_dilation(wall[::3, ::3, ::3], iterations=3)
        c = np.argwhere(near & ~outside[::3, ::3, ::3] & ~wall[::3, ::3, ::3]) * 3
        free = np.zeros(len(c), np.float32)
        for i in range(32):
            y = 1 - (2 * i + 1) / 32
            d = np.array([np.sqrt(1 - y * y) * np.cos(2.4 * i), y, np.sqrt(1 - y * y) * np.sin(2.4 * i)])
            free += ~raw.intersects_any(lo + (c + 0.5) * s, np.tile(d, (len(c), 1)))
        gap = np.zeros(n, bool)
        gap[tuple(c[free > 32 * 0.14].T)] = True
        outside |= ndimage.binary_dilation(gap, np.ones((3, 3, 3)), iterations=3, mask=~wall)

        def open_at(d):
            return outside[tuple(np.clip(((p + d * s * q - lo) / s), 0, n - 1).astype(int).T)]
        score = sum(open_at(d).astype(int) - open_at(-d).astype(int) for d in (2.5, 3.5, 5))
        return wall, outside, score != 0, q * np.sign(score)[:, None]

    def cover(gp, gn, k):
        lost = cKDTree(p[::4]).query(gp, distance_upper_bound=(k + 1) * s, workers=-1)[0] > k * s
        return np.vstack([p, gp[lost]]), np.vstack([q, gn[lost]])

    if guide:
        # The coarse skin shows which side is out. The patch over each hole
        # then grows from the fine skin's own rim, so it leaves no step.
        g = trimesh.Trimesh(*guide, process=False)
        gp, gf = trimesh.sample.sample_surface(g, int(g.area / (s * s) * 8), seed=1)
        _, _, keep, turned = facing(*cover(gp, g.face_normals[gf], 4))
        keep, turned = keep[:len(p)], turned[:len(p)]
        p, q = p[keep], turned[keep]
        p, q = cover(*membrane(p, q, 2 * s), 2.5)
    wall, outside, keep, turned = facing(p, q)
    p, q = p[keep], turned[keep]
    log('grid', n, 'samples', len(p))
    band = np.argwhere(ndimage.binary_dilation(wall, iterations=1))
    x = lo + (band + 0.5) * s
    d, i = cKDTree(p).query(x, k=10, workers=-1)
    w = np.exp(-(d / (0.9 * s)) ** 2 + (d[:, :1] / (0.9 * s)) ** 2)
    side = ((x[:, None] - p[i]) * q[i]).sum(2)
    side = (side * w).sum(1) / w.sum(1)
    field = np.where(outside, 1.0, -1.0).astype(np.float32) * 4 * s
    field[tuple(band.T)] = np.clip(side, -4 * s, 4 * s)
    # A band cell joined to open air far from any skin sample stays open.
    far = d[:, 0] > 6 * s
    field[tuple(band[far].T)] = np.where(outside[tuple(band[far].T)], 1, -1) * 4 * s
    field = ndimage.gaussian_filter(field, 0.6)
    v, f, _, _ = measure.marching_cubes(field, 0)
    m = trimesh.Trimesh(lo + (v + 0.5) * s, f[:, ::-1], process=False)
    parts = m.split(only_watertight=False)
    m = trimesh.util.concatenate([c for c in parts if c.area > 0.002 * m.area]) if len(parts) > 1 else m
    if m.volume < 0:
        m.invert()
    log('skin', len(m.vertices), 'closed', m.is_watertight)
    return np.asarray(m.vertices), np.asarray(m.faces)


def normals(v, f):
    return np.asarray(trimesh.Trimesh(v, f, process=False).vertex_normals)


def shade(high, p, n, rays=112, reach=0.35, lift=0.0016, ground=1.0):
    """Share of the sky dome each point can see.

    ground is how bright the lower half of the world is beside the sky. Below 1,
    a ledge is lighter on top than underneath, as in the shade outdoors.

    lift must stay well under the depth of the finest cut, or cuts come out as bright as the skin.
    """
    rng = np.random.default_rng(2)
    seen = np.zeros(len(p), np.float32)
    up = np.where(np.abs(n[:, 1:2]) < 0.9, [[0, 1, 0]], [[1, 0, 0]])
    t = np.cross(up, n)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    b = np.cross(n, t)
    for i in range(rays):
        u, a = (i + rng.random(len(p))) / rays, 2 * np.pi * ((i * 0.618034 + rng.random(len(p)) * 0.2) % 1)
        r = np.sqrt(u)
        d = t * (r * np.cos(a))[:, None] + b * (r * np.sin(a))[:, None] + n * np.sqrt(1 - u)[:, None]
        tri = high[0].intersects_first(p + n * lift, d)
        seen += (tri < 0) * (ground + (1 - ground) * np.clip(d[:, 1] * 2 + 0.5, 0, 1))
    # An open wall sees half dark ground, which would darken the whole relief beside the wall it
    # hangs on. Scale that away and keep a little room for ledges that face the sky.
    return np.minimum(seen / rays / min(1, (1 + ground) / 2 * 1.12), 1)


def raster(uv, idx, size):
    """The face under every texel of the chart, or -1, and where it lies in it."""
    S = size
    tri = uv[idx] * S
    own = np.full((S, S), -1, np.int32)
    bary = np.zeros((S, S, 3), np.float32)
    for k, (a, b, c) in enumerate(tri):
        x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), S)
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9 or x1 <= x0 or y1 <= y0:
            continue
        y, x = np.mgrid[y0:y1, x0:x1] + 0.5
        u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den
        w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den
        e = -0.02
        ok = (u >= e) & (w >= e) & (1 - u - w >= e)
        own[y0:y1, x0:x1][ok] = k
        bary[y0:y1, x0:x1][ok] = np.stack([u, w, 1 - u - w], -1)[ok]
    return own, bary


def spread(at, *maps):
    """Carry the charts' values out over the gaps between them."""
    near = ndimage.distance_transform_edt(~at, return_distances=False, return_indices=True)
    return [m[tuple(near)] for m in maps]


def bake(low, uv, idx, high, size, under=None):
    """Object-space normals and occlusion at every texel of the chart.

    under: the same vertices before the fine carving, if low was made from them.
    """
    S = size
    own, bary = raster(uv, idx, size)
    at = own >= 0
    p = (low[idx[own[at]]] * bary[at][..., None]).sum(1)
    hv, hf = high
    hn = normals(hv, hf)
    d, i = cKDTree(hv if under is None else under).query(p, k=6, workers=-1)
    # In a narrow gap the nearest points can belong to the other side, so leave out what faces away.
    tri = low[idx[own[at]]]
    face = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    w = np.clip((hn[i] * face[:, None]).sum(2) + 0.1, 1e-4, 0.4) / (d + 1e-6)
    n = (hn[i] * w[..., None]).sum(1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    q = (hv[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    # A flat base has a few points far apart. There the nearest point is a corner somewhere else,
    # so take the plain face itself.
    flat = d[:, 0] > 0.006
    a, b, c = (low[idx[own[at][flat], k]] for k in range(3))
    side = np.cross(b - a, c - a)
    n[flat] = side / np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-12)
    q[flat] = p[flat]
    log('texels', len(p), 'on flat faces', int(flat.sum()))
    ao = shade([caster(hv, hf)], q, n, reach=np.ptp(hv[:, 1]))
    N, A = np.zeros((S, S, 3), np.float32), np.ones((S, S), np.float32)
    N[at], A[at] = n, ao
    return spread(at, N, A)


def write(path, low, uv, idx, far):
    """Tag, unit, counts, then positions, uvs, normals and indices for two sizes."""
    unit = float(max(np.abs(low).max(), np.abs(far[0]).max()))
    out = bytearray(struct.pack('<4sfIIII', b'SCU2', unit, len(low), len(idx) * 3, len(far[0]), len(far[1]) * 3))
    pad = lambda: out.extend(bytes(-len(out) % 4))
    for v, t, f in ((low, uv, idx), (far[0], None, far[1])):
        out += np.round(v / unit * 32767).astype('<i2').tobytes()
        pad()
        if t is not None:
            out += np.round(np.clip(t, 0, 1) * 65535).astype('<u2').tobytes()
        nn = normals(v, f) if t is None else write.normals
        out += np.round(nn * 127).astype('i1').tobytes()
        pad()
        out += f.astype('<u2' if len(v) < 65536 else '<u4').tobytes()
        pad()
    open(path, 'wb').write(out)
    log(path, len(out) // 1024, 'KB', len(idx), 'faces, far', len(far[1]))


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('raw'), p.add_argument('out')
    p.add_argument('--height', type=float, required=True, help='metres')
    p.add_argument('--faces', type=int, default=24000)
    p.add_argument('--far', type=int, default=2500)
    p.add_argument('--turn', type=float, default=0, help='degrees about the upright')
    p.add_argument('--map', type=int, default=1024)
    p.add_argument('--cells', type=int, default=900)
    p.add_argument('--guide', help='closed skin of the coarser pass, kept with --clean, to cover holes')
    p.add_argument('--shade', type=int, default=2, help='how many times smaller the occlusion picture is')
    p.add_argument('--clean', help='keep or reuse the closed skin')
    p.add_argument('--still', action='store_true', help='the raw shape is already in metres on its own origin')
    p.add_argument('--cut', type=float, default=0, help='share of the height to remove at the foot')
    a = p.parse_args()
    try:
        d = np.load(a.clean)
        v, f = d['v'], d['f']
    except (OSError, TypeError):
        d = np.load(a.raw)
        g = np.load(a.guide) if a.guide else None
        # Kept skins are y up; the raw mesh is z up.
        g = g and (np.stack([g['v'][:, 0], -g['v'][:, 2], g['v'][:, 1]], 1).astype(float), g['f'])
        v, f = skin(d['v'].astype(float), d['f'], a.cells, g)
        v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
        if a.clean:
            np.savez(a.clean, v=v.astype(np.float32), f=f.astype(np.int32), up=1)
    if a.cut:
        y = v[:, 1].min() + a.cut * np.ptp(v[:, 1])
        m = trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(v, f, process=False), [0, 1, 0], [0, y, 0], cap=False)
        v, f = np.asarray(m.vertices), np.asarray(m.faces)
    # Fine carving goes into the pictures only: few triangles cannot follow it, and it tears the outline.
    b = v if 'base' not in d or a.cut else d['base']
    lo, hi = v.min(0), v.max(0)
    foot = v[v[:, 1] < lo[1] + 0.03 * (hi[1] - lo[1])]
    c = (foot.min(0) + foot.max(0)) / 2
    r = np.radians(a.turn)
    turn = np.array([[np.cos(r), 0, -np.sin(r)], [0, 1, 0], [np.sin(r), 0, np.cos(r)]])
    if not a.still:
        v, b = ((q - [c[0], lo[1], c[2]]) * a.height / (hi[1] - lo[1]) for q in (v, b))
    v, b = v @ turn, b @ turn
    # In gentle steps: one hard pass folds the skin over itself.
    lv, lf = b.astype(np.float32), f.astype(np.int32)
    for n in (a.faces * 10, a.faces * 3, a.faces):
        if n < len(lf):
            lv, lf = fast_simplification.simplify(lv, lf, target_count=n, agg=2)
    if len(lf) > a.faces * 1.1:
        lv, lf = fast_simplification.simplify(lv, lf, target_count=a.faces, agg=4)
    # The far one also throws the shadow. For a figure with free arms it needs about 9,000, or its
    # facets draw thin dark crosses on the skin beside it.
    fv, ff = lv, lf
    for n in (a.far * 3, a.far):
        if n < len(ff):
            fv, ff = fast_simplification.simplify(fv, ff, target_count=n, agg=3)
    # Deep carving stops the first pass early.
    for _ in range(6):
        if len(ff) <= a.far * 1.1:
            break
        fv, ff = fast_simplification.simplify(fv.astype(np.float32), ff.astype(np.int32), target_count=a.far, agg=9)
    # Normals without the fine carving, or the chart falls apart at every petal.
    hn = normals(b, f)
    (lv, lf), (fv, ff) = unfold(lv, lf, b, hn), unfold(fv, ff, b, hn)
    log('reduced', len(lf), len(ff))
    tree = cKDTree(b)
    atlas = xatlas.Atlas()
    ln = hn[tree.query(lv)[1]]
    atlas.add_mesh(lv, lf.astype(np.uint32), ln.astype(np.float32))
    pk = xatlas.PackOptions()
    pk.resolution, pk.padding, pk.bilinear = a.map, 3, True
    ch = xatlas.ChartOptions()
    ch.max_cost, ch.max_iterations = 4, 2
    atlas.generate(ch, pk)
    vm, idx, uv = atlas[0]
    log('atlas', atlas.width, atlas.height, 'texels per metre', round(atlas.texels_per_unit), 'charts', atlas.chart_count, 'verts', len(vm))
    low = lv[vm]
    write.normals = ln[vm]
    N, A = bake(low, uv, idx.astype(int), (v, f), a.map, b)
    # glTF style: v runs down the image.
    Image.fromarray(np.round((N * 0.5 + 0.5) * 255).astype(np.uint8)).save(a.out + '-normal.webp', quality=90, method=6)
    Image.fromarray(np.round(A * 255).astype(np.uint8)).resize((a.map // a.shade,) * 2, Image.BOX).convert('RGB').save(a.out + '-shade.webp', quality=80, method=6)
    write(a.out + '.bin', low, uv, idx, (fv, ff))
