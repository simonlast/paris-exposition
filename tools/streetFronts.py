"""Lay a street front of 1925 flat, from two photographs taken from the air.

A-144_0046 and A-144_0047 (24 May 1925) look down on the rue de Constantine,
A-144_0024 on the place at the Pont des Invalides.
Both cameras were solved together on corners of the bridge, the Invalides and
the surveyed houses, and on points that both plates show. Heights then agree to
about 0.3 m, places along the street to 0.4 m. src/places/city/streetRow.ts was
read off these sheets.

  python3 tools/streetFronts.py [--place] out.jpg x,z x,z [low high]   metres, left end first as seen from the street

With --place it reads A-144_0024, else both others. Writes one elevation from each plate, 24 pixels to the metre, with a tick for
every metre along the head and up the left side. Needs the full scans in
/mnt/project-files/aerial (IGN, open licence).
"""
import math, sys
import cv2
import numpy as np

SCANS = '/mnt/project-files/aerial/%s.jpg'
FOCUS, CENTRE, GROUND, SCALE = 14038.0, (3373.4, 2536.0), -6.511, 24
# x, y, z, yaw, pitch, roll as in tools/airCamera.py. GROUND is where the fit put the pavement.
CAMERAS = {
    'A-144_0046': (-673.162, 760.226, 1112.367, 40.1899, -40.1101, 2.0242),
    'A-144_0047': (-951.936, 778.724, 986.869, 56.3649, -36.6745, -1.1703),
}
# Solved on the piers, lamps and stairs of the Pont des Invalides. Its pavement is at 0.
PLACE = {'A-144_0024': (-851.454, 843.922, 569.656, 38.8356, -39.5497, 1.7313)}


def project(camera, points):
    yaw, pitch, roll = (math.radians(v) for v in camera[3:])
    ahead = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch)])
    right = np.cross(ahead, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, ahead)
    c, s = math.cos(roll), math.sin(roll)
    q = (np.asarray(points, float) - camera[:3]) @ np.array([right * c + up * s, right * s - up * c, ahead]).T
    return CENTRE + FOCUS * q[:, :2] / q[:, 2:]


def elevation(plate, a, b, low, high):
    long = math.dist(a, b)
    w, h = int(long * SCALE), int((high - low) * SCALE)
    wall = [(x, y + GROUND, z) for (x, z), y in ((a, high), (b, high), (b, low), (a, low))]
    scan = cv2.imread(SCANS % plate, cv2.IMREAD_GRAYSCALE)
    fit = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(project(CAMERAS[plate], wall)))
    flat = cv2.warpPerspective(scan, fit, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    flat = cv2.cvtColor(cv2.normalize(flat, None, 0, 255, cv2.NORM_MINMAX), cv2.COLOR_GRAY2BGR)
    for m in range(math.ceil(low), int(high) + 1):
        y = int((high - m) * SCALE)
        cv2.line(flat, (0, y), (12 if m % 5 else 30, y), (0, 0, 255), 2)
    for m in range(int(long) + 1):
        cv2.line(flat, (m * SCALE, 0), (m * SCALE, 8 if m % 5 else 20), (0, 0, 255), 2)
    return flat


if __name__ == '__main__':
    out, *rest = (v for v in sys.argv[1:] if v != '--place')
    if '--place' in sys.argv:
        CAMERAS, FOCUS, CENTRE, GROUND = PLACE, 14680.0, (3374.0, 2524.0), 0
    a, b = (tuple(map(float, p.split(','))) for p in rest[:2])
    low, high = map(float, rest[2:4]) if len(rest) > 3 else (-2, 26)
    cv2.imwrite(out, np.vstack([elevation(plate, a, b, low, high) for plate in CAMERAS]))
