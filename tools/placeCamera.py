"""The camera of the air photograph A-144_0024 of 24 May 1925 (IGN), solved on the fins of
the gate at the Pont des Invalides, which stand at the same height on both sides.

  pip install numpy scipy
  python3 tools/placeCamera.py                 # the camera and how far each mark misses
  python3 tools/placeCamera.py 3380 3020       # pixel of the full scan to x and z on the ground
  python3 tools/placeCamera.py 3380 3020 6.9   # the same for something 6.9 m up

Good to about 0.3 m near the gate. The scan is 6748 by 5048 pixels, turned as published.
"""
import math
import sys

import numpy as np
from scipy.optimize import least_squares

# The middle of the eastern half, the turn of the gate and the distance between its halves,
# as in src/places/gates/victorPlan.ts.
TURN, X, Z, GAP = math.radians(-5.79), -222.7, -68, 32.6
MIDDLE = (3374, 2524)
# Half of the gate, metres along and across, height and pixel.
MARKS = [
    ('w', 4.45, -6.5, 8.42, 4061, 3646), ('w', 5.75, -8.35, 8.42, 4032.5, 3644), ('w', 7.05, -10.4, 8.42, 4002.5, 3641),
    ('w', 8.45, -12.45, 8.42, 3973.5, 3640), ('w', 10.3, -14.02, 8.42, 3946.5, 3640), ('w', 12.7, -14.38, 8.42, 3920, 3647.5),
    ('w', 2.8, -5.1, 12.1, 4087.5, 3616.5), ('w', 1.2, -3.98, 12.1, 4114, 3612.5), ('w', 1.2, 3.98, 12.1, 4182.5, 3667.5),
    ('e', 1.2, 3.98, 12.1, 4476, 3470), ('e', 2.8, 5.1, 12.1, 4501, 3465), ('e', 4.45, 6.5, 8.42, 4522.5, 3495),
    ('e', 5.75, 8.35, 8.42, 4550, 3501.5), ('e', 7.05, 10.4, 8.42, 4578.5, 3507), ('e', 8.45, 12.45, 8.42, 4606.5, 3510.5),
    ('e', 10.3, 14.02, 8.42, 4633.5, 3516),
]


def place(half, u, v, h):
    u = -GAP - u if half == 'w' else u
    c, s = math.cos(TURN), math.sin(TURN)
    return X + u * c - v * s, h, Z + u * s + v * c


def axes(pose):
    """Right, up and forward of the camera."""
    yaw, pitch, roll = map(math.radians, pose[3:6])
    ahead = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch)])
    right = np.cross(ahead, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, ahead)
    c, s = math.cos(roll), math.sin(roll)
    return right * c + up * s, up * c - right * s, ahead


def pixels(pose, points):
    right, up, ahead = axes(pose)
    d = np.asarray(points, float) - pose[:3]
    far = d @ ahead
    return np.column_stack((MIDDLE[0] + pose[6] * 1000 * (d @ right) / far, MIDDLE[1] - pose[6] * 1000 * (d @ up) / far))


def solve():
    points = np.array([place(*m[:4]) for m in MARKS])
    seen = np.array([m[4:] for m in MARKS])
    miss = lambda p: np.r_[(pixels(p, points) - seen).ravel(), (p[6] - 14.68) * 20]
    start = [-851, 844, 570, 39, -40, 2, 14.68]
    pose = least_squares(miss, start, x_scale=[50, 50, 50, 3, 3, 3, 1], loss='soft_l1', f_scale=4).x
    return pose, pixels(pose, points) - seen


def ground(pose, px, py, h=0.0):
    right, up, ahead = axes(pose)
    d = ahead + ((px - MIDDLE[0]) * right - (py - MIDDLE[1]) * up) / (pose[6] * 1000)
    t = (h - pose[1]) / d[1]
    return pose[0] + t * d[0], pose[2] + t * d[2]


if __name__ == '__main__':
    pose, missed = solve()
    if len(sys.argv) > 2:
        print('x %.2f  z %.2f' % ground(pose, *map(float, sys.argv[1:4])))
    else:
        print('x, y, z, yaw, pitch, roll, focal length in thousands of pixels\n', pose.round(2))
        print('misses in pixels\n', missed.round(1))
