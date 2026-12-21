"""Generate the repeating Pomone tile field. Run from the repository root.

A47152S and A47153S, principal staircase. Approximate tracing in a
320-unit repeat. The default 2.94 m pitch is adjusted to 3.02–3.11 m
on the east bevels and 3.16 m on the salon returns. The connecting
plate seams and concealed portions are a reconstruction. Values
control mask coverage in linear space. No photographic pixels enter it.

R is the original field. G holds the west stroke and window panels.
B is the field without the short saw. A is one minus half the east
dot coverage. The shader can filter all four with one sample.
"""

import math

from PIL import Image, ImageDraw

N = 8
p = Image.new("L", (320 * N, 320 * N))
d = ImageDraw.Draw(p)


def vertex(x, y):
    return round(x * N), round(y * N)


for dy in [-320, 0, 320]:
    for dx in [-320, 0, 320]:

        def v(x, y, dx=dx, dy=dy):
            return vertex(dx + x, dy + y)

        def line(points, width=1, col=140):
            d.line(
                [v(*point) for point in points],
                fill=col,
                width=round(width * N),
                joint="curve",
            )

        def tick(a, b, width, k):
            ax, ay = a
            bx, by = b
            for j in range(k):
                x = ax + j * (bx - ax) / k
                y = ay + j * (by - ay) / k
                line(
                    [(x, y), (x + 0.4 * (bx - ax) / k, y + 0.4 * (by - ay) / k)],
                    width,
                    235,
                )

        def fan(x, y, r, theta):
            def polar(angle, R):
                t = angle + theta
                return (x + R * math.cos(t), y + R * math.sin(t))

            line([polar(0, r), polar(math.pi, r)], 1, 162)
            d.polygon(
                [v(*polar(i / 14 * math.pi, r * 0.24)) for i in range(15)], fill=247
            )
            for i in [0.52, 0.86, 1.0]:
                line(
                    [
                        polar(
                            t / 28 * math.pi,
                            (i + 0.046 * math.sin(t / 28 * math.pi * 11)) * r,
                        )
                        for t in range(29)
                    ],
                    1.5,
                    187,
                )
            for i in range(8):
                line(
                    [
                        polar(math.pi * i / 7, r * 0.53),
                        polar(math.pi * i / 7, r * 0.81),
                    ],
                    1,
                    146,
                )
            for j in range(5):
                line(
                    [
                        polar(2.72 + 0.19 * j, r * 1.12),
                        polar(2.72 + 0.19 * j, r * 1.48),
                    ],
                    2.8,
                    238,
                )

        for points in [
            [
                (-27, 35),
                (23, 107),
                (51, 76),
                (91, 155),
                (47, 131),
                (63, 55),
                (144, 70),
                (188, 53),
                (233, 141),
                (293, 35),
            ],
            [(0, 132), (93, 94), (123, 119), (197, 22), (241, 33), (320, 132)],
            [
                (18, -14),
                (55, 44),
                (138, 35),
                (148, 4),
                (207, 21),
                (272, 48),
                (280, 92),
                (301, 122),
                (338, 306),
            ],
            [
                (0, 211),
                (49, 168),
                (78, 256),
                (194, 194),
                (159, 111),
                (222, 85),
                (245, 148),
                (281, 138),
                (320, 211),
            ],
            [
                (9, 112),
                (54, 192),
                (75, 187),
                (106, 227),
                (123, 140),
                (154, 133),
                (195, 190),
                (267, 268),
                (321, 227),
            ],
            [
                (6, 223),
                (64, 207),
                (99, 286),
                (144, 265),
                (175, 186),
                (248, 164),
                (302, 272),
                (326, 223),
            ],
            [
                (11, 194),
                (51, 277),
                (36, 312),
                (157, 291),
                (222, 301),
                (243, 272),
                (283, 351),
            ],
            [(6, 242), (42, 256), (26, 283), (86, 309), (99, 294), (172, 344)],
            [
                (4, 33),
                (34, 27),
                (64, 57),
                (39, 141),
                (2, 160),
                (57, 218),
                (73, 214),
                (99, 259),
                (120, 237),
                (203, 269),
                (262, 242),
                (284, 301),
            ],
            [
                (64, 163),
                (122, 203),
                (161, 148),
                (191, 138),
                (237, 202),
                (279, 191),
                (288, 164),
                (342, 195),
            ],
            [(171, 81), (208, 122), (228, 94), (280, 110), (236, 40), (267, -32)],
        ]:
            line(points, 0.73, 136)
        for x, y, r, a in [
            (6, 160, 25, -0.42),
            (90, 132, 24, -0.61),
            (98, 254, 24, -0.42),
            (128, 92, 19, -0.42),
            (293, 25, 18, 0.67),
            (125, 186, 23, -0.5),
            (225, 188, 17, -0.42),
            (225, 87, 19, -0.42),
            (224, 304, 19, -0.42),
            (313, 31, 11, 0.75),
        ]:
            fan(x, y, r, a)
        for a, b, w, n in [
            ((41, 167), (83, 270), 3.2, 13),
            ((22, 113), (72, 141), 3, 4),
            ((179, 163), (195, 208), 3.4, 6),
            ((69, 262), (112, 277), 3, 6),
            ((201, 124), (251, 144), 3, 4),
            ((278, 152), (300, 221), 2.8, 8),
            ((258, 191), (205, 213), 3, 6),
        ]:
            tick(a, b, w, n)
        for x, y, xp, yp in [
            (151, 98, 1, -1),
            (264, 106, 1, -1),
            (-16, 250, 1, 1),
        ]:
            line(
                [
                    (x + i * 5.5 * xp, y + yp * (i * 3.8 + 5.4 * (i % 2)))
                    for i in range(11)
                ],
                1.95,
                252,
            )
        # A47152S and A47153S. Two strokes descend beside the east stair, then one on the wing.
        # Coordinates outside the square wrap into its neighbour.
        for path in [
            [
                (29, 108),
                (32, 96),
                (41, 98),
                (45, 90),
                (50, 91),
                (61, 75),
                (69, 79),
                (76, 66),
                (86, 68),
                (90, 63),
            ],
            [
                (121, 282),
                (135, 284),
                (133, 292),
                (141, 295),
                (141, 303),
                (154, 308),
                (152, 315),
                (166, 320),
                (163, 329),
                (174, 335),
                (174, 347),
            ],
            [
                (330, 299),
                (344, 303),
                (343, 313),
                (358, 316),
                (357, 325),
                (366, 328),
                (366, 339),
            ],
            [
                (225, 282),
                (233, 282),
                (231, 291),
                (238, 295),
                (237, 302),
                (250, 307),
                (249, 317),
                (262, 320),
                (260, 328),
                (269, 331),
            ],
        ]:
            line(path, 2.65, 252)
        # Three short folds under the east stroke, not a complete disk.
        for j in [0, 5, 10]:
            line([(122 - j, 300), (130 - j, 309), (121 - j, 315)], 2, 220)

# The long step at (763, 1088) wraps from one bevel over the small
# exposed cut and onto the stair return. A separate mask keeps it off
# the east jamb and the other tiled faces. All masks are linear.
turn = Image.new("L", p.size)
east = Image.new("L", p.size)
# Four separate marks above the dot chain at A47152S x1542–1576,
# also visible in A47153S. The last has less area and roughly half
# the contrast in both scans. Radius and coverage are estimates.
for x, y, r, coverage in [
    (143.75, 123.86, 2.3, 252),
    (158.68, 130.66, 2.3, 252),
    (173.45, 138.24, 2.3, 252),
    (189.41, 145.05, 2.0, 180),
]:
    ImageDraw.Draw(east).ellipse([vertex(x - r, y - r), vertex(x + r, y + r)], fill=coverage)
path = [
    (93, 118), (110, 120), (108, 129), (116, 132), (115, 138),
    (131, 144), (130, 157), (164, 156), (159, 168), (183, 169),
]
ImageDraw.Draw(turn).line([vertex(*q) for q in path], fill=252, width=round(3 * N), joint="curve")
# Two window breasts. Centimetres across and down from the east sill.
# The stepped line and oblique crossing recur on the west side.
# Positions under the glazing bars and planting are uncertain. Keep the
# lighter seams subordinate to the outline. Leave quiet areas below.
def window_panel(layer, origin, west):
    def trace(points, width, coverage):
        ImageDraw.Draw(layer).line(
            [vertex(80 + .8 * x, origin + .8 * y) for x, y in points],
            fill=coverage, width=round(.8 * width * N), joint="curve",
        )

    for seam in [
        [(-12, 57), (35, 10), (45, 38), (67, 55), (112, 63)],
        [(41, 29), (78, 16), (101, 49), (172, 23), (192, 64)],
        [(115, 21), (135, 52), (148, 67), (189, 61)],
        [(97, 78), (88, 112), (57, 128), (29, 155), (7, 180)],
        [(35, 102), (6, 147), (28, 177), (74, 202)],
        [(10, 180), (111, 151), (177, 147), (199, 120)],
        [(131, 108), (147, 144), (175, 199), (137, 215)],
        [(87, 113), (104, 157), (141, 194), (195, 169)],
    ]:
        trace(seam, 1, 118)

    # Two partial shells in the angle, with a much paler interior.
    def arc(x, y, r, a, b, width=1.35, coverage=165):
        trace([(x + r * math.cos(t), y + r * math.sin(t))
               for t in [a + (b - a) * j / 24 for j in range(25)]], width, coverage)

    arc(40, 65, 10, -.26, 2.84, 2, 230)
    arc(40, 65, 19, -.17, 2.81)
    arc(40, 65, 28, -.16, 2.67)
    for x, y in [(57, 104), (69, 110), (82, 117), (95, 122)]:
        arc(x, y, 4.5, 0, 2 * math.pi)
    for r in [11, 18, 26, 35]:
        arc(148, 109, r, -.50, 2.15)
    trace([(145, 103), (159, 132), (192, 99)], 1.15, 175)
    # Shared turns surveyed on the two sill faces. The right tail
    # fades under the case crest, so its lower termination is inferred.
    trace([(-9, 114), (67, 100), (77.5, 88.5), (60, 59)], 1.45, 191)
    trace([(109, 68), (130.5, 109)], 2 if west else 1.8, 228 if west else 216)
    # The two exposures agree on a broader, darker upturn on the west.
    trace([(130.5, 109), (150, 101.5)], 2.9 if west else 1.8, 248 if west else 214)
    trace([(150, 101.5), (166, 138)], 1.4, 175)
    trace([(41, 39), (104, 34)], 2.65, 248)
    trace([(104, 34), (107, 22.5)], 2, 235)
    trace([(107, 22.5), (135, 12.5)], 2.65, 248)
    trace([(-9, 84), (60, 59), (77.5, 88.5), (136, 51.5), (154, 69)], 2.55, 245)


# Both breasts use the same tracing except for these two stroke weights.
# Pack the west from columns 101–260 into 231–319 and 0–70. The 130-unit
# shift equals 1.625 m on the 4 m sheet and 312 whole texels at export.
other = turn.copy()
for origin in [184, 184 - 320]:
    window_panel(turn, origin, False)
    window_panel(other, origin, True)


size = (768, 768)
base = p.resize(size, Image.Resampling.LANCZOS)
step = turn.resize(size, Image.Resampling.LANCZOS)
# Copy after filtering so the internal seam on column zero stays continuous.
# Keep the existing stair stroke at rows 116–171 in the 320-unit chart.
second = other.resize(size, Image.Resampling.LANCZOS)
for y0, y1 in [(0, 217), (436, 768)]:
    step.paste(second.crop((243, y0, 456, y1)), (555, y0))
    step.paste(second.crop((456, y0, 627, y1)), (0, y0))
# Retain the existing shorter stair motif for all other tiles.
for path in [
    [(92, 118), (109, 120)],
    [(107, 119), (113, 119), (109, 128), (127, 129), (125, 136),
     (145, 139), (144, 150), (166, 149), (163, 161), (183, 164)],
]:
    d.line([vertex(*q) for q in path], fill=252, width=round(2.65 * N), joint="curve")
regular = p.resize(size, Image.Resampling.LANCZOS)
# Store inverted dot coverage at half range. Neither the opaque shader
# nor the unpremultiplied texture upload uses A for transparency.
dots = east.resize(size, Image.Resampling.LANCZOS).point(lambda v: 255 - round(v / 2))
tile = Image.merge("RGBA", (regular, step, base, dots))
tile.save("src/pomoneGold.png", optimize=True)
