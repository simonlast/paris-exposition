"""Check and remake the coarse shape that a cast shows from a distance.

  python far.py --check                      overlap of both outlines for every cast
  python far.py belgian-labourer --faces 6000

The coarse shape is cut from the full one in the same file, which stays as it
is. Rock and hems folded flat make the simplifier spend its triangles there and
leave shards for the body, so the full shape is welded and cleaned first.
"""
import argparse
import pathlib
import struct
import fast_simplification
import numpy as np
import trimesh
from scipy import ndimage

HOME = pathlib.Path(__file__).resolve().parents[2] / 'public/sculpture'


def read(path):
    b = path.read_bytes()
    tag, unit, nv, ni, fv, fi = struct.unpack_from('<4sfIIII', b)
    at = 24

    def take(kind, count, width):
        nonlocal at
        a = np.frombuffer(b, kind, count * width, at).reshape(count, width)
        at += (a.nbytes + 3) // 4 * 4
        return a

    p = take('<i2', nv, 3)
    if tag == b'SCU2':
        take('<u2', nv, 2)
    take('i1', nv, 3)
    i = take('<u2' if nv < 65536 else '<u4', ni // 3, 3)
    keep = at
    q = take('<i2', fv, 3)
    take('i1', fv, 3)
    j = take('<u2' if fv < 65536 else '<u4', fi // 3, 3)
    return dict(raw=b, unit=unit, near=(p / 32767 * unit, i), far=(q / 32767 * unit, j), keep=keep, end=at, nv=nv, ni=ni)


def outline(v, f, deg, frame, n=220):
    """Filled outline from one side."""
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    lo, size = frame
    m = trimesh.Trimesh(v, f, process=False)
    # Enough points on the faces to leave no gaps.
    p, _ = trimesh.sample.sample_surface(m, 160000, seed=1)
    x = p[:, 0] * c + p[:, 2] * s
    img = np.zeros((n + 8, 2 * n + 8), bool)
    img[np.clip(((p[:, 1] - lo) / size * n).astype(int), 0, n + 7), np.clip((x / size * n + n).astype(int), 0, 2 * n + 7)] = True
    return ndimage.binary_closing(img, iterations=2)


def overlap(near, far):
    lo = near[0][:, 1].min()
    size = max(np.ptp(near[0][:, 1]), 2 * np.abs(near[0][:, [0, 2]]).max() / 2)
    worst = 1
    for deg in (0, 45, 90, 135):
        a, b = (outline(*m, deg, (lo, size)) for m in (near, far))
        worst = min(worst, (a & b).sum() / max(1, (a | b).sum()))
    return worst


def coarse(near, faces):
    m = trimesh.Trimesh(*near, process=False)
    m.merge_vertices(merge_tex=True, merge_norm=True, digits_vertex=4)
    m.update_faces(m.nondegenerate_faces() & m.unique_faces())
    m.remove_unreferenced_vertices()
    best = None
    # A gentler pass is slower and now and then stops early, so take the best.
    for agg in (1, 3, 5, 7):
        v, f = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_count=faces, agg=agg)
        if len(f) > 1.3 * faces:
            continue
        score = overlap(near, (v, f))
        if best is None or score > best[0]:
            best = (score, v, f, agg)
    return best


def normals(v, f):
    n = np.zeros_like(v, float)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], face)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('casts', nargs='*')
    p.add_argument('--faces', type=int, default=6000)
    p.add_argument('--check', action='store_true')
    a = p.parse_args()
    for path in [HOME / (c + '.bin') for c in a.casts] or sorted(HOME.glob('*.bin')):
        d = read(path)
        assert d['end'] == len(d['raw']), path.name
        before = overlap(d['near'], d['far'])
        if a.check or not a.casts:
            print(f"{before:.3f} {len(d['near'][1]):6d} {len(d['far'][1]):6d} {path.stem}", flush=True)
            continue
        score, v, f, agg = coarse(d['near'], a.faces)
        out = bytearray(d['raw'][: d['keep']])
        struct.pack_into('<II', out, 16, len(v), len(f) * 3)
        for block in (np.round(np.clip(v / d['unit'], -1, 1) * 32767).astype('<i2'), np.round(normals(v, f) * 127).astype('i1'), f.astype('<u2')):
            out += block.tobytes()
            out += bytes(-len(out) % 4)
        path.write_bytes(out)
        print(f'{path.stem}: {before:.3f} to {score:.3f}, {len(f)} faces', flush=True)
