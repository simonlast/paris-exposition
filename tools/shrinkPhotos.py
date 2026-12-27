"""Save the heavy photographs of the site again at a normal JPEG quality.

  python3 tools/shrinkPhotos.py <folder for the originals> [--write]

Some museum files were opened and saved once more at quality 100, which triples their
size and adds nothing. For each photograph under public/photos that was saved above
quality 94 or so, this tries 90 to 95 and takes the one closest to the file as it is.
That is usually the quality it had before. The size in pixels stays the same, and a file
that would change visibly or would not shrink by a fifth is left alone. The original goes to the folder first
(on a local disk: the shared project folder adds data to a JPEG, so send it there as a tar),
and its size and checksum go to research/photographs/originals.json.
"""
import hashlib
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, JpegImagePlugin

root = Path(__file__).resolve().parent.parent
photos = root / 'public/photos'
listed = root / 'research/photographs/originals.json'


def pixels(data):
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).astype(np.int16)


def smaller(raw):
    """The closest smaller file, its quality and its mean and worst local difference."""
    image = Image.open(io.BytesIO(raw))
    if sum(image.quantization[0]) > 520:
        return None
    keep = {k: image.info[k] for k in ('icc_profile', 'exif') if image.info.get(k)}
    if image.mode != 'L':
        keep['subsampling'] = max(0, JpegImagePlugin.get_sampling(image))
    before = pixels(raw)
    best = None
    for quality in range(90, 96):
        out = io.BytesIO()
        image.save(out, 'JPEG', quality=quality, optimize=True, progressive=True, **keep)
        change = np.abs(pixels(out.getvalue()) - before).mean(-1)
        h, w = (n // 32 * 32 for n in change.shape)
        local = change[:h, :w].reshape(h // 32, 32, -1, 32).mean((1, 3)).max()
        if best is None or change.mean() < best[2]:
            best = out.getvalue(), quality, change.mean(), local
    # One that would change more was not saved twice, and has something to lose.
    return best if len(best[0]) < 0.8 * len(raw) and best[2] < 0.3 else None


def main():
    folder = Path(sys.argv[1])
    write = '--write' in sys.argv
    record = json.loads(listed.read_text()) if listed.exists() else {}
    before = after = 0
    for path in sorted(photos.rglob('*.jpg')):
        raw = path.read_bytes()
        found = smaller(raw)
        if not found:
            continue
        data, quality, mean, local = found
        name = str(path.relative_to(photos))
        before += len(raw)
        after += len(data)
        print(f'{name} {len(raw) / 1e6:.2f} to {len(data) / 1e6:.2f} MB, quality {quality}, '
              f'change {mean:.2f}, worst patch {local:.2f} of 255', flush=True)
        if not write:
            continue
        kept = folder / name
        kept.parent.mkdir(parents=True, exist_ok=True)
        kept.write_bytes(raw)
        if kept.read_bytes() != raw:
            raise OSError('The copy of ' + name + ' is not whole')
        record[name] = {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
        path.write_bytes(data)
    print(f'{before / 1e6:.1f} to {after / 1e6:.1f} MB')
    if write:
        listed.parent.mkdir(parents=True, exist_ok=True)
        listed.write_text(json.dumps(dict(sorted(record.items())), indent=1) + '\n')


main()
