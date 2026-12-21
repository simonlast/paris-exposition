"""Generate the repeating Pomone tile field. Run from the repository root.

A47152S and A47153S, principal staircase. Approximate tracing in a
320-unit repeat, scaled to 2.94 m by the repeated mark on the bevel.
The salon returns use a separate 3.16 m estimate. The connecting
plate seams and concealed portions are a reconstruction. Values
control mask coverage in linear space. No photographic pixels enter it.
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
        # A47152S and A47153S. The west stroke rounds a corner. The
        # next two descend beside the east stair, then one on the wing.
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
p.resize((768, 768), Image.Resampling.LANCZOS).save("src/pomoneGold.png")
