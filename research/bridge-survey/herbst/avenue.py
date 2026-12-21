"""Check the projected SE gallery using the eight crests held out from the 750 lens.
Run from any cwd with numpy, scipy, Pillow in a tree containing rol750.py."""

from pathlib import Path
import sys
import numpy as np
from PIL import Image

root = next(
    p
    for p in Path(__file__).resolve().parents
    if (p / "research/bridge-survey/rol750.py").is_file()
)
sys.path.insert(0, str(root / "research/bridge-survey"))
import rol750 as rol

# Order from central portal towards south, first Seine then avenue. The
# last pair and the third Seine crown both sit against clutter. Compare
# horizontal gradient centres rather than assigning background as sky.
seeds = np.array(
    [
        [[3940, 2255], [3596, 2314], [3270, 2365], [2956, 2420]],
        [[4021, 2258], [3685, 2319], [3365, 2367], [3050, 2422]],
    ]
)


def measure():
    im = Image.open(root / "public/photos/full/750.jpg")
    assert im.size == rol.size
    points = []
    for x, y in seeds.reshape(-1, 2):
        w = np.asarray(im.crop((x - 38, y - 12, x + 39, y + 19)).convert("L"), float)
        bright, dark = w[:6, 19:-19].mean(), w[17:24, 19:-19].mean()
        assert bright - dark > 20
        runs = []
        for mix in [0.30, 0.45, 0.60]:
            threshold = bright * (1 - mix) + dark * mix
            v = int(np.median(np.argmax(w[:, 19:-19] < threshold, axis=0)))
            a = w[v + 4 : v + 10].mean(axis=0)
            edge = a[3:] - a[:-3]
            left = np.argmin(edge[5:22]) + 6.5
            right = np.argmax(edge[52:69]) + 53.5
            runs.append((x - 38 + (left + right) / 2, y - 12 + v))
        points.append(np.median(runs, axis=0))
    uv = np.array(points).reshape(2, 4, 2)
    assert abs(uv - seeds).max() < 5
    return uv


def yzs(pose, obs, planes):
    return np.array(
        [
            (pose[:3] + rol.rays(pose, uv, rol.size) * (x - pose[0]))[:, [1, 2]]
            for x, uv in zip(planes, obs)
        ]
    )


def compare(p, obs, stations, heights):
    pred = np.array(
        [
            rol.project(p, np.c_[np.full(4, x), heights, stations], rol.size)
            for x in [14, 8.5]
        ]
    )
    errs = pred - obs
    print(
        "   RMS u,v",
        np.mean(errs**2, axis=(0, 1)) ** 0.5,
        "max",
        np.abs(errs).max(axis=(0, 1)),
    )
    return np.sqrt(np.mean(errs**2))


def study():
    np.set_printoptions(suppress=True, precision=3)
    s = measure()
    n = np.array([rol.outer, rol.inner])
    p = rol.fit()
    print("April SE upper edges (native)", s)
    yzs0 = yzs(p, s, [14.0, 8.5])
    print("held-out SE Y,Z", yzs0)
    for desc, pose in [
        ("nominal", p),
        ("no rail", rol.fit(with_rail=False)),
        ("no pylons", rol.fit(with_caps=False)),
    ]:
        a = yzs(pose, s, [14.0, 8.5]).mean(axis=0)
        b = yzs(pose, n, [14.0, 8.5]).mean(axis=0)
        print(desc, "SE Z", a[:, 1], "NE Z", b[:, 1])
        print("   Z centre of matched pairs", 0.5 * (a[:, 1] + b[:, 1]))
    print(
        "transverse sensitivity, both X offsets +.25",
        (yzs(p, s, [14.25, 8.75]) - yzs0).mean(axis=0),
    )
    print("M79 SE, same 9.04 m crest from the deck")
    legacy = [9.75, 21.25, 31.9625, 42.675]
    floor = (
        np.interp(
            legacy,
            np.arange(0, 46, 5),
            [1.155, 1.14, 1.09, 1.015, 0.93, 0.84, 0.755, 0.665, 0.58, 0.465],
        )
        - 0.174
    )
    old = compare(p, s, legacy, 9.04 + floor)
    print("trial independent south heights, equal pitch, nominal terminal")
    target = [7.60, 18.0, 28.40, 38.80]
    candidate = compare(p, s, target, [10.2, 9.2, 8.45, 7.5])
    assert candidate < old * 0.15
    print("hold both outer piers in place (do not promote)")
    compare(p, s, [legacy[0], 18.0, 28.40, legacy[-1]], 9.04 + floor)
    # One alternative estimate using NE pitch and *only* first SE measured.
    d = -np.diff(yzs(p, n, [14.0, 8.5]).mean(axis=0)[:, 1]).mean()
    print("held out last three, extrapolating with northern pitch", d)
    compare(p, s, yzs0[:, 0, 1].mean() + np.arange(4) * d, [10.22, 9.2, 8.31, 7.41])


if __name__ == "__main__":
    study()
