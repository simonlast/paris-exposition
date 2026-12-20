"""Run on the unscaled 751-landing.jpg pair produced by npm run compare -- --details."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Fixed M32 control segments in the local 900 x 365 landing panes, left to right.
# Each row identifies a visible segment by the two centres (x0, y0, x1, y1).
AXES = {
    'post': [
        (110.82317, 280.48801, 108.98668, 237.24897),
        (184.02774, 266.71976, 182.23268, 224.20718),
        (254.80700, 253.40766, 253.05167, 211.59754),
        (389.66541, 229.43779, 388.13718, 192.63499),
        (473.82224, 212.71751, 472.34405, 176.87280),
        (553.70022, 196.84734, 552.26902, 161.91211),
        (629.61758, 181.76407, 628.23060, 147.69331),
        (701.86178, 167.41059, 700.51646, 134.16254),
    ],
    'top': [
        (108.36346, 222.57572, 181.62353, 209.78050),
        (181.62353, 209.78050, 252.45600, 197.40928),
        (387.61858, 180.14624, 471.84244, 164.70923),
        (471.84244, 164.70923, 551.78336, 150.05721),
        (551.78336, 150.05721, 627.75994, 136.13180),
        (627.75994, 136.13180, 700.05994, 122.88026),
    ],
    'rise': [
        (150.89406, 252.36839, 181.70368, 211.67883),
        (222.75676, 239.19604, 252.53438, 199.27623),
        (436.20582, 202.75960, 471.90844, 166.30976),
        (517.96964, 186.96300, 551.84727, 151.61712),
        (595.63390, 171.95842, 627.82188, 137.65311),
        (669.49937, 157.68776, 700.12001, 124.36482),
    ],
    'fine': [
        (108.44547, 224.50650, 142.82698, 253.53818),
        (181.70368, 211.67883, 214.95680, 240.32203),
        (387.68682, 181.78956, 426.93679, 204.28850),
        (471.90844, 166.30976, 509.17164, 188.40765),
        (551.84727, 151.61712, 587.27189, 173.32525),
        (627.82188, 137.65311, 661.54173, 158.98256),
    ],
}


def measure(image, segments):
    start, end = np.asarray(segments).reshape(-1, 2, 2).transpose(1, 0, 2)
    delta = end - start
    normal = delta[:, ::-1] * [-1, 1] / np.linalg.norm(delta, axis=1)[:, None]
    stations = start[:, None] + np.linspace(.28, .72, 14)[:, None] * delta[:, None]
    samples = stations[:, :, None] + np.arange(-8, 9)[:, None] * normal[:, None, None]
    x, y = np.rint(samples).astype(int).transpose(3, 0, 1, 2)
    profile = image[y, x]
    peak = profile[:, :, 4:-4].max(axis=2)
    sides = np.concatenate((profile[:, :, :3], profile[:, :, -3:]), axis=2)
    return np.median(peak - sides.mean(axis=2), axis=1)


def check(path):
    root = next(p for p in Path(__file__).resolve().parents if (p / 'public/photos/full/751.jpg').is_file())
    photo = Image.open(root / 'public/photos/full/751.jpg')
    pair = Image.open(path).convert('L')
    if photo.size != (8470, 6167) or pair.size != (1844, 427):
        raise SystemExit('Expected the original Rol 751 and a native 1844 x 427 pair')
    ref = photo.crop((4100, 4120, 7430, 5470)).convert('L').resize((900, 365), Image.Resampling.BICUBIC)
    left = np.asarray(pair.crop((16, 46, 916, 411)), float)
    right = np.asarray(pair.crop((928, 46, 1828, 411)), float)
    if np.abs(left - ref).mean() > 3 or np.abs(right - ref).mean() < 4:
        raise SystemExit('Check reference identity, framing and duplicate panes')
    errors = []
    for group, segments in AXES.items():
        rol = measure(np.asarray(ref, float), segments)
        model = measure(right, segments)
        errors.append(abs(np.median(model) - np.median(rol)))
        print(group, 'median Rol / model', round(np.median(rol)), round(np.median(model)))
        print('  Rol  ', np.rint(rol).astype(int), 'model', np.rint(model).astype(int))
    if max(errors) > 15 or np.mean(errors) > 9:
        raise SystemExit('Inspect member contrast and the background behind each run')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python members.py PATH/TO/751-landing.jpg')
    check(sys.argv[1])
