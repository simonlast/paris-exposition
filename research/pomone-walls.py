"""Compare the distribution of oblique marks on wall fields at A47152S scale.

From the project root, pass A47152S-walls.png crops from compare.mjs --raw.
Sample only the interiors of corresponding surfaces. The photographs are
separate exposures. Each has a separate, fixed crop in native coordinates.
Do not compare the absolute strengths of window or wall boundaries.
"""

import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as smooth

# x, y, right, bottom in the 1860 x 1000 chart at x380 y505.
# Sample common chart areas well inside the corresponding panels.
fields = {
    "west breast": (151, 677, 277, 752),
    "east breast": (1250, 651, 1404, 746),
    "west bevel": (346, 492, 421, 935),
    "east bevel": (1151, 452, 1191, 929),
    "east outer": (1500, 444, 1542, 928),
    "side return": (1634, 555, 1700, 912),
    "upper west": (392, 241, 448, 305),
    "upper east": (1168, 208, 1214, 248),
}


def panels(paths):
    # Keep the fixed interiors clear of the adjacent sill, jamb and crest.
    # The second exposure shifts by different amounts across the building.
    for side, x, y, w, h, u, v in [
        ("west", 531, 1182, 118, 75, -9, 6),
        ("east", 1630, 1156, 154, 95, -7, 4),
    ]:

        def sample(path, dx, dy, box=(x, y, w, h)):
            left, top, width, height = box
            a, b = left + dx, top + dy
            with Image.open(path) as image:
                crop = image.convert("L").crop(
                    (a - 8, b - 8, a + width + 8, b + height + 8)
                )
            values = np.asarray(crop, float)
            band = smooth(values, 1.35) - smooth(values, 5.2)
            dy, dx = np.gradient(band)
            core = np.s_[8:-8, 8:-8]
            diag = 2 * smooth(dx * dy, 2.6)
            q95 = np.percentile(
                (abs(diag) / np.sqrt(smooth(dx * dx + dy * dy, 2.6) + 1e-8))[core], 95
            )
            return band[core].ravel(), q95

        a, q = sample("public/photos/full/A47152S.jpg", 0, 0)
        b, r = sample("research/photographs/full/A47153S.jpg", u, v)
        print(
            f"{side} reference q95 {q:.2f} / {r:.2f}, correlation {np.corrcoef(a, b)[0, 1]:.3f}"
        )
        for path in paths:
            p, t = sample(path, -380, -505)
            print(
                f"{side} {path} q95 {t:.2f} 52/53 correlation {np.corrcoef(a, p)[0, 1]:.3f} / {np.corrcoef(b, p)[0, 1]:.3f}"
            )


def report(path, offset=None):
    image = Image.open(path).convert("RGB")
    if offset:
        x, y = offset
        image = image.crop((x, y, x + 1860, y + 1000))
    assert image.size == (1860, 1000)
    rgb = np.asarray(image, float)
    a = np.asarray(image.convert("L"), float)
    # Separate local colour from density. Compare red minus blue to
    # nearby stone in the darkest 8% of band-pass detail. High readings
    # signal overly vivid warm pigment. Grain can bias weak fields and
    # historic colour response is unknown, so this is only a diagnostic.
    warmth = rgb[:, :, 0] - rgb[:, :, 2]
    warmth = smooth(warmth, 1.35) - smooth(warmth, 5.2)
    # Isolate local detail and suppress grain, stucco and broad illumination.
    band = smooth(a, 1.35) - smooth(a, 5.2)
    dy, dx = np.gradient(band)
    # A structure tensor gives a strong response only to coherent oblique
    # contours. Flat areas, random grain and straight mullions score low.
    diag = 2 * smooth(dx * dy, 2.6)
    energy = smooth(dx * dx + dy * dy, 2.6)
    value = np.abs(diag) / np.sqrt(energy + 1e-8)
    print(path, "      q75 q95   percent above .30,.55,.80   slope   R-B")
    for label, (x, y, r, b) in fields.items():
        w = np.s_[y:b, x:r]
        values = value[w]
        balance = np.sum(diag[w]) / max(1e-6, np.sum(np.abs(diag[w])))
        quantiles = np.percentile(values, [75, 95])
        shares = [100 * np.mean(values > t) for t in (0.30, 0.55, 0.80)]
        marks = band[w] <= np.percentile(band[w], 8)
        local = np.median(warmth[w][marks])
        print(
            f"{label:14}", *[f"{n:6.2f}" for n in (*quantiles, *shares, balance, local)]
        )


if __name__ == "__main__":
    report("public/photos/full/A47152S.jpg", (380, 505))
    report("research/photographs/full/A47153S.jpg", (380, 505))
    for p in sys.argv[1:]:
        report(p)
    panels(sys.argv[1:])
