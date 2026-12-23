"""Cut the browser tab's icon out of the opening poster.

Simon asked for "a small version of the red part of the intro illustration"
(2026-12-23). The home screen sizes are the print itself. At 16 and 32 pixels its
lines turn to pink mush, so there the stripes and plants around the woman are left
out, and her basket, her dress and the gazelle are run together as a coarser block
print would. The shapes are Bonfils' own; nothing is drawn.

    python3 tools/tabIcon.py    writes public/icons
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path('public/icons')
PAPER, RED, BLACK = (239, 233, 221), (232, 57, 58), (43, 43, 45)
WHOLE = (243, 309, 1011, 1077)
CLOSE = (257, 325, 997, 1065)
# Around the basket, the woman and the front of the gazelle.
FIGURE = [
    (391, 391), (453, 329), (803, 329), (871, 391), (917, 480), (917, 645), (858, 652),
    (812, 576), (851, 659), (885, 741), (871, 837), (803, 908), (768, 967), (858, 951),
    (917, 1057), (878, 1068), (810, 1029), (727, 1068), (659, 1068), (593, 1022),
    (576, 1098), (487, 1098), (510, 999), (343, 1036), (336, 912), (412, 906), (453, 734),
    (549, 768), (645, 672), (508, 672), (428, 549), (412, 686), (359, 656), (335, 549),
    (339, 467),
]  # fmt: skip

poster = Image.open('public/poster.jpg').convert('RGB')
tones = np.asarray(poster).astype(int)
inside = Image.new('L', poster.size, 0)
ImageDraw.Draw(inside).polygon(FIGURE, fill=255)
inside = np.asarray(inside) > 0
red = inside & (tones[..., 0] - tones[..., 1] > 70)
black = inside & (tones.max(2) < 110)


def block(ink, spread, share):
    """The ink with every line thinner than the spread filled in or left out."""
    soft = Image.fromarray((ink * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(spread))
    return soft.point(lambda v: 255 * (v > share * 255)).filter(ImageFilter.GaussianBlur(1.5))


def small(size, spread, share, dark, gap):
    beast = block(black, spread * 0.6, dark)
    page = Image.new('RGB', poster.size, PAPER)
    page.paste(RED, (0, 0), block(red, spread, share))
    page.paste(PAPER, (0, 0), beast.filter(ImageFilter.MaxFilter(gap)))
    page.paste(BLACK, (0, 0), beast)
    icon = page.crop(CLOSE)
    # Rounded like a stamp, so that it sits well on a dark tab.
    corners = Image.new('L', icon.size, 0)
    edge = icon.width - 1
    ImageDraw.Draw(corners).rounded_rectangle((0, 0, edge, edge), edge * 0.12, fill=255)
    icon.putalpha(corners)
    return icon.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
small(16, 12, 0.52, 0.35, 15).save(OUT / '16.png', optimize=True)
small(32, 9, 0.5, 0.4, 9).save(OUT / '32.png', optimize=True)
small(48, 7, 0.5, 0.42, 7).save(OUT / '48.png', optimize=True)
for size in (180, 192, 512):
    icon = poster.crop(WHOLE).resize((size, size), Image.LANCZOS)
    icon.quantize(64, dither=Image.Dither.NONE).save(OUT / f'{size}.png', optimize=True)
