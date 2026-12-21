"""Generate the repeating Pomone tile field. Run from the repository root.

A47152S and A47153S, principal staircase. Approximate tracing in a
320-unit repeat, scaled to 2.94 m by the repeated mark on the bevel.
The return preserves counts and alignments locally. The connecting
plate seams and concealed portions are a reconstruction. Values
control mask coverage in linear space. No photographic pixels enter it.
"""

from PIL import Image, ImageDraw
import math

N = 8
p = Image.new("L", (320 * N, 320 * N))
d = ImageDraw.Draw(p)


def vertex(x, y):
    return round(x * N), round(y * N)


for dy in [-320, 0, 320]:
    for dx in [-320, 0, 320]:

        def v(x, y):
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
            def polar(a, R):
                t = a + theta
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
            (89, 136, 18, -0.61),
            (98, 254, 24, -0.42),
            (128, 92, 19, -0.42),
            (204, 278, 23, 0.72),
            (293, 25, 18, 0.67),
            (267, 206, 26, 0.85),
            (220, 123, 16, -0.75),
            (125, 186, 21, -0.5),
            (313, 31, 11, 0.75),
        ]:
            fan(x, y, r, a)
        for a, b, w, n in [
            ((46, 160), (80, 253), 3.2, 13),
            ((22, 113), (72, 141), 3, 4),
            ((153, 139), (177, 213), 3.4, 10),
            ((69, 262), (112, 277), 3, 6),
            ((201, 124), (251, 144), 3, 4),
            ((278, 152), (300, 221), 2.8, 8),
            ((258, 191), (205, 213), 3, 6),
        ]:
            tick(a, b, w, n)
        for x, y, xp, yp in [
            (31, 105, 1, -1),
            (151, 98, 1, -1),
            (224, 241, 1, 1),
            (264, 106, 1, -1),
            (163, 85, 1, -1),
            (-16, 250, 1, 1),
            (116, 285, 1, 1),
        ]:
            line(
                [
                    (x + i * 5.5 * xp, y + yp * (i * 3.8 + 5.4 * (i % 2)))
                    for i in range(11)
                ],
                1.95,
                252,
            )
        line([(95 + i * 4, 118 + i * 4 + 5 * (i % 2)) for i in range(6)], 1.9, 252)
p.resize((768, 768), Image.Resampling.LANCZOS).save("src/pomoneGold.png")
