"""Read survey positions off the slanted air photograph A-144_0025.

Its camera is solved on the caps of the four bridge pylons alone, which LiDAR
fixes to centimetres. It then lays the outlines of both palaces on their walls
to about a metre, 300 m away. So it tells where things on the right bank stood.

  python3 tools/airCamera.py x,y[,height] ...   pixels of public/photos/full/A-144_0025.jpg

Prints the place in metres, on the ground or at the height given. One pixel is
0.15 m across and 0.2 m along the view.
"""
import math, sys
import numpy as np
from scipy.optimize import least_squares

FOCUS = 1317 / math.tan(math.radians(19.0885 / 2))
CAPS = [(-24.194, 17.55, -65.562), (24.211, 17.55, -70.762), (-24.196, 17.55, 70.743), (24.18, 17.55, 65.581)]
SEEN = [(1920.5, 1157.5), (2181.7, 1021.5), (2491.5, 1762.8), (2762, 1596.2)]


def project(p, points):
    """p: x, y, z, yaw, pitch, roll as in src/archive/surveys/aerialSurvey.ts."""
    yaw, pitch, roll = (math.radians(v) for v in p[3:])
    ahead = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch)])
    right = np.cross(ahead, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, ahead)
    c, s = math.cos(roll), math.sin(roll)
    q = (np.asarray(points, float) - p[:3]) @ np.array([right * c + up * s, right * s - up * c, ahead]).T
    return np.column_stack((1800 + FOCUS * q[:, 0] / q[:, 2], 1317 + FOCUS * q[:, 1] / q[:, 2]))


solved = least_squares(lambda p: (project(p, CAPS) - SEEN).ravel(), [-490, 765, 603, 33.5, -43.6, 1.4],
                       x_scale=[10, 10, 10, 1, 1, 1])
pose = solved.x
print('camera', pose.round(3), 'worst miss', np.abs(solved.fun).max().round(1), 'px')
for arg in sys.argv[1:]:
    x, y, *h = map(float, arg.split(','))
    h = h[0] if h else 0
    at = least_squares(lambda q: project(pose, [(q[0], h, q[1])])[0] - (x, y), (0, -150)).x
    print(arg, '-> x %.1f, z %.1f' % tuple(at))
