"""Two views of the northwestern gallery. Run from the repository root."""
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path("research/bridge-survey").resolve()))
from optics import project, rays, GLOBES, ROL

# XYZ, yaw, pitch, roll, vertical FOV, image shift. Distances in metres.
A = (2560, 1900)
old = np.array([18.148, 2.6015016834, 6.642, -22.581, 1.108, 0, 41.482, .2496])
# Model-based priors, not digitized photo points. Keep the close DELZA
# detail and the extent of its two jambs nearly still across the refit.
close = np.array([[x, y, z] for x in [9.893, 10.55, 11.25, 12.60]
                  for y, z in [(1.23, -7.22), (2.54, -7.05), (3.83, -6.96), (4.72, -7.14)]])
ends = np.array([[8.5, 1.1225, -6.75], [14, 1.1225, -6.75],
                 [8.5, 6.06, -6.75], [14, 6.06, -6.75]])
# First two rail-side openings. Compare only the measured dimensions,
# as in eastShops.test.mjs. One pixel equals the native scan pitch.
windows = np.array([[14.511, .876625+3.35, -12.26], [14.511, .876625+3.35, -15],
                    [14.511, .783625+3.675, -15.84], [14.511, .783625+3.675, -19.84],
                    [14.509, .876625+2.378, -13.59], [14.509, .876625+1.918, -13.59],
                    [14.511, .876625+2.88, -12.26]])
window_marks = np.array([[1797,0], [1859,0], [1876,0], [1941,0],
                         [1826,1394], [1826,1453], [1797,1320]])
mask = np.array([[1,0]]*4 + [[1,1], [0,1], [0,1]], bool)
# Approximate crown heights from the measured western slope, with
# current east stations. Test existing eastern geometry separately.
east = np.array([[14.12,10.24,-9.75], [14.12,9.18,-21.25],
                 [14.12,8.28,-32.75], [14.12,7.38,-44.25]])
east_marks = np.array([[1663,312], [1944,795], [2094,1023], [2190,1172]])
# Back + front cap of a single cross roof, next back cap, GIMEL lintel
# and sill. Approximate preliminary points, before adjusting window width.
west = np.array([[-14,8.27,-27.65], [-8.5,8.27,-27.65], [-14,7.37,-37.72],
                 [-8.5,4.33,-25.1125], [-8.5,.88,-25.1125]])
west_marks = np.array([[199,1066], [449,1056], [603,1172], [310,1327], [310,1566]])


def solve(window_weight=2):
    def error(cam):
        def pixel(pts):
            return project(cam, pts, A)
        return np.concatenate([
            ((pixel(close) - project(old,close,A)) / .4).ravel(),
            ((pixel(ends) - project(old,ends,A)) / 6).ravel(),
            ((pixel(west) - west_marks) / [15,30]).ravel(),
            ((pixel(east) - east_marks) / [20,24]).ravel(),
            (pixel(windows) - window_marks)[mask] / window_weight,
            (cam-old) / [3,.3,5,6,4,.3,9,.13],
        ])
    fit = least_squares(error, old, bounds=([-np.inf]*8,[19.31]+[np.inf]*7))
    if not fit.success:
        raise ValueError(fit.message)
    return fit.x


def station_test(cam):
    print("XYZ and angles", cam.round(6))
    print("max DELZA displacement", abs(project(cam,close,A)-project(old,close,A)).max().round(2))
    print("window residuals", (project(cam,windows,A)-window_marks)[mask].round(2))
    current = np.array([[14.5, 9.045+y, z] for y,z in
                        zip([.9185,.7335,.5315,.30825], east[:,2])])
    print("actual east cap residuals", (project(cam,current,A)-east_marks).round(1).tolist())
    for z, h, next_z, next_y, g in [(-17.5,9.20,-27.65,8.31,-14.96),
                                    (-27.65,8.31,-37.72,7.41,-25.1125)]:
        pos = np.array([[-14,h,z],[-8.5,h,z],[-14,next_y,next_z],[-8.5,4.33,g]])
        print("opening before", z, "projects to", project(cam,pos,A).round(1).tolist())
    # Street-facing canopy after GIMEL. First edge controls in awning.test.mjs.
    width = (37.72-27.65)/2
    z = -(27.65 + width/2)
    floor = np.interp(-z,[30,35],[.755,.665]) - .174
    cloth = np.array([[-8.5+.054+a, floor+3.705-b, z+end*width/5.75]
                      for end in [1.827,-1.827] for a,b in [(0,0),(.95,1.17)]])
    print("awning wall/hem L then R", project(cam,cloth,A).round(2).tolist())


def rol_check():
    caps = np.array([[3353,2058],[3086,2234],[2859,2366],[2679,2474],[2422,2530]])
    tips = np.array([[2482,2478],[2556,2456],[2494,2595],[2553,2582]])
    for x in [-14.5, -14, -13.5]:
        print("Rol caps xyz", (rays(GLOBES,caps,ROL)*(x-GLOBES[0])+GLOBES[:3]).round(2).tolist())
    for width in [0,.54]:
        x = np.array([-14.138]*2+[-14]*2) - width
        hit = rays(GLOBES,tips,ROL)*(x[:,None]-GLOBES[0])+GLOBES[:3]
        print("projecting return", width, "lip & soffit", hit.round(2).tolist())


if __name__ == '__main__':
    rol_check()
    for name,cam in [('prior',old),('candidate',solve()),('ignore east glazing',solve(1e9))]:
        print(name)
        station_test(cam)
