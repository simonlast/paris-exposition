"""Retrospective check on the two rows of pots in Rol 751. Python + NumPy."""

import numpy as np

# 751 camera clip matrix times blue boat transform times translation (+3, 0, 0).
# Fixed to the registration at the time of the study. Three.js elements are column major.
M = (
    np.array(
        [
            1.784951984,
            0.142349528,
            0.461602373,
            0.461558061,
            -0.085800777,
            2.763439876,
            -0.007757573,
            -0.007756829,
            0.929485677,
            -0.018270087,
            -0.887161252,
            -0.887076089,
            -34.235567122,
            -25.942150800,
            23.442641268,
            23.680379363,
        ]
    )
    .reshape(4, 4)
    .T
)

# Hand-picked foliage centres. 1325 × 300 half-size crop of (0,5100)-(2650,5700).
# From the bow to the cabin, 2 per tread. The far row loses the very last one.
near = [
    (1249, 106),
    (1155, 127),
    (1110, 101),
    (1014, 122),
    (970, 105),
    (867, 125),
    (825, 105),
    (720, 129),
    (670, 110),
    (566, 132),
    (517, 111),
    (408, 133),
    (354, 113),
    (241, 135),
    (193, 116),
    (75, 134),
]
far = [
    (1131, 18),
    (1043, 28),
    (1002, 16),
    (908, 35),
    (870, 21),
    (774, 34),
    (733, 21),
    (634, 37),
    (595, 20),
    (490, 38),
    (445, 21),
    (342, 40),
    (301, 21),
    (199, 39),
    (149, 28),
]


def intercept(u, v, z):
    ndc = np.array([u / 4235 - 1, 1 - v / 3083.5])
    a = M[:2] - ndc[:, None] * M[3]
    return np.linalg.solve(a[:, :2], -a[:, 2] * z - a[:, 3])


def fit(points, z, omit=-1):
    xy = np.array([intercept(u * 2, v * 2 + 5100, z) for u, v in points])
    i = np.arange(len(xy))
    rows = np.c_[i // 2 + 1, 1 - 2 * (i % 2), np.ones(len(i))]
    keep = i // 2 != omit
    slope = np.linalg.lstsq(rows[keep], xy[keep], rcond=None)[0][0]
    return -slope[0], slope[1], xy


def halfwidth(omit=-1):
    # Linear in z for a fixed ray and constant-z reference plane.
    def gap(d):
        return fit(near, d, omit)[0] - fit(far, -d, omit)[0]

    return gap(0) / (gap(0) - gap(1))


if __name__ == "__main__":
    print(
        "half spacing / pitch near far / rise near far / mean dx dy far minus near [m]"
    )
    for d in [2.21, 1.21, halfwidth()]:
        p, r, xy = fit(near, d)
        q, s, uv = fit(far, -d)
        delta = uv - xy[: len(far)]
        print(np.round([d, p, q, r, s, *delta.mean(0)], 4))
    loo = [halfwidth(i) for i in range(8)]
    print("omit one tier, min/max", np.round([min(loo), max(loo)], 3))
    # Existing Rol nosing controls (native), last tread first.
    nose = [
        (2555, 5437),
        (2280, 5442),
        (1997, 5446),
        (1705, 5449),
        (1404, 5455),
        (1095, 5461),
        (774, 5466),
        (440, 5470),
    ]
    for lip in [1.35, 1.43]:
        xy = [intercept(u, v, lip) for u, v in nose]
        slope, end = np.polyfit(np.arange(8), xy, 1)
        print(
            "lip / dx dy / lowest x y / landing y / deck y assuming 12 equal rises",
            np.round([lip, *slope, *end, end[1] - slope[1], end[1] + 11 * slope[1]], 4),
        )
