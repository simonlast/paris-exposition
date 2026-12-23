"""Lay out matched close-ups. Called by tools/closeups.mjs and tools/blind.mjs.

  closeups.py pair <scan> <folder>    reads the list of crops from standard input
  closeups.py blind <old> <new> <out> <swap>
  closeups.py sheet <folder> <name> …
"""
from pathlib import Path
import json, sys
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
gap = 12


def join(pictures):
    """Tall crops stand side by side, wide ones above each other."""
    w, h = pictures[0].size
    across = w <= 1.15 * h
    n = len(pictures)
    size = (n * w + (n - 1) * gap, h) if across else (w, n * h + (n - 1) * gap)
    sheet = Image.new('RGB', size, 'white')
    for i, p in enumerate(pictures):
        sheet.paste(p.resize((w, h), Image.LANCZOS), (i * (w + gap), 0) if across else (0, i * (h + gap)))
    return sheet


if sys.argv[1] == 'pair':
    scan, out = Image.open(sys.argv[2]).convert('RGB'), Path(sys.argv[3])
    finest = []
    for item in json.load(sys.stdin):
        scene = Image.open(item['scene']).convert('RGB')
        l, t, r, b = item['box']
        box = [l * scan.width, t * scan.height, r * scan.width, b * scan.height]
        finest.append(round((box[2] - box[0]) / scene.width, 2))
        photo = scan.resize(scene.size, Image.LANCZOS, box=box)
        photo.save(out / 'parts' / (item['name'] + '.photo.jpg'), quality=92)
        join([photo, scene]).save(out / (item['name'] + '.jpg'), quality=90)
    print(out.name, f'scan {scan.width} x {scan.height}, scan pixels for each drawn one:', *finest)
elif sys.argv[1] == 'sheet':
    # The same things from other places, two in a row, in the order given.
    out = Path(sys.argv[2])
    pictures = [Image.open(out / (name + '.jpg')).convert('RGB') for name in sys.argv[3:]]
    # The frame of the photograph, in the picture that looks past it.
    for name, p in zip(sys.argv[3:], pictures):
        if name.startswith('2-'):
            w, h = p.size
            edge = (1 - 1 / 1.7) / 2
            ImageDraw.Draw(p).rectangle([edge * w, edge * h, (1 - edge) * w, (1 - edge) * h], outline='yellow')
    tall = max(p.height for p in pictures)
    sheet = Image.new('RGB', (910 * 2, (tall + 10) * -(-len(pictures) // 2)))
    for i, p in enumerate(pictures):
        sheet.paste(p, (910 * (i % 2), (tall + 10) * (i // 2)))
    sheet.save(out.with_suffix('.jpg'), quality=88)
else:
    old, new, out, swap = Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]), sys.argv[5] == '1'
    a, b = (new, old) if swap else (old, new)
    for photo in sorted((new / 'parts').glob('*.photo.jpg')):
        name = photo.name[: -len('.photo.jpg')]
        scenes = [f / 'parts' / (name + '.scene.jpg') for f in (a, b)]
        if not all(s.exists() for s in scenes):
            print(name, 'is not in both sets, left out')
            continue
        join([Image.open(p).convert('RGB') for p in (photo, *scenes)]).save(out / (name + '.jpg'), quality=90)
    for walk in sorted(new.glob('walk-*.jpg')):
        if (old / walk.name).exists():
            join([Image.open(f / walk.name).convert('RGB') for f in (a, b)]).save(out / walk.name, quality=90)
        else:
            print(walk.name, 'is not in both sets, left out')
