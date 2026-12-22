"""Atlas for five shops on the avenue: the art bookshop, Baignol & Farjon,
Duranton, Cheuret and the Manuel studio.

Usage: python3 tools/storefront/boutiques/avenue_prints.py ART FONTS
ART holds the museum pictures listed in research/sources/boutiques.json. FONTS
holds Old Standard TT, for the printed titles of books only.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shop_prints import Atlas, photo  # noqa: E402

art, fonts = Path(sys.argv[1]), Path(sys.argv[2])
a = Atlas()
gold = (222, 180, 98)


def type_on(im, lines, colour, strength=0.92):
    """Set lines of type: text, size, middle x, baseline y and letter space."""
    h, w = im.shape[:2]
    m = Image.new("L", (w * 3, h * 3))
    d = ImageDraw.Draw(m)
    for text, size, x, y, space in lines:
        f = ImageFont.truetype(str(fonts / "old-standard-tt-latin-700-normal.ttf"), int(size * 3))
        wide = sum(d.textlength(c, font=f) for c in text) + 3 * space * (len(text) - 1)
        at = 3 * x - wide / 2
        for c in text:
            d.text((at, 3 * y), c, 255, f, "ls")
            at += d.textlength(c, font=f) + 3 * space
    k = np.float32(m.resize((w, h), Image.LANCZOS))[..., None] / 255 * strength
    return im * (1 - k) + np.float32(colour) * k


def rules(im, boxes, colour, wide=1):
    m = np.zeros(im.shape[:2], np.float32)
    for x0, y0, x1, y1 in boxes:
        cv2.rectangle(m, (int(x0), int(y0)), (int(x1), int(y1)), 1.0, wide, cv2.LINE_AA)
    return im * (1 - 0.9 * m[..., None]) + np.float32(colour) * 0.9 * m[..., None]


# Two spines for columns, title and volume tooled in gold on dark labels.
for name, calf, volume in (("spine1", (128, 62, 38), "TOME I"), ("spine2", (128, 62, 38), "TOME II")):
    h, w = 1000, 300
    im = a.leather(calf, h, w, 1.8) * (1 - 0.1 * np.abs(np.linspace(-1, 1, w))[None, :, None])
    for y0, y1, c in ((190, 372, (34, 48, 40)), (560, 662, (34, 48, 40))):
        im[y0:y1, 8:-8] = a.leather(c, y1 - y0, w - 16, 1.6)
    bars = []
    for y in (96, 184, 378, 552, 668, 800, 920):
        bars += [(-9, y - 3, w + 9, y + 3), (-9, y + 7, w + 9, y + 8)]
    im = rules(im, bars, gold, 1)
    im = type_on(im, [("ART", 46, 150, 246, 9), ("DÉCORATIF", 34, 150, 296, 3), ("MODERNE", 34, 150, 346, 5), (volume, 40, 150, 624, 6), ("PARIS", 24, 150, 868, 6), ("1925", 26, 150, 984, 8)], gold)
    for y in (142, 465, 734):
        for r in (26, 18, 5):
            cv2.circle(im, (150, y), r, gold, 1 if r > 5 else -1, cv2.LINE_AA)
        for t in np.arange(0, 2 * np.pi, np.pi / 4):
            cv2.line(im, (int(150 + 8 * np.cos(t)), int(y + 8 * np.sin(t))), (int(150 + 24 * np.cos(t)), int(y + 24 * np.sin(t))), gold, 1, cv2.LINE_AA)
    a.place(name, im)

a.place("marble", a.marble((112, 128, 112), (206, 214, 198), 500, 500, 1.0, 0.13))
a.place("oxblood", a.lacquer((112, 24, 22), 500, 420))
a.place("navy", a.lacquer((13, 25, 62), 500, 400))
# Next to the spines, on their own shelves: stones, metals and cloths.
a.place("alabaster", a.marble((240, 206, 150), (196, 128, 70), 240, 240, 2.4, 0.1, 1.2))
a.place("black", a.lacquer((24, 22, 23), 240, 240))
a.place("gilt", a.metal((228, 186, 104), 240, 240))
a.place("brass", a.metal((214, 172, 98), 240, 240))
a.place("bronze", a.metal((146, 118, 74), 240, 240))
a.place("silver", a.metal((226, 224, 218), 240, 240))
a.place("bluevelvet", a.velvet((30, 48, 98), 240, 240))
a.place("greyvelvet", a.velvet((108, 106, 110), 240, 240))
a.place("bellows", a.weave((132, 130, 128), 240, 240, 3, 0.03))
a.place("greencloth", a.weave((70, 88, 70), 240, 240, 4, 0.05))
a.place("greensilk", a.weave((84, 90, 62), 240, 240, 3, 0.025))
a.place("suede", a.tone((206, 186, 154), 240, 240, (0.05, 18, 7), (0.03, 1.2)))
a.place("shagreen", a.shagreen((156, 170, 146), 240, 240))
a.place("calf", a.leather((132, 66, 38), 240, 240))
a.place("olive", a.leather((72, 78, 48), 240, 240))
a.place("tan", a.leather((186, 134, 82), 240, 240, 1.6))
a.place("redcalf", a.leather((138, 30, 30), 240, 240, 1.6))
a.place("ink", a.leather((34, 38, 54), 240, 240, 1.6))

# Covers of portfolios, set in type as publishers did.
plain = ((226, 214, 188), (178, 190, 182), (150, 60, 44), (204, 160, 92), (62, 80, 96), (232, 226, 212), (96, 104, 76), (190, 120, 96))
titles = (("ÉTOFFES", "JAPONAISES"), ("BIJOUX", "MODERNES"), ("LA PLANTE", "ET L'ORNEMENT"), ("PAPIERS", "PEINTS"), ("FERRONNERIE", "MODERNE"), ("MEUBLES", "1925"), ("TAPIS", "ET TISSUS"), ("VERRERIE", "FRANÇAISE"))
for i, (c, t) in enumerate(zip(plain, titles)):
    im = a.weave(c, 236, 176, 3, 0.03)
    k = 19 if max(map(len, t)) < 11 else 16
    ink = (52, 34, 28) if sum(c) > 380 else (232, 214, 170)
    im = rules(im, [(8, 8, 167, 227), (12, 12, 163, 223)] if i % 2 else [(10, 10, 165, 225), (10, 96, 165, 97)], ink)
    im = type_on(im, [(t[0], k, 88, 58, 1), (t[1], k, 88, 82, 1), ("QUARANTE PLANCHES", 9, 88, 168, 0.6), ("PARIS", 12, 88, 210, 2)], ink)
    a.place("cover" + str(i), im)
# Plates: Japanese textiles and Grasset's drawings for jewels, from the museum.
for i, k in enumerate(("k_DP14480", "k_DP14481", "k_DP14483", "k_DP14485", "k_DP14482")):
    a.place("plate" + str(i), photo(art / (k + ".jpg"), 176, 236, (0.02, 0.02, 0.97, 0.95)))
for i, k in enumerate(("m_DP806612", "m_DP806613")):
    a.place("jewel" + str(i), photo(art / (k + ".jpg"), 176, 236, (0.02, 0.02, 0.98, 0.98)))
# Studio portraits of 1921, printed warm on matt paper.
sepia = ((30, 22, 18), (238, 224, 200))
for i, k in enumerate((1, 10, 12, 14, 17, 18, 20, 21, 23, 24)):
    a.place("portrait" + str(i), photo(art / f"g_{k}.jpg", 176, 236, (0.05, 0.05, 0.95, 0.93), sepia, 22, 205))

a.place("pages", a.pages(110, 236))
a.place("paper", a.tone((232, 224, 206), 110, 236, (0.015, 20), (0.012, 1)))
a.place("steel", a.metal((206, 208, 212), 110, 236))
# Lids of nib boxes.
for i, (c, t) in enumerate((((26, 60, 110), "PLUMES"), ((150, 34, 30), "PLUMES"), ((34, 92, 66), "ACIER"), ((214, 168, 60), "N° 2"))):
    im = a.tone(c, 110, 110, (0.03, 12), (0.02, 1))
    im = rules(im, [(5, 5, 104, 104), (8, 8, 101, 101)], (238, 220, 170))
    dark = (40, 26, 20) if i == 3 else (240, 224, 180)
    im = type_on(im, [("BAIGNOL", 14, 55, 34, 0.5), ("& FARJON", 13, 55, 50, 0.5), (t, 15, 55, 80, 1), ("BOULOGNE", 9, 55, 95, 0.6)], dark)
    a.place("box" + str(i), im)
a.save("avenue")
