"""Draw the patterned brickwork of the west shops gallery and its end pavilion.

Every motif is laid out in metres as read from A45551 and A45506, squared up
with the cameras of src/archive/surveys/esplanadeSurvey.ts: the plates resolve the pattern but
not single bricks, so the bricks are drawn here at the size the pattern sets.
Writes public/south/brick.webp and src/places/south/brickAtlas.json.

    python tools/brick_facade.py
"""
import json
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PPM, AA = 150, 3
CREAM, BROWN, OCHRE, BLACK, GILT = (224, 209, 176), (108, 79, 54), (196, 160, 110), (46, 40, 35), (230, 215, 180)
rng = np.random.default_rng(1925)


class Wall:
    """Canvas in metres: u to the right, y up."""

    def __init__(self, w, y0, y1):
        self.w, self.y0, self.y1, self.s = w, y0, y1, PPM * AA
        self.im = np.zeros((round((y1 - y0) * self.s), round(w * self.s), 3), np.uint8)
        self.im[:] = CREAM

    def at(self, u, y):
        return round(u * self.s), round((self.y1 - y) * self.s)

    def rect(self, u0, u1, y0, y1, c):
        cv2.rectangle(self.im, self.at(u0, y1), self.at(u1, y0), c, -1)

    def brick(self, u, y, w, h, c, turn=0.0):
        """One brick about its middle, each a little different in tone."""
        k = rng.normal(1, .09)
        box = cv2.boxPoints(((u * self.s, (self.y1 - y) * self.s), (w * self.s, h * self.s), -np.degrees(turn)))
        cv2.fillConvexPoly(self.im, np.int32(box), tuple(float(np.clip(v * k, 0, 255)) for v in c), cv2.LINE_AA)

    def courses(self, u0, u1, y0, y1, c, long=.22, high=.065, spread=.07):
        """Plain running bond with pale joints."""
        self.rect(u0, u1, y0, y1, tuple(v * .8 for v in c))
        row, y = 0, y0
        while y < y1 - .01:
            top = min(y + high, y1)
            u = u0 - (row % 2) * long / 2
            while u < u1:
                a, b = max(u, u0), min(u + long, u1)
                if b - a > .02:
                    k = rng.normal(1, spread)
                    p, q = self.at(a + .004, top - .004), self.at(b - .004, y + .004)
                    cv2.rectangle(self.im, p, q, tuple(float(np.clip(v * k, 0, 255)) for v in c), -1)
                u += long
            y, row = y + high, row + 1

    def dashes(self, u0, u1, y, step=.1, w=.07, h=.05, c=BROWN):
        n = max(1, round((u1 - u0) / step))
        for i in range(n): self.brick(u0 + (i + .5) * (u1 - u0) / n, y, w, h, c)

    def ring(self, u, y, r, n, w, h, c=BROWN, phase=0.0):
        for i in range(n):
            a = phase + 2 * np.pi * i / n
            self.brick(u + r * np.cos(a), y + r * np.sin(a), w, h, c, a + np.pi / 2)

    def rose(self, u, y, r):
        """Rings of headers round a pale stud."""
        cv2.circle(self.im, self.at(u, y), round(r * 1.08 * self.s), CREAM, -1, cv2.LINE_AA)
        self.ring(u, y, r * .95, 22 if r > .3 else 14, .088 if r > .3 else .07, .062 if r > .3 else .05)
        if r > .3: self.ring(u, y, r * .66, 14, .1, .045, OCHRE, .2)
        self.ring(u, y, r * .5, 10 if r > .3 else 8, r * .22, .045, BROWN, .3)
        self.ring(u, y, r * .22, 6, r * .2, .04, BROWN)
        cv2.circle(self.im, self.at(u, y), round(.032 * self.s), GILT, -1, cv2.LINE_AA)

    def chain(self, u0, u1, y):
        """A string of dark lozenges between two thin lines."""
        n = max(1, round((u1 - u0) / .115))
        for i in range(n):
            u = u0 + (i + .5) * (u1 - u0) / n
            self.brick(u, y, .072, .072, BROWN, np.pi / 4 if i % 2 else 0)

    def field(self, u0, u1, y0, y1):
        """Brown stretchers scattered in wavering rows over the cream."""
        y, row = y0 + .05, 0
        while y < y1 - .03:
            u = u0 + (.05 if row % 2 else .17)
            while u < u1 - .05:
                if rng.random() < .82: self.brick(u + .06, y + .014 * np.sin(5 * u + row), .13, .032, tuple(.5 * np.array(CREAM) + .5 * np.array(BROWN)))
                u += .24
            y, row = y + .13, row + 1

    def panel(self, u0, top, scale=1.0, roses=((.0, .46), (.66, .23), (1.19, .23), (1.93, .46)), foot=2.53, head=5.7, chain=5.93, stem=3.17, wide=2.25):
        """The tree of roses over a framed panel of standing bricks."""
        m = u0 + wide / 2
        self.rect(m - .16, m + .16, stem, top - .1, CREAM)
        for d, r in roses:
            y = top - .6 - d
            for i in (-1, 1): self.rose(m + i * (.605 if r > .3 else .44), y, r)
            # Studs in the angles between the roses.
            for i in (-1, 1):
                self.brick(m + i * 1.02, y - r - .03, .07, .07, BROWN)
                self.brick(m + i * 1.02, y + r + .02, .07, .07, BROWN)
                self.brick(m + i * .8, y - .24, .055, .055, OCHRE, np.pi / 4)
        # The stem, three strings of headers, spreads into the upper roses.
        y = stem + .12
        while y < top - .5:
            for i in (-1, 0, 1): self.brick(m + i * .075, y, .042, .075, BROWN if i else OCHRE)
            y += .098
        for i in (-1, 1):
            for t in np.linspace(0, 1, 9):
                a = np.pi * .5 * t
                self.brick(m + i * (.05 + .5 * (1 - np.cos(a))), top - .55 + .46 * np.sin(a), .05, .075, BROWN, -i * a)
        # Drop at the foot of the stem.
        for y, w in ((stem + .55, .17), (stem + .4, .2), (stem + .25, .17), (stem + .1, .11), (stem, .06)):
            for i in (-1, 1): self.brick(m + i * w / 2, y, .05, .1, BROWN, i * .25)

    def lower(self, u0, foot, head, base, wide=2.25, stem=3.17):
        m = u0 + wide / 2
        self.courses(u0, u0 + wide, base, head + .06, OCHRE)
        self.courses(m - .86, m + .86, foot, head + .06, CREAM, spread=.04)
        self.rect(m - .16, m + .16, stem - .1, head + .06, CREAM)
        for y in (head - .34, head - .48):
            for i in (-1, 1): self.dashes(m + i * .47 - .28, m + i * .47 + .28, y, .11, .09, .035)
        y = head - .85
        row = 0
        while y > foot + .55:
            for i in (-1, 1):
                for k in range(5):
                    self.brick(m + i * (.24 + .125 * k), y + (.05 if k % 2 else -.02), .036, .16, tuple(.25 * np.array(CREAM) + .75 * np.array(BROWN)))
            y, row = y - .257, row + 1
        for y in (foot + .16, foot + .33): self.chain(m - .74, m + .74, y)

    def ticks(self, u, y, across):
        for i in (-1, 0, 1):
            if across: self.brick(u, y + i * .135, .21, .062, BLACK)
            else: self.brick(u + i * .13, y, .062, .2, BLACK)

    def band(self, u0, u1, y0, y1):
        """Dark tablet for the name, between two strings of studs."""
        self.courses(u0, u1, y0, y1, (140, 100, 58), spread=.05)
        for y in (y0 - .07, y1 + .07): self.chain(u0, u1, y)
        for y in (y0 - .17, y1 + .17): self.dashes(u0, u1, y, .13, .1, .03, OCHRE)

    def done(self):
        im = cv2.resize(self.im, None, fx=1 / AA, fy=1 / AA, interpolation=cv2.INTER_AREA).astype(np.float32)
        h, w = im.shape[:2]
        # Weather: broad soft stains and fine grain.
        soft = cv2.resize(rng.normal(0, 1, (h // 60 + 2, w // 60 + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        fine = rng.normal(0, 1, (h, w)).astype(np.float32)
        return np.clip(im * (1 + .035 * soft + .03 * fine)[..., None], 0, 255).astype(np.uint8)


def pavilion():
    # From the corner to the middle of the doorway, 4.6 m, above the plinth.
    w = Wall(4.6, 2.15, 9.12)
    w.courses(0, 4.6, 2.15, 9.12, CREAM, spread=.035)
    w.field(2.3, 4.6, 6.05, 9.0)
    w.lower(0, 2.53, 5.7, 2.15)
    w.panel(0, 9.05)
    w.band(2.25, 4.6, 7.24, 7.79)
    w.chain(.16, .78, 5.93)
    w.chain(1.45, 4.6, 5.93)
    w.courses(2.25, 4.6, 5.5, 5.72, OCHRE)
    for u in (.11, 2.14): w.ticks(u, 4.92, True)
    w.ticks(2.85, 5.61, False)
    w.rect(0, .13, 2.15, 5.55, BLACK)
    return w.done()


def bay():
    # One shop, 7 m from the middle of one rose panel to the next, above the floor.
    w = Wall(7, 1, 7.1)
    w.courses(0, 7, 1, 7.1, CREAM, spread=.035)
    w.field(1.05, 5.95, 5.5, 7.02)
    for u in (-1.05, 5.95):
        w.courses(max(u, 0), min(u + 2.1, 7), 1, 5.2, OCHRE)
        m = u + 1.05
        w.courses(max(m - .8, 0), min(m + .8, 7), 1.5, 4.9, CREAM, spread=.04)
        for i in (-1, 1): w.rose(m + i * .52, 6.42, .44)
        for i in (-1, 1): w.chain(m + i * .52 - .4, m + i * .52 + .4, 5.62)
        y = 1.9
        while y < 6.9:
            for i in (-1, 0, 1): w.brick(m + i * .075, y, .042, .075, BROWN if i else OCHRE)
            y += .098
        for r in range(9):
            for i in (-1, 1):
                for k in range(4): w.brick(m + i * (.24 + .125 * k), 4.3 - .257 * r + (.05 if k % 2 else -.02), .036, .16, tuple(.25 * np.array(CREAM) + .75 * np.array(BROWN)))
    w.band(1.6, 5.4, 6.2, 6.62)
    w.courses(1.05, 5.95, 5.17, 5.36, OCHRE)
    w.courses(3.22, 3.78, 1, 5.17, OCHRE)
    for u in (1.0, 6.0): w.ticks(u, 4.6, True)
    w.ticks(3.5, 4.75, True)
    return w.done()


if __name__ == '__main__':
    parts = dict(pavilion=pavilion(), bay=bay())
    W = sum(p.shape[1] for p in parts.values()) + 8
    H = max(p.shape[0] for p in parts.values())
    sheet = np.zeros((H, W, 3), np.uint8)
    sheet[:] = CREAM
    x, where = 0, {}
    for n, p in parts.items():
        h, w = p.shape[:2]
        sheet[:h, x:x + w] = p
        where[n] = [x / W, 1 - h / H, (x + w) / W, 1]
        x += w + 8
    cv2.imwrite(str(ROOT / 'public/south/brick.webp'), sheet[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88])
    (ROOT / 'src/places/south/brickAtlas.json').write_text(json.dumps({k: [round(v, 5) for v in q] for k, q in where.items()}) + '\n')
    print(sheet.shape, where)
