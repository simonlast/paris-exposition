"""The ground behind the grape bearer of the Alpes-Maritimes, cut back to a flat slab as in A46198.

The height field of the photograph let the ground bulge out nearly as far as the figure, so nothing stood
free of it. The plate shows a slab behind the figure with a clean upright edge, and a deeper ground beyond it.

python tools/sculpture/alpes_ground.py old-folder    (the cast of commit 1c31431e3)
then python tools/sculpture/washed.py alpes-grapes"""
import os
import struct
import sys
import cv2
import fast_simplification
import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage

name = 'alpes-grapes'
source = os.path.join(sys.argv[1], name)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sculpture', name)
blur = lambda v, s: cv2.GaussianBlur(v.astype('f4'), (0, 0), s)

data = open(source + '.bin', 'rb').read()
_, unit, count, faces, *_ = struct.unpack_from('<4sfIIII', data)
at = 24
p = np.frombuffer(data, '<i2', 3 * count, at).reshape(-1, 3) * unit / 32767
at += (6 * count + 3) & ~3
uv = np.frombuffer(data, '<u2', 2 * count, at).reshape(-1, 2) / 65535
at += 4 * count
vn = np.frombuffer(data, 'i1', 3 * count, at).reshape(-1, 3) / 127
at += (3 * count + 3) & ~3
idx = np.frombuffer(data, '<u2', faces, at).reshape(-1, 3)

n = np.asarray(Image.open(source + '-normal.webp').convert('RGB')).astype('f4') / 127.5 - 1
n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-3)
h, w = n.shape[:2]
dots = h / np.ptp(p[:, 1])

# The ground is what is nearly flat and joins these places, in a chart 620 wide. It stops at every fold.
tilt = np.hypot(blur(n[..., 0], 1.5), blur(n[..., 1], 1.5))
fold = np.gradient(blur(n[..., 0], 2), axis=1) - np.gradient(blur(n[..., 1], 2), axis=0)
part, _ = ndimage.label(ndimage.binary_erosion((tilt < 0.42) & (fold > -0.03), iterations=2))
ground = np.zeros((h, w), bool)
for x, y in ((500, 250), (290, 120), (350, 560), (45, 150), (85, 150)):
    own = part[int(y / 919 * h), int(x / 620 * w)]
    if own:
        ground |= part == own
ground = ndimage.binary_fill_holes(ground)
ground = ndimage.binary_opening(ground, iterations=2)
ground = blur(ndimage.binary_dilation(ground, iterations=4), 5) > 0.5
# It runs on behind the frame of the tablet.
ground[:, -16:] |= ground[:, -17:-16]
ground[:, :12] |= ground[:, 12:13]
deep = ndimage.distance_transform_edt(np.pad(ground, 1, mode='edge'))[1:-1, 1:-1].astype('f4')

# The slab reaches to three quarters of the width and stops short of the arch.
yy, xx = np.mgrid[:h, :w]
slab = (xx < 0.755 * w) & (yy > 0.167 * h)
level = np.where(slab, 0.03, 0.012).astype('f4')
level = blur(level, 1.2)
wall = np.clip(deep / 5, 0, 1)

# Along the cut the faces are too large to follow it and would leave teeth, so they are quartered
# twice. Their new corners lie on the old edges, so nothing opens up beside them.
border = ndimage.distance_transform_edt(~ground) + ndimage.distance_transform_edt(ground)
for reach in (11, 6):
    at = lambda m: m[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
    cut = np.flatnonzero((at(border)[idx] < reach).any(1))
    joined, idx = trimesh.remesh.subdivide(np.hstack([p, uv, vn]), idx, face_index=cut)
    p, uv, vn = joined[:, :3], joined[:, 3:5], joined[:, 5:]
count, faces = len(p), 3 * len(idx)
print('corners', count, 'faces', len(idx))

pick = lambda m: m[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
q = p.copy()
inside = pick(ground)
k = pick(wall)
q[inside, 2] = (p[:, 2] * (1 - k) + np.minimum(p[:, 2], pick(level)) * k)[inside]

# Sides face away from what they carry. The flat is pecked with a point, as the plate shows.
gx, gy = np.gradient(blur(deep, 1.5), axis=1), np.gradient(blur(deep, 1.5), axis=0)
rng = np.random.default_rng(4)
peck = blur(rng.standard_normal((h, w)), 2.2)
peck = peck / peck.std() + 0.6 * (lambda b: b / b.std())(blur(rng.standard_normal((h, w)), 5))
side = np.clip(1 - deep / 7, 0, 1) * 0.85
edge = 7 * level * dots / 10
new = np.stack(
    [
        gx * side - 0.15 * np.gradient(peck, axis=1) - np.gradient(edge, axis=1),
        -gy * side + 0.15 * np.gradient(peck, axis=0) + np.gradient(edge, axis=0),
        np.sqrt(np.maximum(1 - side**2, 0.05)),
    ],
    -1,
)
new /= np.linalg.norm(new, axis=2, keepdims=True)
soft = blur(ground, 1)[..., None]
n = n * (1 - soft) + new * soft
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(np.uint8(np.round((n + 1) * 127.5))).save(out + '-normal.webp', quality=92)

# Close to a high edge the ground sees less sky.
seen = np.asarray(Image.open(source + '-shade.webp').convert('L').resize((w, h), Image.BICUBIC)).astype('f4') / 255
dim = 1 - 0.26 * np.exp(-deep / (0.02 * dots)) - 0.2 * np.exp(-deep / (0.07 * dots))
seen = np.where(ground, np.minimum(seen, 1) * dim, seen)
size = Image.open(source + '-shade.webp').size
Image.fromarray(np.uint8(255 * np.clip(blur(seen, 0.8), 0, 1))).resize(size, Image.LANCZOS).save(out + '-shade.webp', quality=88)

vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-3)
vn = np.where(inside[:, None], np.stack([pick(n[..., c]) for c in range(3)], -1), vn)
# The light version also casts the shadow, so its edges follow the figure closely.
# Reduced with its depth pressed flat, or the steep edges stop it early.
press = np.float32([1, 1, 0.3])
fv, ff = fast_simplification.simplify(q.astype('f4') * press, idx.astype('i4'), target_count=9000, agg=7)
fv /= press
fn = np.asarray(trimesh.Trimesh(fv, ff, process=False).vertex_normals)

file = bytearray(struct.pack('<4sfIIII', b'SCU2', unit, count, faces, len(fv), 3 * len(ff)))
pad = lambda: file.extend(bytes(-len(file) % 4))
for v, t, m, f in ((q, uv, vn, idx), (fv, None, fn, ff)):
    file += np.round(v / unit * 32767).astype('<i2').tobytes()
    pad()
    if t is not None:
        file += np.round(t * 65535).astype('<u2').tobytes()
    file += np.round(m * 127).astype('i1').tobytes()
    pad()
    file += f.astype('<u2').tobytes()
    pad()
open(out + '.bin', 'wb').write(file)
print('ground', ground.mean().round(3), 'far', len(fv), len(ff), 'KB', len(file) // 1024)
