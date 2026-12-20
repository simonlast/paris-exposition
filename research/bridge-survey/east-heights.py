"""A45530, eastern skyline. Run from the repository root with the gallery lens.
All image locations are native scan pixels. No renderer is needed."""
import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path('research/bridge-survey').resolve()))
from optics import project, rays

size = (2560, 1900)
before = np.array([18.479018, 2.53857, 7.96251, -21.887164, .749337, .004749, 38.524866, .26175])
camera = np.array([18.58577694, 2.56470313, 8.55266177, -21.48683042, .77162308, -.02960828,
                   37.43524855, .25819103])

# Read three different silhouettes on the side coming towards the camera.
# XYZ offsets from X14, pavement and the nearest surveyed station proxy.
# The visor gets very small in the last two bays and is kept out of the fit.
outlines = [
    ('crest', [.50,9.03,.47], [[1676,316],[1963,795],[2108,1023],[2194,1170]]),
    ('lip', [.814,8.665,.88], [[1758,369],[2018,839],[2148,1056],[2230,1201]]),
    ('visor', [.728,7.275,.865], [[1742,577],[2007,995],[2140,1144],[2225,1260]]),
]
z = -9.75 - np.arange(4)*11.5
floor = np.interp(-z, np.arange(0,46,5), [1.155,1.14,1.09,1.015,.93,.84,.755,.665,.58,.465]) - .174


def infer(cam, xyz, marks, station):
    x, height, dz = xyz
    d = rays(cam, np.array(marks), size)
    hit = cam[:3] + d * ((station + dz - cam[2]) / d[:,2])[:,None]
    # Return the horizontal offset of the shared face and the height which
    # puts this mark in place assuming one vertical scale per full pier.
    return hit[:,0] - x, floor + (hit[:,1] - floor)*9.04/height


def assess(cam, heights):
    for name, (x,y,dz), marks in outlines:
        p = np.column_stack([np.full(4,14+x), floor + y*(heights - floor)/9.04, z+dz])
        delta = project(cam, p, size) - marks
        print(name, 'du', delta[:,0].round(1), 'dv', delta[:,1].round(1),
              'vertical RMS', round(float(np.sqrt(np.mean(delta[:,1]**2))),1))


if __name__ == '__main__':
    for cam in [before, camera]:
        print('fov', cam[6])
        for name, xyz, marks in outlines:
            face, h = infer(cam, xyz, marks, z)
            print(name, 'X', face.round(2), 'Y', h.round(2), 'fall', np.polyfit(np.arange(4), h, 1)[0].round(2))
    for s in [-1,1]:
        print('sensitivity', s)
        for name, xyz, marks in outlines[:2]:
            _, h = infer(camera, xyz, np.array(marks) + [0,8*s], z + .5*s)
            print(name, 'Y', h.round(2))
    variants = {
        'as built': floor+9.04,
        'copy western heights': [10.25,9.2,8.31,7.41],
        'round fit': [10.05,9.5,8.9,8.05],
        'current E2': [floor[0]+9.04,9.5,8.9,8.35],
    }
    for tag, levels in variants.items():
        print(tag)
        assess(camera, levels)
