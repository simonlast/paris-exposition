"""Check the longitudinal gallery spacing against fixed controls. See bay-audit.md."""

import argparse
import contextlib
import io
import sys
from pathlib import Path
from runpy import run_path

import numpy as np
from PIL import Image

sys.dont_write_bytecode = True
P = Path("research/bridge-survey")


def params(v):
    # From the east to the west pylon on each sheet. See redfern.md and axes/README.md.
    # Return the east pylon in pixels and metres, then the rotation/scale coefficients.
    if v == 5:
        return (1400, 973), (24.180, 65.581), 48.376 / 628, 5.162 / 628
    # The NW shaft centre is five pixels lower on sheet VII.
    coeff = (48.405 - 5.2j) / (622 + 5j)
    return (996, 374), (24.211, -70.762), coeff.real, -coeff.imag


def pt(x, z, v=5):
    (u, y), (X, Z), a, b = params(v)
    return np.array([[-a, b], [-b, -a]]) @ [x - X, z - Z] / (a * a + b * b) + [u, y]


def strip(im, x, z0, n, v=5, k=20, h=11):
    # Sample n metres along +Z and h across the gallery at k samples/metre.
    origin = pt(x + h / 2, z0, v)
    du = pt(x + h / 2, z0 + 1 / k, v) - origin
    dv = pt(x + h / 2 - 1 / k, z0, v) - origin
    return im.transform(
        (int(n * k), h * k),
        Image.Transform.AFFINE,
        [du[0], dv[0], origin[0], du[1], dv[1], origin[1]],
        resample=Image.Resampling.BICUBIC,
    )


def load(plans, v):
    name = "0022.P.5.4640.2723.gif" if v == 5 else "0028.P.7.4674.2845.gif"
    expected = (4640, 2723) if v == 5 else (4674, 2845)
    with Image.open(plans / name) as scan:
        if scan.size != expected:
            raise ValueError(f"{name} needs native dimensions {expected}")
        return scan.convert("L")


def blocks(mask, threshold):
    ii = np.flatnonzero(mask > threshold)
    for block in np.split(ii, np.flatnonzero(np.diff(ii) > 1) + 1):
        if block.size > 1:
            yield block.mean() + 0.5, block.size


# Separate actual ink across the room, thick supports along each edge, and guard squares.
def boundaries(plans):
    for v, z0, n in [(5, -50, 118), (7, -75, 27)]:
        im = load(plans, v)
        for x in [11.25, -11.25]:
            k = 50
            profile = np.asarray(strip(im, x, z0, n, v, k, 10)) < 140
            central = list(blocks(profile[150:350].mean(0), 0.65))
            print(
                "partition marks", v, x, np.round([z0 + c / k for c, w in central], 2)
            )
            if v == 7:
                # Several lines on this sheet are only 1 px thick or broken.
                print(
                    "thin lines at 25% ink",
                    np.round(
                        [z0 + c / k for c, w in blocks(profile[150:350].mean(0), 0.25)],
                        2,
                    ),
                )
                continue
            k = 40
            profile = np.asarray(strip(im, x, z0, n, v, k, 10)) < 128
            for a, b in [(34, 120), (280, 366)]:
                posts = blocks(profile[a:b].sum(0), 0.40 * k)
                print(
                    "pier centres",
                    np.round([z0 + c / k for c, w in posts if w > 1.55 * k], 2),
                )


def calibrate(plans):
    im = load(plans, 5)
    k = 40
    ledger = []
    for x in [20, -20]:
        a = strip(im, x, -50, 104, 5, k, 4)
        mask = np.array(a) < 127
        profile = mask.sum(0) / k
        marks = []
        # Search ordinary square marks near nominal lamp stations. Omit the
        # northernmost east station outside the continuous run on this sheet.
        for t in np.r_[np.arange(-11.5, 0, 2), np.arange(1.5, 14, 2)]:
            if x > 0 and t < -10:
                continue
            target = 3.627 * t - 0.106 * x
            centre = (target + 50) * k
            ii = np.where(
                (profile > 0.56) & (abs(np.arange(profile.size) - centre) < 1.55 * k)
            )[0]
            if not len(ii):
                continue
            c = (ii.min() + ii.max() + 1) / 2 / k - 50
            marks.append([t, c])
            ledger.append([x, c, t])
        print(x, "square measured and nominal residual")
        for t, c in marks:
            print(t, round(c, 2), round(c - 3.627 * t + 0.106 * x, 2))
        print("fit z0,pitch", np.polyfit(*np.array(marks).T, 1)[::-1])
    print(len(ledger), "marks fit to lamp centres")
    x, z, t = np.array(ledger).T
    obs = np.c_[np.ones(len(t)), x, z]
    target = np.where(x > 0, 3.628 * t - 2.193, 3.624 * t + 2.11)
    w = np.linalg.lstsq(obs, target, rcond=None)[0]
    print("p", w, "rms", np.std(obs @ w - target))


def elevation():
    d = run_path(str(P / "delza-depth.py"))
    e = run_path(str(P / "east-heights.py"))
    import rol750 as r

    opt = d["project"]
    april = r.fit()
    # M95 axes and proposed axes. Compare at identical elevations.
    z0 = np.array([-9.75, -21.25, -32.75, -44.25])
    z1 = np.array([-11.7, -22.08, -32.46, -42.84])

    def rms(v):
        return np.round(np.mean(v**2, axis=0) ** 0.5, 1)

    print("750 Z stations and horizontal, vertical RMS in pixels")
    for z in [z0, z1]:
        p = np.array(
            [
                [x, i, j]
                for x in [14, 8.5]
                for i, j in zip([10.085, 9.11, 8.38, 7.485], z)
            ]
        )
        print(z, rms(r.project(april, p, r.size) - np.vstack([r.outer, r.inner])))
    print("A45530 camera Z shift, control and horizontal, vertical RMS in pixels")
    for dz in [0, -1.11, -2.04]:
        cam = d["after"].copy()
        cam[2] += dz
        z = z0 if not dz else z1
        for label in ["west", "shops", "cloth"]:
            tar = {"west": "west_marks", "shops": "shop_marks", "cloth": "cloth_marks"}[
                label
            ]
            u = opt(cam, d[label], d["size"]) - d[tar]
            print(dz, label, rms(u))
        for label, h in [
            ("M95 heights", [9.96, 9.5, 8.9, 8.35]),
            ("April heights", [10.085, 9.11, 8.38, 7.485]),
        ]:
            x, _, off = e["outlines"][0][1]
            u = (
                opt(cam, np.c_[[14 + x] * 4, h, z + off], d["size"])
                - e["outlines"][0][2]
            )
            print(dz, label, "crests", u.round(1), rms(u))
        near = d["north"]["windows"].copy()
        near[:, 2] += dz
        print(
            "N1 start past first crown centre",
            z[0] - near[0, 2],
            "N2 end before 2nd",
            near[3, 2] - z[1],
        )

    for a, b in [(-47.25, -52.50), (-46.31, -54.77)]:
        xyz = np.array([[14, y, z] for y in [4.4, 7.4] for z in [a, b]])
        print("EN outer portal envelope", a, b, r.project(april, xyz, r.size).round(0))


def lamp_errors(project, control, half, flat, length, sn, cs):
    code, cam, h, z0, deck, lamps, edge = control
    cam = cam.copy()
    cam[2] += h * (6.75 - half)

    def point(w, u, d):
        p = (
            h * (11.25 + w),
            deck + 5.112 + u * sn - d * cs,
            z0 + h * (-half + u * cs + d * sn),
        )
        return np.asarray(project(cam, p))

    err = [
        point((k - 1.5) * 1.31, u, 0.08) - uv
        for u, row in zip([0.35, 1.68, 3.34], lamps)
        for k, uv in enumerate(row)
    ]
    p0, p1 = point(-2.75, 0, 0), point(-2.75, length, 0)
    lip = [p0[0] + (p1[0] - p0[0]) * (v - p0[1]) / (p1[1] - p0[1]) - u for u, v in edge]
    print(
        "half, flat, plate",
        half,
        round(flat, 3),
        code,
        "lamp RMS",
        round(np.sqrt(np.sum(np.square(err)) / len(err)), 2),
        "edges",
        np.round(lip, 1),
    )


def soffit():
    # Move the eye with the end wall. Translating their common centre has
    # no effect here. Keep rib distances, spring and rise fixed.
    # The source script prints its own historical trials when imported.
    with contextlib.redirect_stdout(io.StringIO()):
        s = run_path(str(P / "soffit/soffit.py"))
    for half, flat in [(6.75, 2.82), (5.82, 2.82 * 5.82 / 6.75)]:
        length = np.hypot(half - flat, 8.60 - 5.112)
        sn, cs = (8.60 - 5.112) / length, (half - flat) / length
        for control in s["controls"]:
            lamp_errors(s["project"], control, half, flat, length, sn, cs)
        far = (
            -225,
            1.72,
            38.436247,
            90.278225,
            -0.041453,
            22.279545,
            -0.006836,
            0.302262,
        )
        ends = [
            s["project"](far, (-14, 0.97419 + 8.6, 2.27 + d))[0] for d in (-flat, flat)
        ]
        print("A73764X top flat", round(abs(ends[1] - ends[0]) * 1899 / 1900, 1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--plans",
        type=Path,
        help="Directory with original Cnum Plan V and VII GIFs (optional).",
    )
    args = parser.parse_args()
    if args.plans:
        boundaries(args.plans)
        calibrate(args.plans)
    else:
        print("Skipping measurements of plan ink. Supply --plans to include them.")
    elevation()
    soffit()
