"""Lay the same views from two captures side by side: before on the left.

python3 tools/light/sheet.py BEFORE AFTER OUT.jpg [view ...]
"""
import json, sys
from PIL import Image
a, b, out, *names = sys.argv[1:]
names = names or list(json.load(open('tools/light/views.json')))
w, h = 900, 562
sheet = Image.new('RGB', (2 * w, h * len(names)))
for i, name in enumerate(names):
    for k, folder in enumerate((a, b)):
        sheet.paste(Image.open(f'{folder}/{name}.png').convert('RGB').resize((w, h)), (k * w, i * h))
sheet.save(out, quality=88)
