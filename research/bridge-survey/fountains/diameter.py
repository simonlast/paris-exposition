"""Check diameters in Rol 750 without fitting to the observed widths."""
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares

root = next(p for p in Path(__file__).resolve().parents if (p/'research/bridge-survey/optics.py').is_file())
sys.path.insert(0, str(root/'research/bridge-survey'))
from optics import WALKWAY, LEON, project

# See research/bridge-survey/rol750.md. Same camera for both objects.
ROL750 = [219.56, -2.13, -101.60, -116.097, -.125, -2.513, 38.195, -.05555]
NEGATIVE = (8488, 6138)


def ring(x, z, d=7., h=.55, camera=ROL750, size=NEGATIVE):
    t = np.linspace(0, 2*np.pi, 720, endpoint=False)
    pts = np.stack([x+d*.5*np.cos(t), -8+h+0*t, z+d*.5*np.sin(t)], 1)
    p = project(camera, pts, size)
    return np.r_[p.min(0), p.max(0), np.ptp(p[:, 0])]


def centre(x, z):
    return project(ROL750, np.array([[x, -8, z]]), NEGATIVE)[0, 0]


def anchor(z, px):
    return least_squares(lambda p: [centre(p[0], z)-px], [68]).x[0]


def errors(p):
    x, z = p
    return [centre(x, z) - 2327.5, ring(x, z, 7., .55, WALKWAY, LEON)[0] - 1259]


if __name__ == '__main__':
    x, z = least_squares(errors, [38.7, 41.6]).x
    for origin, w, u in [(2327.5, 265, 222), (1302, 330, 290)]:
        x = anchor(z, origin)
        print('X, Z, estimated clearance (m)', np.round([x, z, 54.5-z-.1*x-3.5*1.005], 2))
        print('D, height, then xmin ymin xmax ymax width on 750 and A73764X')
        for d, h in [(7, 0), (7, .52), (6.14, 1.58), (4.06, 2.10), (5., 4.57)]:
            print(d, h, ring(x, z, d, h).round(1), ring(x, z, d, h, WALKWAY, LEON).round(1))
        print('visible D', round(w*7/ring(x, z)[-1], 2), 'rim ratio', round(u/w, 3))
        for t in [z-1.5, z+1.5]:
            q = anchor(t, origin)
            print('X, Z, visible D sensitivity', np.round([q, t, w*7/ring(q, t)[-1]], 2))
