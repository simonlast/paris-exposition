"""Add a picture of a test piece to an expert area, and measure it.

  python3 tools/crafts/version.py statues acropole shot.png \
    --quad "53,65 613,40 620,402 55,410" --method "Relief solved from shading"

--quad is the piece in the picture: top left, top right, bottom right, bottom
left. Every version is laid on the same frame, so they can be compared. Use
--photo instead of --method to set the photograph itself. Needs numpy and pillow.

The new version is "waiting" until someone looks at it. See docs/crafts/README.md.
"""
import argparse
import datetime
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CRAFTS = ROOT / 'crafts'


def lay_flat(image, quad, size):
    """Warp the quad to an upright picture of the given size."""
    w, h = size
    rows, values = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], quad):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        values += [u, v]
    c = np.linalg.solve(np.array(rows, float), np.array(values, float))
    return image.transform((w, h), Image.Transform.PERSPECTIVE, c, Image.Resampling.BICUBIC)


def blur(a, s):
    r = int(3 * s + 1)
    k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s))
    k /= k.sum()
    a = np.pad(a, r, mode='edge')
    a = np.apply_along_axis(np.convolve, 0, a, k, 'valid')
    return np.apply_along_axis(np.convolve, 1, a, k, 'valid')


def bands(image):
    """Marks about 1.5 and 12 pixels wide, with uneven light divided out."""
    a = np.asarray(image.convert('L'), float) / 255
    a = a / (blur(a, 24) + 1e-3)
    return [blur(a, s) - blur(a, 2 * s) for s in (1.5, 12)]


def agreement(p, q, window=40, slack=6):
    """Mean correlation of small windows, each free to slide a few pixels."""
    found, weight = [], []
    for y in range(slack, p.shape[0] - window - slack, window // 2):
        for x in range(slack, p.shape[1] - window - slack, window // 2):
            a = p[y : y + window, x : x + window]
            a = a - a.mean()
            size = np.sqrt((a * a).sum())
            best = -1.0
            for dy in range(-slack, slack + 1, 2):
                for dx in range(-slack, slack + 1, 2):
                    b = q[y + dy : y + dy + window, x + dx : x + dx + window]
                    b = b - b.mean()
                    best = max(best, (a * b).sum() / (size * np.sqrt((b * b).sum()) + 1e-9))
            found.append(best)
            weight.append(size)
    return float(np.average(found, weights=weight))


def measure(photo, scene):
    (pf, pc), (sf, sc) = bands(photo), bands(scene)
    return {
        'shape': round(agreement(pc, sc), 2),
        'detail': round(agreement(pf, sf), 2),
        'crisp': round(float(sf.std() / sc.std()), 2),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('craft')
    cli.add_argument('piece')
    cli.add_argument('image')
    cli.add_argument('--quad', help='four corners in pixels, the whole picture if left out')
    cli.add_argument('--method', help='one line on how this version was made')
    cli.add_argument('--photo', action='store_true', help='this is the photograph')
    cli.add_argument('--date', default=datetime.date.today().isoformat())
    a = cli.parse_args()

    listing = CRAFTS / f'{a.craft}.json'
    area = json.loads(listing.read_text())
    piece = next((p for p in area['pieces'] if p['id'] == a.piece), None)
    if piece is None:
        cli.error(f'{a.piece} is not in {listing.name}. Add its id, name, photo and size first.')
    if not a.photo and not a.method:
        cli.error('say how this version was made with --method')

    image = Image.open(a.image).convert('RGB')
    w, h = image.size
    quad = [tuple(map(float, c.split(','))) for c in a.quad.split()] if a.quad else [(0, 0), (w, 0), (w, h), (0, h)]
    flat = lay_flat(image, quad, piece['size'])
    folder = CRAFTS / 'pictures' / a.piece
    folder.mkdir(parents=True, exist_ok=True)
    if a.photo:
        flat.save(folder / 'photo.jpg', quality=88)
        return
    version = {'n': len(piece['versions']) + 1, 'date': a.date, 'method': a.method}
    flat.save(folder / f"{version['n']}.jpg", quality=88)
    if area['measured']:
        with Image.open(folder / 'photo.jpg') as photo:
            version |= measure(photo, flat)
    piece['versions'].append(version | {'result': 'waiting', 'why': ''})
    listing.write_text(json.dumps(area, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps(version, ensure_ascii=False))


if __name__ == '__main__':
    main()
