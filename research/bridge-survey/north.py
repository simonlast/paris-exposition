"""Exploratory A73765X camera. Run beside optics.py with NumPy and SciPy."""
import numpy as np
from scipy.optimize import least_squares

from optics import GLOBES, ROL, project, rays

MAY = (2560, 1899)
# Local x,y,z (m), pixel u,v, relative residual scale (px).
# Hold the board, low landing post and open railing out of the camera fit.
CONTROLS = np.array([
    [-24.19, 17.55, -65.56, 1973, 534, 5],  # pylon cornice
    [-24.19, 4.42, -65.56, 1967, 772, 6],  # plinth ledge
    [-24.19, 0.1, -65.56, 1969, 830, 8],  # plinth foot, uncertain
    [-22.56, 6.8, -54.317, 2129, 713, 10],  # lamp tip
    [-22.56, 0.24, -54.317, 2125, 844, 6],  # lamp bed
    [-32.15, 3.24, -70.9, 1794, 788, 5],  # urn
    [-33.5, 1.22, -70.1, 1782, 828, 6],  # stair break
    [-23.387, -1.625, -58.707, 2065, 881, 5],  # high point of through passage
    [-30.94, -1.39, -68.15, 1844, 873, 5],  # small gate
    [-30.94, -5.95, -68.15, 1846, 950, 6],  # small threshold
    [-23.387, -5.95, -58.707, 2064, 966, 7],  # large threshold
])


def fit(controls):
    def residual(p):
        _, y, z, _, pitch, roll, _, shift = p
        errors = project(p, controls[:, :3], MAY) - controls[:, 3:5]
        return np.r_[(errors / controls[:, 5:]).ravel(), (z - 69) / 3,
                     (y + 4.3) / 1.1, pitch / 3, roll / 2, shift / 0.15]

    start = [-90, -4.3, 69, 10, 0, 0, 40, 0]
    return least_squares(residual, start, loss="soft_l1").x


def board(camera):
    a = rays(GLOBES, np.array([[1516, 3219.5]]), ROL)[0]
    b = rays(camera, np.array([[1964, 906]]), MAY)[0]
    t, u = np.linalg.lstsq(np.column_stack((a, -b)), camera[:3] - GLOBES[:3], rcond=None)[0]
    x = GLOBES[:3] + t * a
    y = camera[:3] + u * b
    return np.r_[(x + y) / 2, np.linalg.norm(x - y)]


if __name__ == "__main__":
    p = fit(CONTROLS)
    v = project(p, CONTROLS[:, :3], MAY) - CONTROLS[:, 3:5]
    print("XYZ, yaw, pitch, roll, fov, shift", p.round(6))
    print("Residuals u,v", v.round(1))
    print("RMS px", np.sqrt(np.mean(v * v, axis=0)).round(2))
    print("Board XYZ, ray separation (m)", board(p).round(3))
    held = np.array([board(fit(np.delete(CONTROLS, i, axis=0))) for i in range(len(CONTROLS))])
    print("Omit one control, min and max", held.min(axis=0).round(3), held.max(axis=0).round(3))
