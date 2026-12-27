"""The carved slabs on the two pylons of Nancy, one form at a time.

Two photographs together give the shape. A46213S looks from the right and shows the right pylon
sharply. Plate LVII of the official report (CNAM-II-57) looks straight on, shows both, and shows
that the slab stands about 14 cm out of the wall: its middle shifts against its rim between the two.
A garland of leaves and fruit rolls from the wall up to the plain face. Over the bar the inner panel
is only a faint plait, under it discs, a rosette and leaves are cut less than a centimetre deep.

The left pylon has its large rosette below and its small disc above, the other way round from the
right. What the geraniums hide goes on in the plainest way.

  python tools/nancy_pylons.py out [--check picture.png]
  python tools/sculpture/panel.py out/right.npz public/sculpture/nancy-pylon-right --faces 60000
      --far 6000 --map 2048 --back 0.004 --whole
"""
import sys

import cv2
import numpy as np

S = 400  # cells to a metre
W, H = 976, 2080  # 2.44 by 5.2 m, from the head of the slab at 6.1 m down to its foot at 0.9 m
PROUD = 13.0  # cm from the wall to the plain face
BAND = 152  # width of the garland
PANEL = (256, 185, 720, 1860)
BAR = (905, 968)
Y, X = np.mgrid[:H, :W].astype(np.float32)


def blur(q, s):
    return cv2.GaussianBlur(np.float32(q), (0, 0), s)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def spline(points, n=60):
    """A smooth line through the points."""
    p = np.float32(points)
    p = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.r_[np.concatenate(out), p[-2:-1]]


def mask(line):
    m = np.zeros((H * 2, W * 2), np.uint8)
    cv2.fillPoly(m, [np.int32(np.round(line * 2))], 1)
    return m


def grown(masks, reach, gap=7):
    """Every form spreads until it meets its neighbours, so that no bare ground is left between."""
    near = np.full((H, W), 1e6, np.float32)
    second, whose = near.copy(), np.zeros((H, W), np.int32)
    for i, m in enumerate(masks):
        d = cv2.distanceTransform(np.uint8(1 - m[::2, ::2]), cv2.DIST_L2, 5)
        d = np.where(d == 0, -1.0 - i, d).astype(np.float32)  # later forms lie on earlier ones
        closer = d < near
        second = np.where(closer, near, np.minimum(second, d))
        whose[closer] = i
        near = np.minimum(near, d)
    free = (near < 0) | ((near < reach) & (second - near > gap))
    # A form keeps the shape traced for it wherever another lies on it.
    return [np.uint8((free & (whose == i)) | (m[::2, ::2] > 0)) for i, m in enumerate(masks)]


class Slab:
    def __init__(self, spread=0):
        self.h = np.zeros((H, W), np.float32)
        self.spread, self.seen, self.wide = spread, [], None

    def drawn(self, draw):
        """Draw once to see what lies where, then again with every form grown to its neighbours."""
        keep = self.h.copy()
        draw(self)
        self.wide, self.h = iter(grown(self.seen, self.spread)), keep
        draw(self)

    def pad(self, line, high, rim, alone=False):
        """A form that rises by high over a rim, with a full round edge."""
        m = mask(np.float32(line))
        if not alone and self.wide is None:
            self.seen.append(m)
        elif not alone:
            m = cv2.resize(next(self.wide), (W * 2, H * 2), interpolation=cv2.INTER_NEAREST)
            m = np.uint8(blur(m, 5) > 0.5)
        x, y, w, t = cv2.boundingRect(m)
        x0, y0, x1, y1 = max(x // 2 - 40, 0), max(y // 2 - 40, 0), (x + w) // 2 + 40, (y + t) // 2 + 40
        box = np.s_[y0:y1, x0:x1]
        old = self.h[box]
        d = cv2.distanceTransform(m[2 * y0 : 2 * y1, 2 * x0 : 2 * x1], cv2.DIST_L2, 5)
        d = cv2.resize(d, old.shape[::-1], interpolation=cv2.INTER_AREA) / 2
        f = high * np.sqrt(np.clip(1 - (1 - np.clip(d / rim, 0, 1)) ** 2, 0, 1))
        a = smooth(d / 1.6)
        self.h[box] = np.where(d > 0, old * (1 - a) + (blur(old, 14) + f) * a, old)

    def cut(self, points, wide, deep, ends=0.25, soft=1.0):
        """A chisel line, tapering to its ends, steep on both sides."""
        line = spline(points) if len(points) > 2 else np.linspace(*np.float32(points), 60)
        n = len(line)
        lo, hi = np.floor(line.min(0) - wide - 4).astype(int), np.ceil(line.max(0) + wide + 5).astype(int)
        x0, y0, x1, y1 = max(lo[0], 0), max(lo[1], 0), min(hi[0], W), min(hi[1], H)
        if x1 <= x0 or y1 <= y0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        gap = np.full(yy.shape, 9.0, np.float32)
        for i in range(n):
            t = i / (n - 1)
            r = max(wide / 2 * min(1, 0.25 + min(t, 1 - t) / max(ends, 1e-3)), 1.8)
            gap = np.minimum(gap, np.hypot(xx - line[i, 0], yy - line[i, 1]) / r)
        v = deep * np.clip(1 - gap, 0, 1) ** soft
        self.h[y0:y1, x0:x1] -= v

    def pit(self, x, y, r, deep):
        """A hollow where forms part: longer than wide, uneven, with sloping sides, never a drilled hole."""
        turn = (x * 7.3 + y * 3.1) % np.pi
        u, v = (X - x) * np.cos(turn) + (Y - y) * np.sin(turn), (Y - y) * np.cos(turn) - (X - x) * np.sin(turn)
        v = v + 0.35 * np.abs(u) ** 1.5 / r**0.5
        q = np.hypot(u / (1.5 * r), v / (0.7 * r))
        self.h -= deep * smooth(1.15 - q)


def circle(x, y, r, wave=0, lobes=1, turn=0.0):
    t = np.linspace(0, 2 * np.pi, 360, endpoint=False)
    q = r * (1 + wave * np.abs(np.cos((t * lobes) / 2 + turn)) - wave)
    return np.stack([x + q * np.cos(t), y + q * np.sin(t)], 1)


def leaf(s, tip, foot, wide, high, bend=0.0, ribs=5, cut=1.0, alone=False):
    """A broad pointed leaf with a spine and slanting ribs, as on the outer garland."""
    a, b = np.float32(tip), np.float32(foot)
    along = b - a
    n = np.float32([-along[1], along[0]])
    long = np.hypot(*along)
    n = n / long
    t = np.linspace(0, 1, 70)
    mid = a + along * t[:, None] + n * (bend * long * np.sin(np.pi * t))[:, None]
    half = wide / 2 * np.sin(np.pi * np.clip(t, 0, 1) ** 0.62) ** 0.65
    # The lobes of the edge.
    half = half * (1 - 0.10 * np.abs(np.sin(np.pi * ribs * t)))
    line = np.r_[mid + n * half[:, None], (mid - n * half[:, None])[::-1]]
    s.pad(line, high, max(wide * 0.30, 6), alone)
    s.cut(mid[3:62], 6, 0.7 * cut, 0.3)
    fine = round(ribs * 1.7)
    for i in range(1, fine + 1):
        k = int(66 * (i / (fine + 1)) ** 0.9)
        for side in (1, -1):
            start = mid[min(k + 7, 69)]
            end = mid[max(k - 3, 0)] + n * side * half[k] * 0.92
            middle = (start + end) / 2 + along / long * 3
            s.cut([start, middle, end], 5, 0.5 * cut, 0.35)


def under(s, places, run):
    """Small leaves that show between the large ones."""
    u = np.float32(run)
    v = np.float32([-u[1], u[0]])
    for i, p in enumerate(places):
        side = 1 if i % 2 else -1
        leaf(s, p + u * 78 + v * side * 26, p - u * 66 - v * side * 20, 78, 1.0, 0.08 * side, 5, 0.8, True)


def garland(s, at, flip):
    """One side of the garland, traced on the outer edge of A46213S. at turns a place across it into x."""
    P = lambda pts: [(at(x), y) for x, y in pts]  # noqa: E731
    # Leaves behind, fruit and flowers before them. Across runs from 0 at the plain face to 152 at the wall.
    for tip, foot, wide, bend, ribs in [
        ((128, 300), (40, 96), 130, -0.08, 7),
        ((40, 470), (120, 300), 90, 0.10, 5),
        ((112, 630), (30, 450), 128, -0.06, 6),
        ((30, 700), (100, 560), 80, 0.08, 4),
        ((132, 700), (92, 580), 60, -0.05, 4),
        ((60, 975), (20, 860), 60, 0.05, 4),
        ((134, 1235), (30, 975), 138, -0.08, 9),
        ((26, 1360), (120, 1235), 84, 0.10, 5),
        ((140, 1420), (60, 1290), 84, -0.06, 5),
        ((34, 1690), (100, 1540), 92, 0.05, 5),
        ((136, 1690), (84, 1560), 72, -0.05, 4),
        ((124, 2060), (36, 1860), 130, -0.08, 7),
        ((24, 2070), (60, 1960), 60, 0.05, 4),
    ]:
        a, b = P([tip, foot])
        leaf(s, a, b, wide, 1.3, bend * flip, ribs)
    for x, y, r, high in [
        (96, 330, 46, 3.4),
        (98, 60, 40, 3.2),
        (92, 785, 82, 4.2),
        (92, 1498, 62, 3.4),
        (92, 1775, 82, 4.2),
        (30, 398, 30, 2.6),
        (36, 1392, 32, 2.8),
    ]:
        cx = at(x)
        s.pad(circle(cx, y, r, 0.10, 7, 0.4), high * 0.6, r * 0.8)
        if r > 60:
            # A flower: petals folded over each other round its eye.
            for k in range(9):
                t = 2 * np.pi * (k / 9) + 0.3
                c, q = np.cos(t), np.sin(t)
                c2, q2 = np.cos(t + 0.35), np.sin(t + 0.35)
                s.cut([(cx + c * r * 0.34, y + q * r * 0.34), (cx + c * r * 0.68, y + q * r * 0.68), (cx + c2 * r * 0.97, y + q2 * r * 0.97)], 6, 0.7, 0.3)
            s.pad(circle(cx, y, r * 0.30), 0.6, r * 0.22, True)
        else:
            s.cut([(cx - r * 0.5, y + r * 0.5), (cx + r * 0.1, y + r * 0.2), (cx + r * 0.6, y - r * 0.35)], 5, 0.5, 0.35)
    # The hollows between them, where the plate has its dark spots.
    for x, y, r in [
        (32, 397, 9), (70, 208, 9), (142, 285, 9), (150, 357, 9), (147, 472, 11), (143, 545, 8), (108, 512, 7), (102, 566, 6),
        (118, 641, 6), (150, 712, 13), (78, 819, 9), (56, 885, 10), (143, 798, 9), (142, 857, 8), (22, 919, 8), (125, 928, 8),
        (17, 1040, 8), (150, 1110, 10), (52, 1386, 10), (120, 1346, 7), (102, 1495, 8), (90, 1556, 7), (122, 1628, 7),
        (148, 1690, 13), (145, 1776, 10), (78, 1809, 10), (36, 1839, 9), (140, 1840, 8), (40, 2010, 9),
    ]:  # fmt: skip
        s.pit(at(x), y, r, 0.17 * r)


def crown(s):
    """The garland along the head: long leaves that sweep to a flower off the middle."""
    for tip, foot, wide, bend in [
        ((300, 62), (110, 40), 78, 0.06),
        ((330, 40), (520, 92), 74, 0.10),
        ((640, 60), (500, 40), 74, -0.08),
        ((700, 84), (860, 40), 80, -0.06),
        ((440, 96), (330, 74), 50, 0.0),
    ]:
        leaf(s, tip, foot, wide, 1.3, bend, 5)
    for x, y, r in [(252, 78, 40), (620, 78, 36), (150, 92, 34), (450, 32, 28), (735, 84, 32)]:
        s.pad(circle(x, y, r, 0.1, 6), 1.9, r * 0.8)
        s.cut([(x - r * 0.6, y + r * 0.3), (x, y + r * 0.1), (x + r * 0.6, y - r * 0.4)], 5, 0.5, 0.35)
    for x, y, r in [(218, 82, 11), (300, 84, 8), (590, 104, 13), (540, 98, 8), (690, 90, 9), (690, 34, 9), (745, 56, 8), (258, 118, 7), (480, 112, 8)]:
        s.pit(x, y, r, 0.17 * r)


LOW = 0.22  # The panel is only scratched beside the garland.


def rosette(s, x, y, r):
    """A shallow dish in a ring, with a flower of seven petals round its eye."""
    ring = r * 0.10
    s.pad(circle(x, y, r), 0.3, 6)
    q = np.hypot(X - x, Y - y)
    s.h -= LOW * 1.5 * np.exp(-(((q - r) / 4.5) ** 2))
    s.h += np.where(q < r, LOW * 1.1 * np.sqrt(np.clip(1 - ((q - r * 0.86) / (ring * 1.6)) ** 2, 0, 1)), 0)
    s.h -= np.where(q < r * 0.7, 0.28 * smooth((r * 0.7 - q) / 10), 0)
    s.pad(circle(x, y, r * 0.66, 0.16, 7, 0.2), LOW * 1.6, r * 0.2, True)
    for k in range(7):
        t = 2 * np.pi * k / 7 + np.pi - 0.4 / 3.5
        s.cut([(x + np.cos(t) * r * 0.24, y + np.sin(t) * r * 0.24), (x + np.cos(t) * r * 0.62, y + np.sin(t) * r * 0.62)], 6, LOW * 1.1, 0.4)
    s.pad(circle(x, y, r * 0.2), LOW, r * 0.16, True)


def disc(s, x, y, r, rings, high=1.5):
    """A smooth boss in rings that open like a shell below it."""
    q = np.hypot(X - x, Y - y)
    s.pad(circle(x, y, r), LOW * high, r * 0.55, True)
    s.pad(circle(x, y, r + 12), 0.0, 9)
    s.h -= LOW * 1.2 * np.exp(-(((q - r) / 4) ** 2))
    for k, (a, wide) in enumerate(rings):
        turn = np.arctan2(Y - y, X - x)
        gap = np.abs(np.angle(np.exp(1j * (turn - np.pi / 2))))
        near = smooth((wide - gap) / 0.45)
        s.h -= LOW * (1.2 - 0.2 * k) * np.exp(-(((q - a) / 4) ** 2)) * near
        s.h += LOW * 0.5 * np.exp(-(((q - a + 13) / 8) ** 2)) * near


def pod(s, tip, foot, wide, bend=0.0):
    """A leaf laid flat, with a sharp edge and one fold."""
    a, b = np.float32(tip), np.float32(foot)
    along = b - a
    n = np.float32([-along[1], along[0]]) / np.hypot(*along)
    t = np.linspace(0, 1, 60)
    mid = a + along * t[:, None] + n * (bend * np.sin(np.pi * t))[:, None]
    half = wide / 2 * np.sin(np.pi * t**0.8) ** 0.8
    line = np.r_[mid + n * half[:, None], (mid - n * half[:, None])[::-1]]
    s.pad(line, LOW * 1.5, wide * 0.3)
    s.cut(mid[4:56], 5, LOW * 0.9, 0.35)


def across(x):
    """From the panel as A46213S shows it, 205 to 630, to its true width."""
    return PANEL[0] + (x - 205) * (PANEL[2] - PANEL[0]) / 425


def right_panel(s):
    c = across
    disc(s, c(312), 1082, 78, [(108, 2.6)])
    disc(s, c(533), 1070, 66, [(90, 2.2)], 1.2)
    pod(s, (c(372), 1190), (c(425), 1022), 50, -4)
    pod(s, (c(330), 1235), (c(218), 1110), 70, 8)
    pod(s, (c(300), 1390), (c(222), 1260), 74, -8)
    rosette(s, c(478), 1288, 150)
    pod(s, (c(405), 1540), (c(610), 1545), 118)
    pod(s, (c(382), 1545), (c(222), 1552), 108)
    s.cut([(c(262), 1432), (c(290), 1402), (c(322), 1482)], 8, LOW * 1.1, 0.3)
    disc(s, c(552), 1668, 78, [(98, 1.7), (128, 1.4), (160, 1.2)])
    pod(s, (c(400), 1590), (c(300), 1760), 92, 14)
    s.cut([(c(212), 1650), (c(228), 1700), (c(275), 1735), (c(330), 1775), (c(430), 1768), (c(470), 1736)], 9, LOW * 1.2, 0.2)
    s.cut([(c(214), 1800), (c(300), 1838), (c(420), 1826), (c(500), 1800)], 9, LOW * 1.1, 0.2)


def left_panel(s):
    c = across
    disc(s, c(290), 1062, 52, [(78, 2.8)])
    for k in range(5):
        t = 2 * np.pi * k / 5 + 0.3
        s.pit(c(290) + np.cos(t) * 34, 1062 + np.sin(t) * 34, 5, LOW)
    pod(s, (c(370), 1150), (c(560), 1030), 88, -10)
    pod(s, (c(425), 1240), (c(600), 1200), 70, 8)
    s.cut([(c(212), 1160), (c(280), 1166), (c(330), 1140)], 8, LOW * 1.1, 0.3)
    s.cut([(c(212), 1272), (c(290), 1250), (c(350), 1278), (c(420), 1330), (c(500), 1342), (c(618), 1284)], 10, LOW * 1.3, 0.15)
    disc(s, c(290), 1362, 72, [(96, 1.0)])
    pod(s, (c(420), 1400), (c(590), 1420), 84, 6)
    pod(s, (c(448), 1556), (c(600), 1556), 108)
    pod(s, (c(425), 1556), (c(262), 1558), 108)
    rosette(s, c(382), 1722, 146)
    pod(s, (c(545), 1690), (c(615), 1580), 60)
    s.cut([(c(500), 1762), (c(560), 1738), (c(612), 1690)], 9, LOW * 1.2, 0.25)
    s.cut([(c(205), 1590), (c(222), 1640), (c(242), 1682)], 8, LOW * 1.0, 0.3)
    s.cut([(c(540), 1830), (c(580), 1800), (c(622), 1786)], 8, LOW * 1.0, 0.3)


def border():
    """The plain face with the garland round it, the same on both pylons."""
    s = Slab(14)
    # The plain face, and the round of the garland down to the wall on all four sides.
    d = np.minimum(np.minimum(X, W - 1 - X), np.minimum(Y, H - 1 - Y))
    roll = np.clip(d / BAND, 0, 1)
    s.h = np.float32(PROUD * np.sqrt(np.clip(1 - (1 - np.clip(roll * 1.12 + 0.03, 0, 1)) ** 2.4, 0, 1)))
    base = s.h.copy()
    # On the right pylon the outer edge is at the right. The other edge has the same eyes at the same height.
    outer = lambda x: W - 1 - BAND + x  # noqa: E731
    under(s, [(outer(x), y) for y in range(60, H + 60, 118) for x in (30, 122)], (0, 1))
    s.drawn(lambda t: garland(t, outer, 1))
    top = np.where(X < W / 2, s.h[:, ::-1], s.h)
    head = Slab(14)
    head.h = base.copy()
    under(head, [(x, y) for x in range(60, W, 124) for y in (36, 116)], (1, 0))
    head.drawn(crown)
    s.h = head.h
    # The two meet on a mitre.
    m = smooth((np.minimum(X, W - 1 - X) - Y) / 24 + 0.5) * (Y < BAND + 20)
    s.h = s.h * m + top * (1 - m)
    band = np.clip((BAND - d) / 1.0, 0, 1)
    s.h = base * (1 - band) + s.h * band
    # In the plate the garland is hardly darker in its hollows than the plain face: worn, shallow work.
    more = s.h - base
    broad = blur(more, 16)
    s.h = base + 0.55 * broad + 0.38 * (more - broad)
    s.h -= 0.8 * np.exp(-(((d - BAND) / 4) ** 2))
    # Fine lines on the plain face: one beside the garland, and a second up both sides.
    aside = np.minimum(X, W - 1 - X) - BAND
    s.h -= 0.35 * np.exp(-(((d - BAND - 15) / 2.6) ** 2))
    s.h -= 0.35 * np.exp(-(((aside - 42) / 2.6) ** 2)) * smooth((d - BAND - 15) / 3)

    return s.h, d


def carve(side, plain, d):
    s = Slab()
    s.h = plain.copy()
    x0, y0, x1, y1 = PANEL
    for top_, foot in ((y0, BAR[0]), (BAR[1], y1)):
        inner = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - top_, foot - Y))
        s.h -= 0.6 * smooth(inner / 4)
    # The faint plait of the upper panel, in three fields.
    for lo, hi in ((200, 415), (430, 660), (675, 895)):
        run = (X + 0.62 * Y) / 23
        weave = 0.20 * np.abs(np.sin(run)) + 0.13 * np.sin((X - 1.5 * Y) / 60)
        inside = np.minimum(np.minimum(X - x0 - 14, x1 - 14 - X), np.minimum(Y - lo, hi - Y))
        s.h += weave * smooth(inside / 26)
    keep = s.h.copy()
    inner_ = Slab(13)
    inner_.h = s.h
    inner_.drawn(right_panel if side == 'right' else left_panel)
    s.h = inner_.h
    inner = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - BAR[1], y1 - Y))
    a = smooth((inner - 1) / 5)
    h = keep * (1 - a) + s.h * a

    h = np.maximum(h, 0.0) / 100
    h = cv2.bilateralFilter(np.float32(h), 7, 0.004, 1.6)
    h = 0.55 * h + 0.45 * blur(h, 1.0)
    rng = np.random.default_rng(46213 + (side == 'left'))
    for size, high in ((1.4, 0.00015), (6, 0.0004), (22, 0.0010)):
        g = blur(rng.standard_normal((H, W)), size)
        h = h + np.float32(high * g / g.std())
    # Dust and weather settle in the hollows.
    low = np.clip((blur(h, 9) - h) * 60, 0, 1)
    colour = np.uint8(np.clip(np.float32((193, 202, 209)) * (1 - 0.22 * low)[..., None], 0, 255))
    return h, colour


def look(h, lamp=(0.55, 0.62, 0.56)):
    gy, gx = np.gradient(h * S)
    n = np.stack([-gx, gy, np.ones_like(h)], 2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.float32(lamp)
    lit = np.clip(n @ (l / np.linalg.norm(l)), 0, 1) * np.clip(1 + 9 * (h - blur(h, 14)), 0.4, 1.1)
    return np.uint8(np.clip(50 + 190 * lit, 0, 255))


if __name__ == '__main__':
    out = sys.argv[1]
    shown = []
    face = border()
    for side in ('right', 'left'):
        h, colour = carve(side, *face)
        shown.append(look(h))
        np.savez(f'{out}/{side}.npz', h=h, metres=W / S, mask=np.ones((H, W), np.uint8), colour=colour)
    if '--check' in sys.argv:
        cv2.imwrite(sys.argv[-1], np.hstack(shown))
