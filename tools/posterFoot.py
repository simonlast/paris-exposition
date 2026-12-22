"""Close the foot of the loading poster with its own printed border.

Bonfils' 1925 sheet was printed with its frame open at the bottom: the National
Gallery of Victoria's copy and the V&A's all stop there. Simon asked for the
missing border on the loading page (2026-12-22), so this turns the poster's top
edge upside down, fits it to the ends of the two sides and lengthens the paper.
Nothing is drawn. The archive keeps the sheet as it survives.

    python3 tools/posterFoot.py    writes public/poster.jpg
"""

import numpy as np
from PIL import Image

SHEET = 'public/photos/archive/poster-bonfils.jpg'
OUT = 'public/poster.jpg'
CUT = 130  # rows of the top edge used, down to where its sides run straight
RULE = 104  # below this row only the sides are used, clear of the lettering
SIDES = (110, 1130)
# Where the frame's inner and outer edges sit at the top, and at the foot.
TOP = (40, 68, 73, 82, 1161, 1169, 1175, 1204)
FOOT = (47, 77, 84, 91, 1168, 1175, 1180, 1210)
LEFT, RIGHT = 1876, 1865  # the last full rows of the two printed sides

sheet = np.asarray(Image.open(SHEET).convert('RGB')).astype(np.float32)
h, w = sheet.shape[:2]
tall = LEFT + CUT - 6
page = np.empty((tall, w, 3), np.float32)
page[:h] = sheet
page[h:] = sheet[h - 1 : h - 1 - (tall - h) : -1]

y, x = np.mgrid[RIGHT - 6 : tall, 0:w].astype(np.float32)
seam = LEFT + (RIGHT - LEFT) * (x - FOOT[0]) / (FOOT[-1] - FOOT[0])
down = y - seam
sx = np.interp(x, (0, *FOOT, w - 1), (0, *TOP, w - 1))
sy = np.clip(CUT - down, 0, CUT + 8)
x0 = np.clip(sx.astype(int), 0, w - 2)
y0 = sy.astype(int)
fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]
edge = (sheet[y0, x0] * (1 - fx) + sheet[y0, x0 + 1] * fx) * (1 - fy) + (
    sheet[y0 + 1, x0] * (1 - fx) + sheet[y0 + 1, x0 + 1] * fx
) * fy
# The paper is a shade different at the two ends of the sheet.
edge *= np.median(sheet[1885:1915, 200:1050], (0, 1)) / np.median(sheet[8:40, 200:1050], (0, 1))
side = (x < SIDES[0]) | (x > SIDES[1])
mix = np.where(side, np.clip(down / 3, 0, 1), np.clip((RULE - sy) / 4, 0, 1))[..., None]
page[RIGHT - 6 :] = page[RIGHT - 6 :] * (1 - mix) + edge * mix
Image.fromarray(page.clip(0, 255).astype(np.uint8)).save(OUT, quality=88, progressive=True)
print(OUT, w, tall)
