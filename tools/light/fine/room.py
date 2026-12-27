"""Does the light around every place of the walk find room on the card? python3 room.py [fine.json]

src/renderer/fine.ts keeps the squares that come nearest. What finds no room is drawn with live light,
so for each place this counts the rows that all squares within reach would take.
"""
import json
import re
import sys

import numpy as np

from layers import BLOCK, ORIGIN, SIDE, WIDE

FILE = sys.argv[1] if len(sys.argv) > 1 else 'public/light/fine/fair/fine.json'
CODE = open('src/renderer/fine.ts').read()
ABREAST = int(re.search(r'abreast = (\d+)', open('src/renderer/rows.ts').read())[1])
REACH = np.array(json.loads(re.search(r'const reach = (\[.*?\])', CODE)[1])[:3])
LIGHT, MORE = (int(re.search(rf'const {name}Size = \[.*, (\d+)\]', CODE)[1]) for name in ('light', 'more'))
ROOM, EDGES = LIGHT // 8, (MORE - LIGHT // 4) // 32

rows = np.array([s[:5] for s in json.load(open(FILE))['squares'] if s[0] < 3])
layer, at = rows[:, 0], rows[:, 1:3]
size = SIDE * 2.0 ** layer * BLOCK * WIDE
low = ORIGIN[[0, 2]] + at * size[:, None]
light, edges = (np.ceil(rows[:, i] / ABREAST) for i in (3, 4))
x, z = np.meshgrid(np.arange(-660, 340, 20), np.arange(-250, 560, 20), indexing='ij')
places = np.stack([x, z], -1).reshape(-1, 2)
places = places[(np.abs(places[:, 0]) < 140) | (places[:, 1] < 0)]
seen = []
for eye in places:
    away = np.maximum(np.maximum(low - eye, eye - low - size[:, None]), 0)
    share = np.hypot(*away.T) / REACH[layer]
    near = np.flatnonzero(share < 1)
    near = near[np.argsort(share[near])]
    fits = np.cumsum(light[near]) <= ROOM
    seen.append((1 if fits.all() else share[near][~fits][0], light[near].sum(), edges[near].sum()))
part, most, sharp = np.array(seen).T
print(f'all within reach at {100 * (part == 1).mean():.0f} % of {len(places)} places, at the worst {100 * part.min():.0f} % of the way')
print(f'rows of light {most.max():.0f} of {ROOM}, of sharp edges {sharp.max():.0f} of {EDGES}')
sys.exit(int(part.min() < 0.8))
