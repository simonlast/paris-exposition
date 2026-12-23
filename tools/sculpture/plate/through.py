"""Look at a carving through the camera that took its only photograph, and bend it until the outlines agree.

    python through.py figure.json shape.npz look.jpg [--straight]   photograph, carving, its outline over the photograph
    python through.py figure.json shape.npz bent.npz --bend         move the carving in the plane of the photograph

figure.json holds
    plate    the cut-out photograph
    crop     left and right edge of the part to show
    camera   [f, cx, cy] in its pixels. A view camera held level keeps columns upright: no pitch, a horizon far below
    marks    {name: [[x, y, z] on the carving, [x, y] in the photograph]}, eight or more spread over the body
    pairs    [[x, y] where the carving stands now, [x, y] where the photograph has it], forty or so along the outline

Depth stays as it was. `--straight` is for a carving that has been bent: it already faces as the camera saw it.
"""
import json, sys
from pathlib import Path
import cv2
import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator
from scipy.optimize import least_squares

LIGHT = np.array([-.45, .7, .55]) / np.linalg.norm([-.45, .7, .55])


def seat(p, X):
    """from the carving to the camera's frame: turned p[0], moved p[1:3], sized p[3], at distance 1"""
    c, s = np.cos(p[0]), np.sin(p[0])
    return np.c_[X[:, 0] * c + X[:, 2] * s, X[:, 1], -X[:, 0] * s + X[:, 2] * c] * p[3] + [p[1], p[2], 0]


def project(p, X, camera):
    f, cx, cy = camera
    q = seat(p, X)
    return np.c_[cx + f * q[:, 0] / (1 - q[:, 2]), cy - f * q[:, 1] / (1 - q[:, 2])]


def solve(J):
    A = np.array([a for a, _ in J['marks'].values()], float)
    B = np.array([b for _, b in J['marks'].values()], float)
    size = np.ptp(B[:, 1]) / np.ptp(A[:, 1]) / J['camera'][0]
    start = [0, 0, (J['camera'][2] - B[:, 1].max()) / J['camera'][0] - A[:, 1].min() * size, size]
    r = least_squares(lambda p: (project(p, A, J['camera']) - B).ravel() / 10, start, loss='soft_l1', x_scale=[.1, .01, .01, .01])
    off = (project(r.x, A, J['camera']) - B).round().astype(int).tolist()
    return r.x, dict(zip(J['marks'], off))


def look(J, p, v, f, out):
    photo = cv2.imread(J['plate'])
    a, b = J['crop']
    photo = photo[:, a:b]
    H, W = photo.shape[:2]
    F, cx, cy = J['camera']
    X, Y = np.meshgrid(np.arange(W) + a + .0, np.arange(H) + .0)
    ray = np.stack([(X - cx) / F, (cy - Y) / F, -np.ones_like(X)], -1).reshape(-1, 3)
    q = seat(p, v)
    m = trimesh.Trimesh(q, f, process=False)
    ray /= np.linalg.norm(ray, axis=1, keepdims=True)
    hit = trimesh.ray.ray_pyembree.RayMeshIntersector(m, scale_to_box=False).intersects_first(np.tile([0, 0, 1.], (len(ray), 1)), ray)
    k = hit >= 0
    tone = np.full(len(ray), 40.)
    tone[k] = 60 + 185 * np.clip(m.face_normals[hit[k]] @ LIGHT * .8 + .2, 0, 1)
    clay = np.dstack([tone.reshape(H, W)] * 3).astype('u1')
    over = photo.copy()
    cv2.drawContours(over, cv2.findContours(k.reshape(H, W).astype('u1'), 1, 2)[0], -1, (0, 0, 255), 2)
    cv2.imwrite(out, np.hstack([photo, clay, over]))


def bend(J, p, v):
    A, B = (np.array([q[i] for q in J['pairs']], float) for i in (0, 1))
    w = RBFInterpolator(A, B - A, smoothing=300., kernel='thin_plate_spline')
    at = project(p, v, J['camera'])
    move = np.vstack([w(at[i:i + 200000]) for i in range(0, len(at), 200000)])
    q = seat(p, v)
    q[:, :2] += move * [1, -1] * (1 - q[:, 2:]) / J['camera'][0]
    print('largest gap left', np.abs(w(A) + A - B).max().round(1))
    return (q - [p[1], p[2], 0]) / p[3]


if __name__ == '__main__':
    J = json.loads(Path(sys.argv[1]).read_text())
    p, off = solve(J)
    print('turned', np.degrees(p[0]).round(1), 'size', p[3].round(4), 'marks off by', off)
    d = np.load(sys.argv[2])
    v = d['v'].astype(float)
    if '--bend' in sys.argv:
        np.savez(sys.argv[3], v=bend(J, p, v).astype('f4'), f=d['f'], up=1)
    else:
        if '--straight' in sys.argv:
            p[0] = 0
        look(J, p, v, d['f'], sys.argv[3])
