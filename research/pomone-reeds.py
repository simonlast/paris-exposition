"""M85. Compare registered coping and corner sections in raw drum crops.
Use from the project root with the raw crop directory as each argument.
"""

import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import find_peaks


@lru_cache(12)
def image(photo, directory):
    if not directory:
        path = Path("public/photos/full") / f"{photo}.jpg"
        x, y = 0, 0
    else:
        path = Path(directory) / f"{photo}-drum.png"
        x, y = (670, 230) if photo == "A47152S" else (65, 135)
    with Image.open(path) as source:
        return np.asarray(source.convert("L"), float), x, y


def corner(photo, directory, x, y, h):
    im, x0, y0 = image(photo, directory)
    small = im[y - y0 : y + h - y0, x - x0 : x + 100 - x0]
    values = gaussian_filter1d(np.median(small, axis=0), 0.8)
    index = find_peaks(-values, prominence=7, distance=3)[0]
    print(photo, "joint", [(int(x + j), round(float(values[j]))) for j in index])


def coping(photo, directory, x, y, xx, yy):
    im, x0, y0 = image(photo, directory)
    xs = np.arange(x, xx)
    ys = y + (yy - y) * (xs - x) / (xx - x)
    xx, yy = np.broadcast_arrays(xs - x0, ys - y0 + np.arange(-26, 31)[:, None])
    t = map_coordinates(im, [yy, xx], order=1)
    values = gaussian_filter1d(np.median(t, axis=1), 0.7)
    crest = values[:10].mean()
    field = values[-12:].mean()
    low = values[11:39].min()
    print(photo, "cap", *(round(float(v), 3) for v in (crest, low, field, low / field)))


def front(photo, directory=""):
    # Translations to the second exposure are local, not a full lens fit.
    dx, dy = (-9, 5) if photo == "A47153S" else (0, 0)
    corner(photo, directory, 933 + dx, 445 + dy, 66)
    corner(photo, directory, 1486 + dx, 397 + dy, 74)
    coping(photo, directory, 1090, 401 + dy, 1440, 371 + dy)


def garden(photo, directory=""):
    dx, dy = (12, -6) if photo == "A45588S" else (0, 0)
    corner(photo, directory, 604 + dx, 303 + dy, 54)
    corner(photo, directory, 925 + dx, 333 + dy, 43)
    coping(photo, directory, 305 + dx, 352 + dy, 532 + dx, 305 + dy)
    coping(photo, directory, 742 + dx, 290 + dy, 909 + dx, 313 + dy)


if __name__ == "__main__":
    print("Joint = x, trough. Cap = crest, trough, field, trough/field (encoded luma)")
    front("A47152S")
    front("A47153S")
    garden("A45587S")
    garden("A45588S")
    for x, y, h in [(1120, 520, 50), (1420, 494, 67), (1540, 517, 42)]:
        corner("A47096S", "", x, y, h)
    coping("A47096S", "", 1260, 497, 1419, 486)
    for directory in sys.argv[1:]:
        print(directory)
        front("A47152S", directory)
        garden("A45587S", directory)
