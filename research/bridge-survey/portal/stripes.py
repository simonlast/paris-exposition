"""Check local shadow aliasing in 1440 × 900 mouth.jpg captures from compare --west."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation


def probes():
    # Fixed walk pose from tools/compare.mjs, world axes and vertical FoV.
    eye = np.array([-33.0, -3.7, 63.45])
    orientation = Rotation.from_euler("YXZ", [-91, 9, 0], degrees=True).as_matrix()
    f = 450 / np.tan(np.deg2rad(27.5))
    v, u = np.mgrid[:900, 850:941]
    camera = np.stack((u + 0.5 - 720, 450 - (v + 0.5), np.full(u.shape, -f)), axis=-1)
    rays = camera @ orientation.T
    # Flat wall inside the right reveal. Exclude the foot, seam and rolls.
    z = 63.6 + 2.875
    wall = eye + rays * ((z - eye[2]) / rays[:, :, 2:3])
    x, y = wall[:, :, 0], wall[:, :, 1]
    use = (-22.05 < x) & (x < -18.0) & (-5.77 < y) & (y < -4.88)

    # parisLight('walk') and the 15.2 m orthographic width in world.ts.
    # A constant phase shift from the map origin or normal bias is absorbed
    # by fitting sine and cosine together. No period search on the candidate.
    sun = np.array([-0.9251825103, 0.3556543938, -0.1324661272])
    axis = np.cross([0, 1, 0], sun)
    axis /= np.linalg.norm(axis)
    cycles = (wall[use] @ axis) * (1024 / 15.2)
    phase = 2 * np.pi * cycles
    basis = np.column_stack((np.sin(phase), np.cos(phase)))
    return (v[use], u[use]), basis


def measure(path, pixels, basis):
    with Image.open(path) as image:
        if image.size != (1440, 900):
            raise ValueError(f"expected a 1440 × 900 mouth capture, got {image.size}")
        luma = np.asarray(image.convert("L"), dtype=float)
    # Catch blank frames, the wrong exposure and common neighbouring poses.
    side = min(np.median(luma[335:570, 275:390]), np.median(luma[615:754, 1000:1090]))
    if side - np.median(luma[560:638, 729:790]) < 70:
        raise ValueError("missing expected contrast between the jambs and the open vault")
    residual = (luma - gaussian_filter(luma, 2.1))[pixels]
    if residual.std() < 0.25:
        raise ValueError("insufficient wall detail for a shadow check")
    fit = basis @ np.linalg.lstsq(basis, residual, rcond=None)[0]
    return fit.std(), fit.std() / residual.std()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", type=Path, nargs="+", help="one or more mouth.jpg paths")
    args = parser.parse_args()
    pixels, basis = probes()
    print(f"Walk right wall · {len(basis)} samples · 104.73 mm shadow period")
    failed = False
    for path in args.images:
        try:
            rms, ratio = measure(path, pixels, basis)
        except (OSError, ValueError) as error:
            print(f"INVALID  {path}  {error}")
            failed = True
            continue
        ok = rms < 0.40 and ratio < 0.30
        failed |= not ok
        print(f"{'PASS' if ok else 'FAIL'}  rms={rms:.3f}  fraction={ratio:.3f}  {path}")
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
