"""Make the small pictures of the source catalogue.

Reads a JSON list of {id, image, large} on standard input. A held picture is
used first, then the copy cached by tools/kahn.py, then the archive's own.
"""
from io import BytesIO
from pathlib import Path
import json, sys, time
import requests
from PIL import Image, ImageOps

out = Path('public/photos/thumbs')
out.mkdir(parents=True, exist_ok=True)
for item in json.load(sys.stdin):
    held = Path('public') / (item.get('image') or '-')
    cached = Path('research/raw/kahn') / (item['id'] + '.jpg')
    path = next((p for p in (held, cached) if p.is_file()), None)
    if path: source = path
    else:
        time.sleep(.7)
        r = requests.get(item['large'], timeout=60, headers={'User-Agent': 'Paris1925Atlas/0.1 (https://github.com/simonlast/paris-exposition)'})
        r.raise_for_status()
        source = BytesIO(r.content)
    with Image.open(source) as im:
        im = ImageOps.exif_transpose(im).convert('RGB')
        im.thumbnail((320, 320), Image.LANCZOS)
        im.save(out / (item['id'] + '.webp'), quality=70, method=6)
