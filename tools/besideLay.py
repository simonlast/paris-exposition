"""Lays the pairs of tools/besideWalk.mjs side by side for a blind judge, left and right by chance.

    python3 tools/besideLay.py <folder of pairs> <folder for the judge> <file for the key> [--seed=1]

The brief is docs/critique/walk-beside.md. Each pair gives the whole and four quarters at full size.
The judge must not see the key, nor the names of the pairs' files.
"""
import json, os, random, sys
from glob import glob
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
seed = next((a.split('=')[1] for a in sys.argv if a.startswith('--seed=')), '1')
source, out, keep = args
chance, key = random.Random(seed), {}
pairs = sorted(glob(source + '/*-walk.jpg'))
chance.shuffle(pairs)
for n, walk in enumerate(pairs, 1):
    photo = os.path.basename(walk)[: -len('-walk.jpg')]
    both = [('walk', walk), ('comparison', f'{source}/{photo}-comparison.jpg')]
    chance.shuffle(both)
    left, right = (Image.open(path).convert('RGB') for _, path in both)
    key[f'{n:02d}'] = {'photo': photo, 'A': both[0][0], 'B': both[1][0]}
    folder = f'{out}/{n:02d}'
    os.makedirs(folder, exist_ok=True)
    w, h = left.size
    parts = {'whole': (0, 0, w, h)}
    for i, name in enumerate(('top-left', 'top-right', 'low-left', 'low-right')):
        x, y = (i % 2) * w // 2, (i // 2) * h // 2
        parts[name] = (x, y, x + w // 2, y + h // 2)
    for name, box in parts.items():
        a, b = left.crop(box), right.crop(box)
        sheet = Image.new('RGB', (2 * a.width + 12, a.height), 'white')
        sheet.paste(a, (0, 0))
        sheet.paste(b, (a.width + 12, 0))
        sheet.save(f'{folder}/{name}.jpg', quality=92)
json.dump(key, open(keep, 'w'), indent=1)
print(len(key), 'pairs laid out')
