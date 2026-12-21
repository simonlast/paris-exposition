"""Two independent Porte d’honneur cameras. Run in the repository root."""
from hashlib import sha256
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, 'research/bridge-survey')
from optics import project


def italy(x, y, z):
    # Projecting end, local frame from italy.ts.
    a = np.deg2rad(-5.71)
    u, v = x + 15.98, z + 4.74
    return [-48.88 + u*np.cos(a) - v*np.sin(a), y, -124.55 + u*np.sin(a) + v*np.cos(a)]


def fit(name, digest, size, start, priors, train, check):
    scan = Path('public/photos/full', name + '.jpg')
    assert sha256(scan.read_bytes()).hexdigest() == digest

    def errors(p, marks):
        world, pixels = map(np.array, zip(*marks))
        return project(p, world, size) - pixels

    def residual(p):
        return np.r_[errors(p, train).ravel(), [(p[i]-target)*weight for i,target,weight in priors]]

    p = least_squares(residual, start).x
    print(name, 'XYZ yaw pitch roll FOV shift', p.round(6))
    print('Fit RMS px per coordinate', np.sqrt(np.mean(errors(p, train)**2)).round(2))
    print('Check observed x,y / predicted minus observed (px)')
    print(np.c_[[target for _,target in check], errors(p, check)].round(1))


# Cap centres in axes/axes.csv. These are small, manually read pale bands
# below the winged figures. Keep Italy, the clock and the British vane out.
a = italy(6.57, 18.9, 8.665)
b = italy(6.57, 18.9, -8.665)
c = italy(-6.57, 18.9, -8.665)
clock = [-33.34, 29, -164.33]
hub = [-33.34, 27.835, -164.33]
fit('696', '016efa94dc561a8a775ef3e4d980c49f2e22127bbe6d235fc918aafe16e53c99',
    (3458, 2265), [55,24,-235,-152,-5,0,33,0], [(4,0,7),(5,0,10)],
    [([24.211,17.55,-70.762], [494,656]), ([-24.194,17.53,-65.562], [1525,655]),
     ([24.18,17.57,65.581], [337,596]), ([-24.196,17.56,70.743], [988,602])],
    [(a, [1941,659]), (b, [2195,676]), (c, [2526,666]),
     (clock, [2920,351]), (hub, [2920,394]), ([-67.298,28.9,-90.327], [2505,428])])

# August street camera. Approximately vertical buildings and a walking
# station regularize the shift / pitch ambiguity. Hold out the clock hub
# and the Grand Palais quadriga. The latter is missing from the model.
fit('A46137S', 'cc439935b898f1a29acb632568f3e2262696a5089fb1ba23b0e85ffd764d7a2e',
    (2560, 1900), [35,1.6,-215,-124,0,0,29,-.225], [(1,1.6,30),(4,0,20),(5,0,10)],
    [(a,[215,873]), (b,[485,803]), (c,[812,845]), (italy(0,21.6,-2.095),[566,776]),
     (italy(7.25,16,0),[319,933]), (clock,[1342,185])],
    [(hub,[1344,248]), ([-50.4,31.3,-165.9],[1980,224])])
