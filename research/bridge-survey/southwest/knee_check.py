"""Replay local silhouette samples on the survey mesh at 1000 px long side."""
import json
from pathlib import Path
import struct

import numpy as np

here = Path(__file__).resolve().parent
src = here / 'pegasus36000.glb'
root = here.parents[2]
buf = src.read_bytes()
offset = 28 + struct.unpack_from('<I', buf, 12)[0]
old = np.ndarray((19212, 3), '<f4', buf, offset)
triangles = np.ndarray((36000, 3), '<u2', buf, offset + 2 * old.nbytes)
patch = np.loadtxt(root / 'tools/blender/knee.csv', delimiter=',', skiprows=1)
ids = patch[:, 0].astype(int)
new = old.copy()
new[ids] = patch[:, 1:4]
faces = triangles[np.isin(triangles, ids).any(1)]
edges = faces[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)


def mean_error(mesh, projection, transpose, samples):
    uvw = mesh @ projection[:, :3].T + projection[:, 3]
    uv = uvw[:, :2] / uvw[:, 2:]
    a, b = (uv[:, ::-1] if transpose else uv)[edges].transpose(1, 0, 2)
    side, line, target = samples.T
    delta = b - a
    with np.errstate(invalid='ignore', divide='ignore'):
        t = (line[:, None] - a[:, 1]) / delta[:, 1]
        value = a[:, 0] + t * delta[:, 0]
    hit = (t >= 0) & (t <= 1)
    assert hit.any(axis=1).all()
    low = np.min(np.where(hit, value, np.inf), axis=1)
    high = np.max(np.where(hit, value, -np.inf), axis=1)
    return np.abs(np.where(side, high, low) - target).mean()


for name, view in json.loads((here / 'knee.json').read_text()).items():
    args = np.array(view['projection']), view['transpose'], np.array(view['edges'])
    raw, sculpt = [mean_error(v, *args) for v in (old, new)]
    print(f"{name}  n={len(view['edges'])}  MAE {raw:.2f} → {sculpt:.2f} px")
