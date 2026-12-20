"""Re-fit the southwest return cameras. Run from the project root."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, 'research/bridge-survey')
from optics import project, rays

HERE = Path(__file__).parent
CAMERAS = json.loads((HERE / 'poses.json').read_text())
# Actual game coordinates of the ordinary light centres, reproduced from
# bridgeSurvey.ts and bridgeLights.ts. Index 0 is the northmost station.
PROFILE = [1.155, 1.14, 1.09, 1.015, .93, .84, .755, .665, .58, .465, .345, .22, .12, .03, 0]
B = np.r_[np.arange(-13.5, 0, 2), np.arange(1.5, 14, 2)] * 3.627


def row(x):
    y = 4.05 + np.interp(abs(B) / 5, np.arange(15), PROFILE)
    return np.column_stack((x - .0065 * B, y, B - .106 * x))


def controls(name):
    # Centre of glass, not the base or pointed crown. Half-resolution readings
    # are doubled in mus8 and w29. Each point has a robust scale in native px.
    if name == 'h38':
        marks = [(930, 686), (1292, 755), (1535, 802), (1709, 837), (1837, 861),
                 (1940, 880), (2020, 898), (2116, 926), (2168, 946), (2211, 963),
                 (2246, 978), (2278, 991), (2307, 1002), (2332, 1013)]
        lamps = np.c_[row(-20.14), marks, [5]*14]
        fixed = [[-24.196, 17.55, 70.743, 2488, 701, 6], [24.2, 17.55, 65.56, 1360, 717, 8],
                 [-22.56, 1.209, -54.317, 642, 1052, 28], [-22.56, 6.1162, -54.317, 653, 241, 28],
                 [-22.974, 6.1162, 59.22, 2430, 975, 7], [-22.974, 1.209, 59.22, 2427, 1093, 8]]
        start = [-32, 1.55, -74, 162, 0, 0, 33, .07]
    elif name == 'mus8':
        marks = [(466, 1265), (888, 1373), (1152, 1443), (1330, 1488), (1455, 1523),
                 (1553, 1551), (1629, 1570), (1715, 1605), (1762, 1632), (1800, 1649),
                 (1831, 1666), (1859, 1679), (1886, 1693), (1906, 1703)]
        lamps = np.c_[row(-20.14), 2*np.array(marks), [10]*14]
        fixed = [[-24.196, 17.55, 70.743, 4140, 2710, 12], [24.2, 17.55, 65.56, 1546, 2614, 16],
                 [-22.974, 6.1162, 59.22, 4014, 3336, 14], [-22.974, 1.209, 59.22, 3992, 3586, 16]]
        start = [-37, 1.6, -70, 164, -1, 3, 39, .07]
    else:
        west = [(152, 833), (517, 839), (878, 844), (1242, 849), (1598, 855), (1958, 861)]
        east = [(72, 857), (374, 861), (678, 864), (980, 871), (1279, 874), (1578, 880)]
        lamps = np.vstack((np.c_[row(-20.14)[8:], 2*np.array(west), [6]*6],
                           np.c_[row(20.14)[8:], 2*np.array(east), [10]*6]))
        fixed = [[24.196, 17.55, 65.56, 4635, 684, 22], [-22.974, 6.1162, 59.22, 4756, 1547, 10],
                 [22.419, 6.1162, 54.344, 3745, 1620, 11]]
        start = [-215, 1.5, 12, 82, 0, 0, 10]
    return lamps, np.array(fixed), start


def fit(name, size, lamps, fixed, start):
    data = np.vstack((lamps, fixed))

    def expand(p):
        return np.r_[p, 0] if name == 'w29' else p

    def residual(p):
        xy = project(expand(p), data[:, :3], size) - data[:, 3:5]
        norm = (xy / data[:, 5:]).ravel()
        if name == 'w29':
            # Modern Canon EOS 1200D at 85 mm, nominal vertical field near 10°.
            return np.r_[norm, (p[1]-1.57)/2, p[4]/2, p[5]/2, (p[6]-10)/.7]
        return np.r_[norm, (p[1]-1.57)/.5, p[4]/2, p[5]/2]

    q = least_squares(residual, start, loss='soft_l1')
    if not q.success:
        raise RuntimeError(q.message)
    return expand(q.x)


def check(name):
    spec = CAMERAS[name]
    size = spec['width'], spec['height']
    lamps, fixed, start = controls(name)
    pose = fit(name, size, lamps, fixed, start)
    np.testing.assert_allclose(pose, spec['pose'], atol=.002, rtol=0)
    print(name, 'pose', pose.round(6))

    def error(p, points):
        return project(p, points[:, :3], size) - points[:, 3:5]

    def rms(d):
        return np.sqrt(np.mean(d**2, axis=0)).round(2)

    held = []
    for parity in (0, 1):
        sample = np.arange(len(lamps)) % 2 == parity
        trial = fit(name, size, lamps[sample], fixed, start)
        held.append(error(trial, lamps[~sample]))
    print('   globe RMS', rms(error(pose, lamps)), 'held', rms(np.vstack(held)),
          'other anchors RMS', rms(error(pose, fixed)))
    pts = np.array([[-23.04, -6.17, 57.74], [-23.04, -4.375, 56.993]])
    print('   foot axis and proposed snout', project(pose, pts, size).round(1))
    if name == 'w29':
        pix = np.array([[4540, 2600], [4593, 2577], [4579, 2532], [4610, 2400]])
        sight = rays(pose, pix, size)
        xyz = pose[:3] + sight * (-23.04 - pose[0])
        print('   native marks at X = −23.04 m', np.c_[pix, xyz].round(3))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--images', type=Path, help='optional folder containing the five original JPEGs')
    args = cli.parse_args()
    if args.images:
        with (HERE / 'sources.csv').open() as f:
            for item in csv.DictReader(f):
                path = args.images / (item['id'] + '.jpg')
                if hashlib.sha256(path.read_bytes()).hexdigest() != item['sha256']:
                    raise ValueError(f'Different scan at {path}')
    for tag in CAMERAS:
        check(tag)
