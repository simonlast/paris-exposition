"""Check the partial 751 hull against the north landing. Run from the repository root."""

import argparse
from itertools import pairwise, product
from pathlib import Path

import invalides
import north
import numpy as np
import pc26
from optics import GLOBES, LEON, ROL, WALKWAY, project, rays
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull

PHOTOS = Path("public/photos/full")
MAY = [-134.421926, -2.361486, 80.779505, 24.8221758, 0.5198351, 0.4749385, 33.010564, -0.0492752]
EAST = [219.56, -2.13, -101.60, -116.097, -0.125, -2.513, 38.195, -0.05555]
# X, half-width, upper edge above water. Left limit is a crop, not a stern.
X, W, H = np.array(
    [
        [-48.8, 2.5, 1.046],
        [-45, 2.5, 1.012],
        [-41.83, 2.5, 1.051],
        [-38.35, 2.5, 1.097],
        [-34.15, 2.5, 1.187],
        [-31.41, 2.5, 1.278],
        [-30.22, 2.46, 1.32],
        [-29.38, 2.28, 1.345],
        [-28.93, 1.96, 1.36],
        [-28.49, 1.48, 1.39],
        [-28.12, 0.92, 1.46],
        [-27.81, 0.49, 1.53],
        [-27.65, 0.175, 1.607],
    ]
).T


def world(x, y, z):
    return np.stack(np.broadcast_arrays(x, y - 8, -42.002 + 0.0348 * x + z), axis=-1)


def measure():
    with Image.open(PHOTOS / "751.jpg") as image:
        assert image.size == ROL
        strip = np.array(image.crop((0, 3390, 1750, 3760)).convert("L"), float)
    u = np.arange(160, 1510, 30)

    def edges(v, radius):
        result = []
        for x, y in zip(u, np.rint(v).astype(int)):
            row = np.median(
                strip[y - 3390 - radius - 8 : y - 3390 + radius + 9, x - 12 : x + 13], axis=1
            )
            g = gaussian_filter1d(row, 1.8, order=1)
            result.append(y - radius + np.argmin(g[8:-8]))
        return np.array(result)

    lower = edges(3720 - 0.070 * u, 20)
    train = np.arange(len(u)) % 3 == 0
    fit = np.polyfit(u[train], lower[train], 1)
    pred = np.polyval(fit, u[~train]) - lower[~train]
    print("Lower stripe, slope and intercept", fit, "held RMS", np.mean(pred**2) ** 0.5)
    assert len(pred) == 30 and np.max(abs(pred)) < 4
    for dy in [0, 5, 10, 15]:
        r = rays(GLOBES, np.c_[u, lower + dy], ROL)
        points = GLOBES[:3] + r * ((-8 - GLOBES[1]) / r[:, 1, None])
        m, b = np.polyfit(points[:, 0], points[:, 2], 1)
        print(
            "Gap px, dZ/dX, intercept, angle to quay",
            dy,
            np.round([m, b, np.degrees(np.arctan(m) + np.arctan(0.106))], 4),
        )
    upper = edges(3667 - 0.083 * u, 9)
    for name, y, marks, limit in [("Lip", H - 0.12, upper, 2), ("Stripe", 0.124, lower, 1)]:
        line = project(GLOBES, world(X, y, W), ROL)
        err = np.floor(np.interp(u, *line.T)) - marks
        print(name, len(err), "RMS, max px", np.mean(err**2) ** 0.5, max(abs(err)))
        assert len(err) == 45 and np.mean(err**2) ** 0.5 < limit


def envelope():
    # Dry silhouette only. The ends of the round loads and small inclines
    # are visible. Hidden breadth, support depth and colours are unresolved.
    corners = np.array(list(product([-1, 1], repeat=3))) * 0.5

    def block(x, y, z, w, h, d, a=0):
        u, v, r = (corners * [w, h, d]).T
        c, s = np.cos(a), np.sin(a)
        return world(x + c * u - s * v, y + s * u + c * v, z + r)

    stack = block(-32.65, 1.9135, -0.37, 1.28, 1.207, 1.43)
    solids = [
        stack,
        block(-32.685, 1.0165, -0.38, 1.32, 0.605, 1.53),
        block(-30.348, 1.592, 1.02, 0.065, 1.85, 0.085, 0.273),
        block(-30.046, 1.371, 1.15, 0.264, 1.39, 0.15, 0.23),
    ]
    stations = []
    for x, w, h in zip(X, W, H):
        stations.append(
            np.array(
                [
                    world(x + (0.059 * (y - h) if x == X[-1] else 0), y, z)
                    for y in [0, h]
                    for z in [-w, w]
                ]
            )
        )
    solids.extend(np.vstack(pair) for pair in pairwise(stations))
    for x, length, h in [(-46.8, 3.76, 1.4), (-37.872, 7.87, 1.405)]:
        a = np.arange(12) * np.pi / 6
        solids.append(
            np.vstack(
                [
                    world(x + dx, h + 0.166 * np.sin(a), 1.71 + 0.166 * np.cos(a))
                    for dx in [-length / 2, length / 2]
                ]
            )
        )
        for j in [-1, 0, 1]:
            solids.append(block(x + j * (length / 2 - 0.26), 1, 1.71, 0.18, 0.55, 0.62))
    return solids


def footprint(solids, p, size, rect, offset=0):
    # Test pixel centres against the convex projection of each solid separately.
    x, y, w, h = rect
    hit = np.zeros((h, w), bool)
    for obj in solids:
        uv = project(p, obj + [0, 0, offset], size) - [x, y]
        i, j = uv.min(axis=0).clip(0, [w, h]).astype(int)
        k, stop = np.ceil(uv.max(axis=0)).clip(0, [w, h]).astype(int)
        if i >= k or j >= stop:
            continue
        v, u = np.ogrid[j:stop, i:k]
        hit[j:stop, i:k] |= np.logical_and.reduce(
            [a * u + b * v + c <= 0 for a, b, c in ConvexHull(uv).equations]
        )
    return hit


def main(out):
    measure()
    solids = envelope()
    pts = np.vstack(solids)
    print(
        "Minimum clearance m",
        np.min((pts[:, 2] + 70.87 + 0.106 * (pts[:, 0] + 32.4)) / np.hypot(1, 0.106) - 19.96),
    )
    camera = pc26.fit(1.256)

    def residual(v):
        stair = (pc26.project(v, pc26.layout(1.256)) - pc26.OBS) / 3
        pier = (pc26.project(v, invalides.local(invalides.tips[1:])) - invalides.mark) / [6, 3]
        return np.r_[stair.ravel(), pier.ravel(), v[5] / 2, (v[6] - 1400) / 600]

    pc = pc26.project(least_squares(residual, camera).x, invalides.local(pts))
    west = project(WALKWAY, pts, LEON)
    print("PC26 leftmost and A73764X rightmost u", pc[:, 0].min(), west[:, 0].max())
    assert pc[:, 0].min() > 1500 and west[:, 0].max() < 0
    for p in (MAY, north.fit(north.CONTROLS)):
        for dz in (-2, 0, 2):
            visible = footprint(solids, p, LEON, (2000, 900, 300, 170), dz)
            uv = project(p, solids[0] + [0, 0, dz], LEON)
            print(
                "May dz, area beyond u2000, stack corners",
                dz,
                visible.sum(),
                uv.min(axis=0).round(),
                uv.max(axis=0).round(),
            )
            assert visible.sum() > 6000 and uv[:, 0].min() > 2050
    with Image.open(PHOTOS / "A73765X.jpg") as image:
        assert image.size == LEON
        for x0, x1 in [(2054, 2088), (2088, 2129)]:
            profile = np.median(
                np.array(image.crop((x0, 963, x1, 1010)).convert("L"), float), axis=1
            )
            g = gaussian_filter1d(profile, 1.2, order=1)
            print(
                "May u, two darkening edges v",
                x0,
                x1 - 1,
                g[:15].argmin() + 963,
                g[25:38].argmin() + 988,
            )
    for name, p, size, rect in [
        ("751", GLOBES, ROL, (0, 3390, 1750, 370)),
        ("750", EAST, (8488, 6138), (6090, 2670, 480, 230)),
        ("A73765X", MAY, LEON, (1760, 905, 520, 145)),
    ]:
        uv = project(p, pts, size)
        print(name, "bounds", uv.min(axis=0).round(), uv.max(axis=0).round())
        if out:
            out.mkdir(parents=True, exist_ok=True)
            x, y, w, h = rect
            with Image.open(PHOTOS / f"{name}.jpg") as image:
                crop = np.array(image.crop((x, y, x + w, y + h)).convert("RGB"))
            a = footprint(solids, p, size, rect)
            edge = np.diff(a, axis=0, prepend=False) | np.diff(a, axis=1, prepend=False)
            crop[edge] = [254, 67, 28]
            Image.fromarray(crop).save(out / f"{name}-outline.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, help="optional local contour checks")
    main(parser.parse_args().out)
