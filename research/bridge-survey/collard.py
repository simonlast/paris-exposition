"""Recover height above spring from Collard PH2641, no posed objects."""

import numpy as np
from scipy.optimize import least_squares

# x native, y native minus 1590, 6096x4558 Paris Musees PH2641.
# Read from left to right, pick near arch intrados edge above the shadow.
# Absolute origin in plan and sign of camera are unnecessary for this section.
xc = np.array([1933, 3116, 4228])
charts = [
    np.array(p)
    for p in [
        [
            (774, 294),
            (850, 266),
            (950, 236),
            (1020, 221),
            (1193, 199),
            (1270, 197),
            (1375, 199),
            (1448, 204),
            (1580, 223),
            (1646, 238),
            (1712, 257),
            (1778, 281),
            (1848, 310),
        ],
        [
            (2015, 310),
            (2070, 278),
            (2130, 254),
            (2190, 232),
            (2250, 215),
            (2330, 197),
            (2396, 188),
            (2462, 182),
            (2528, 181),
            (2594, 185),
            (2660, 192),
            (2726, 204),
            (2792, 220),
            (2858, 241),
            (2924, 267),
            (2990, 298),
            (3039, 324),
        ],
        [
            (3195, 322),
            (3236, 302),
            (3270, 285),
            (3303, 272),
            (3369, 248),
            (3435, 230),
            (3501, 217),
            (3567, 207),
            (3633, 204),
            (3699, 204),
            (3765, 209),
            (3831, 220),
            (3897, 235),
            (3963, 255),
            (4050, 294),
            (4149, 343),
        ],
        [
            (4310, 348),
            (4370, 323),
            (4440, 299),
            (4520, 280),
            (4602, 266),
            (4668, 261),
            (4734, 260),
            (4800, 262),
            (4866, 269),
            (4932, 280),
            (4998, 295),
            (5064, 315),
            (5130, 341),
            (5169, 364),
        ],
    ]
]


def fit(rise=3.1, inner=4.1, span=31.60, so=31.86, ratio=None, skip=(), printout=True):
    # station 0 at centre pier, horizontal positive to right
    A, B = (36.25 + (36.25 - span) / 2), 18.125
    cx = np.array([-A - so / 2, -B, B, A + so / 2])
    h = np.array([rise, inner, inner, rise])
    w = np.array([so, span, span, so]) / 2
    R = (h * h + w * w) / (2 * h)

    def inverse(p, x, y):
        X0, Y0, s, k, v, t, b = p
        D = x - X0
        U = y - Y0
        # x = X0 + (s*T + t*e)/(1 + b*T)
        # y = Y0 + (v*T - k*e)/(1 + b*T)
        T = (D + t * U / k) / (s - b * D + t * (v - b * U) / k)
        e = ((v - b * U) * T - U) / k
        return np.array([T, e])

    def expand(p):
        return np.insert(p, 3, p[2] * ratio) if ratio else p

    def errors(p):
        p = expand(p)
        X0, _Y0, s, k, _v, t, b = p
        ans = []
        for i, a in enumerate(charts):
            if i in skip:
                continue
            T, e = inverse(p, *a.T)
            err = (np.hypot(T - cx[i], e - h[i] + R[i]) - R[i]) * k / (1 + b * T)
            ans.extend(err)
        T = np.array([-36.25, 0, 36.25])
        ans.extend((X0 + (s * T + t * 2) / (1 + b * T) - xc) * 0.8)
        ans.append(t * 2)

        return np.array(ans)

    p0 = [3115, 326, 31.5, 31.5, 0.55, 0, 0.0009]
    if ratio:
        p0.pop(3)
    p = expand(least_squares(errors, p0, loss="soft_l1", f_scale=2.0, x_scale="jac").x)
    er = []
    # Finite arc nearest-point check in native pixels.
    from scipy.spatial import cKDTree

    for i, ar in enumerate(charts):
        T = np.linspace(cx[i] - w[i], cx[i] + w[i], 4097)
        e = h[i] - R[i] + np.sqrt(R[i] ** 2 - (T - cx[i]) ** 2)
        X0, Y0, s, k, v, t, b = p
        edge = np.c_[
            X0 + (s * T + t * e) / (1 + b * T), Y0 + (v * T - k * e) / (1 + b * T)
        ]
        er.append(cKDTree(edge).query(ar)[0])
    # guard normal rail heights above spring retained at each end of wall blocks
    u = np.array(
        [
            820,
            1140,
            1520,
            1810,
            2090,
            2500,
            2930,
            3240,
            3600,
            3980,
            4350,
            4670,
            5000,
            5150,
        ]
    )
    v = np.array([98, 98, 96, 94, 92, 89, 91, 96, 105, 121, 142, 156, 174, 185])
    bottom = np.array(
        [135, 134, 132, 130, 128, 125, 126, 130, 139, 154, 173, 187, 202, 211]
    )
    T, g = inverse(p, u, v)
    _, deck = inverse(p, u, bottom)
    ht = np.array([T, g - 5.44, deck - 5.44, g - deck]).T
    if printout:
        print("x0 y0 sx sy v t b", p.round(5))
        print("station, rail top, base and vertical difference", ht.round(2), sep="\n")
        print(
            "per span finite-arc RMS pixels",
            np.round([np.mean(e * e) ** 0.5 for e in er], 2),
        )
    mid = ht[6:8, 1:].mean(axis=0)
    return np.r_[p[2], p[3], np.mean(np.concatenate(er) ** 2) ** 0.5, mid]


if __name__ == "__main__":
    fit()
    print("outer rise, vertical scale restraint, sx sy err_rms top base depth")
    for rise in [3.1, 3.338]:
        for ratio in [None, 1.0, 1.02, 1.04]:
            print(rise, ratio, fit(rise, ratio=ratio, printout=False).round(2))
    print("leave out one span, test all 60 points")
    for i in range(4):
        print(i, fit(skip=(i,), printout=False).round(2))
