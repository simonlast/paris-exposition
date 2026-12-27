"""The faces of shop figures as Paris made them in 1925: broad even planes, a long
straight nose, a heavy smooth lid over a narrow eye, a tiny mouth. Drawn after
Therese Bonney's photographs of Siegel's figures (Smithsonian Libraries,
SIL-Bonney-MAN023, 024, 030, 036 and 044), which are measured and not copied.

A face is the distance from a standing axis for each direction and height, in
metres, in the frame of head_scan.py: x to the figure's left, y up from the eyes."""

import numpy as np

# How the four differ. Heights and widths in millimetres.
STYLES = {
    # MAN044, about 1925: the longest nose, eyes cast down.
    'suzy': dict(nose=20, tip=-37, wide=5.2, lid=4.6, socket=5.5, lips=3.4, cheek=0, chin=3.0),
    # MAN030, about 1927: rounder, a shorter nose, the eye further open.
    'worth': dict(nose=17, tip=-33, wide=6.0, lid=3.8, socket=4.0, lips=3.6, cheek=4.5, chin=1.2),
    # MAN036, about 1927, Siegel's "peau de peche": fuller lips, a softer socket.
    'peche': dict(nose=17.5, tip=-34, wide=6.6, lid=3.8, socket=4.6, lips=4.0, cheek=1.5, chin=4.2),
    # MAN023 and 024, about 1927: a narrow face with a thin nose.
    'madrid': dict(nose=18.5, tip=-36, wide=4.6, lid=4.2, socket=5.0, lips=3.6, cheek=-3.5, chin=3.0),
}  # fmt: skip


# The same in all, so that one paint serves them.
SLIT, MOUTH = 0.0062, 0.0136


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(q, power=2.0):
    return np.exp(-(np.abs(q) ** power))


def face(angle, y, side, style):
    """Radius for each angle (radians from the front) and height. `side` is the radius
    of the scanned head beside the face, for each height, where the new one joins it."""
    g = {k: v / 1000 for k, v in STYLES[style].items()}
    # The plain egg: brow, cheek and chin in one sweep.
    middle = np.interp(
        y,
        np.array([-110, -104, -98, -92, -84, -74, -62, -48, -32, -16, 0, 16, 32, 46, 60, 74]) / 1000,
        np.array([43, 51, 56.5, 59.5, 62, 64.5, 66.8, 69, 70.6, 72.8, 74.6, 76, 76.2, 75.4, 73.6, 68]) / 1000,
    )
    for _ in range(60):
        middle[:, 1:-1] = (middle[:, :-2] + 2 * middle[:, 1:-1] + middle[:, 2:]) / 4
    # The scan wears hair above the temples.
    side = -0.004 * np.logaddexp(-side / 0.004, -(0.0725 - 0.05 * np.maximum(y, 0)) / 0.004)
    t = np.abs(angle) / np.radians(66)
    r = middle + (side - middle) * step(0.1, 1, t)
    x = r * np.sin(angle)
    s = np.abs(x)
    r = r + g['cheek'] * bell((s - 0.036) / 0.017) * bell((y + 0.034) / 0.024)

    # Socket: hollow under the arch beside the nose, running out softly to the temple.
    arch = 0.0195 - 0.0105 * np.clip((s - 0.022) / 0.028, -1, 1.3) ** 2
    hollow = step(0.005, -0.009, y - arch) * bell((s - 0.024) / 0.017, 2.4) * step(-0.030, 0.004, y)
    r = r - g['socket'] * hollow
    # The lid is one smooth shell that grows out of the socket, drawn down over the eye.
    u = (s - 0.0305) / 0.0150
    oval = np.clip(1 - u**2, 0, 1)
    low = -0.0036 - 0.0010 * u - 0.0014 * u**2
    shell = bell(u / 0.98, 3) * step(0.0165, -0.002, y) * step(low - 0.0002, low + 0.0010, y)
    r = r + g['lid'] * shell
    # Below its edge the eye lies back in a narrow slit. No fold under it.
    slit = SLIT * oval**0.7
    under = step(low + 0.0003, low - 0.0006, y) * step(low - slit - 0.0022, low - slit + 0.0004, y)
    r = r - 0.0012 * under * step(0, 0.3, oval)

    # Nose: a straight ridge from the brow to the tip, with small wings.
    root, tip = 0.021, g['tip']
    down = np.clip((root - y) / (root - tip), 0, 1)
    ridge = 0.0055 + (g['nose'] - 0.0055) * down**0.9
    ridge = ridge * step(root + 0.024, root - 0.016, y) * step(tip - 0.0062, tip + 0.0012, y)
    wide = g['wide'] * (1 + 0.7 * bell((y - 0.024) / 0.015) + 0.25 * down**3)
    r = r + ridge * bell(s / wide / 1.25, 2.3)
    wing = bell((s - 0.0078) / 0.0034) * bell((y - tip - 0.0035) / 0.0052)
    r = r + 0.0042 * wing
    # A furrow down to the lip.
    r = r - 0.0007 * bell(s / 0.0026) * step(tip - 0.018, tip - 0.013, y) * step(tip - 0.005, tip - 0.009, y)

    # Mouth: a small bow over one round lower lip.
    m = MOUTH
    v = np.clip(s / m, 0, 1)
    line = -0.0612 + 0.0006 * v**2 - 0.0004 * bell(s / 0.003)
    top = 0.0050 * (1 - v**1.6) * (1 - 0.2 * bell(s / 0.0022))
    foot = 0.0062 * (1 - v**2.2)
    q = y - line
    upper = np.where(q > 0, np.clip(1 - (q / (top + 1e-5)) ** 2, 0, 1) ** 0.6, 0)
    lower = np.where(q <= 0, np.clip(1 - ((q + 0.42 * foot) / (0.62 * foot + 1e-5)) ** 2, 0, 1) ** 0.5, 0)
    inside = s < m
    r = r + inside * g['lips'] * (0.62 * upper + 0.8 * lower) * (1 - v**2) ** 0.5
    r = r + 0.0022 * bell(s / 0.021) * bell((y + 0.061) / 0.012)
    r = r - 0.0014 * bell(s / 0.013) * bell((y + 0.0745) / 0.0045)
    r = r + g['chin'] * bell(s / 0.015) * bell((y + 0.0885) / 0.0105)
    return r


def marks():
    """Where the paint goes, in millimetres: the eye between its lids, and the mouth."""
    u = np.linspace(-0.96, 0.96, 33)
    low = -3.6 - 1.0 * u - 1.4 * u**2
    v = np.linspace(-1, 1, 41)
    a = np.abs(v)
    line = -61.2 + 0.6 * a**2
    s = a * MOUTH * 1000
    return dict(
        eye=(30.5 + 15 * u, low, low - 1000 * SLIT * (1 - u**2) ** 0.7),
        mouth=(v * MOUTH * 1000, line + 5.0 * (1 - a**1.6) * (1 - 0.2 * bell(s / 2.2)), line, line - 6.2 * (1 - a**2.2)),
    )
