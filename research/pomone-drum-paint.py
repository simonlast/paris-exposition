"""October clerestory repeat. Pass one or more native A47152S-drum.png paths."""

import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

# Project from the corners of the fitted front plane at z=5.18 m.
corners = (
    (-2.9, 12.2, 974.748, 407.129),
    (-2.9, 11.53, 974.764, 474.338),
    (2.9, 12.2, 1555.474, 363.264),
    (2.9, 11.53, 1555.459, 433.258),
)
rows, axis = [], []
for u, v, x, y in corners:
    rows.extend(
        [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
    )
    axis.extend([x, y])
P = np.r_[np.linalg.solve(rows, axis), 1].reshape((3, 3))


def projection(u, v):
    a, b, c = np.einsum("ij,j...->i...", P, np.stack(np.broadcast_arrays(u, v, 1)))
    return a / c, b / c


def chart(path, scan=None):
    image = np.asarray(Image.open(path).convert("L"), float)
    if scan is None:
        assert image.shape == (411, 1190)
    detail = gaussian_filter(image, 1.12) - gaussian_filter(image, 4.8)
    d, r = np.mgrid[11:56:0.5, 0:225:0.5]
    for j in (-1, 0):
        x, y = projection(0.125 + 2.425 * j + r / 100, 12.2 - d / 100)
        if scan == 53:
            x, y = x - 9 + 0.0015 * (x - 930), y + 5 - 0.0011 * (x - 930)
        elif scan is None:
            x, y = x - 670, y - 230
        yield map_coordinates(detail, [y, x], order=1)


def report(paths):
    sources = [
        list(chart(Path("public/photos/full") / f"A471{n}S.jpg", n)) for n in (52, 53)
    ]
    print("image copy    r52    r53      SD    marks    gaps")
    for name, bands in [("52", sources[0]), ("53", sources[1])] + [
        (s, chart(s)) for s in paths
    ]:
        for i, a in enumerate(bands):

            def picks(offset, count, a=a):
                return np.mean(
                    [
                        a[
                            round(2 * (7.5 + 2.1 * (j + offset))),
                            round(2 * (129 + 11.6 * (j + offset))),
                        ]
                        for j in range(count)
                    ]
                )

            print(
                name,
                "LR"[i],
                *np.round(
                    [
                        *(np.corrcoef(a.ravel(), s[i].ravel())[0, 1] for s in sources),
                        a.std(),
                        picks(0, 5),
                        picks(0.5, 4),
                    ],
                    3,
                ),
            )


if __name__ == "__main__":
    report(sys.argv[1:])
