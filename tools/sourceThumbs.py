"""Make the small pictures of the source catalogue, up to 480 px and 40 KB.

Reads a JSON list of {id, image, large, plate} on standard input. A held picture is
used first, cropped to the photograph where it is a printed sheet, then the copy cached by tools/kahn.py, then the archive's own.
"""
from io import BytesIO
from pathlib import Path
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
import requests
from PIL import Image, ImageOps

out = Path('public/photos/thumbs')
out.mkdir(parents=True, exist_ok=True)
def make(item):
    held = Path('public') / (item.get('image') or '-')
    printed = Path('public/photos/plates') / (item['id'] + '.jpg')
    if printed.is_file(): held = printed
    cached = Path('research/raw/kahn') / (item['id'] + '.jpg')
    path = next((p for p in (held, cached) if p.is_file()), None)
    path_held = path == held
    if path: source = path
    else:
        time.sleep(.7)
        r = requests.get(item['large'], timeout=60, headers={'User-Agent': 'photo-catalogue/0.1'})
        r.raise_for_status()
        source = BytesIO(r.content)
    with Image.open(source) as im:
        im = ImageOps.exif_transpose(im).convert('RGB')
        # Trim the taped edge and inventory number of an autochrome plate.
        if item.get('plate'):
            w, h = im.size
            # The portal's copies carry the museum's stamp along the foot.
            foot = .9 if 'opendata' in (item.get('large') or '') and not path_held else .94
            im = im.crop((round(w * .055), round(h * .06), round(w * .945), round(h * foot)))
        im.thumbnail((480, 480), Image.LANCZOS)
        path = out / (item['id'] + '.webp')
        for quality in (74, 64, 54, 44, 34):
            im.save(path, quality=quality, method=6)
            if path.stat().st_size < 40_000: break

with ThreadPoolExecutor(4) as pool: list(pool.map(make, json.load(sys.stdin)))
