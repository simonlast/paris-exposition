"""Native plate projections in the bridge frame. Angles in degrees, Euler YXZ."""
import numpy as np
from scipy.spatial.transform import Rotation

WALKWAY = [-225., 1.72, 38.436247, 90.278225, -.041453, .302262, 22.279545, -.006836]
LEON, ROL = (2560, 1899), (8470, 6167)
# Fixed independent 751 solutions from the companion Rol study.
# Positions XYZ, angles yaw pitch roll and vertical FOV in degrees, shift in heights.
GLOBES = [-44.878751, 1.345301, 82.690398, 24.658589, -.444438, -2.441387, 39.746516, -.030237]


def project(p, xyz, size):
    x, y, z, yaw, pitch, roll, fov, shift = p
    a, b, r = np.radians([yaw, pitch, roll])
    w, h = size
    f = h / 2 / np.tan(np.deg2rad(fov / 2))
    dx, dy, dz = (xyz - [x, y, z]).T
    u = dx * np.cos(a) + dz * np.sin(a)
    d = dx * np.sin(a) - dz * np.cos(a)
    depth = d * np.cos(b) + dy * np.sin(b)
    up = dy * np.cos(b) - d * np.sin(b)
    return np.column_stack((
        w / 2 + f * (u * np.cos(r) + up * np.sin(r)) / depth,
        h * (.5 + shift) + f * (u * np.sin(r) - up * np.cos(r)) / depth,
    ))


def rays(p, pixels, size):
    _, _, _, yaw, pitch, roll, fov, shift = p
    w, h = size
    u, v = pixels.T
    f = h / 2 / np.tan(np.deg2rad(fov / 2))
    view = np.column_stack((u - w / 2, h * (.5 + shift) - v, np.full(len(u), -f)))
    world = Rotation.from_euler("YXZ", [-yaw, pitch, roll], degrees=True).apply(view)
    if np.any(np.abs(world[:,0]) < 1e-9):
        raise ValueError("Sight line runs parallel to the wall")
    return world / world[:, 0, None]
