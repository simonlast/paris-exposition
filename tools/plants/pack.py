"""Filter the sprig photographs into two atlases. Run by bake.mjs."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

root = Path('.test/plants')
if sys.argv[1] == 'petals':
    # The larger bloom on the periwinkle scan stands in for a geranium
    # floret. Keep its veins and shading, drop its hue.
    im = Image.open(root / 'periwinkle/diff.png').convert('RGBA')
    w, h = im.size
    im = im.crop([round(v * w) for v in (.285, .24, .515, .49)]).resize((512, 512), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    rgb = a[..., :3]
    pink = (rgb[..., 0] > rgb[..., 1] * 1.25) & (a[..., 3] > .5)
    yy, xx = np.mgrid[:512, :512]
    disc = np.hypot(xx - 256, yy - 256) < 40
    v = rgb.max(-1)
    v = np.clip(v / np.percentile(v[pink], 90), 0, 1.1) ** 1.4
    out = np.repeat((np.clip(v, 0, 1) * 255)[..., None], 3, -1).astype(np.uint8)
    Image.fromarray(out).save(root / 'periwinkle/petals.png')
    Image.fromarray(((pink | disc) * 255).astype(np.uint8)).save(root / 'periwinkle/mask.png')
    raise SystemExit

SIZE = 2048
# name: x, y, size, from the top left. Keep in step with src/plantAtlas.ts.
trees = {
    'chestnutBough': (0, 0, 1024), 'elmBough': (1024, 0, 1024),
    'chestnutLeaf': (0, 1024, 512), 'chestnutTwig0': (512, 1024, 512), 'chestnutTwig1': (512, 1536, 512),
    'elmLeaf': (1024, 1024, 512), 'elmTwig0': (1536, 1024, 512), 'elmTwig1': (1536, 1536, 512),
    'box': (0, 1536, 512), 'shrub': (1024, 1536, 512),
}
garden = {
    'geranium': (0, 0, 512), 'umbels': (512, 0, 512), 'daisies': (0, 512, 512), 'grass': (512, 512, 512),
}
garden2 = {'ivy': (1024, 0, 512), 'yew': (1024, 512, 512)}


# The scans were lit from behind. Bring them to the reflectance of summer
# foliage (roughly 5, 9 and 3 per cent) and keep their local variation.
grade = {
    'laurel': (.25, (1., .76, 1.1)),
    'chestnut': (.30, (.60, .50, .72)), 'elm': (.30, (.80, .60, .84)), 'box': (.30, (.80, .66, .9)),
    'shrub': (.25, (.78, .62, .9)), 'ivy': (.25, (1., .72, .9)), 'yew': (.25, (1.5, .85, 1.1)),
    'grass': (.22, (1.5, 1.25, 1.2)), 'geranium': (.25, (1.35, .92, 1.2)),
}


def tile(name, size):
    pad = max(6, size // 64)
    inner = size - 2 * pad
    colour = np.asarray(Image.open(root / f'tiles/{name}-0.png').convert('RGBA'))
    data = np.asarray(Image.open(root / f'tiles/{name}-1.png').convert('RGBA'))
    k = colour.shape[0]
    cover = colour[..., 3].astype(np.float32) / 255

    def shrink(a):
        # Weight by coverage, average in the working space, then dilate.
        im = Image.fromarray(a)
        return np.asarray(im.resize((inner, inner), Image.BOX))

    alpha = shrink(cover)
    def channel(a, gamma):
        v = (a.astype(np.float32) / 255) ** gamma * cover
        return shrink(v) / np.maximum(alpha, 1e-4)
    rgb = np.stack([channel(colour[..., i], 2.2) for i in range(3)], -1)
    for key, (grey, gain) in grade.items():
        if name.startswith(key):
            y = rgb @ np.array([.25, .67, .08])
            rgb = (rgb * (1 - grey) + y[..., None] * grey) * np.array(gain)
    if name in ('umbels', 'daisies'):
        # Only the green parts.
        g = np.clip((rgb[..., 1] / np.maximum(rgb.max(-1), 1e-4) - .98) * 50, 0, 1)
        g *= np.clip((rgb[..., 1] / np.maximum(rgb[..., 2], 1e-4) - 1.4) * 2, 0, 1)
        y = rgb @ np.array([.25, .67, .08])
        green = (rgb * .75 + y[..., None] * .25) * np.array([1.2, .9, 1.2])
        rgb = rgb * (1 - g[..., None]) + green * g[..., None]
    extra = np.stack([channel(data[..., i], 1) for i in range(3)], -1)
    full = np.concatenate([rgb, extra], -1)
    # Push-pull fill so no background enters the mip chain.
    levels = [(full * alpha[..., None], alpha)]
    while levels[-1][1].shape[0] > 1:
        c, a = levels[-1]
        n = (a.shape[0] + 1) // 2
        c = np.pad(c, ((0, 2 * n - c.shape[0]), (0, 2 * n - c.shape[1]), (0, 0)))
        a = np.pad(a, ((0, 2 * n - a.shape[0]), (0, 2 * n - a.shape[1])))
        c = c.reshape(n, 2, n, 2, -1).sum((1, 3))
        a = a.reshape(n, 2, n, 2).sum((1, 3))
        levels.append((c, a))
    fill = levels[-1][0] / np.maximum(levels[-1][1], 1e-6)[..., None]
    for c, a in reversed(levels[:-1]):
        n = a.shape[0]
        up = fill.repeat(2, 0).repeat(2, 1)[:n, :n]
        w = np.clip(a, 0, 1)[..., None]
        fill = c / np.maximum(a, 1e-6)[..., None] * w + up * (1 - w)
    out = np.empty((size, size, 7), np.float32)
    out[..., :6] = np.pad(fill, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
    out[..., 6] = np.pad(alpha, pad)
    print(name, k, 'cover', round(float(alpha.mean()), 3), 'mean', (fill[..., :3] * alpha[..., None]).sum((0, 1)) / alpha.sum())
    return out


def atlas(name, places, w, h):
    sheet = np.zeros((h, w, 7), np.float32)
    sheet[..., 3:5] = .5
    for key, (x, y, s) in places.items():
        sheet[y:y + s, x:x + s] = tile(key, s)
    rgb = np.clip(sheet[..., :3], 0, 1) ** (1 / 2.2)
    colour = np.concatenate([rgb, sheet[..., 6:]], -1)
    byte = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
    out = Path('public/plants')
    out.mkdir(exist_ok=True)
    Image.fromarray(byte(colour)).save(out / f'{name}.webp', quality=88, alpha_quality=90, exact=True, method=6)
    Image.fromarray(byte(sheet[..., 3:6])).save(out / f'{name}-slope.webp', quality=86, method=6)
    for p in out.glob(name + '*'):
        print(p, p.stat().st_size)


def bark():
    # Plane scan with dark, scaly plates, close to an old chestnut.
    size = (1024, 1024)
    out = Path('public/plants')
    out.mkdir(exist_ok=True)
    get = lambda m: Image.open(root / f'bark_platanus_{m}.jpg').convert('RGB').resize(size, Image.LANCZOS)
    get('diff').save(out / 'bark.webp', quality=82, method=6)
    slope = np.asarray(get('nor_gl')).copy()
    slope[..., 2] = np.asarray(get('arm'))[..., 1]
    Image.fromarray(slope).save(out / 'bark-slope.webp', quality=80, method=6)


def turf():
    # The mown lawns in A47096S and A45514 are drier than spring grass.
    a = np.asarray(Image.open(next((root / 'Grass004').glob('*_Color.jpg'))).convert('RGB').resize((768, 768), Image.LANCZOS))
    c = (a.astype(np.float32) / 255) ** 2.2
    y = c @ np.array([.25, .67, .08], np.float32)
    c = (c * .8 + y[..., None] * .2) * np.array([.82, .82, .74], np.float32)
    Image.fromarray(np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('public/plants/turf.webp', quality=78, method=6)


def legacy():
    # Potted standards, planters and climbers share this older layout: a
    # full spray, an open spray and a sprig, each rooted at (258, 17), and
    # an opaque patch of fibre whose colours their vertex tints rely on.
    old = Image.open('public/bridge/foliage.png').convert('RGBA')
    fibre = np.asarray(old.crop((512, 512, 1024, 1024))).copy()
    sheet = np.zeros((1024, 1024, 4), np.uint8)
    slope = np.full((1024, 1024, 3), 128, np.uint8)
    for name, x, y in (('laurelFull', 0, 0), ('laurelOpen', 512, 0), ('laurelSprig', 0, 512)):
        t = tile(name, 512)
        rgb = np.clip(t[..., :3], 0, 1) ** (1 / 2.2)
        sheet[y:y + 512, x:x + 512] = np.round(np.clip(np.concatenate([rgb, t[..., 6:]], -1), 0, 1) * 255)
        slope[y:y + 512, x:x + 512, :2] = np.round(np.clip(t[..., 3:5], 0, 1) * 255)
        slope[y:y + 512, x:x + 512, 2] = 88
    sheet[512:, 512:] = fibre
    Image.fromarray(sheet).quantize(256, method=Image.Quantize.FASTOCTREE).save('public/bridge/foliage.png', optimize=True)
    Image.fromarray(slope).quantize(256).save('src/sprays.png', optimize=True)


bark()
turf()
legacy()
atlas('trees', trees, 2048, 2048)
atlas('garden', {**garden, **garden2}, 1536, 1024)
