"""Plate and shape at one figure height, on one ruler, so that proportions can be read.

  python ratios.py out.jpg plate.jpg x0,x1,crown,sole shape.bin CROWN SOLE yaw,rise [yaw,rise ...]

x0,x1,crown,sole are pixels of the plate; CROWN and SOLE are heights in the shape, in
metres. Lines stand every 5 percent of the height, ticks every 5 percent across.
The shape (.bin of a cast, or .npz) is drawn without perspective.
"""
import struct
import sys

import cv2
import numpy as np
import trimesh

H, M = 1000, 60


def cast(path):
    if path.endswith('.npz'):
        d = np.load(path)
        return d['v'].astype(float), d['f']
    d = open(path, 'rb').read()
    unit, n, c = struct.unpack('<fII', d[4:16])
    v = np.frombuffer(d, '<i2', 3 * n, 24).reshape(-1, 3) * unit / 32767
    at = 24 + 6 * n
    at += -at % 4 + 4 * n + 3 * n
    at += -at % 4
    return v, np.frombuffer(d, '<u2' if n < 65536 else '<u4', c, at).reshape(-1, 3).astype(int)


def draw(mesh, yaw, rise, crown, sole):
    a, e = np.radians([yaw, rise])
    back = np.array([np.sin(a) * np.cos(e), -np.sin(e), np.cos(a) * np.cos(e)])
    right = np.array([np.cos(a), 0, -np.sin(a)])
    up = np.cross(back, right)
    n = H + 2 * M
    step = (crown - sole) * np.cos(e) / H
    lo, hi = mesh.bounds
    mid = np.array([(lo[0] + hi[0]) / 2, (crown + sole) / 2, (lo[2] + hi[2]) / 2])
    s = (np.arange(n) + 0.5 - n / 2) * step
    x, y = np.meshgrid(s, -s)
    o = mid + back * 20 + x.reshape(-1, 1) * right + y.reshape(-1, 1) * up
    hit = mesh.ray.intersects_first(o, np.tile(-back, (len(o), 1)))
    light = back * 0.6 + up * 0.55 - right * 0.5
    lit = 60 + 180 * np.clip(mesh.face_normals[hit] @ (light / np.linalg.norm(light)), 0, 1)
    return np.repeat(np.where(hit < 0, 40, lit).reshape(n, n, 1), 3, 2).astype('u1')


if __name__ == '__main__':
    out, plate, box, shape, crown, sole, *views = sys.argv[1:]
    x0, x1, top, foot = map(float, box.split(','))
    k = H / (foot - top)
    move = np.float32([[k, 0, -x0 * k], [0, k, M - top * k]])
    parts = [cv2.warpAffine(cv2.imread(plate), move, (int((x1 - x0) * k), H + 2 * M), flags=cv2.INTER_CUBIC)]
    mesh = trimesh.Trimesh(*cast(shape), process=False)
    parts += [draw(mesh, *map(float, q.split(',')), float(crown), float(sole)) for q in views]
    sheet = np.hstack(parts)
    for i in range(21):
        y = M + i * H // 20
        cv2.line(sheet, (0, y), (sheet.shape[1], y), (0, 0, 255) if i % 5 == 0 else (0, 190, 255), 1)
        cv2.putText(sheet, str(i * 5), (2, y - 3), 0, 0.5, (255, 0, 0), 1)
    x = 0
    for p in parts:
        for i in range(0, p.shape[1], H // 20):
            cv2.line(sheet, (x + i, 0), (x + i, 12 if i % (H // 10) else 25), (255, 0, 255), 1)
        x += p.shape[1]
    cv2.imwrite(out, sheet)
