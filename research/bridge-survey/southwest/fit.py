"""Fit the southwest gilded group to IGN returns, then hold out each flight strip."""

import argparse
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from scipy.optimize import minimize
from scipy.spatial import cKDTree


def positions(path):
    """Read a packed little-endian float32 XYZ array or the study's single-mesh GLB."""
    data = path.read_bytes()
    if path.suffix.lower() == ".glb":
        magic, version, length, size, chunk = struct.unpack_from("<4sIII4s", data)
        if (magic, version, length, chunk) != (b"glTF", 2, len(data), b"JSON"):
            raise ValueError("Expected a binary glTF 2.0 study mesh")
        doc = json.loads(data[20:20 + size])
        [mesh] = doc["meshes"]
        [primitive] = mesh["primitives"]
        pos = doc["accessors"][primitive["attributes"]["POSITION"]]
        view = doc["bufferViews"][pos["bufferView"]]
        nbytes, kind = struct.unpack_from("<I4s", data, 20 + size)
        if (kind != b"BIN\0" or view["buffer"] != 0 or view.get("byteStride", 12) != 12
                or pos["componentType"] != 5126 or pos["type"] != "VEC3" or "sparse" in pos):
            raise ValueError("Expected one embedded, packed float32 POSITION array")
        offset = view.get("byteOffset", 0) + pos.get("byteOffset", 0)
        end = offset + 12 * pos["count"]
        if end > nbytes or 28 + size + end > length:
            raise ValueError("Truncated POSITION data")
        data = data[28 + size + offset:28 + size + end]
    vertices = np.frombuffer(data, dtype="<f4").reshape(-1, 3)
    if len(vertices) == 0 or not np.isfinite(vertices).all():
        raise ValueError("Invalid vertex data")
    print(f"{len(vertices)} vertices, POSITION SHA-256 {hashlib.sha256(data).hexdigest()}")
    return vertices


def rotation(angle):
    c, s = np.cos(angle), np.sin(angle)
    return np.array([[c, s], [-s, c]])


def survey():
    east, north, height, strip = np.loadtxt(
        Path(__file__).with_name("sw.csv"), delimiter=",", skiprows=1, unpack=True
    )
    ids, counts = np.unique(strip, return_counts=True)
    if list(ids) != [39, 40, 41] or list(counts) != [91, 83, 85]:
        raise ValueError("Unexpected survey strips or counts")
    # Lambert 93 to local axes at the cap centre, Y up from nearby paving.
    offsets = np.column_stack((east - 649609.7644, north - 6862776.515))
    x, minus_z = (offsets @ rotation(np.deg2rad(4.498103608828615))).T
    return np.column_stack((x, height - 35.03, -minus_z)), strip.astype(int)


def distances(tree, points, transform):
    """One-way Euclidean distance to nearest vertex, in survey metres."""
    yaw, dx, base, dz, scale = transform
    local = points - [dx, base, dz]
    local[:, [0, 2]] = local[:, [0, 2]] @ rotation(yaw)
    return tree.query(local / scale)[0] * scale


def register(tree, training):
    def cost(transform):
        errors = np.minimum(distances(tree, training, transform), 0.48)
        return np.mean(np.sqrt(0.08 ** 2 + errors ** 2))

    candidates = ([np.deg2rad(a), 0, 18.73, 0, 1.10] for a in range(-180, 180, 10))
    initial = min(candidates, key=cost)
    yaw = initial[0]
    bounds = [(yaw - 0.4, yaw + 0.4), (-0.4, 0.4), (18.35, 19.15), (-0.4, 0.4), (0.9, 1.23)]
    result = minimize(cost, initial, method="Powell", bounds=bounds)
    if not result.success:
        raise RuntimeError(result.message)
    return result.x


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mesh", type=Path, help="Study GLB or packed XYZ float32 buffer")
    parser.add_argument("--export", type=Path, help="Data for the offline Three.js viewer")
    args = parser.parse_args()
    held_errors = []
    tree = cKDTree(positions(args.mesh))
    points, strips = survey()
    print("holdout   n   yaw_deg    dx_m  base_m    dz_m   scale  median_m   p90_m")
    for held in [None, 39, 40, 41]:
        train = np.ones(len(points), dtype=bool) if held is None else strips != held
        test = points if held is None else points[~train]
        transform = register(tree, points[train])
        yaw, dx, base, dz, scale = transform
        errors = distances(tree, test, transform)
        median, p90 = np.quantile(errors, [0.5, 0.9])
        if held is None:
            fit = dict(points=points.tolist(), dist=errors.tolist(), pose=transform.tolist(),
                       median=median, p90=p90)
        else:
            held_errors.extend(errors)
        print(f"{held or 'none':>7} {len(test):3} {np.degrees(yaw):9.3f} {dx:7.3f} "
              f"{base:7.3f} {dz:7.3f} {scale:7.4f} {median:9.3f} {p90:7.3f}")

    fit["withheld"] = np.median(held_errors)
    print("Combined withheld median", round(fit["withheld"], 4))
    if args.export:
        args.export.parent.mkdir(parents=True, exist_ok=True)
        args.export.write_text(json.dumps(fit, allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
