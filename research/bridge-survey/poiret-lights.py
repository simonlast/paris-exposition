"""Check PC26 light return width on the 1500 × 1012 study source.
Uses pc26.py beside this file. No image required unless a path is supplied."""

from pc26 import fit, project
import numpy as np
import sys

cam = fit(1.21)
if len(sys.argv) > 1:
    from PIL import Image

    img = np.asarray(Image.open(sys.argv[1]).convert("L"))
    assert img.shape == (1012, 1500)
    # Bounds avoid the sloping edges of the lower and upper members.
    rows = img[630:641, 648:662].astype(float)
    for fraction in [0.4, 0.5, 0.6]:
        widths = []
        for row in rows:
            level = np.median(np.r_[row[:3], row[-3:]])
            i = int(np.argmax(row))
            threshold = level + fraction * (row[i] - level)

            def edge(inc):
                j = i
                while row[j] > threshold:
                    j += inc
                return j - (row[j] - threshold) / (row[j] - row[j - inc]) * inc

            widths.append(edge(1) - edge(-1))
        print(
            "PC26 width at",
            fraction,
            "median, quartiles",
            np.round(np.percentile(widths, [50, 25, 75]), 2),
        )
for d in [0, 0.044, 0.0505, 0.056, 0.09, 0.12]:
    z = 1.348
    # Back edge of right-hand jamb face and front edge of left.
    a, b = project(cam, [[3.164, 1.78, z], [3.212, 1.78, z - d]])
    print("reveal mm", round(1000 * d, 1), "apparent width", round(b[0] - a[0], 2))
