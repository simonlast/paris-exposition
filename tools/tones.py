"""How far the tones of a comparison lie from its photograph, without a judge.

    python3 tools/tones.py <folder> [<folder> ...]

Each folder is one that tools/closeups.mjs made (it holds parts/whole.photo.jpg and
parts/whole.scene.jpg). Both pictures are averaged to a coarse grid, so that leaves and edges
that lie a little apart don't count, and compared in linear light:

  pale, middle, dark   ours against the photograph, in stops, over the lightest, middle and
                       darkest third of the photograph. +1 is twice as bright.
  warmth               red against blue, ours divided by the photograph's, over the pale third.
                       Below 1 is too cold. Empty for a black and white photograph.
  burnt                the share of the picture, in hundredths, that is nearly white in ours, less
                       that share in the photograph. Judges see ground like snow from about 2.

The top of the picture is left out where our sky stands, and so is the edge of the plate.
A photograph is no light meter: read half a stop as nothing, and one stop as worth a look.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

ACROSS = 40


def light(path, size):
    picture = Image.open(path).convert("RGB").resize(size, Image.BOX)
    return (np.asarray(picture).astype(float) / 255) ** 2.2


def white(path, keep):
    rows, columns = keep.shape
    picture = Image.open(path).convert("RGB").resize((columns * 8, rows * 8), Image.BOX)
    burnt = np.asarray(picture).min(axis=2) >= 225
    return 100 * burnt[np.kron(keep, np.ones((8, 8), bool))].mean()


def tones(folder):
    parts = Path(folder) / "parts"
    photo, scene = parts / "whole.photo.jpg", parts / "whole.scene.jpg"
    if not photo.exists() or not scene.exists():
        return None
    wide, high = Image.open(photo).size
    size = (ACROSS, max(8, round(ACROSS * high / wide)))
    a, b = light(photo, size), light(scene, size)
    weight = np.array([0.2126, 0.7152, 0.0722])
    la, lb = a @ weight, b @ weight
    keep = np.zeros(la.shape, bool)
    rows, columns = la.shape
    keep[round(rows * 0.08) : round(rows * 0.92), round(columns * 0.08) : round(columns * 0.92)] = True
    # Our sky: from the top down, for as long as a column stays pale and not warm.
    for x in range(columns):
        for y in range(rows):
            if lb[y, x] < 0.35 or b[y, x, 0] > b[y, x, 2] * 1.12:
                break
            keep[y, x] = False
    keep &= la > 0.004
    if keep.sum() < 60:
        return None
    low, high = np.quantile(la[keep], [1 / 3, 2 / 3])
    stops = np.log2((lb + 0.004) / (la + 0.004))
    third = {
        "pale": keep & (la >= high),
        "middle": keep & (la >= low) & (la < high),
        "dark": keep & (la < low),
    }
    result = {name: float(np.median(stops[mask])) for name, mask in third.items()}
    grey = np.median(np.abs(a[keep][:, 0] - a[keep][:, 2]) / (la[keep] + 0.004)) < 0.02
    pale = third["pale"]
    red = lambda picture: np.median(picture[pale][:, 0] / (picture[pale][:, 2] + 0.004))
    result["warmth"] = None if grey else float(red(b) / red(a))
    result["burnt"] = white(scene, keep) - white(photo, keep)
    return result


def main():
    found = [(Path(folder).name, tones(folder)) for folder in sys.argv[1:]]
    found = [(name, result) for name, result in found if result]
    found.sort(key=lambda entry: -abs(entry[1]["pale"]) - abs(entry[1]["dark"]) / 2)
    print(f"{'photo':<20}{'pale':>7}{'middle':>8}{'dark':>7}{'warmth':>8}{'burnt':>7}")
    for name, result in found:
        warmth = "" if result["warmth"] is None else f"{result['warmth']:.2f}"
        print(f"{name:<20}{result['pale']:>+7.1f}{result['middle']:>+8.1f}{result['dark']:>+7.1f}{warmth:>8}{result['burnt']:>+7.1f}")


if __name__ == "__main__":
    main()
