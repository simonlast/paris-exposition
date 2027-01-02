"""Generate the repeating Pomone tile field. Run from the repository root.

A47152S and A47153S, principal staircase. Approximate tracing in a
320-unit repeat. The default 2.94 m pitch is adjusted to 3.02–3.11 m
on the east bevels and 3.16 m on the salon returns. The connecting
plate seams and concealed portions are a reconstruction. Values
control mask coverage in linear space. No photographic pixels enter it.

R is the original field. G holds the stair and salon paintings, pale dots and signed window coverage.
B is the field without the short saw. A stores both western faces and
the east entrance as signed pigment. The shader can filter all four with one sample.
"""

import itertools
import math

from PIL import Image, ImageChops, ImageDraw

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
    ImageDraw.Draw(east).ellipse(
        [vertex(x - r, y - r), vertex(x + r, y + r)], fill=coverage
    )
corner = [
    (93, 118),
    (110, 120),
    (108, 129),
    (116, 132),
    (115, 138),
    (131, 144),
    (130, 157),
    (164, 156),
    (159, 168),
    (183, 169),
]
ImageDraw.Draw(turn).line(
    [vertex(*q) for q in corner], fill=252, width=round(3 * N), joint="curve"
)


# Two window breasts. Centimetres across and down from the east sill.
# The stepped line and oblique crossing recur on the west side.
# Positions under the glazing bars and planting are uncertain. Keep the
# lighter seams subordinate to the outline. Leave quiet areas below.
def window_panel(layer, origin, west):
    def trace(points, width, coverage):
        ImageDraw.Draw(layer).line(
            [vertex(80 + 0.8 * x, origin + 0.8 * y) for x, y in points],
            fill=128 + round(127 * coverage / 255),
            width=round(0.8 * width * N),
            joint="curve",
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
        trace(
            [
                (x + r * math.cos(t), y + r * math.sin(t))
                for t in [a + (b - a) * j / 24 for j in range(25)]
            ],
            width,
            coverage,
        )

    # The disc below the short rising edge and the inset scallop below
    # the tail are not concentric. Both have a cleft along the outer rim.
    arc(39, 68, 10, -0.22, 2.81, 2.2, 237)
    trace([(20, 76), (25, 84), (36, 88), (43, 86), (47, 82)], 1.35, 165)
    trace([(43, 78), (48, 84), (54, 86), (60, 85), (64, 79), (64, 67)], 1.9, 200)
    trace([(19, 90), (33, 95), (42, 96), (50, 92)], 1.5, 172)
    for x, y in [(57, 104), (69, 110), (82, 117), (95, 122)]:
        arc(x, y, 4.5, 0, 2 * math.pi)
    # Both exposures show two arcs turning up about 1.51 m across the
    # chart, with a darker rim below. The east frame hides the far end.
    trace(
        [
            (140, 114),
            (141, 122),
            (146, 128),
            (151, 131),
            (157, 132),
            (162, 128),
            (165, 123),
        ],
        1.8,
        202,
    )
    trace(
        [
            (133, 131),
            (138, 136),
            (144, 138),
            (151, 135),
            (157, 138),
            (162, 138),
            (168, 134),
            (170, 128),
        ],
        1.6,
        189,
    )
    trace(
        [
            (135, 142),
            (142, 144),
            (147, 144),
            (152, 141),
            (159, 144),
            (165, 142),
            (171, 137),
            (170, 130),
        ],
        2.1,
        227,
    )
    trace([(160, 114), (165, 113), (172, 120), (177, 122)], 1.25, 154)
    trace([(142, 126), (149, 123), (158, 117)], 2.1, 204)
    trace([(150, 130), (156, 125), (160, 119)], 1.55, 157)
    # A47152S and A47153S. Short pale diagonals inside the dark rim
    # below each upturn. The third is clearest on the western face.
    trace([(145, 122), (153, 115)], 3.7, -234)
    trace([(149, 128), (157, 122)], 3.6, -242)
    trace([(155, 130), (161, 125)], 2.6, -165)
    trace([(35, 73), (44, 69)], 4.4, -160)

    # Shared turns surveyed on the two sill faces. The right tail
    # fades under the case crest, so its lower termination is inferred.
    trace([(-9, 114), (67, 100), (77.5, 88.5), (60, 59)], 1.45, 191)
    trace([(109, 68), (130.5, 109)], 2 if west else 1.8, 228 if west else 216)
    # The two exposures agree on a broader, darker upturn on the west.
    trace([(130.5, 109), (150, 101.5)], 2.9 if west else 1.8, 248 if west else 214)
    trace([(150, 101.5), (155, 111)], 1.35, 154)
    trace([(41, 39), (104, 34)], 2.65, 248)
    trace([(104, 34), (107, 22.5)], 2, 235)
    trace([(107, 22.5), (135, 12.5)], 2.65, 248)
    trace([(-9, 84), (60, 59), (77.5, 88.5), (136, 51.5), (154, 69)], 2.55, 245)
    # A47152S/53S. Above the west upturn, the ribs lean away from
    # the terminal fan. Three bright tips and a weaker fourth stop
    # before the jamb. Its opposite number is hidden by the east post.
    if west:
        trace([(143, 14), (150, 18), (157, 18), (166, 14)], 2.0, 182)
        trace([(162, 26), (166, 26.5), (173, 25.4), (177, 20)], 2.4, 229)
        trace([(139, 23), (146, 34), (153, 34), (161, 31)], 1.7, 179)
        trace([(158, 34), (162, 42), (167, 48), (177, 53), (182, 51)], 2.0, 221)
        trace([(170, 27), (166, 36), (169, 45), (177, 52)], 1.85, 190)
        trace([(170, 32), (176, 30), (179, 30)], 3.85, -248)
        trace([(172, 37), (178, 36.5), (181, 37)], 3.8, -245)
        trace([(173, 42), (179, 44), (181, 44)], 3.35, -216)
        trace([(174, 47), (178, 49)], 2.6, -154)
        trace([(158.5, 41), (162, 36.5)], 3.1, -184)
        trace([(164, 46), (167, 42)], 3.2, -207)
        trace([(159, 55), (166, 50)], 1.8, 165)
        trace([(151, 70), (163, 68), (178, 63), (182, 56)], 2.1, 220)


# Both breasts share the main drawing except for the west fan and upturn.
# Pack the west from columns 101–260 into 231–319 and 0–70. The 130-unit
# shift equals 1.625 m on the 4 m sheet and 312 whole texels at export.
# 128 means bare stone on the window rows. Leave the west stair stroke
# (rows 116–171) unsigned with a clear gutter for the mip chain.
for start, end in [(0, 90), (182, 320)]:
    turn.paste(128, (0, start * N, 320 * N, end * N))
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


# Upper west bevel, A47152S/53S. Centimetres from upper left on
# the 96 x 112 cm panel. Both exposures show three distinct pale
# centres and a weaker fourth. No fifth centre on the return.
# Only the short, shared fragments of the scallops above survive.
def upper_west():
    panel = Image.new("L", (96 * N, 112 * N))
    ink = ImageDraw.Draw(panel)
    for x, y, r, level in [
        (46.3, 50, 2.35, 244),
        (61, 56.1, 2.25, 250),
        (74.3, 61.2, 2.25, 255),
        (87.1, 67.7, 1.9, 158),
    ]:
        ink.ellipse([vertex(x - r, y - r), vertex(x + r, y + r)], fill=level)
    for path in [
        [(15.8, 36.6), (22, 38.2), (27, 40), (34.2, 38.6), (37.5, 34.5)],
        [(37, 29.5), (42, 24), (40.5, 22.8)],
        [(19.6, 18.2), (21, 25), (24.5, 28.2)],
        [(68.2, 29.4), (67.5, 26.8), (68.4, 23.8), (70, 22)],
        [(72.2, 21.7), (78.2, 20.9), (83, 18.4)],
    ]:
        ink.line(
            [vertex(x, y) for x, y in path],
            fill=158,
            width=round(1.8 * N),
            joint="curve",
        )
    return panel.resize((144, 168), Image.Resampling.LANCZOS)


# Unused columns left of the short cut in G. Zero stays bare stone.
step.paste(upper_west(), (48, 244))
# Retain the existing shorter stair motif for all other tiles.
for path in [
    [(92, 118), (109, 120)],
    [
        (107, 119),
        (113, 119),
        (109, 128),
        (127, 129),
        (125, 136),
        (145, 139),
        (144, 150),
        (166, 149),
        (163, 161),
        (183, 164),
    ],
]:
    d.line([vertex(*q) for q in path], fill=252, width=round(2.65 * N), joint="curve")
regular = p.resize(size, Image.Resampling.LANCZOS)
# Every field in A shares the same neutral value so their empty borders
# stay neutral in the mip chain. Neither the opaque shader nor the
# unpremultiplied texture upload uses A for transparency.
def dark_ink(v):
    return 191 - round(v / 4)



dots = east.resize(size, Image.Resampling.LANCZOS).point(dark_ink)


def west_salon():
    """A47152S and A47153S. Centimetres inward and down on the west
    salon return. The visible strip ends near 102 cm. Keep the original
    estimated salon repeat in the concealed portion.
    """

    def pt(x, y):
        return (round(x * N), round(y * N))

    # Sample the same repeat originally used here. The old phase is
    # retained beyond the observed area.
    repeats = Image.new("L", (640 * N, 640 * N))
    for x in (0, 320):
        for y in (0, 320):
            repeats.paste(p, pt(x, y))
    u = ((1.0245 - 9.92) / 3.1605) % 1
    v = (-(5.82 + 0.193) / 3.1605) % 1
    width, height = pt(294, 440)
    field = repeats.crop(
        (
            *pt(320 * u, 320 * v),
            *pt(320 * (u + 2.94 / 3.1605), 320 * (v + 4.4 / 3.1605)),
        )
    ).resize((width, height), Image.Resampling.LANCZOS)
    d = ImageDraw.Draw(field)
    d.rectangle(((0, 0), pt(105, 440)), fill=0)

    def pen(path, width, gain):
        d.line([pt(*a) for a in path], width=round(width * N), fill=gain, joint="curve")

    def dots(points, r, gain):
        for x, y in points:
            d.ellipse([pt(x - r, y - r), pt(x + r, y + r)], fill=gain)

    def broken(path):
        for (x, y), (a, b) in itertools.pairwise(path):
            pen([(x, y), (0.44 * x + 0.56 * a, 0.44 * y + 0.56 * b)], 2.8, 213)

    # Two rising joints and the thinner crossing above the stair.
    pen([(16, 236), (18, 216), (42, 205), (71, 197)], 1.25, 150)
    pen([(22, 248), (31, 233), (64, 216)], 1.4, 165)
    pen([(26, 403), (52, 389), (66, 393), (82, 403)], 1.4, 154)
    pen([(50, 379), (55, 390), (59, 397), (53, 403)], 1.6, 169)
    pen([(35, 162), (46, 144), (64, 131), (80, 132)], 1.55, 164)
    pen(
        [
            (31, 233),
            (35, 225),
            (42, 226),
            (45, 219),
            (52, 220),
            (60, 205),
            (68, 209),
            (75, 196),
            (81, 197),
        ],
        3.5,
        249,
    )
    pen(
        [(9, 114), (17, 115), (16, 128), (26, 130), (25, 141), (36, 143), (35, 151)],
        3.4,
        250,
    )

    # Dotted seams underneath and between the long drooping strings.
    broken([(27, 29), (36, 29), (46, 28), (58, 28)])
    broken([(18, 98), (29, 92), (41, 85), (50, 79)])
    broken(
        [
            (52, 83),
            (50, 96),
            (48, 106),
            (44, 119),
            (43, 125),
            (57, 128),
            (68, 131),
            (80, 133),
        ]
    )
    broken(
        [
            (65, 131),
            (64, 140),
            (63, 153),
            (59, 165),
            (58, 181),
            (47, 182),
            (38, 183),
            (29, 182),
            (18, 183),
        ]
    )
    broken([(86, 53), (86, 65), (92, 76), (93, 85), (95, 99), (96, 116), (99, 124)])
    # The thin inner seam descends beside the heavier row near the
    # tower. Its outer continuation disappears behind the return.
    pen([(79, 132), (86, 138), (92, 136)], 1.2, 126)
    for x, y in [(79, 132), (86, 138), (85, 144), (88, 163), (79, 177), (80, 182)]:
        pen([(x - 1.2, y + 1), (x + 1.2, y - 1)], 2.6, 197)
    pen([(86, 138), (88, 157), (87, 164), (78, 177)], 1, 106)
    dots([(91, 137), (97, 119), (98, 126), (99, 134), (100, 143), (101, 151)], 2.3, 230)
    broken([(66, 217), (73, 229), (80, 241), (79, 261), (86, 276), (89, 284)])
    broken([(25, 342), (41, 340), (58, 339)])
    broken([(33, 349), (38, 359), (45, 372), (51, 383)])
    # The short returns branch from the dotted lines. Their unseen
    # continuation past the lower ornament is not established.
    pen([(76, 69), (81, 75), (80, 84), (77, 92), (77, 98)], 1.4, 138)
    for x, y in [(79, 74), (80, 80), (79, 85), (77, 91), (77, 97)]:
        pen([(x - 2, y + 0.8), (x + 2, y - 0.8)], 3.2, 216)
    broken([(98, 191), (94, 197), (89, 205), (85, 214), (83, 221)])
    broken([(88, 321), (94, 320), (100, 319), (101, 308)])
    for x, y in [(69, 285), (73, 280), (79, 276)]:
        pen([(x - 2, y - 1), (x + 2, y + 1)], 2.4, 231)
    pen([(67, 294), (73, 296), (80, 297), (81, 294)], 1.9, 219)
    pen([(86, 393), (98, 372), (103, 369)], 2, 158)
    dots([(25, 261), (38, 267), (52, 273)], 3.2, 241)
    for x, y in [
        (51, 8),
        (53, 15),
        (57, 22),
        (59, 28),
        (63, 35),
        (65, 42),
        (66, 50),
        (69, 56),
        (73, 62),
        (76, 69),
        (42, 291),
        (46, 298),
        (47, 305),
        (49, 313),
        (53, 319),
        (54, 326),
        (58, 332),
        (60, 340),
        (63, 347),
        (65, 354),
        (68, 360),
        (69, 368),
        (72, 374),
        (74, 381),
    ]:
        pen([(x - 2.6, y + 1), (x + 2.6, y - 1)], 3.35, 234)
    # Narrow rising return just before the tower hides it.
    pen(
        [
            (91, 382),
            (91, 377),
            (96, 377),
            (96, 370),
            (101, 370),
            (101, 362),
            (105, 360),
        ],
        3.6,
        239,
    )
    return field.resize((160, 184), Image.Resampling.LANCZOS)


# Keep clear of the gate cut, the western bevel and both window breasts.
step.paste(west_salon(), (590, 234))


def west_outer():
    """A47152S outer stair cheek, confirmed in A47153S at x−9, y+6.
    The exposed face spans about 74 cm of the 106 cm before the jamb.
    The stepped strokes are similar but their ends differ on the stone.
    """
    field = Image.new("L", (106 * N, 448 * N))
    paint = ImageDraw.Draw(field)

    def pos(x, y):
        # Approximate inverse of the planar projection in cm. The corners
        # of this face are 449.6,953 .. 500.3,936 and 449.9 .. 500.7,1463.
        t = (x - 449.6 - 0.33 * (y - 953) / 510) / 50.74
        f = 1.034 * t / (1 + 0.034 * t)
        return (106 * f, 448 * (y - 952.83 + 17.23 * t) / (510.42 + 17.14 * t))

    def line(points, thickness=1.5, tone=145):
        paint.line(
            [vertex(*pos(*q)) for q in points],
            fill=tone,
            width=round(N * thickness),
            joint="curve",
        )

    def dots(points, width=4, tone=222):
        for q in points:
            u, v = pos(*q)
            r = width / 2
            paint.ellipse([vertex(u - r, v - r), vertex(u + r, v + r)], fill=tone)

    # The two dark strokes at the foot and the same rise above the dots.
    line(
        [(451, 1086), (455, 1072), (458, 1073), (464, 1050), (468, 1052), (474, 1034)],
        4,
        223,
    )
    line([(451, 1086), (464, 1065), (478, 1035)], 2, 154)
    line(
        [
            (454, 1440),
            (456, 1427),
            (461, 1427),
            (465, 1405),
            (469, 1407),
            (472, 1393),
            (477, 1395),
        ],
        4.6,
        248,
    )
    line([(454, 1440), (467, 1419), (475, 1393)], 2.4, 184)

    # The approaching dark strings turn beside shallow folded seams.
    line([(450, 1010), (463, 1010), (468, 997), (481, 987)])
    line([(450, 1019), (465, 1011), (477, 1037)], 1.4, 132)
    line([(456, 1105), (466, 1115), (478, 1096), (487, 1090)], 1.5, 118)
    line([(450, 1112), (459, 1124), (465, 1120)], 2.3, 165)
    line([(460, 1105), (469, 1119), (484, 1090)], 1.25, 125)
    line([(460, 1160), (475, 1146), (486, 1143)], 1.8, 171)
    dots([(451, 1115), (457, 1121), (462, 1126), (465, 1131)])
    dots([(476, 1126), (473, 1133), (469, 1140), (468, 1147)], 5.7, 231)
    dots(
        [
            (456, 1149),
            (459, 1156),
            (460, 1163),
            (460, 1171),
            (461, 1179),
            (463, 1187),
            (462, 1195),
            (463, 1203),
            (464, 1211),
            (466, 1218),
            (468, 1226),
            (469, 1234),
            (470, 1241),
            (471, 1249),
        ],
        5.25,
    )
    line([(450, 1207), (460, 1203), (466, 1199)], 2.5, 179)
    line([(449, 1216), (457, 1210), (463, 1202)], 1.6, 144)
    line([(470, 1255), (487, 1233)], 2.4, 190)
    line([(471, 1255), (478, 1262), (471, 1277), (464, 1286)], 3.1, 213)
    line([(474, 1251), (484, 1262), (481, 1268)], 1.6, 153)
    line([(450, 1278), (457, 1263), (462, 1280), (457, 1293), (485, 1278)], 2.1, 173)
    line([(458, 1294), (458, 1314), (479, 1322)], 2.5, 174)
    line([(449, 1320), (455, 1330), (450, 1349)], 3, 202)
    line([(452, 1344), (464, 1323), (477, 1325)], 1.5, 117)
    line([(449, 1379), (461, 1377), (464, 1362)], 3.2, 194)
    dots([(450, 1380), (456, 1378), (461, 1376)], 4.5, 214)
    line([(462, 1344), (468, 1364), (481, 1347)], 2, 170)
    return field.resize((94, 186), Image.Resampling.LANCZOS)


step.paste(west_outer(), (208, 236))


def east_outer():
    """Outer stair, A47152S. The two rises have different tooth lengths.
    The intervening bar, chain and cropped shells recur in A47153S.
    """
    panel = Image.new("L", (106 * N, 448 * N))
    p = ImageDraw.Draw(panel)

    def uv(x, y):
        # Invert the clipped face from the post to the side return.
        # Projected corners on the 2560 px plate at y=6.14 and 1.66.
        t = (x - 1829.345 + 0.25 * (y - 884) / 579) / 106.53
        return 106 * t / (1.0225 - 0.0225 * t), 448 * (y - 883.55 - 12.75 * t) / (
            579.33 - 12.69 * t
        )

    def line(q, w=1.25, c=132):
        p.line([vertex(*uv(*a)) for a in q], fill=c, width=round(w * N), joint="curve")

    def bars(q, dx=4, dy=-1.4, w=3.6, c=246, capsule=False):
        for x, y in q:
            if capsule:
                # The long trail has short rounded ends on both exposures.
                u, v = uv(x, y)
                for i in range(-4, 5):
                    a, b = u + dx * i / 16, v + dy * i / 16
                    k = w * 0.45
                    p.ellipse([vertex(a - k, b - k), vertex(a + k, b + k)], fill=c)
            else:
                line([(x - dx / 2, y - dy / 2), (x + dx / 2, y + dy / 2)], w, c)

    # Two broken runs beneath the cap. The finer joint lines are faint.
    line([(1852, 949), (1868, 942), (1878, 940), (1892, 937)], 1)
    line([(1840, 968), (1888, 970), (1895, 969), (1896, 957)])
    bars(
        [(1845, 967), (1855, 967), (1867, 967), (1879, 968), (1891, 969)],
        4,
        0.3,
        2.2,
        205,
    )
    line([(1859, 948), (1870, 946), (1877, 963), (1871, 977), (1859, 1004)], 1, 118)
    line([(1914, 946), (1920, 952), (1925, 960), (1936, 964)], 2)
    line([(1908, 960), (1921, 983), (1936, 1008)], 1.5)
    line([(1844, 1006), (1854, 999), (1862, 1009), (1856, 1027), (1844, 1035)], 1.8)
    line([(1841, 1020), (1850, 1019), (1853, 1012)], 2.2)
    line([(1854, 1000), (1865, 1007), (1870, 1036), (1899, 1015), (1905, 1012)])
    # Double rise, x1870..1928. Preserve the unequal intervals.
    line(
        [
            (1870, 1036),
            (1874, 1020),
            (1881, 1023),
            (1885, 1016),
            (1891, 1019),
            (1898, 1001),
            (1907, 1005),
            (1913, 990),
            (1920, 994),
            (1924, 986),
        ],
        4,
        225,
    )
    line(
        [
            (1899, 1012),
            (1927, 1067),
            (1909, 1092),
            (1893, 1088),
            (1880, 1095),
            (1845, 1065),
        ],
        1.1,
    )
    bars([(1903, 1015), (1911, 1031), (1916, 1043), (1922, 1057)], 3, 5, 2.5, 170)
    bars([(1849, 1058), (1864, 1069), (1878, 1077), (1891, 1087)], 2.5, 3.6, 4.7)
    line([(1841, 1055), (1864, 1050), (1889, 1066), (1900, 1054)])
    # A short shell cut off by the return. Its intervals of bare stone
    # and the gap below the four dots are distinct on both exposures.
    line([(1938, 1055), (1927, 1067), (1919, 1085), (1922, 1094), (1936, 1108)], 1.8)
    line([(1939, 1059), (1930, 1070), (1927, 1085), (1937, 1095)], 1.6)
    line([(1925, 1095), (1922, 1110), (1916, 1117), (1905, 1115)], 1.7, 183)
    line([(1937, 1117), (1930, 1112), (1925, 1105), (1927, 1096)], 2.1, 167)
    line([(1904, 1110), (1905, 1101), (1918, 1090), (1923, 1087)], 1.6, 166)
    for a, b in [
        ((1930, 1112), (1925, 1104)),
        ((1922, 1100), (1918, 1115)),
        ((1913, 1116), (1915, 1107)),
        ((1905, 1109), (1911, 1111)),
        ((1907, 1102), (1915, 1106)),
        ((1911, 1096), (1919, 1101)),
        ((1918, 1092), (1924, 1097)),
    ]:
        line([a, b], 3.6, 242)

    # Fourteen slanted dashes and the two interrupted lines that meet them.
    line([(1879, 1098), (1915, 1231)], 1.1, 113)
    bars(
        [
            (1882, 1108),
            (1884, 1118),
            (1887, 1127),
            (1889, 1136),
            (1892, 1145),
            (1894, 1154),
            (1898, 1163),
            (1900, 1172),
            (1902, 1181),
            (1905, 1190),
            (1907, 1199),
            (1910, 1208),
            (1912, 1216),
            (1914, 1225),
        ],
        5.9,
        -2.4,
        4.25,
        capsule=True,
    )
    line([(1842, 1120), (1859, 1115), (1883, 1108)])
    bars([(1847, 1119), (1859, 1115)], 6, -2.3, 2.5)
    line(
        [
            (1844, 1134),
            (1859, 1124),
            (1860, 1132),
            (1857, 1136),
            (1853, 1148),
            (1851, 1152),
            (1843, 1156),
        ],
        2,
        202,
    )
    line([(1860, 1126), (1862, 1163), (1865, 1177), (1897, 1175), (1905, 1194)], 1.6)
    bars([(1851, 1162), (1853, 1170), (1854, 1178)], 5.6, 1.1, 2.9)
    bars([(1869, 1172), (1880, 1171), (1891, 1170)], 5, -0.6, 2.75, 220)
    line([(1893, 1127), (1913, 1154), (1926, 1171), (1930, 1196), (1937, 1209)], 1.4)
    line([(1878, 1198), (1889, 1235), (1897, 1264)], 1.3, 138)
    line([(1842, 1209), (1868, 1205), (1880, 1198)])
    line([(1846, 1225), (1857, 1260), (1889, 1235), (1915, 1231), (1936, 1222)], 1.4)
    bars([(1846, 1225), (1850, 1240), (1854, 1254)], 2, 6, 3.1)
    bars([(1859, 1258), (1870, 1249), (1879, 1242), (1889, 1235)], 5, -3.7, 3.3)
    line([(1892, 1239), (1901, 1265), (1913, 1273), (1938, 1263)])
    bars([(1892, 1242), (1890, 1258), (1888, 1272), (1886, 1287)], -1.5, 7, 3.1, 211)

    # Lower shell and the distinct falling step under the knotted V.
    line([(1926, 1226), (1930, 1238), (1938, 1246)], 3)
    line(
        [(1922, 1230), (1912, 1259), (1921, 1262), (1933, 1253), (1936, 1244)], 1.5, 177
    )
    line([(1925, 1236), (1926, 1246), (1933, 1251)], 1.8, 203)
    bars([(1918, 1236), (1918, 1243), (1916, 1249), (1914, 1257)], 6, 1.7, 3.2)
    bars([(1917, 1262), (1922, 1259), (1927, 1256), (1932, 1251)], 1, -7, 3)
    line(
        [
            (1846, 1279),
            (1859, 1283),
            (1858, 1297),
            (1870, 1301),
            (1869, 1315),
            (1877, 1318),
            (1877, 1327),
        ],
        4.4,
        252,
    )
    line([(1844, 1289), (1862, 1313), (1877, 1331), (1887, 1366)])
    line([(1885, 1295), (1937, 1310)], 1.7)
    line([(1886, 1299), (1930, 1312)], 1.2)
    bars(
        [(1889, 1295), (1899, 1298), (1910, 1301), (1920, 1304), (1930, 1307)],
        6,
        1.8,
        2.9,
    )
    line([(1905, 1308), (1899, 1364), (1862, 1372), (1846, 1368)])
    bars([(1904, 1313), (1902, 1329), (1901, 1343), (1899, 1356)], -0.9, 7.2, 3.2)
    bars(
        [(1849, 1368), (1859, 1368), (1871, 1367), (1882, 1366), (1894, 1364)],
        5,
        -1,
        2.7,
        209,
    )
    line([(1901, 1352), (1923, 1344), (1927, 1353), (1937, 1359)], 2)
    bars([(1909, 1346), (1920, 1341), (1930, 1337)], 6, -2.6, 3.2)
    line([(1912, 1351), (1927, 1382), (1941, 1403)])
    line([(1842, 1404), (1856, 1397), (1864, 1411), (1858, 1430), (1846, 1436)], 1.8)
    line([(1846, 1421), (1853, 1419), (1855, 1411), (1844, 1405)], 1.8)
    line(
        [
            (1862, 1410),
            (1874, 1435),
            (1878, 1420),
            (1886, 1424),
            (1890, 1414),
            (1896, 1417),
            (1901, 1398),
            (1911, 1402),
            (1918, 1385),
            (1924, 1389),
            (1928, 1381),
        ],
        4.3,
        252,
    )
    line([(1874, 1436), (1909, 1411), (1927, 1455)])
    bars([(1912, 1419), (1918, 1432), (1923, 1445)], 3.3, 6.2, 2.9)
    return panel.transpose(Image.Transpose.TRANSPOSE).resize(
        (258, 178), Image.Resampling.LANCZOS
    )


# The western cut uses the return in A. Its old chart in G is available.
step.paste(0, (302, 236, 318, 422))
step.paste(east_outer(), (318, 240))


def west_diagonal(field, turn, dots):
    # Survey of the exposed west diagonal. Positions are readings on
    # A47152S after checking agreement with A47153S shifted +9, -5.
    # The two worn diagonal lines meet a scallop and five short radial marks.
    piece = Image.new("L", (320 * N, 3 * 320 * N))
    for lane in [0, 1, 2]:
        piece.paste(field, (0, lane * 320 * N))
    # Keep the crossing of the long stroke above the fan.

    ink = ImageDraw.Draw(piece)

    # A local polynomial maps the traced native points to the bevel sheet.
    # Fit to first hits at x720, 765, 800 down the A47152S registered view.
    # y1088 maps to 121.41, 118.23, 115.71 chart units respectively.
    def uv(x, y):
        u = 95.51 + 0.991 * (x - 765) + 0.000205 * (x - 765) ** 2 - 0.0004 * (y - 1088)
        v = 118.23 + 0.92375 * (y - 1088) + (0.00019 * (y - 1088) - 0.0715) * (x - 765)
        return vertex(u, 320 + v)

    def pen(path, w=1, level=185, curve=False):
        if curve:
            for _ in range(3):
                mid = []
                for a, b in itertools.pairwise(path):
                    for t in (0.24, 0.76):
                        mid.append(
                            tuple(
                                (1 - t) * u + t * v for u, v in zip(a, b, strict=True)
                            )
                        )
                path = [path[0], *mid, path[-1]]
        ink.line(
            [uv(x, y) for x, y in path], fill=level, width=round(w * N), joint="curve"
        )

    # Under the first cap four short strokes climb toward the clipped
    # shell. A47152S x716–798 y968–1012, also in 53S at (x−9,y+5).
    # Leave the pale inside of the curl open. Its far end is weak.
    ink.polygon(
        [
            uv(*p)
            for p in [(714, 967), (800, 961), (800, 1010), (746, 1014), (724, 1009)]
        ],
        fill=0,
    )
    for a, b, width, level in [
        ((717, 988.5), (725, 985.5), 3.6, 249),
        ((729, 985.5), (737, 982.5), 3.3, 244),
        ((742, 981.6), (750, 979.0), 3.0, 232),
        ((755, 978.4), (762, 976.2), 2.8, 209),
    ]:
        pen([a, b], width, level)
    pen([(723, 993), (747, 985), (758, 982)], 1.2, 150)
    pen(
        [
            (738, 985),
            (742, 987),
            (745, 996),
            (755, 998),
            (761, 1008),
            (771, 1010),
            (780, 1005),
        ],
        2.55,
        210,
        True,
    )
    pen([(750, 988), (757, 990), (761, 995), (765, 1003)], 2.3, 178, True)
    pen([(761, 987), (767, 992), (775, 992), (781, 985)], 2.3, 202, True)
    pen([(777, 1001), (785, 1004), (793, 999)], 2.05, 185, True)

    # Retain the existing rising step where it enters the offset corner.
    ink.polygon(
        [
            uv(x, y)
            for x, y in [
                (707, 1096),
                (732, 1070),
                (757, 1037),
                (802, 1041),
                (802, 1118),
                (785, 1107),
                (775, 1094),
                (759, 1084),
                (752, 1093),
                (731, 1096),
                (719, 1104),
            ]
        ],
        fill=0,
    )
    ink.polygon(
        [
            uv(x, y)
            for x, y in [
                (700, 1101),
                (741, 1081),
                (770, 1101),
                (782, 1115),
                (810, 1132),
                (810, 1302),
                (700, 1302),
            ]
        ],
        fill=0,
    )
    # The stepped band shares a dark crest with the lower scallop.
    pen([(725, 1060), (732, 1075), (746, 1097), (756, 1095)], 2.2, 200)
    pen([(770, 1088), (784, 1080), (799, 1060)], 1.55, 172, True)
    pen(
        [(737, 1119), (742, 1109), (748, 1104), (757, 1094), (764, 1090)],
        2.05,
        223,
        True,
    )
    pen([(739, 1111), (740, 1117), (745, 1126)], 2.1, 228, True)
    pen([(750, 1107), (749, 1114), (756, 1129), (763, 1133)], 2.2, 218, True)
    pen(
        [(757, 1110), (756, 1118), (764, 1126), (772, 1127), (779, 1122)],
        2.15,
        203,
        True,
    )
    pen(
        [(758, 1113), (762, 1111), (770, 1101), (777, 1109), (769, 1114)],
        2.2,
        175,
        True,
    )
    pen([(756, 1115), (759, 1112)], 3.8, 235)
    pen([(752, 1134), (759, 1140), (771, 1136), (779, 1141), (797, 1136)], 2, 193, True)
    for a, b in [
        ((723, 1132), (723, 1142)),
        ((727, 1128), (734, 1131)),
        ((731, 1122), (735, 1126)),
        ((735, 1117), (747, 1125)),
    ]:
        pen([a, b], 2.85, 217)
    pen([(724, 1141), (746, 1140), (752, 1136)], 1.95, 228, True)
    pen([(729, 1139), (732, 1137)], 3.1, 224)
    pen([(735, 1140), (738, 1136)], 2.6, 211)
    pen([(743, 1139), (745, 1135)], 2.6, 202)
    saw = Image.new("L", piece.size)
    saw.paste(turn.crop((0, 114 * N, 320 * N, 174 * N)), (0, 434 * N))
    piece = ImageChops.lighter(piece, saw)
    ink = ImageDraw.Draw(piece)
    # Crossing diagonals and terminal folds at the western window.
    pen([(706, 1153), (715, 1159), (749, 1197)], 1.7, 192, True)
    pen([(739, 1177), (742, 1162), (740, 1156), (746, 1141)], 1.1, 133)
    pen([(754, 1186), (762, 1183), (769, 1180)], 3.6, 242, True)
    pen([(756, 1188), (757, 1193), (767, 1184)], 1.3, 112, True)
    pen([(776, 1180), (775, 1196), (780, 1200), (805, 1199)], 2.1, 199, True)
    pen([(715, 1203), (721, 1201)], 3.2, 236)
    pen([(765, 1208), (770, 1213)], 2.6, 220)
    pen([(791, 1208), (795, 1216)], 2.1, 190)
    pen([(711, 1211), (727, 1250), (738, 1248), (748, 1244)], 1.75, 184, True)
    pen(
        [(751, 1243), (765, 1237), (767, 1246), (774, 1249), (782, 1242), (796, 1243)],
        2.45,
        205,
        True,
    )
    pen([(779, 1231), (799, 1225), (805, 1237)], 2, 189)
    pen(
        [(734, 1251), (750, 1254), (753, 1258), (763, 1261), (768, 1258), (762, 1250)],
        2.2,
        195,
        True,
    )
    pen([(785, 1254), (789, 1259), (797, 1258)], 1.7, 186, True)
    pen([(743, 1264), (750, 1260), (756, 1261)], 1.8, 196)
    pen([(770, 1265), (779, 1268), (785, 1265)], 2, 150, True)
    pen(
        [(713, 1269), (722, 1289), (746, 1283), (769, 1279), (774, 1276)],
        1.5,
        164,
        True,
    )
    pen([(777, 1276), (797, 1273), (804, 1270)], 2.3, 206, True)
    # Fine secondary lines between the broad turns.
    pen([(758, 1107), (765, 1097), (771, 1094)], 1.2, 148)
    pen(
        [(741, 1258), (747, 1255), (753, 1258), (750, 1264), (747, 1266)],
        1.65,
        173,
        True,
    )
    for u, v in [(732, 1257), (734, 1262), (737, 1267), (740, 1271)]:
        pen([(u, v), (u - 5, v + 3)], 1.85, 172)
    pen([(731, 1267), (742, 1275), (758, 1274), (768, 1264)], 1.2, 129, True)
    # The lowest diagonal continues behind the dark base. Its outline
    # differs from the rising stair above.
    ink.polygon(
        [uv(*a) for a in [(697, 1295), (806, 1295), (806, 1480), (697, 1480)]], fill=0
    )
    pen([(704, 1311), (726, 1319), (755, 1324), (762, 1310)], 2.7, 230)
    pen(
        [(711, 1363), (730, 1360), (756, 1351), (784, 1342), (806, 1334)],
        1.9,
        205,
        True,
    )
    pen([(727, 1360), (732, 1372), (742, 1382), (768, 1422), (805, 1409)], 1.9, 195)
    pen([(717, 1371), (746, 1387), (756, 1392), (720, 1419), (713, 1421)], 1.25, 166)
    pen([(718, 1420), (729, 1435), (724, 1445)], 1.7, 157)
    pen([(740, 1356), (747, 1366), (757, 1370)], 1.8, 167, True)
    pen([(755, 1352), (763, 1357), (774, 1359), (782, 1355)], 2.2, 230, True)
    # A47152S x756–803 y1340–1400. The light forks below the rim
    # also appear on 53S at (x−9, y+5). Trace the dark separators first.
    pen([(781, 1355), (784, 1342)], 1.65, 134)
    pen([(788, 1341), (788, 1347), (797, 1353), (804, 1350)], 1.8, 153, True)
    pen([(757, 1375), (770, 1378), (769, 1385)], 2.3, 214)
    pen([(769, 1388), (776, 1389), (781, 1384)], 2.25, 194, True)
    pen([(781, 1369), (783, 1372), (792, 1371)], 2.4, 199)
    pen([(783, 1378), (797, 1378)], 1.95, 186)
    pen([(785, 1396), (790, 1386), (787, 1378)], 2.1, 190)
    pen([(790, 1386), (799, 1386), (805, 1388)], 1.85, 188)
    pen([(790, 1399), (793, 1392), (801, 1393)], 1.55, 166)
    pen([(794, 1400), (799, 1400)], 1.75, 160)

    # Pale infill on the lower fan and the scallop above. Both October
    # scans show the light strokes rising above the plaster value. The
    # short rays diverge from the dark steps. Keep their ends separate.
    pale = Image.new("L", piece.size)
    ink = ImageDraw.Draw(pale)
    pen([(770, 1240), (774, 1239), (779, 1237), (781, 1235)], 3.8, 184, True)
    pen([(765, 1352), (770, 1351), (775, 1347), (780, 1346)], 3.8, 184, True)
    pen([(774, 1375), (772, 1379)], 2.4, 173)
    pen([(778, 1378), (775, 1384)], 2.95, 236)
    pen([(784, 1385), (781, 1392)], 2.9, 225)
    pen([(790, 1390), (787, 1396)], 2.8, 189)
    pen([(790, 1373), (797, 1374)], 2.8, 194)
    pen([(792, 1380), (799, 1382)], 3.2, 217)
    pen([(793, 1388), (799, 1389)], 2.8, 202)

    # 5 m down the bevel. Store both signs around A=191. Keeping
    # alpha above 126 preserves the other fields on browser decode.
    top = (3 + (0.051 - 6.4) / 2.94) * 320 * N
    bottom = top + 5 * 320 * N / 2.94
    def strip(image):
        part = image.crop((22.5 * N, round(top), 135 * N, round(bottom)))
        return part.resize((270, 768), Image.Resampling.LANCZOS)
    dots.paste(ImageChops.subtract(strip(pale), strip(piece), 4, 191), (0, 0))


def west_return(size=(210, 768)):
    """Coverage 0..255 on a single 2.45 by 4.48 m field. Top at y=6.14.
    Sample in S=(station+10.53152)/2.45, T=(vPanel.y-1.609)/4.48,
    where vPanel.y is the physical height less 51 mm. Image Y goes down.
    """
    # Measured local coordinates, in the original 320 units per 2.94 m.
    # Unwrap at U=320 rather than repeating the dots behind the lower joints.
    w, h = 2.45 * 320 / 2.94, 4.48 * 320 / 2.94
    field = Image.new("L", (round(w * N), round(h * N)))
    ink = ImageDraw.Draw(field)

    def pt(x, y):
        return round((x - 133.712) * N), round((y + 22.748) * N)

    def stroke(path, width, level):
        ink.line(
            [pt(*p) for p in path], fill=level, width=round(width * N), joint="curve"
        )

    def marks(points, radius, level):
        for x, y in points:
            ink.ellipse(
                (pt(x - radius, y - radius), pt(x + radius, y + radius)), fill=level
            )

    # Complete rosette repeats cannot be established here. Keep the short
    # head and the groups of accents seen in both October plates.
    stroke([(274, 42), (291, 40), (324, 38)], 2.9, 205)
    marks([(332, 29), (359, 24), (368, 29), (381, 37)], 2.5, 177)
    stroke([(218, 72), (221, 79), (218, 87), (235, 90)], 1.9, 142)
    stroke([(254, 83), (263, 79), (286, 70)], 2.2, 150)
    # Main upward diagonal x862–879. Endpoints are weaker than the middle.
    marks([(303, 95), (312, 87)], 3.0, 199)
    marks([(320.5, 81), (335, 67), (353, 56)], 3.6, 241)
    # The falling sequence under the diagonal x853–868 and the two flanks.
    marks([(277, 124), (291, 131), (309, 138), (320, 144)], 2.85, 187)
    marks([(377, 109), (387, 114)], 2.4, 162)
    stroke([(374, 135), (359, 144), (347, 154), (344, 164)], 2.1, 152)
    stroke([(199, 150), (213, 157), (224, 159), (240, 162)], 2.15, 173)
    # Short continuations of the horizontal, falling diagonal and
    # scallop rim on the recessed cheek. On 52S the diagonal starts
    # at (799,1225) and runs to (812,1253), across two physical faces.
    stroke([(133, 219), (155, 217)], 2.05, 187)
    stroke([(133, 249), (143, 252), (161, 262), (164, 267)], 2.7, 204)
    stroke([(133, 346), (145, 344)], 1.95, 180)
    stroke([(133, 360), (141, 359), (144, 355)], 2.2, 166)
    stroke([(133, 394), (152, 392)], 1.85, 163)
    # Keep the lower joint, lighter down to its elbow. The old dotted repeat
    # beside the base intersects the returning rake and lacks a second reading.
    stroke([(133, 292), (141, 295), (141, 303), (154, 308)], 2.3, 133)
    stroke(
        [(154, 308), (152, 315), (166, 320), (163, 329), (174, 335), (174, 347)],
        2.3,
        92,
    )
    # Wrap the original step continuously from the adjacent diagonal
    # over the cut. Partial chords outside this face clip at its edge.
    stroke(corner, 3, 252)
    return field.resize(size, Image.Resampling.LANCZOS)


def east_entrance(field, dots):
    # The east return shares B with the western cut. Unwrap only the course
    # under the hinge dots into the unused A interval, across chart row zero.
    # The lower course covers rows 259–458. The extra margin
    # copies B for filtering. Dot centres occupy rows 124–145.
    strip = Image.new("L", (320 * N, 640 * N))
    for i in (0, 1):
        strip.paste(field, (0, i * 320 * N))
    ink = ImageDraw.Draw(strip)

    # Approximate inverse projection to the pitched bevel, checked at the
    # first wall hits of A47152S. A47153S has the same hatch displaced (-7,+4).
    def uv(x, y):
        a, b = x - 1540, y - 1300
        return vertex(
            141.08 + a * (1.36465 - 0.000611 * a) + 0.000274 * b,
            318.81 + 0.0649 * a + b * (0.85581 - 0.000386 * a),
        )

    def line(path, width, level):
        ink.line(
            [uv(x, y) for x, y in path],
            width=round(width * N),
            fill=level,
            joint="curve",
        )

    # Remove the three short generic folds and the unsupported rising saw.
    # Retain the descending saw. The lower fan is retraced below.
    for j in (0, 5, 10):
        ink.line(
            [vertex(122 - j, 300), vertex(130 - j, 309), vertex(121 - j, 315)],
            width=4 * N,
            fill=0,
            joint="curve",
        )
    ink.line(
        [vertex(151 + i * 5.5, 418 - i * 3.8 - 5.4 * (i % 2)) for i in range(11)],
        width=4 * N,
        fill=0,
        joint="curve",
    )

    # Three diagonal marks inside the oval. The left edge disappears behind
    # the nearer entrance reveal. The outer two lobes share a shallow notch.
    line(
        [(1519, 1288), (1521, 1295), (1526, 1299), (1530, 1297), (1536, 1291)], 2.3, 178
    )
    line([(1522, 1285), (1529, 1273)], 3.1, 198)
    line([(1523, 1294), (1533, 1278)], 3.6, 215)
    line([(1528, 1299), (1535, 1285)], 3.85, 204)
    line([(1527, 1299), (1532, 1297), (1537, 1291)], 2.2, 231)
    line(
        [
            (1517, 1302),
            (1523, 1307),
            (1529, 1304),
            (1533, 1307),
            (1537, 1305),
            (1540, 1297),
        ],
        2.2,
        186,
    )
    line(
        [
            (1518, 1310),
            (1522, 1313),
            (1527, 1310),
            (1530, 1307),
            (1535, 1313),
            (1540, 1310),
            (1543, 1303),
        ],
        2.55,
        222,
    )
    # The higher dots, elbow below the tooth and angle above the lower fan.
    line([(1524, 1258), (1543, 1244), (1548, 1263), (1569, 1242)], 1.05, 121)
    for x, y in [
        (1524, 1257),
        (1532, 1251),
        (1541, 1245),
        (1547, 1261),
        (1559, 1252),
        (1568, 1244),
    ]:
        line([(x - 1.5, y + 1.2), (x + 1.5, y - 1.2)], 3.35, 220)
    line([(1578, 1251), (1573, 1282), (1571, 1296), (1578, 1297)], 1.35, 137)
    for a, b in [
        ((1575, 1263), (1574, 1267)),
        ((1573, 1278), (1572, 1284)),
        ((1571, 1292), (1571, 1296)),
        ((1575, 1296), (1578, 1297)),
    ]:
        line([a, b], 3.05, 211)
    line([(1518, 1375), (1548, 1331)], 1.4, 151)
    line([(1532, 1349), (1537, 1372), (1577, 1367)], 1.3, 136)
    for x in [1537, 1546, 1557, 1567]:
        y = 1372 - (x - 1537) / 8
        line([(x, y), (x + 4, y - 1)], 2.9, 201)
    line([(1533, 1350), (1533, 1355)], 2.9, 219)
    line([(1535, 1361), (1536, 1366)], 3, 214)

    # The lowest fan has a sloping broken lip, with narrow offset arcs
    # beneath. Only the exposed strokes agree across the two plates.
    ink.rectangle([uv(1514, 1399), uv(1555, 1444)], fill=0)
    line([(1519, 1420), (1528, 1415), (1538, 1410), (1550, 1401)], 1.9, 186)
    line([(1532, 1414), (1538, 1410)], 2.7, 231)
    line(
        [
            (1522, 1428),
            (1527, 1425),
            (1532, 1427),
            (1538, 1425),
            (1537, 1417),
            (1535, 1414),
        ],
        1.5,
        117,
    )
    line([(1523, 1441), (1532, 1434), (1537, 1430), (1538, 1425)], 1.8, 134)
    line([(1544, 1407), (1547, 1414), (1546, 1424)], 1.5, 112)
    line([(1543, 1428), (1541, 1432), (1538, 1434)], 2.2, 169)
    line(
        [(1549, 1403), (1553, 1415), (1552, 1426), (1549, 1433), (1544, 1436)], 1.8, 138
    )
    line([(1550, 1431), (1548, 1434), (1544, 1436)], 2.4, 191)
    line([(1531, 1446), (1535, 1448), (1540, 1444)], 1.7, 122)
    # The broken rise beyond the scallop and its narrow right-hand return.
    line(
        [
            (1558, 1440),
            (1563, 1431),
            (1566, 1421),
            (1571, 1424),
            (1575, 1415),
            (1579, 1416),
        ],
        1.85,
        142,
    )
    line([(1565, 1421), (1571, 1424)], 2.7, 211)
    line([(1573, 1420), (1575, 1415), (1579, 1416)], 2.75, 231)
    line([(1566, 1437), (1574, 1429)], 1.9, 182)

    # Use the same coverage as the dots above it. The neighbouring
    # western paintings stop at texel 270 and start again at 548.
    # Past chart row 320 compress the remaining height by 0.7, leaving
    # the four upper dots and filter gutter untouched on the next repeat.
    original = strip.resize((768, 1536), Image.Resampling.LANCZOS)
    lower = strip.resize(
        (768, 252), Image.Resampling.LANCZOS, box=(0, 320 * N, 320 * N, 470 * N)
    )
    for part, top in [
        (original.crop((280, 588, 536, 768)), 588),
        (lower.crop((280, 0, 536, 252)), 0),
    ]:
        dots.paste(part.point(dark_ink), (280, top))


east_entrance(p, dots)
west_diagonal(p, turn, dots)
# The east panel stops at column 530. Leave a gutter for mip filtering.
cheek = west_return().point(dark_ink)
dots.paste(cheek, (548, 0))
# Continue the first column through the 0.67 texel at the bevel tip.
# The other 1.61 texels on the cut already lie within the return.
dots.paste(cheek.crop((0, 0, 1, 768)).resize((3, 768)), (545, 0))


# Salon end beyond the eastern stair tower in A47152S and A47153S.
# The model's projected corner obscures the western 15 cm. Paint through
# to the joint. Complete the unseen section beside the tree with the
# same broad repeat as on the other wings.
def east_salon():
    # Transform the print marks to centimetres across and down from
    # (6.98,5.82,4.20) in hall coordinates. No runtime camera input.
    panel = Image.new("L", (294 * N, 440 * N))
    w = round(316.05 * N)
    old = regular.resize((w, w), Image.Resampling.LANCZOS)
    sx = round((6.98 + 1.0245 - 2 * 3.1605) * 100 * N)
    sy = round((2 * 3.1605 - 0.193 - 5.82) * 100 * N)
    for j in range(-1, 2):
        for k in range(-1, 2):
            panel.paste(old, (j * w - sx, k * w - sy))
    ink = ImageDraw.Draw(panel)
    ink.rectangle((0, 0, round(151 * N), 440 * N), fill=0)

    def at(x, y):
        x -= 2000
        y -= 1050
        m = 1 + 0.00006645 * x - 0.000000736 * y
        return vertex(
            (0.93621 * x + 0.000513 * y + 10.294) / m,
            (0.02781 * x + 0.96264 * y + 17.815) / m,
        )

    def pen(path, width=1.5, level=164):
        ink.line(
            [at(x, y) for x, y in path],
            width=round(width * N),
            fill=level,
            joint="curve",
        )

    def pips(points, radius=2.6):
        for x, y in points:
            ink.ellipse(
                [at(x - radius, y - radius), at(x + radius, y + radius)], fill=240
            )

    # The upper and lower stair, horizontal bars, ticks and hollow
    # scallop form one repeat. The lower impression reads more clearly.
    for low in (False, True):
        ox, oy = (2, 330) if low else (0, 0)

        def line(path, w=1.5, p=164, ox=ox, oy=oy):
            pen([(x + ox, y + oy) for x, y in path], w, p)

        line([(1994, 1109), (2070, 1077), (2088, 1106)], 1.45, 165)
        line(
            [
                (2088, 1106),
                (2092, 1094),
                (2100, 1096),
                (2104, 1088),
                (2111, 1090),
                (2119, 1075),
                (2130, 1078),
                (2137, 1064),
                (2147, 1068),
                (2153, 1057),
            ],
            3.3,
            255,
        )
        line(
            [
                (2007, 1097),
                (2020, 1098),
                (2032, 1100),
                (2037, 1107),
                (2045, 1107),
                (2052, 1111),
                (2060, 1107),
                (2066, 1107),
                (2075, 1095),
                (2071, 1082),
            ],
            1.65,
            211,
        )
        line(
            [
                (2030, 1095),
                (2039, 1101),
                (2050, 1104),
                (2060, 1100),
                (2067, 1089),
                (2065, 1082),
            ],
            1.9,
            208,
        )
        line([(2043, 1090), (2050, 1095), (2058, 1093), (2060, 1083)], 2.8, 230)
        line([(2043, 1090), (2059, 1085)], 4.8, 235)
        for i in range(5):
            line(
                [(1993 + 3 * i, 1064 + 7.6 * i), (2000 + 3 * i, 1061 + 7.6 * i)],
                3.45,
                250,
            )
        line([(2048, 1036), (2050, 1054), (2116, 1047), (2132, 1022)], 1.5, 143)
        for i in range(5):
            line(
                [(2052 + 14 * i, 1054 - i * 1.5), (2060 + 14 * i, 1053 - i * 1.5)],
                3.65,
                231,
            )
        line([(2050, 1054), (2060, 1072), (2070, 1077)], 1, 138)
        line([(2070, 1077), (2104, 1059), (2120, 1074)], 1.25, 139)
        line([(1988, 1128), (2026, 1114), (2031, 1100)], 1.3, 178)
    # Broken diagonal below the upper scallop, flanking return and ticks.
    pen(
        [
            (1982, 1120),
            (1992, 1165),
            (2029, 1168),
            (2051, 1124),
            (2126, 1153),
            (2150, 1135),
        ]
    )
    pips([(2016, 1151), (2059, 1124), (2079, 1133), (2095, 1140), (2111, 1147)], 2.95)
    pen([(1988, 1201), (2072, 1174), (2127, 1257), (2161, 1245)])
    for i in range(5):
        pen([(2099 + i * 2.8, 1167 + 7 * i), (2106 + i * 2.8, 1163 + 7 * i)], 3.35, 245)
    pen([(2028, 1167), (2041, 1183), (2051, 1187), (2063, 1184), (2068, 1176)], 2, 194)
    pen(
        [
            (2008, 1193),
            (2018, 1208),
            (2030, 1216),
            (2042, 1214),
            (2051, 1208),
            (2061, 1209),
            (2070, 1202),
            (2079, 1187),
        ],
        1.9,
        205,
    )
    for i in range(5):
        pen(
            [(2050 + i * 4.6, 1214 + i * 2.7), (2054 + i * 4.6, 1206 + i * 2.7)],
            2.4,
            228,
        )
    # Opposing descending stair, enclosing cut and small rayed shell.
    pen(
        [(1980, 1248), (1995, 1245), (2006, 1230), (2016, 1235), (2019, 1228)], 3.3, 248
    )
    pen(
        [
            (2019, 1228),
            (2043, 1260),
            (2062, 1252),
            (2073, 1296),
            (2112, 1278),
            (2142, 1318),
        ]
    )
    pen([(1987, 1246), (2017, 1294), (2064, 1277)], 1.65, 203)
    pen(
        [
            (2045, 1287),
            (2055, 1288),
            (2052, 1297),
            (2062, 1300),
            (2061, 1306),
            (2072, 1309),
            (2071, 1321),
            (2086, 1325),
            (2083, 1338),
            (2101, 1344),
        ],
        3.7,
        255,
    )
    pen([(2012, 1308), (2023, 1292), (2037, 1285), (2048, 1293)], 1.6, 188)
    pen(
        [
            (2015, 1299),
            (2018, 1307),
            (2022, 1313),
            (2031, 1314),
            (2041, 1325),
            (2053, 1324),
            (2063, 1319),
            (2068, 1310),
        ],
        1.9,
        212,
    )
    pen(
        [
            (2025, 1300),
            (2025, 1309),
            (2030, 1316),
            (2041, 1319),
            (2050, 1315),
            (2055, 1307),
        ],
        1.85,
        218,
    )
    pen([(2044, 1306), (2036, 1311), (2031, 1305), (2040, 1299)], 3.3, 235)
    for i in range(5):
        pen([(1996 + i * 8, 1322 - i * 1.7), (1991 + i * 8, 1335 - i * 0.7)], 3.6, 252)
    pen([(1991, 1342), (2014, 1330), (2050, 1360), (2109, 1354), (2119, 1376)])
    pen([(2058, 1251), (2136, 1219), (2151, 1240)])
    pen([(2028, 1207), (1998, 1219), (1992, 1204), (1977, 1208)])
    # The long dimension runs across A between the dot and hatch rows.
    return panel.transpose(Image.Transpose.TRANSPOSE).resize(
        (236, 146), Image.Resampling.LANCZOS
    )


dots.paste(east_salon().point(dark_ink), (290, 428))


# Full-height return just behind the eastern stair. Blank portions low
# on its left are embedded in the stair enclosure. This narrow gap in G
# falls between the two west faces, above the sill fields.
def east_cheek():
    panel = Image.new("L", (258 * N, 804 * N))
    ink = ImageDraw.Draw(panel)

    def point(x, y):
        x -= 2000
        y -= 1050
        m = 1 + 0.00006645 * x - 0.000000736 * y
        return vertex(
            (0.8614 * x + 0.000283 * y + 253.845) / m,
            (0.051995 * x + 0.86872 * y + 420.784) / m,
        )

    def pen(path, w=2, k=185):
        ink.line([point(*p) for p in path], width=round(w * N), fill=k, joint="curve")

    def dots(path, r=2.8):
        for x, y in path:
            ink.ellipse([point(x - r, y - r), point(x + r, y + r)], fill=248)

    # A47152S/53S. Eye below the rising edge, three lower arc groups.
    pen([(1903, 895), (1991, 860), (2007, 883)])
    pen([(1950, 875), (1963, 887), (1975, 879), (1979, 866)], 4, 235)
    pen(
        [(1948, 882), (1957, 892), (1964, 899), (1977, 895), (1980, 890), (1991, 883)],
        2.6,
        212,
    )
    dots([(1969, 853), (1981, 864), (1994, 862)])
    pen([(1932, 902), (1985, 919), (1982, 974), (1956, 990), (1923, 989)], 1.4)
    pen(
        [
            (1932, 994),
            (1948, 999),
            (1958, 1011),
            (1968, 1010),
            (1979, 1000),
            (1990, 1002),
            (2001, 995),
        ],
        2.55,
        205,
    )
    pen(
        [(1948, 993), (1962, 998), (1970, 992), (1979, 992), (1988, 984), (1981, 962)],
        2,
        217,
    )
    pen([(1962, 1025), (1967, 1018)], 3.4, 235)
    for i in range(4):
        pen([(1971 + i * 7, 1026 + i * 4), (1975 + i * 7, 1018 + i * 4)], 3.5, 231)
    pen([(1924, 1004), (1959, 1053), (2007, 1033)], 1.8, 150)
    pen([(1908, 1105), (1958, 1084), (1992, 1135), (2008, 1129)])
    pen(
        [
            (1958, 1091),
            (1975, 1091),
            (1973, 1103),
            (1984, 1104),
            (1981, 1111),
            (1993, 1116),
        ],
        4.6,
        255,
    )
    pen(
        [(1930, 1114), (1939, 1103), (1947, 1098), (1956, 1101), (1967, 1108)], 2.8, 240
    )
    pen(
        [(1937, 1110), (1946, 1123), (1956, 1126), (1968, 1121), (1971, 1114)], 2.7, 229
    )
    pen(
        [
            (1931, 1117),
            (1944, 1134),
            (1953, 1139),
            (1965, 1136),
            (1974, 1137),
            (1985, 1128),
        ],
        2.95,
        218,
    )
    pen(
        [(1911, 1104), (1954, 1175), (1968, 1175), (1974, 1198), (2007, 1191)],
        1.75,
        165,
    )
    pen([(1929, 1203), (1963, 1198), (1954, 1223), (1924, 1240)], 2.7, 217)
    pen(
        [
            (1923, 1233),
            (1948, 1246),
            (1963, 1237),
            (1970, 1246),
            (1980, 1240),
            (1982, 1230),
            (1993, 1228),
        ],
        3.35,
        244,
    )
    pen(
        [
            (1927, 1243),
            (1948, 1259),
            (1961, 1254),
            (1970, 1264),
            (1982, 1263),
            (1990, 1251),
            (2003, 1252),
        ],
        2.45,
        205,
    )
    pen([(1950, 1275), (1993, 1263), (2005, 1287)])
    pen([(1953, 1276), (1927, 1316), (1957, 1346), (1997, 1311)], 1.8, 178)
    dots([(1969, 1277), (1991, 1275)], 3.1)
    pen(
        [
            (1905, 1336),
            (1938, 1326),
            (1943, 1333),
            (1953, 1335),
            (1959, 1344),
            (1972, 1344),
            (1978, 1338),
            (1987, 1337),
        ],
        2.2,
        206,
    )
    pen(
        [
            (1919, 1337),
            (1938, 1347),
            (1960, 1358),
            (1972, 1361),
            (1987, 1355),
            (1991, 1349),
            (2008, 1348),
        ],
        2.8,
        234,
    )
    pen([(1940, 1351), (1983, 1417), (2005, 1411)], 1.7, 151)
    dots([(1968, 1375), (1976, 1385), (1983, 1391), (1991, 1395), (1998, 1399)], 3.4)
    pen(
        [(1960, 1369), (1963, 1377), (1969, 1380), (1977, 1386), (1996, 1397)], 2.1, 185
    )
    return panel.crop((143 * N, 0, 258 * N, 804 * N)).resize(
        (66, 744), Image.Resampling.LANCZOS
    )


base.paste(east_cheek(), (204, 12))


# Subordinate lines beneath the existing paired zigzag. Strongest pale
# stair at (1020,636), compare the second partial one at (777,655).
def upper_front():
    high = Image.new("L", (1400 * N, 128 * N), 128)
    ink = ImageDraw.Draw(high)

    def mark(path, width, fill):
        ink.line(
            [vertex(x, y) for x, y in path],
            width=round(width * N),
            fill=fill,
            joint="curve",
        )

    for i, left in enumerate([35, 273, 511, 750, 989, 1228]):
        level = [83, 65, 0, 96, 98, 71][i]
        mark(
            [
                (left + x, 12 + y)
                for x, y in [(0, 0), (0, 13), (12, 14), (10, 23), (21, 25), (20, 34)]
            ],
            4,
            level,
        )
        mark(
            [(left - 41, 38), (left - 9, 72), (left + 88, 65), (left + 105, 24)],
            1.6,
            161,
        )
        mark([(left + 90, 51), (left + 161, 28), (left + 203, 65)], 1.8, 195)
        mark(
            [(left + 124, 43), (left + 136, 50), (left + 149, 48), (left + 156, 33)],
            3,
            76,
        )
        mark(
            [(left + 112, 48), (left + 130, 63), (left + 153, 60), (left + 170, 43)],
            2,
            107,
        )
    return high.resize((768, 27), Image.Resampling.LANCZOS)


step.paste(128, (0, 185, 768, 228))
step.paste(upper_front(), (0, 193))


def garden_repeat():
    """A45587S/A45588S. Centimetres right and down, origin on
    the central arris plane at u=4.2, y=9.46. The same composition
    reappears 124.5 cm right and 158.5 cm lower. Exclude diagonal
    scratches at x770 y785 in A45587S, absent from the second scan.
    """
    chart = Image.new("L", (round(373.5 * N), 634 * N), 128)
    brush = ImageDraw.Draw(chart)

    def draw(j, k, faces):
        def xy(x, y):
            return vertex(62.25 + x + 124.5 * j, y + 317 * k + 158.5 * j)

        def pen(path, width, colour):
            brush.line(
                [xy(*p) for p in path],
                fill=colour,
                width=round(width * N),
                joint="curve",
            )

        # Subtle changes of value between adjacent stones repeat
        # independently of the dark outline.
        if faces:
            for shell in [
                [
                    (62, 145),
                    (130, 119),
                    (143, 150),
                    (179, 130),
                    (198, 166),
                    (166, 194),
                    (110, 170),
                    (56, 177),
                ],
                [
                    (171, 214),
                    (211, 174),
                    (233, 164),
                    (253, 190),
                    (244, 241),
                    (210, 256),
                ],
                [(58, 239), (133, 215), (134, 259), (85, 262)],
            ]:
                brush.polygon([xy(*p) for p in shell], fill=145)
            return
        # Overlapping polygon edges and the short ascending step.
        for seam in [
            [(26, 123), (43, 149), (56, 177), (132, 159)],
            [
                (44, 101),
                (62, 145),
                (130, 119),
                (143, 150),
                (207, 112),
                (225, 132),
                (269, 118),
            ],
            [(31, 196), (89, 208), (111, 168), (166, 195), (180, 187)],
            [(178, 130), (200, 170), (248, 153)],
            [(218, 164), (244, 198), (259, 218)],
            [(170, 216), (209, 255), (227, 239), (232, 257), (262, 255)],
            [(88, 89), (103, 82), (108, 99), (174, 94), (175, 82), (203, 78)],
            [(0, 256), (49, 252), (53, 237), (133, 215), (134, 260), (168, 256)],
        ]:
            pen(seam, 2.2, 201)
        pen(
            [
                (144, 145),
                (148, 137),
                (157, 139),
                (161, 134),
                (168, 134),
                (176, 119),
                (184, 121),
                (190, 109),
                (199, 111),
                (204, 106),
            ],
            3.1,
            26,
        )
        # A45587S and A45588S. The other saw follows the descending
        # joint. Short, separated dashes turn the corner beside it.
        pen(
            [
                (222, 162),
                (235, 164),
                (234, 172),
                (241, 174),
                (240, 181),
                (251, 185),
                (250, 196),
                (264, 200),
                (263, 209),
                (271, 212),
                (270, 218),
            ],
            3.45,
            19,
        )
        for x, y in [(284, 145), (282, 156), (280, 167), (278, 178), (276, 189)]:
            pen([(x, y), (x - 1, y + 5)], 3.0, 40)
        for x, y in [(33, 197), (45, 199), (57, 202), (69, 204)]:
            pen([(x, y), (x + 6, y + 1)], 3.0, 36)
        # Paired half-shells and a smaller split shell.
        for x, y in [(106, 129), (103, 225)]:
            pen([(x - 43, y + 15), (x + 26, y - 9)], 3, 244)
            arc = [
                (
                    x + 10 * math.cos(i * math.pi / 20),
                    y
                    + 8 * math.sin(i * math.pi / 20)
                    - 3.5 * math.cos(i * math.pi / 20),
                )
                for i in range(21)
            ]
            pen(arc, 5.6, 231)
            brush.polygon([xy(*p) for p in arc], fill=3)
        for path in [
            [
                (80, 141),
                (85, 148),
                (92, 151),
                (97, 150),
                (101, 155),
                (107, 157),
                (114, 154),
                (119, 149),
                (124, 149),
                (129, 144),
                (131, 134),
            ],
            [(90, 138), (99, 146), (109, 145), (121, 138), (124, 130)],
            [
                (76, 235),
                (81, 240),
                (88, 242),
                (96, 249),
                (103, 250),
                (111, 246),
                (115, 242),
                (122, 242),
                (127, 237),
                (130, 229),
            ],
            [(84, 233), (95, 240), (105, 241), (118, 237), (120, 231)],
            [
                (179, 208),
                (204, 194),
                (209, 203),
                (216, 205),
                (226, 203),
                (232, 207),
                (242, 203),
            ],
            [(206, 194), (215, 199), (226, 200), (233, 199), (240, 195)],
        ]:
            pen(path, 5.2, 175)
            pen(path, 2.35, 37)
        # Separated rays flank opposite sides of the two shells.
        for path in [
            [(71, 147), (79, 149)],
            [(68, 153), (75, 154)],
            [(66, 159), (71, 159)],
            [(65, 164), (69, 166)],
            [(74, 166), (78, 160)],
            [(84, 161), (85, 152)],
            [(118, 248), (127, 250)],
            [(120, 255), (129, 257)],
            [(122, 262), (128, 263)],
            [(123, 268), (127, 268)],
            [(109, 260), (112, 254)],
            [(113, 265), (116, 259)],
            [(184, 199), (190, 202)],
            [(187, 195), (193, 197)],
            [(191, 190), (202, 193)],
            [(197, 184), (201, 192)],
            [(191, 208), (196, 202)],
            [(202, 207), (205, 201)],
            [(214, 187), (224, 179)],
            [(218, 192), (229, 183)],
            [(226, 193), (233, 186)],
        ]:
            pen(path, 3, 17)
        for x, y in [(123, 167), (137, 174), (152, 181), (166, 187)]:
            brush.ellipse([xy(x - 5.1, y - 5.1), xy(x + 5.1, y + 5.8)], fill=215)
            brush.ellipse([xy(x - 3.5, y - 3.5), xy(x + 3.5, y + 3.5)], fill=5)
        # A45587S and A45588S. Five dabs on the upper ledge and
        # fourteen down the diagonal. These are dark on the turns
        # and pale on the long walls, with open intervals on both.
        # The ledge dots are smaller and weaker than the lower run.
        for i in range(5):
            x, y = 115 + 12.5 * i, 94.5 - 0.85 * i
            brush.ellipse([xy(x - 1.8, y - 1.5), xy(x + 1.8, y + 1.5)], fill=54)
        for i in range(14):
            x, y = 157 + 2.55 * i, 205 + 7.05 * i
            brush.ellipse([xy(x - 3.2, y - 2.2), xy(x + 3.2, y + 2.2)], fill=25)

    for faces, j, k in itertools.product([True, False], range(-3, 5), range(-2, 6)):
        draw(j, k, faces)
    return chart.resize((384, 768), Image.Resampling.LANCZOS)


# Only columns 285–570 of B are sampled by the eastern bevel and
# western cut. Reserve 32 pixels around the garden repeat for filtering.
garden = garden_repeat()
base.paste(garden.crop((32, 0, 192, 768)), (608, 0))
base.paste(garden.crop((192, 0, 384, 768)), (0, 0))


# Middle stair panels in 100 × 116 local units, horizontal then down.
# Middle east is wider than the west. The warm and pale colours are estimates.
def middle_east():
    panel = Image.new("L", (100 * N, 116 * N), 128)
    ink = ImageDraw.Draw(panel)

    def pen(path, w=1.4, k=182):
        ink.line(
            [(round(x * N), round(y * N)) for x, y in path],
            fill=k,
            width=round(w * N),
            joint="curve",
        )

    # Oblique above the smaller eye at (1876,830). The bright triangular
    # margin on the right in one exposure is not a painted accent.
    pen([(20, 58), (28, 57), (38, 54), (43, 52), (49, 51), (57, 46)], 1.5, 201)
    pen([(32, 61), (36, 64.5), (39, 65.6), (43, 65), (50.8, 60.8)], 2.1, 219)
    pen([(42.2, 51.9), (46.5, 51.3), (49.6, 50.6)], 2.7, 223)
    # Two unequal scallops turn at (1872,867) and (1884,858).
    pen([(29, 67), (30.3, 69), (33.4, 73)], 2.3, 212)
    pen([(20, 74), (24, 76.3), (27, 76.6), (31, 75.5)], 2.1, 203)
    pen([(32, 79), (35, 81), (40, 83), (44, 83), (47.6, 81.6), (50, 78)], 2.5, 237)
    pen([(48, 71), (50, 73.2), (53, 73.7), (57, 72), (60.5, 70)], 2.25, 219)
    # Broken descent. Five stronger lengths with varying intervals in the
    # plates, then a thin returning line under a shorter parallel stitch.
    pen([(50, 30), (71.4, 75), (78, 72.8), (87, 67)], 1.5, 183)
    for x, y, half, strength in [
        (53.6, 37, 2.6, 211),
        (57.4, 45.8, 2, 235),
        (62.4, 55.4, 2.5, 231),
        (66.2, 64, 1.8, 214),
        (70.4, 72.4, 2.7, 241),
    ]:
        pen([(x - half * 0.48, y - half), (x + half * 0.48, y + half)], 3.25, strength)
    pen([(76.5, 63.2), (80.3, 66.5)], 2.6, 218)
    return panel.resize((100, 116), Image.Resampling.LANCZOS)


def middle_west():
    # October 52/53. Opposite to the lower row of dark dashes, the
    # elbows near (772,891) turn pale against a dark diagonal.
    panel = Image.new("L", (100 * N, 116 * N), 128)
    ink = ImageDraw.Draw(panel)

    def pen(path, w, k):
        ink.line(
            [vertex(x, y) for x, y in path], fill=k, width=round(w * N), joint="curve"
        )

    pen(
        [(23.3, 71), (26.1, 77), (30.2, 76), (41.9, 68.5), (51.2, 63.7), (60.5, 57.3)],
        2.1,
        225,
    )
    pen([(24, 73), (26, 77), (29, 77)], 2.4, 247)
    pen(
        [(60.5, 57.3), (62, 60), (64.3, 65.5), (71.2, 75.4), (76.2, 85.6), (81, 97)],
        2.5,
        193,
    )
    pen([(64, 57.2), (70, 53.8), (78, 49.5), (87, 43.8), (91.5, 41)], 2.0, 186)
    pen([(43, 61.5), (51, 54), (55, 52)], 1.6, 174)
    pen([(26.1, 68.4), (28, 73), (31.2, 71)], 2.3, 54)
    pen([(33, 66.3), (37.6, 65.8), (41.9, 59.2), (47.7, 59.9), (50.5, 59.6)], 3.3, 28)
    pen([(51.3, 58.2), (53.5, 49.4), (56, 47.1), (61, 47.8)], 3.4, 35)
    pen(
        [
            (64.2, 45.5),
            (67.6, 47.1),
            (70.2, 42.8),
            (73.1, 36),
            (75.6, 35.6),
            (80.6, 38.3),
            (84, 36.8),
            (83.6, 32.3),
        ],
        4.15,
        8,
    )
    pen([(63.3, 55.4), (65, 60.7)], 2.85, 20)
    pen([(70, 67.3), (73, 72)], 2.4, 75)
    pen([(76.8, 76), (79.5, 81.3)], 2.7, 52)
    pen([(81.5, 86), (84.4, 90.6)], 2.3, 36)
    pen([(85.5, 93), (88, 95.3)], 2.2, 72)
    return panel.resize((100, 116), Image.Resampling.LANCZOS)


def upper_east():
    # A47152S and A47153S. Descending stroke near (1857,695), short
    # lower return and two strokes to the right. The rest is unresolved.
    panel = Image.new("L", (100 * N, 116 * N), 128)
    ink = ImageDraw.Draw(panel)

    def pen(path, width, value):
        ink.line(
            [vertex(x, y) for x, y in path],
            fill=value,
            width=round(N * width),
            joint="curve",
        )

    pen([(22.6, 34), (25, 38), (28, 43), (30, 49.5), (33, 56.4)], 2.55, 204)
    pen([(28, 43), (29, 46.8)], 2.8, 220)
    pen([(33, 56.4), (35.5, 58.5), (40, 57.3), (42, 56.7)], 2.25, 208)
    pen([(37.5, 51.5), (43.5, 50.5), (46, 46), (49, 38.4)], 2.05, 189)
    pen([(67.8, 40), (72, 40.8), (78.8, 39.6)], 1.9, 194)
    pen([(57.5, 54), (62, 53), (70, 51), (78, 47.4), (87, 45.5)], 1.95, 195)
    return panel.resize((100, 116), Image.Resampling.LANCZOS)


# Reserve a 16 texel neutral border around the signed stair paintings.
for u, v, panel in [
    (316, 76, middle_west()),
    (460, 76, middle_east()),
    (316, 532, upper_east()),
]:
    base.paste(128, (u - 16, v - 16, u + 116, v + 132))
    base.paste(panel, (u, v))

def drum_head():
    """A47152S and A47153S. Centimetres right and down on the front
    lintel. Repeat between the two fluted centres 2.425 m apart.
    The strongest strokes recur in both copies in both exposures.
    """
    sheet = Image.new("L", (round(242.5 * N), 67 * N), 128)
    brush = ImageDraw.Draw(sheet)

    def stroke(path, width, tint):
        brush.line([vertex(*q) for q in path], fill=tint, width=round(width * N), joint="curve")

    # Pale rising strokes. Below the fourth the evidence weakens at left.
    for x, y, value in [(6, 28, 213), (6.5, 37.5, 194), (10, 43, 201), (13, 49.5, 196)]:
        stroke([(x - 4, y + 2), (x + 4, y - 2)], 3.25, value)
    stroke([(9, 26), (15, 22), (23, 21)], 1.9, 190)

    # Offset, fluted core with a folded edge.
    stroke([(28, 30), (31, 26), (36, 29), (34, 32)], 2.45, 207)
    stroke([(34, 19), (41, 21)], 3.3, 221)
    stroke([(41, 18), (50, 14)], 3.2, 220)
    stroke([(45, 26), (42, 33)], 2.9, 205)
    stroke([(50, 24), (49.5, 31.5)], 3.7, 238)
    stroke([(53, 21), (55, 26), (61, 30)], 2.8, 221)
    stroke([(58, 16), (59, 22), (66, 26)], 3.1, 223)
    stroke([(72, 24), (76, 27), (83, 30), (88, 26)], 3.45, 239)

    # The angular descent repeats beside the five broken pale dashes.
    stroke([(98, 13), (99, 21), (110, 24), (109, 35), (117, 37), (116, 43)], 3.3, 226)
    for i in range(5):
        x, y = 129 + 11.6 * i, 18.5 + 2.1 * i
        stroke([(x - 4, y - 1), (x + 4, y + 1)], 3.6, 249)
    stroke([(179, 27), (182, 19), (186, 12)], 2.7, 210)
    stroke([(147, 30), (145, 48)], 2.1, 175)

    # A wider return and short highlights approaching it. The left
    # end is cut off by the window surround and varies between repeats.
    stroke([(154, 56), (169, 53), (184, 47), (202, 39), (216, 34)], 1.9, 174)
    for x, y in [(158, 54), (183, 47.5), (196, 44), (202, 39), (213.5, 35.5)]:
        stroke([(x - 3, y + 1.1), (x + 3, y - 1.1)], 2.7, 193)
    stroke([(188, 53), (195, 50)], 5, 239)
    return sheet.resize((128, 68), Image.Resampling.LANCZOS)


def garden_head():
    """Pale marks above the broad garden light in the June Dumas exposures.

    Centimetres right and down on the plaster. The two high-contrast
    steps sit about 2.66 m apart. The weak lines between them are
    interrupted in both exposures. Keep the surround transparent to
    the normal finish (128 in the signed channel).
    """
    sheet = Image.new("L", (round(266.1 * N), 67 * N), 128)
    brush = ImageDraw.Draw(sheet)

    def stroke(path, width, tint):
        brush.line([vertex(*p) for p in path], fill=tint, width=round(width * N), joint="curve")

    # A shallow rising return and three short strokes over a hooked edge.
    stroke([(3, 50), (15, 45), (23, 40), (35, 35)], 2.5, 193)
    stroke([(4, 50), (10, 47)], 3.8, 212)
    for x, y, value in [(56, 12, 194), (61, 18.5, 223), (64, 26, 240)]:
        stroke([(x - 4, y + 1.5), (x + 4, y - 1.5)], 3.3, value)
    stroke([(62, 47), (69, 42), (68, 37), (74, 35)], 2.2, 178)
    stroke([(74, 29), (80, 33), (83, 40)], 2.6, 182)
    stroke([(70, 55), (77, 52), (83, 46)], 3.3, 219)

    # A bright centre, with a weaker broken arc below.
    stroke([(94, 33), (101, 35), (108, 32), (113, 33), (118, 31)], 2.25, 179)
    stroke([(99, 21), (104, 22), (111, 20)], 4.7, 242)
    stroke([(117, 25), (123, 22)], 2.1, 172)

    # Stepped rising edge, then the steep descent to a low lip.
    stroke([(145, 33), (148, 27), (156, 26), (158, 23), (164, 22),
            (165, 19), (171, 18), (174, 10)], 4.1, 241)
    # The dark interruption before the fall remains open on both repeats.
    stroke([(182, 17), (187, 21), (192, 30), (196, 35), (202, 45), (204, 52)], 3.95, 229)
    stroke([(185.3, 23.2), (190.8, 20.8)], 5.0, 239)
    stroke([(204, 54), (214, 52), (221, 49), (236, 43)], 3.5, 221)
    stroke([(208, 54), (214, 52)], 3.8, 236)
    stroke([(230, 55), (236, 52)], 4.0, 220)
    return sheet.resize((128, 68), Image.Resampling.LANCZOS)


# Signed paint on the three observed lintels. Keep the repeat in the
# gutters for mip filtering. These rows are outside the eastern saw band.
for y, panel in [(532, drum_head()), (644, garden_head())]:
    base.paste(128, (432, y - 16, 592, y + 84))
    base.paste(panel, (448, y))
    base.paste(panel.crop((112, 0, 128, 68)), (432, y))
    base.paste(panel.crop((0, 0, 16, 68)), (576, y))

# The garden walls themselves, from two photographs, in place of the drawing above.
import numpy as np  # noqa: E402
from pomone_garden import field, lay  # noqa: E402

chart = np.array(base)
strip = field(lay(np.hstack([chart[:, 640:], chart[:, :128]])))
# With margins as wide as before, so that far views don't blend in what lies beside.
for x in [*range(192), *range(608, 768)]:
    chart[:, x] = strip[:, (x + 128) % 256]
base = Image.fromarray(chart)

tile = Image.merge("RGBA", (regular, step, base, dots))
tile.save("src/places/pomone/pomoneGold.png", optimize=True)
