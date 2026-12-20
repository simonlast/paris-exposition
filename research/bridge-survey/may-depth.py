"""A73765X on the bridge datum. Hold both the roof and restaurant geometry fixed."""
import argparse
from pathlib import Path
from runpy import run_path
import sys

import numpy as np
from scipy.optimize import least_squares

base = Path('research/bridge-survey')
sys.path.insert(0, str(base))
from north import fit, CONTROLS, MAY, board
from optics import project

# Native image of the south glazing, with slope estimates. Exclude the lantern
# behind, the roof light above and the minarets of the restaurant in front.
edge = np.array([[140, 448, -.9], [171, 421, -.7], [220, 393, -.4], [253, 384, -.27],
                 [469, 396, .28], [514, 410, .4], [564, 435, .62], [605, 467, 1],
                 [635, 502, 1.5]])
normal = np.column_stack((-edge[:, 2], np.ones(len(edge))))
normal /= np.linalg.norm(normal, axis=1)[:, None]


def apices():
    # Reproduce the cap axes from quayBoat.ts, left to right when seen
    # from the south. Check the real instance positions in quayBoat.test.mjs.
    x = np.array([-6.64, -3.26, .12, 3.5, 8.56, 13.62]) - 6.97
    z = -1.49 - 1.36
    c, s = np.cos(np.deg2rad(5.71)), np.sin(np.deg2rad(5.71))
    y = np.full(6, 2.57 + 1.99 + .81 * .52 - 8)
    return np.column_stack((-121 + c*x + s*z, y, 63.2 - s*x + c*z))


def diameters(p, xyz):
    a = np.deg2rad(p[3])
    offset = .79 * np.array([np.cos(a), 0, np.sin(a)])
    return project(p, xyz + offset, MAY)[:, 0] - project(p, xyz - offset, MAY)[:, 0]


def estimate(roof):
    apex = apices()
    marks = np.array([[355, 1003], [827, 983], [1250, 972], [1883, 947], [2430, 930]])
    initial = fit(CONTROLS)

    def quay(p):
        return project(p, CONTROLS[:, :3], MAY) - CONTROLS[:, 3:5]

    def shell(p):
        return np.min(project(p, roof, MAY) @ normal.T, axis=0) - np.sum(edge[:, :2] * normal, axis=1)

    print('Quay alone, canopy centres', project(initial, apex, MAY).round(1))
    # Five crowns in the foreground, six on the boat seen from the side.
    # Compare both contiguous assignments. Use only two positions and widths.
    for offset in [0, 1]:
        xyz = apex[offset:offset + 5]

        def residual(p):
            _, y, z, _, pitch, roll, _, shift = p
            caps = (project(p, xyz, MAY) - marks) / [20, 16]
            widths = (diameters(p, xyz)[:2] - [277, 250]) / 16
            return np.r_[(quay(p) / CONTROLS[:, 5:]).ravel(), shell(p) / 10,
                         (z-69)/7, (y+3.8)/1.5, pitch/3, roll/2, shift/.12,
                         caps[[0, 3]].ravel(), widths]

        seed = initial + [-4, 1.5, 11, 0, 0, 0, -2, 0]
        result = least_squares(residual, seed, loss='soft_l1')
        p = result.x
        print('offset', offset, 'loss', round(result.cost, 2), 'pose', p.round(7))
        print('RMS quay', np.sqrt(np.mean(quay(p)**2, axis=0)).round(2),
              'board and separation', board(p).round(2))
        print('roof', shell(p).round(1), 'widths', diameters(p, xyz).round(1))
        print('all six projections', project(p, apex, MAY).round(1))
        print('cap residuals', (project(p, xyz, MAY) - marks).round(1))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', required=True, type=Path)
    vault = run_path(str(base / 'delza-depth.py'))['vault']
    estimate(vault(parser.parse_args().cache)[0])
