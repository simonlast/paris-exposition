"""Put the live picture beside the same picture under path-traced light.

python3 tools/light/compare.py [view ...] [--live=DIR] [--reference=DIR] [--out=DIR]
Writes one sheet for each view: live, reference, and where they differ. Red is
too bright in the live scene, blue too dark, over a range of two stops.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
sys.argv, args = [sys.argv[0]] + [a for a in sys.argv[1:] if a.startswith('--')], sys.argv[1:]
opt = dict(a[2:].split('=') for a in args if a.startswith('--'))
names = [a for a in args if not a.startswith('--')] or list(json.load(open('tools/light/views.json')))
live, ref = opt.get('live', '.test/light/live'), opt.get('reference', '.test/light/reference')
out = opt.get('out', '.test/light/compare')
os.makedirs(out, exist_ok=True)
grid = json.load(open('src/baked/bounceGrid.json'))
SUN = np.array(grid['sun'], 'f4')
LUMA = np.array([0.2126, 0.7152, 0.0722], 'f4')


def develop(c):
    """The film response of src/renderer/contact.ts, without the sun's glare."""
    small = c[::8, ::8] @ LUMA
    rows, cols = np.mgrid[0:small.shape[0], 0:small.shape[1]]
    near = (((cols + 0.5) / small.shape[1] - 0.5) / 0.42) ** 2 + (((rows + 0.5) / small.shape[0] - 0.55) / 0.38) ** 2
    weight = np.exp(-near) * (1 - 0.65 * np.clip((small - 0.7) / 0.6, 0, 1))
    mean = np.exp((np.log(np.clip(small, 0.002, 0.8)) * weight).sum() / weight.sum())
    iris = np.clip((0.125 / mean) ** 0.6, 1, 12)
    veil = sum(gaussian_filter(c, (s, s, 0)) for s in (10, 25, 60)) / 3
    share = 0.03 / iris
    c = (c * (1 - share) + share * np.minimum(veil, 2.5)) * iris
    h, w = c.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    c = c * (1 - 0.32 * (((x + 0.5) / w - 0.5) ** 2 + ((y + 0.5) / h - 0.5) ** 2))[..., None]
    # `look` in contact.ts
    turn, deep, knee = 0.42, 1.5, 0.45
    c = np.maximum(c * 2**-0.18 * np.array([0.93, 1, 1.115]), 1e-5)
    c = 0.5 * c * ((c @ LUMA)[..., None] / turn) ** (deep - 1) + 0.5 * turn * (c / turn) ** deep
    c = np.where(c < knee, c, knee + (1 - knee) * (1 - np.exp((knee - c) / (1 - knee))))
    grey = (c @ LUMA)[..., None]
    v = np.clip(grey + (c - grey) * 0.92, 0, 1)
    v = np.where(v <= 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)
    return (v * 255 + 0.5).astype('u1'), iris


if __name__ == '__main__':
    for name in names:
        meta = json.load(open(f'{live}/{name}.json'))
        shape = (meta['height'], meta['width'], 4)
        f = {k: np.nan_to_num(np.fromfile(f'{live}/{name}-{k}.bin', 'f4').reshape(shape)[::-1]) for k in ('radiance', 'paint', 'direct', 'indirect', 'place')}
        r = np.load(f'{ref}/{name}.npz')
        k = [a / b for a, b in zip(shape[:2], r['good'].shape)]
        # Nearest keeps edges, and the live frame supplies all texture.
        pick = np.ix_(*(np.minimum((np.arange(n) / s).astype(int), m - 1) for n, s, m in zip(shape[:2], k, r['good'].shape)))
        good, sun, sky = r['good'][pick], r['direct'][pick].astype('f4'), r['indirect'][pick].astype('f4')
        paint, far = f['paint'][..., :3], f['place'][..., 3:]
        now = f['direct'][..., :3] + f['indirect'][..., :3]
        true = sun[..., None] * SUN + sky
        good &= f['paint'][..., 3] == 77
        change = np.where(good[..., None], (true - now) * paint / np.pi * np.exp(-far * 0.0002), 0)
        base = np.clip(f['radiance'][..., :3], 0, 40)
        picture, iris = develop(np.maximum(0, base + change))
        a, b = f['indirect'][..., :3] @ LUMA, sky @ LUMA
        stops = np.where(good, np.log2((a + 0.01) / (b + 0.01)), 0)
        s = np.clip(stops / 2, -1, 1)[..., None]
        diff = np.where(s > 0, 1 - s * np.array([0.1, 1, 1]), 1 + s * np.array([1, 0.8, 0.1]))
        diff = np.where(good[..., None], diff, 0.35)
        real = np.asarray(Image.open(f'{live}/{name}.png').convert('RGB'))
        Image.fromarray(np.hstack([real, picture, (diff * 255).astype('u1')])).save(f'{out}/{name}.jpg', quality=88)
        v = stops[good]
        print(f'{name:16} iris {develop(base)[1]:.2f} -> {iris:.2f}  indirect error, stops: median {np.median(v):+.2f}, spread {np.percentile(v, 10):+.2f} to {np.percentile(v, 90):+.2f}, sunlit {(sun[good] > 0.05).mean():.2f} live {(f["direct"][..., 1][good] > 0.05 * SUN[1]).mean():.2f}')
