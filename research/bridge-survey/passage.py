"""Measure the SW abutment on the native 751 plate, independent of the game mesh."""
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares, minimize_scalar

from optics import WALKWAY, LEON, ROL, GLOBES as POSE, rays
from rol import project

# Half resolution readings on the 1950 by 2040 crop starting at (6520,2960).
BED = [(184, v) for v in (176,235,292,350,406,463,519,577,634,688,744)]
CORNER = [(288,179),(290,243),(297,301),(301,360),(302,421),(305,478),
          (307,539),(309,597),(311,657),(313,714),(315,772)]
MOUTH = [(390,777),(390,721),(388,666),(399,620),(405,572),(421,526),(443,487),
         (468,454),(489,425),(515,403),(546,382),(575,366),(608,350),(643,341),
         (676,339),(718,345),(737,344),(772,354),(811,367),(852,391),(890,404)]


def native(picks):
    return np.asarray(picks) * 2 + [6520, 2960]


def intersect(pose, picks, plane):
    origin = np.array(pose[:3])
    hit = origin + rays(pose, native(picks), ROL) * (plane - origin[0])
    np.testing.assert_allclose(project(pose, hit), native(picks), atol=1e-6, rtol=0)
    return hit


def opening(points, ellipse=False):
    def residual(model, data):
        centre, spring, radius = model[:3]
        height = model[3] if ellipse else radius
        z = data[:,2] - centre
        y = np.maximum(0, data[:,1] - spring)
        distance = np.hypot(z, y)
        return distance - distance / np.hypot(z / radius, y / height)

    seed = [63.7, -4.4, 2.8, 2.8] if ellipse else [63.7, -4.4, 2.8]
    # Fit the first 15 samples. The last six span only the crown to about 116 degrees.
    fit = least_squares(residual, seed, args=(points[:15],))
    if not fit.success:
        raise RuntimeError(fit.message)
    return fit.x, residual(fit.x, points)


def rms(a):
    return np.sqrt(np.mean(a**2))


def depth_check(rol, leon):
    # Independent contour picks. Do not align a second time in the image plane.
    uv = np.loadtxt(Path(__file__).parent / "leon/passage.csv", delimiter=",", skiprows=1)
    sight = rays(leon, uv, LEON)

    def compare(plane):
        params, _ = opening(intersect(rol, MOUTH, plane))
        z, spring, radius = params
        xyz = leon[:3] + (plane - leon[0]) * sight
        return np.hypot(xyz[:,2] - z, np.maximum(0, xyz[:,1]-spring)) - radius

    # Fit only alternating Léon marks. Compare against the remaining interleaved samples.
    result = minimize_scalar(lambda x: rms(compare(x)[::2]), bounds=(-24.5, -23.2), method="bounded")
    if not result.success:
        raise RuntimeError(result.message)
    errors = compare(result.x)
    params, _ = opening(intersect(rol, MOUTH, result.x))
    print(f"  Léon at -23.85 m, withheld RMS {100*rms(compare(-23.85)[1::2]):.1f} cm")
    print(f"  Effective plane {result.x:.3f} m, centre, spring and radius", params.round(3),
          f"fit {100*rms(errors[::2]):.1f} cm, withheld {100*rms(errors[1::2]):.1f} cm")
    return result.x, params


def main():
    for outer in [-24.30, -24.10, -23.90]:
        # Test the effect of uncertain depth on every recovered dimension.
        # First test the existing step estimate. Depth is constrained separately below.
        inner = outer + .25
        print(f"Outer face {outer:.2f} m, mouth {inner:.2f} m")
        for name, picks in [("Joint", BED), ("Corner", CORNER)]:
            points = intersect(POSE, picks, outer)
            n = np.arange(len(points))
            line = np.polyfit(n, points[:,1], 1)
            err = points[:,1] - np.polyval(line,n)
            print(f"  {name} pitch {-line[0]:.4f} m, RMS {rms(err)*100:.2f} cm, "
                  f"lowest joint {points[-1,1]:.3f} m")
        points = intersect(POSE, MOUTH, inner)
        for ellipse in (False, True):
            model, errors = opening(points, ellipse)
            print("  Centre, spring, radius" + (", rise" if ellipse else ""), model.round(3),
                  f"fit {100*rms(errors[:15]):.2f} cm, withheld {100*rms(errors[15:]):.2f} cm")
            print("  Withheld radial errors (cm)", (100*errors[15:]).round(1))

    depth_check(POSE, WALKWAY)


if __name__ == "__main__":
    main()
