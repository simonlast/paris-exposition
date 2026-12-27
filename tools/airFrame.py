"""Measure how the rectified air photograph sits on the modern survey.

plan-1925.jpg (A-145_0002, 24 May 1925) was fitted to ten points, and most of
the fair was placed on it. Here the outlines of the surveyed houses are laid on
it at roof height. Each 130 m tile of the city is moved until its edges meet
the edges in the photograph. The caps of the bridge and the curved front of the
Grand Palais were read by hand. One projective map through all of them turns
survey metres into the metres of that photograph: src/places/city/frame.json.

  python3 tools/airFrame.py plan-1925.jpg A-145_0002.jpg .test/bdtopo [--write]
"""
import glob, json, math, sys
from pathlib import Path
import cv2
import numpy as np
from scipy.optimize import least_squares

plan_file, raw_file, cache = sys.argv[1:4]
EAST, NORTH, TURN = 649639.580, 6862845.079, math.radians(4.62)
S, OX, OZ = 3, 700, 320  # Pixels to the metre and the corner of the flat picture.
AXIS = np.array([62, 353.0])  # Tall things lean away from here.


def survey(ring):
    p = np.array(ring)[:, :2]
    c, s = math.cos(TURN), math.sin(TURN)
    e, n = p[:, 0] - EAST, p[:, 1] - NORTH
    return np.column_stack((c * e - s * n, -s * e - c * n))


def flatten():
    """The whole plate in the metres of the plan, well past the plan's own edge."""
    plan, raw = cv2.imread(plan_file, 0), cv2.imread(raw_file, 0)
    small = cv2.resize(plan, None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA)
    half = cv2.resize(raw, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    sift = cv2.SIFT_create(12000)
    (k1, d1), (k2, d2) = (sift.detectAndCompute(i, None) for i in (small, half))
    pairs = [a for a, b in cv2.BFMatcher().knnMatch(d1, d2, k=2) if a.distance < 0.7 * b.distance]
    a = np.array([k1[m.queryIdx].pt for m in pairs]) / 0.6 / 5 - [230, 215]
    b = np.array([k2[m.trainIdx].pt for m in pairs]) / 0.5
    h, _ = cv2.findHomography(a.astype(np.float32), b.astype(np.float32), cv2.RANSAC, 3)
    m = h @ np.array([[1 / S, 0, -OX], [0, 1 / S, -OZ], [0, 0, 1]])
    return cv2.warpPerspective(raw, m, (1500 * S, 1300 * S), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_AREA)


def edges():
    points, normals = [], []
    for file in sorted(glob.glob(f'{cache}/batiment-*.json')):
        for f in json.loads(Path(file).read_text())['features']:
            q, g = f['properties'], f['geometry']
            if (q['date_d_apparition'] or '')[:4] > '1926':
                continue
            for part in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
                if len(part[0]) < 4:
                    continue
                r = survey(part[0])
                r = r + (r - AXIS) * (q['hauteur'] or 15) / 2200
                v = np.roll(r, -1, 0) - r
                long = np.hypot(*v.T)
                for i in np.where(long > 4)[0]:
                    u = np.arange(0.5, long[i], 0.7)
                    points.append(r[i] + v[i] * (u / long[i])[:, None])
                    normals.append(np.tile([-v[i, 1] / long[i], v[i, 0] / long[i]], (len(u), 1)))
    return np.vstack(points), np.vstack(normals)


def tiles(picture):
    soft = cv2.GaussianBlur(picture, (0, 0), 2).astype(np.float32)
    gx, gy = cv2.Sobel(soft, cv2.CV_32F, 1, 0), cv2.Sobel(soft, cv2.CV_32F, 0, 1)
    around = cv2.blur(np.hypot(gx, gy), (121, 121)) + 3
    gx, gy = gx / around, gy / around
    points, normals = edges()
    steps = np.arange(-14, 14.1, 0.5)
    for x0 in range(-420, 760, 130):
        for z0 in range(-200, 950, 130):
            inside = np.all((points >= [x0, z0]) & (points < [x0 + 130, z0 + 130]), axis=1)
            if inside.sum() < 500:
                continue
            p, n = points[inside], normals[inside]
            score = np.zeros((len(steps), len(steps)))
            for i, dx in enumerate(steps):
                x = ((p[:, 0] + dx + OX) * S).astype(int).clip(0, picture.shape[1] - 1)
                for j, dz in enumerate(steps):
                    z = ((p[:, 1] + dz + OZ) * S).astype(int).clip(0, picture.shape[0] - 1)
                    seen = picture[z, x] > 8
                    if seen.mean() > 0.85:
                        across = abs(gx[z, x] * n[:, 0] + gy[z, x] * n[:, 1])
                        score[i, j] = np.minimum(across, 3)[seen].mean()
            if not score.max():
                continue
            i, j = np.unravel_index(score.argmax(), score.shape)
            rest = score.copy()
            rest[max(i - 4, 0):i + 5, max(j - 4, 0):j + 5] = 0
            clear, lead = (score.max() - np.median(score)) / score.std(), score.max() - rest.max()
            # The shaded front of the Invalides pairs with the edge of its lawns.
            if clear > 4.3 and lead >= 0.05 and not (x0 == -160 and z0 > 650):
                yield p.mean(0), p.mean(0) + [steps[i], steps[j]]


# Caps of the four pylons and the south front of the Grand Palais, at the top.
BY_HAND = [((-24.2, -65.6), (-25.5, -71)), ((24.2, -70.8), (24.2, -76.2)), ((-24.2, 70.7), (-24.8, 69.7)),
           ((24.2, 65.6), (24.2, 63.8)), ((-90, -154.6), (-90, -162.2))]
found = list(tiles(flatten())) + [(np.array(a), np.array(b)) for a, b in BY_HAND]
there, here = (np.array(v) for v in zip(*found))


def carry(m, p):
    q = np.column_stack((p / 500, np.ones(len(p)))) @ np.append(m, 1).reshape(3, 3).T
    return q[:, :2] / q[:, 2:] * 500


def solve(use):
    miss = lambda m: (carry(m, there[use]) - here[use]).ravel()
    return least_squares(miss, [1, 0, 0, 0, 1, 0, 0, 0], loss='soft_l1').x


every = np.arange(len(there))
m = solve(every)
left = [np.hypot(*(carry(solve(every != i), there[[i]]) - here[[i]])[0]) for i in every]
print(len(there), 'places, each left out in turn: median miss', round(float(np.median(left)), 2), 'm, worst', round(max(left), 1))
for p, q in zip(there, here):
    print(p.round(), 'photograph minus survey', (q - p).round(1))
scale = np.diag([500, 500, 1])
full = scale @ np.append(m, 1).reshape(3, 3) @ np.linalg.inv(scale)
rows = [[float(f'{v:.6g}') for v in row] for row in full]
print(rows)
if '--write' in sys.argv:
    Path(__file__).resolve().parent.parent.joinpath('src/places/city/frame.json').write_text(json.dumps(rows) + '\n')
