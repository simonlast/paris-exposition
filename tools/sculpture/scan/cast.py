"""cast.py mended.npz out  : the finished group, in metres on its slab, into files the walk loads.
Keeps the carved directions themselves for the normal map and a quiet tone for the old paint."""

import sys, os

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from rays import *
import pack, xatlas, fast_simplification
from PIL import Image
from scipy.spatial import cKDTree

d = np.load(sys.argv[1])
out = sys.argv[2]
FACES = int(os.environ.get('FACES', '39800'))
S = int(os.environ.get('MAP', '3072'))
v, f = d['v'].astype(float), d['f']
n = d['n'].astype(float)
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
tone = d['tone'].astype(float) if 'tone' in d else np.full(len(v), 0.8)
lv, lf = fast_simplification.simplify(v.astype('f4'), f.astype('i4'), target_count=FACES, agg=4)
fv, ff = fast_simplification.simplify(
    lv.astype('f4'), lf.astype('i4'), target_count=int(os.environ.get('FAR', '4800')), agg=5
)
pack.log('reduced', len(lf), len(ff))
tree = cKDTree(v)
dd, i = tree.query(lv, k=8, workers=-1)
ln = n[i].sum(1)
ln /= np.maximum(np.linalg.norm(ln, axis=1, keepdims=True), 1e-9)
geo = np.asarray(trimesh.Trimesh(lv, lf, process=False).vertex_normals)
bad = (ln * geo).sum(1) < 0.3
ln[bad] = geo[bad]
a = xatlas.Atlas()
a.add_mesh(lv, lf.astype('u4'), ln.astype('f4'))
pk = xatlas.PackOptions()
pk.resolution, pk.padding, pk.bilinear = S, 3, True
co = xatlas.ChartOptions()
co.max_iterations = 1
a.generate(co, pk)
vm, idx, uv = a[0]
idx = idx.astype(int)
pack.log('atlas', a.width, a.height, 'charts', a.chart_count, 'verts', len(vm), 'fill', a.utilization)
low = lv[vm]
pack.write.normals = ln[vm]
own, bary = pack.raster(uv, idx, S)
at = own >= 0
tri = idx[own[at]]
p = (low[tri] * bary[at][..., None]).sum(1)
gn = (ln[vm][tri] * bary[at][..., None]).sum(1)
dd, i = tree.query(p, k=8, workers=-1)
w = 1 / (dd + 3e-4)
w *= np.clip((n[i] * gn[:, None]).sum(2) + 0.2, 0.001, 1)
N_ = (n[i] * w[..., None]).sum(1)
N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9)
q = (v[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
to = (tone[i] * w).sum(1) / w.sum(1)
pack.log('texels', len(p))
# occlusion against a lighter copy of the shape and at half size, which is all the file keeps
half = np.zeros((S, S), bool)
half[::2, ::2] = 1
h = half[at]
hv, hf = fast_simplification.simplify(v.astype('f4'), f.astype('i4'), target_count=700000, agg=4)
ground = np.array([[-3, -0.004, -3], [3, -0.004, -3], [3, -0.004, 3], [-3, -0.004, 3.0]])
cv = np.vstack([hv, ground])
cf = np.vstack([hf, np.array([[0, 2, 1], [0, 3, 2]]) + len(hv)])
ao = pack.shade([pack.caster(cv, cf)], q[h] + N_[h] * 0.0015, N_[h], reach=2.0)
pack.log('shade')
ao = np.clip(ao, 0, 1) ** 0.72
A = np.ones((S // 2, S // 2), 'f4')
NN = np.zeros((S, S, 3), 'f4')
To = np.full((S, S), 0.8, 'f4')
NN[at] = N_
To[at] = to
yy, xx = np.where(at)
A[yy[h] // 2, xx[h] // 2] = ao
NN, To = pack.spread(at, NN, To)
(A,) = pack.spread(at[::2, ::2], A)
Image.fromarray(np.round((NN * 0.5 + 0.5) * 255).astype('u1')).save(
    out + '-normal.webp', quality=int(os.environ.get('Q', '88')), method=4
)
Image.fromarray(np.round(A * 255).astype('u1')).convert('RGB').save(out + '-shade.webp', quality=82, method=4)
Image.fromarray(np.round(To * 255).astype('u1')).resize((S // 2,) * 2, Image.BOX).convert('RGB').save(
    out + '-tone.webp', quality=82, method=4
)
pack.write(out + '.bin', low, uv, idx, (fv, ff))
