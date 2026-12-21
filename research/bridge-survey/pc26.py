"""PC26. Python 3, NumPy, SciPy. Fit image points, no image file required."""

import numpy as np
from scipy.optimize import least_squares

# 2x crop from (615,500) in 1500 x 1012. Near row left to right.
NEAR = [
    [52, 132],
    [80, 146],
    [96, 174],
    [130, 186],
    [145, 203],
    [180, 226],
    [197, 252],
    [233, 267],
    [250, 294],
    [292, 311],
    [310, 338],
    [359, 361],
    [372, 385],
    [414, 407],
    [441, 437],
    [494, 459],
    [509, 494],
    [566, 520],
    [590, 559],
    [647, 584],
    [676, 623],
    [734, 655],
]
FAR = [
    [278, 98],
    [315, 110],
    [333, 133],
    [357, 143],
    [385, 168],
    [422, 188],
    [435, 208],
    [479, 224],
    [497, 247],
    [540, 258],
    [560, 285],
    [608, 309],
    [636, 331],
    [679, 348],
    [699, 380],
    [754, 402],
    [779, 430],
    [830, 456],
    [858, 479],
    [925, 511],
    [951, 542],
    [1015, 575],
]
OBS = np.array([*NEAR, *FAR]) / 2 + [615, 500]


def project(camera, points):
    x, y, z, a, b, c, f = camera
    a, b, c = np.radians([a, b, c])
    front = [np.sin(a) * np.cos(b), np.sin(b), -np.cos(a) * np.cos(b)]
    side = np.array([np.cos(a), 0, np.sin(a)])
    up = np.cross(side, front)
    p = np.array(points) - [x, y, z]
    u = p @ side * f / (p @ front)
    v = p @ up * f / (p @ front)
    return np.stack(
        [750 + u * np.cos(c) + v * np.sin(c), 506 - v * np.cos(c) + u * np.sin(c)], -1
    )


def layout(d):
    return [
        [
            12.27 + (i // 2 - 10.5) * 0.907 + (0.3 if i % 2 else -0.3),
            2.57 - (i // 2 + 1) * 1.71 / 12 + 0.37,
            z,
        ]
        for z in [d, -d]
        for i in range(22)
    ]


def fit(d):
    # Approximate lens centre. A scale and orientation study only.
    base = np.array([25.0, 13.0, 20.0, -49.0, -23.0, 0.0, 1500.0, 1.7])
    free = d is None

    def err(v):
        r = project(v[:7], layout(v[7] if free else d)) - OBS
        return np.r_[r.ravel() / 3, (v - base) / [10, 7, 10, 35, 12, 1, 700, 0.6]]

    v = least_squares(err, base).x
    cam = v[:7]
    d = v[7] if free else d
    r = project(cam, layout(d)) - OBS
    rms = np.sqrt(np.mean(np.sum(r * r, axis=1)))
    print("half-spacing, RMS, roll", np.round([d, rms, v[5]], 3))
    return cam


if __name__ == "__main__":
    fit(2.21)
    fit(None)
    cam = fit(1.21)
    print("PC26 study camera", cam.round(3))
    # Excluded fittings. Native pixels, first near then far.
    tip = [[13.58, 2.37, 2.37], [13.58, 2.37, -2.37]]
    print("post errors", (project(cam, tip) - [[1002, 796], [1260, 727]]).round(2))
    for u, v in [[144, 177], [185, 197], [184, 229], [216, 240], [237, 250]]:

        def residual(xy):
            return project(cam, [*xy, 1.32]) - [u + 490, v + 430]

        print(
            "aperture",
            u + 490,
            v + 430,
            "xy",
            least_squares(residual, [4, 2]).x.round(3),
        )
