"""Compare the isolated western crest with two 1925 scans from the repository root."""
import csv
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.optimize import least_squares

sys.dont_write_bytecode = True
ROOT = Path("research/bridge-survey/cartouche")
sys.path.insert(0, str(ROOT.resolve()))
from fit import project, ROL, LEON


def mesh(path):
    # Only upper triangles can contribute to the measured silhouette.
    code = """
      const { keyCasting } = await import(process.argv[1])
      const g = keyCasting()
      const p = g.attributes.position
      const triangles = []
      for (let i = 0; i < g.index.count; i += 3) {
        const t = [0, 1, 2].map(k => g.index.getX(i + k))
        if (t.some(k => p.getY(k) > 2.75))
          triangles.push(t.map(k => [p.getX(k), p.getY(k), p.getZ(k)]))
      }
      process.stdout.write(JSON.stringify(triangles))
    """
    cmd = ["node", "--input-type=module", "-e", code, Path(path).resolve().as_uri()]
    return np.array(json.loads(subprocess.check_output(cmd)), float)


def roof(triangles, column):
    # First triangle crossing along a vertical line at the pixel centre.
    x, y = triangles.transpose((2, 0, 1))
    dx = np.roll(x, -1, axis=1) - x
    dy = np.roll(y, -1, axis=1) - y
    t = (column + 0.5 - x) / np.where(dx, dx, np.nan)
    return np.min((y + t * dy)[(t >= 0) & (t <= 1)], initial=np.inf)


def onset(lum, threshold, first):
    # Three consecutive dark rows to reduce autochrome grain.
    ok = np.convolve((lum < threshold).astype(int), [1, 1, 1], "valid") == 3
    if not ok.any():
        raise ValueError("No dark edge inside control window")
    return int(np.flatnonzero(ok)[0] + first)


def survey(name, pose, size, box, controls, xyz):
    path = Path("public/photos/full") / (name + ".jpg")
    left, top, _, _ = box
    with Image.open(path) as im:
        assert im.size == size
        plate = gaussian_filter(np.asarray(im.crop(box).convert("L"), float), 1.2)
    pred = project(pose, xyz.reshape(-1, 3), size).reshape(-1, 3, 2)
    print(name, "min y", pred[:, :, 1].min().round(1))
    print("columns   thresholds     dark onset           predicted  delta")
    for start, stop, first, level in controls:
        strip = plate[first - top:, start - left:stop - left + 1]
        lum = np.percentile(strip, 20, axis=1)
        y = [onset(lum, level + k, first) for k in (5, 0, -5)]
        edges = [roof(pred, u) for u in range(start, stop + 1)]
        predicted = np.percentile(edges, 20)
        print(f"{start}-{stop} {level:3d} ±5       {str(y):19} "
              f"{predicted:.1f}    {predicted - y[1]:+.1f}")


def transfer():
    """Bracket C10 height without assuming the same tips appear in B2."""
    with (ROOT / "poses.csv").open() as f:
        row = next(r for r in csv.DictReader(f) if r["image"] == "c10")
    lens = [float(row[k]) for k in ("x", "y", "z", "yaw", "pitch", "roll", "vfov", "shift")]
    print("C10        height range    Rol rows     Leon rows")
    for u, v in [(2436, 277), (2659, 277), (2466, 365), (2605, 367), (2504, 502), (2604, 511)]:
        def at_depth(x):
            def error(yz):
                return project(lens, np.array([[x, *yz]]), (5184, 3456))[0] - [u, v]

            fit = least_squares(error, [3., 2.])
            assert np.linalg.norm(fit.fun) < 0.01
            return [x, *fit.x]

        points = np.array([at_depth(x) for x in (-20.8, -19.6)])
        rol = project(ROL, points, (8470, 6167))[:, 1]
        leon = project(LEON, points, (2560, 1899))[:, 1]
        print(f"{u},{v}   {points[:, 1].min():.2f}–{points[:, 1].max():.2f}       "
              f"{rol.min():.1f}–{rol.max():.1f}   {leon.min():.1f}–{leon.max():.1f}")


if __name__ == "__main__":
    transfer()
    xyz = mesh(sys.argv[1] if len(sys.argv) > 1 else "src/places/bridge/keyCasting.ts")
    print("Max Y", xyz[:, :, 1].max().round(3))
    survey("751", ROL, (8470, 6167), (3015, 2530, 3140, 2770), [
        (3037, 3048, 2550, 130), (3056, 3063, 2550, 125),
        (3073, 3084, 2625, 165), (3099, 3111, 2634, 165),
    ], xyz)
    survey("A73764X", LEON, (2560, 1899), (365, 842, 440, 938), [
        (384, 393, 860, 85), (397, 405, 860, 85), (411, 419, 860, 85),
    ], xyz)
