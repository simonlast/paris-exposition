"""patina.py cast full.npz bronze|young-bronze|marble|stone [seed] : writes cast-tone.webp, the light and dark that years outdoors leave on a figure.

Rubbed ridges are lighter and hollows darker, both read from the full shape; rain draws streaks down the sides;
stains lie in patches of several sizes. 204 is the stuff's own colour. List the cast under `toned` in sculptureSites.ts."""
import os
import struct
import sys

import numpy as np
import scipy.sparse as sp
import trimesh
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import pack

SIZE = 1536
# Depth of: patches, streaks, speckle, hollows, ridges, dirt under overhangs and near the ground
KINDS = {
    'bronze': (0.30, 0.34, 0.16, 0.42, 0.55, 0.10),
    # A bronze cast a few years ago: dark in the creases, bright where hands and cloths rub, hardly any streaks.
    'young-bronze': (0.05, 0.0, 0.05, 0.75, 0.32, 0.05),
    'marble': (0.09, 0.12, 0.07, 0.20, 0.10, 0.10),
    'stone': (0.13, 0.20, 0.09, 0.24, 0.14, 0.12),
}


def read(path):
    b = open(path, 'rb').read()
    tag, unit, n, m, _, _ = struct.unpack_from('<4sfIIII', b)
    assert tag == b'SCU2'
    o = 24
    v = np.frombuffer(b, '<i2', n * 3, o).reshape(-1, 3) / 32767 * unit
    o += -(-n * 6 // 4) * 4
    uv = np.frombuffer(b, '<u2', n * 2, o).reshape(-1, 2) / 65535
    o += n * 4
    nn = np.frombuffer(b, 'i1', n * 3, o).reshape(-1, 3) / 127
    o += -(-n * 3 // 4) * 4
    f = np.frombuffer(b, '<u2' if n < 65536 else '<u4', m, o).reshape(-1, 3).astype(int)
    return v, uv, nn, f


def noise(p, per, seed, octaves=3):
    """Smooth random field, middle 0, `per` patches to the metre."""
    box = np.random.default_rng(seed).random((48, 48, 48)).astype('f4')
    out, a = np.zeros(len(p), 'f4'), 1.0
    for k in range(octaves):
        q = (p * np.asarray(per) * 2**k + 7.3 * k + 11).T
        w = np.floor(q)
        t = q - w
        out += a * (nd.map_coordinates(box, w + t * t * (3 - 2 * t), order=1, mode='grid-wrap') - 0.5)
        a *= 0.55
    return out * 2 / 1.5


def bend(v, f):
    """How far each point stands out of its surroundings, in two sizes, from -1 to 1."""
    t = trimesh.Trimesh(v, f, process=True)
    v, f = np.asarray(t.vertices), np.asarray(t.faces)
    e = t.edges_unique
    A = sp.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr()
    A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    n, s, out = np.asarray(t.vertex_normals), v.copy(), np.zeros(len(v))
    for step in range(1, 41):
        s = A @ s
        if step in (8, 40):
            h = ((v - s) * n).sum(1)
            out += 0.5 * np.clip(h / np.percentile(abs(h), 93), -1, 1)
    return v, out


def crease(v, f):
    """The same measured in millimetres on evenly spread points, so that a change of mesh leaves no edge."""
    t = trimesh.Trimesh(v, f, process=False)
    q, i = trimesh.sample.sample_surface(t, 450_000, seed=1)
    n, tree, out = t.face_normals[i], cKDTree(q), np.zeros(len(q))
    for near, full in ((14, 0.0005), (56, 0.0016)):
        for part in np.array_split(np.arange(len(q)), 12):
            _, j = tree.query(q[part], k=near, workers=-1)
            same = np.einsum('ijk,ik->ij', n[j], n[part]) > -0.2
            off = np.einsum('ijk,ik->ij', q[part][:, None] - q[j], n[part])
            out[part] += 0.5 * np.clip((off * same).sum(1) / same.sum(1) / full, -1, 1)
    _, j = tree.query(q, k=8, workers=-1)
    return q, out[j].mean(1)


if __name__ == '__main__':
    cast, full, kind = sys.argv[1:4]
    seed = int(sys.argv[4]) if len(sys.argv) > 4 else 1
    patch, run, speck, hollow, ridge, low = KINDS[kind]
    v, uv, nn, f = read(cast + '.bin')
    own, bary = pack.raster(uv, f, SIZE)
    at = own >= 0
    tri = f[own[at]]
    p = (v[tri] * bary[at][..., None]).sum(1)
    n = (nn[tri] * bary[at][..., None]).sum(1)
    d = np.load(full)
    V, b = (crease if kind == 'young-bronze' else bend)(d['v'].astype(float), d['f'])
    gap, i = cKDTree(V).query(p, k=3, workers=-1)
    w = 1 / (gap + 1e-4)
    b = (b[i] * w).sum(1) / w.sum(1)
    shade = np.asarray(Image.open(cast + '-shade.webp').convert('L').resize((SIZE,) * 2)) / 255
    dark = 1 - shade[at]
    side = 1 - np.abs(n[:, 1])
    warp = p + 0.03 * np.stack([noise(p, 5, seed + k, 1) for k in range(3)], 1)
    t = patch * (noise(warp, 3.5, seed + 5) + 0.7 * noise(warp, 17, seed + 6))
    streak = noise(warp * [1, 1, 1], [42, 2.2, 42], seed + 8, 2)
    t += run * np.where(streak > 0, streak, 1.3 * streak) * side
    grain = noise(p, 120, seed + 9, 3)
    t += speck * grain - speck * 2.2 * np.clip(grain - 0.62, 0, 1) * 3
    t += ridge * np.clip(b, 0, 1) - hollow * np.clip(-b, 0, 1) - hollow * dark
    t -= low * (np.clip(-n[:, 1], 0, 1) + np.exp(-(p[:, 1] - v[:, 1].min()) / (0.06 * np.ptp(v[:, 1]))))
    t -= np.median(t)
    tone = np.full((SIZE,) * 2, 204.0, 'f4')
    tone[at] = np.clip(204 * np.exp(t), 40, 255)
    (tone,) = pack.spread(at, tone)
    Image.fromarray(np.round(tone).astype('u1')).convert('RGB').save(cast + '-tone.webp', quality=82, method=4)
    print('tone', np.percentile(tone[at], [2, 25, 50, 75, 98]).round())
