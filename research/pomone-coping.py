"""Compare the walk sun on Pomone's broad front at matched 1260x810 poses."""

from pathlib import Path
import argparse
import json
import subprocess
import numpy as np
from PIL import Image

base = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("before", type=Path, help="Reference M85 snapshot directory")
parser.add_argument("after", nargs="+", type=Path, help="Candidate snapshot directories")
parser.add_argument("--check", action="store_true", help="Require stable width, light and edge")
args = parser.parse_args()
dirs = [d.resolve() for d in [args.before, *args.after]]
names = ("drumPost", "drumFacing", "drumPostEast")


def camera(name, folder):
    return json.loads(
        subprocess.check_output(["node", "pomone-coping.mjs", name, folder], cwd=base)
    )


def xy(x):
    return x - np.floor(x)


def pcf(X, Y, sun, u, v, n, world, drop, tex=0.046875, normal=0.009, bias=0.01177):
    phi = 2 * np.pi * xy(52.9829189 * xy(X * 0.06711056 + Y * 0.00583715))
    cos = min(1, sun @ n)
    # Sample casting bottom plane of solid flat cap as a function of light-map coordinates
    base = world + n * normal
    su, sv = base @ u / tex - 0.5, base @ v / tex - 0.5
    total = 0.0
    for i in range(5):
        r = np.sqrt((i + 0.5) / 5)
        theta = phi + i * 2.399963229728653
        a, b = su + r * np.cos(theta), sv + r * np.sin(theta)
        for m in range(4):
            ia, ib = m // 2, m % 2
            weight = np.abs(1 - ia - xy(a)) * np.abs(1 - ib - xy(b))
            du, dv = (np.floor(a) + ia - su) * tex, (np.floor(b) + ib - sv) * tex
            nn = du * (n @ u) + dv * (n @ v)
            depth = (drop - dv * v[1]) / sun[1]
            hit = normal + nn + depth * cos
            hidden = (depth > bias) & (hit <= 0.12)
            # second underside, step projected 14mm inside lip
            hidden |= (depth + 0.105 / sun[1] > bias) & (
                hit + cos * 0.105 / sun[1] <= 0.106
            )
            total += weight * hidden
    return total / 5


def check(name):
    p = camera(name, dirs[0])
    w, h = p["w"], p["h"]
    sun, u, v, n, t = [
        np.array(list(p[k].values())) for k in ("sun", "u", "v", "n", "t")
    ]
    center = np.array([p["site"]["x"], 0, p["site"]["z"]])
    D = 0.12 * sun[1] / (sun @ n)
    camera_to_world = np.array(p["cam"]).reshape(4, 4).T
    org = camera_to_world[:3, 3]
    f = h * 0.5 / np.tan(np.deg2rad(p["fov"]) * 0.5)

    # Work only in the projected full-width top panel, keeping clear of its ribs.
    def project(x, d):
        q = camera_to_world[:3, :3].T @ (
            center + t * x + n * 5.18 + np.array([0, 12.2 - d, 0]) - org
        )
        return [w * 0.5 - f * q[0] / q[2], h * 0.5 + f * q[1] / q[2]]

    corners = np.array([project(x, d) for x in (-2.05, 2.05) for d in (0, 0.2)])
    i, j = np.floor(corners.min(0)).astype(int)
    k, l = np.ceil(corners.max(0)).astype(int)
    assert 0 <= i < k < w and 0 <= j < l < h
    Y, X = np.mgrid[j:l, i:k] + 0.5
    Y = h - Y
    rays = (
        np.stack([(X - w * 0.5) / f, (Y - h * 0.5) / f, -np.ones_like(X)], -1)
        @ camera_to_world[:3, :3].T
    )
    world = org + rays * ((5.18 - (org - center) @ n) / (rays @ n))[..., None]
    along = (world - center) @ t
    drop = 12.2 - world[..., 1]
    mask = np.abs(along) < 2.05
    # Reject edge pixels and the small physical penumbra of the sun.
    pad = np.maximum(0.011, 1.25 * np.abs(np.gradient(drop, axis=0)))
    inner = mask & (drop > pad) & (drop < D - pad)
    outer = mask & (drop > D + pad) & (drop < D + 0.045)
    field = mask & (drop > 0.135) & (drop < 0.19)
    band = mask & (drop > pad) & (drop < 0.11)
    receiver = mask & (drop > 0.0) & (drop < 0.115)
    pred = 1 - pcf(X, Y, sun, u, v, n, world, drop)

    def residual(a, valid):
        # Eliminate average normal gradient and slow trends across the wall.
        cols = along[valid]
        rows = np.floor(drop[valid] / 0.005).astype(int)
        M = np.column_stack([np.eye(1 + rows.max())[rows], cols, cols**2])
        return a[valid] - M @ np.linalg.lstsq(M, a[valid], rcond=None)[0]

    ref = residual(pred, inner)
    print(
        f"\n{name} x{i}..{k} y{j}..{l}, inner {inner.sum()}px. Ideal near-normal shadow {D * 1000:.2f} mm."
    )
    print(
        "   Y_in  Y_out Y_lit   RMS   sync  pixels above 50% light / inside   width(mm)  spill %    delta vs A"
    )
    for b, d in enumerate(dirs):
        if b:
            assert np.allclose(
                p["cam"], camera(name, d)["cam"], atol=0.000001, rtol=0
            ), "different cameras"
        shot = Image.open(d / (name + ".jpg")).convert("L")
        assert shot.size == (w, h), shot.size
        g = np.asarray(shot, float)[j:l, i:k]
        if b == 0:
            # Baseline-only fit for encoded luma at 0/100% direct sun.
            B = np.stack([np.ones_like(pred), pred], axis=2)[band | field]
            dark, step = np.linalg.lstsq(B, g[band | field], rcond=None)[0]
            level = dark + 0.5 * step
            print(
                f"   Baseline fit Y_dark={dark:.1f}, Y_lit={dark + step:.1f}, threshold={level:.1f}."
            )
            assert step > 15, "Expected uncorrected M85 as first directory."
            control = g
        r = residual(g, inner)
        amp = np.mean(r * ref) / ref.std()
        leak = (g[inner] > level).sum()
        width = 115 * np.mean(g[receiver] <= level)
        spill = np.mean(g[outer] <= level)
        delta = g - control
        if b and args.check:
            # Allow a pixel of uncertainty in the apparent depth. Matching
            # the average shade cannot hide a remaining periodic edge.
            assert abs(width - 1000 * D) <= 10, (name, "depth", width)
            assert leak / inner.sum() < 0.05 and spill < 0.05, (name, "edge", leak, spill)
            assert abs(amp) < 2.0 and r.std() < 6, (name, "variation", amp, r.std())
            assert abs(delta[field].mean()) < 2, (name, "lit control")
        print(
            f"{chr(65 + b)} {np.mean(g[inner]):6.2f} {np.mean(g[outer]):6.2f} {np.mean(g[field]):6.2f} {r.std():5.2f} {amp:6.2f} {leak:9}/{inner.sum():4} ({leak / inner.sum():5.1%})        {width:5.1f}     {spill:6.1%}   {delta[inner].mean():+5.1f} in / {delta[field].mean():+4.1f} lit"
        )


for i, d in enumerate(dirs):
    print(chr(65 + i), d)
for name in names:
    check(name)
