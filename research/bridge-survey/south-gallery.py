"""West shop row. Run with the Python environment used by leon.py."""
import csv
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path("research/bridge-survey").resolve()))
from leon import intersect
from optics import project, WALKWAY

# Native 2560 × 1900 marks, taken in the street-facing elevation.
size = (2560, 1900)
crown = np.array([[1600,152], [1000,604], [665,837], [464,981]])
feet = np.array([[1600,1517], [1000,1475], [665,1450], [464,1434]])
pylon = np.array([[-24.196,18.99,70.743], [-24.196,24.5,70.743]])
wings = np.array([[765,660], [772,467]])

# Registration priors from the M35 scene, not independent measurements.
# Freeze the old model landmarks so moving the shop cannot move the target.
old = np.array([1.5234,2.332,-4.3152,208.1376,-1.5035,0,40.8763,.2318])
end = np.array([[-8.5,1.12,6.75],[-8.5,6.05,6.75],[-9.78,1.175,6.75],
                [-12.72,1.175,6.75],[-11.25,4.08,6.771]])
sign = np.array([[x,3.3585,6.86] for x in (-9.81,-10.536,-10.57,-12.69)]
                + [[-12.69,1.2405,6.86], [-12.6875,4.3215,6.8805],
                   [-12.6875,3.7615,6.8805], [-10.1,4.3215,6.8805]]
                + [[x,y,6.8761] for x in (-10.0425,-10.93375,-11.85375,-12.54375)
                   for y in (3.7615,4.0415,4.3215)])
# A second reading of the tips in 751 × A73764X. The earlier gallery.csv
# uses different points on the top edge. Report both to expose uncertainty.
tips = np.array([[657,735,4041,1854],[891,761,4551,1825],
                 [1125,782,5235,1766],[1363,804,6189,1705]])


def groups(q, z, y):
    floor = np.interp(z, np.arange(10,46,5), [1.09,1.015,.93,.84,.755,.665,.58,.465])-.174
    shift = [0,-.014,q[-1]]
    return [
        ('crest',np.column_stack(([-8.5]*4,y,z)),crown,15),
        ('curb',np.column_stack(([-8.5]*4,floor+.17,z)),feet,20),
        ('jamb prior',end+shift,project(old,end,size),10),
        ('sign prior',sign+shift,project(old,sign,size),1.6),
        ('pylon',pylon,wings,21),
    ]


def camera(q):
    return np.insert(q[:-1],5,0.)  # roll fixed


def solve():
    # Initial centre-line hypothesis from the two river views. The street
    # camera sees the inner face, not the silhouette at the outer corner.
    z, y = [12.1,22.36,32.64,42.95], [10.22,9.18,8.31,7.35]
    def residual(q):
        c = camera(q)
        errors = [((project(c,w,size)-u)/s).ravel() for _,w,u,s in groups(q,z,y)]
        priors = (c-old)/[4,.4,6,7,3,.2,8,.1]
        return np.concatenate(errors+[priors,[(q[-1]-2.27)/.1]])
    result = least_squares(residual,[3.21,2.4,-4.3,209.33,-.63,35.1,.21,2.27])
    if not result.success:
        raise RuntimeError(result.message)
    return result.x


if __name__ == '__main__':
    with Path('research/bridge-survey/leon/gallery.csv').open() as f:
        other = np.array([row[1:] for row in csv.reader(f)
                          if row[0].startswith('South pier')], dtype=float)
    for pixels in (other,tips):
        print("X, station, Y Léon, Y Rol, height difference")
        print(intersect(np.array(WALKWAY),pixels).round(3))
    solution = solve()
    print("XYZ, yaw, pitch, roll, fov, shift",camera(solution).round(4))
    print("west centre",round(solution[-1],4))
    # Evaluate the final model, including the small corrections made after
    # the fit to preserve the opening, pier clearances and roof alignment.
    for label,xyz,uv,_ in groups(solution,[12.25,22.61,32.81,43.01],[9.95,9.2,8.31,7.41]):
        errors = project(camera(solution),xyz,size)-uv
        rms = np.sqrt((errors**2).sum()/len(errors))
        print(label,"RMS",round(rms,2),"px, largest component",abs(errors).max().round(2))
