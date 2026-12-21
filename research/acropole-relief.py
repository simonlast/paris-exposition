"""Compare A47195-cast.png captures from node tools/compare.mjs --raw.
Report gradient correlation and bidirectional proximity of the strongest
16% of edges at two blur scales, with the same four corner picks each run.
"""

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel, distance_transform_edt
from sys import argv

a = np.asarray(
    Image.open("public/photos/full/A47195.jpg").crop((295, 16, 1225, 616)).convert("L")
).astype(float)


def cast(path):
    with Image.open(path) as image:
        if image.size != (930, 600):
            raise ValueError("Expected native A47195-cast.png crop")
        return np.asarray(image.convert("L"), float)


src = [(373, 94), (373, 577), (1142, 561), (1142, 77)]
ref = [(375, 83), (374, 568), (1150, 564), (1150, 75)]


def rect(im, pts):
    p = tuple(b[i] - [295, 16][i] for b in pts for i in [0, 1])
    return np.asarray(
        Image.fromarray(im.astype("float32")).transform(
            (770, 481), Image.Transform.QUAD, p, Image.Resampling.BICUBIC
        )
    )


def metrics(a, b, m, g):
    def grad(x):
        f = gaussian_filter(x, g)
        return np.hypot(sobel(f, axis=0), sobel(f, axis=1))

    A, B = grad(a), grad(b)
    rho = np.corrcoef(A[m], B[m])[0, 1]

    def peak(V):
        return (V >= np.quantile(V[m], 0.84)) & m

    def cmp(P, Q):
        return 100 * (distance_transform_edt(~Q)[P] < 4).mean()

    s, t = cmp(peak(A), peak(B)), cmp(peak(B), peak(A))
    return round(float(rho), 3), round(float(s + t) * 0.5, 1)


for raw in (True, False):
    A = a if raw else rect(a, src)
    y, x = np.ogrid[: A.shape[0], : A.shape[1]]
    m = (
        (x > 95) & (x < 836) & (y > 140) & (y < 543)
        if raw
        else (x > 16) & (x < 754) & (y > 73) & (y < 465)
    )
    for c in argv[1:]:
        B = cast(c) if raw else rect(cast(c), ref)
        print(
            "native" if raw else "rectified",
            c,
            *[metrics(A, B, m, g) for g in (2.0, 4.0)],
        )
