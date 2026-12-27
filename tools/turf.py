"""Paint a square of turf from modelled blades, seen from above.

python3 tools/turf.py writes public/plants/turf.webp, 80 cm square, which
repeats at its edges. Red is the light a blade returns, green how dry it is and
blue its height. src/plants/bedding.ts gives it colour. Needs numpy and Pillow.

Twenty-two thousand blades are laid from the ground up. Each is a bent, tapered
strip that lies the way its tuft leans, darker at the root, with a narrow shadow
on whatever is below it.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

SIDE, OVER, METRES = 1024, 3, 0.8
N = SIDE * OVER
PER = N / METRES
rnd = random.Random(1925)

tufts = [(rnd.random() * METRES, rnd.random() * METRES, rnd.random() * 2 * math.pi, rnd.random(), rnd.random())
         for _ in range(150)]


def wrapped(a, b):
    d = abs(a - b)
    return min(d, METRES - d)


def outline(x, y, way, long, wide, bend, grow=0.0):
    """Both sides of a blade that curves and narrows to a point."""
    left, right = [], []
    a = way
    for k in range(7):
        t = k / 6
        half = PER * (grow + 0.5 * wide * (0.75 + 0.6 * t) * (1 - t**2.4))
        left.append((x + half * math.sin(a), y - half * math.cos(a)))
        right.append((x - half * math.sin(a), y + half * math.cos(a)))
        x += PER * long / 6 * math.cos(a)
        y += PER * long / 6 * math.sin(a)
        a += bend / 6
    return left + right[::-1]


blades = []
for _ in range(22000):
    x, y = rnd.random() * METRES, rnd.random() * METRES
    tuft = min(rnd.sample(tufts, 40), key=lambda t: wrapped(x, t[0]) ** 2 + wrapped(y, t[1]) ** 2)
    loose = rnd.random() < 0.45
    way = rnd.random() * 2 * math.pi if loose else rnd.gauss(tuft[2], 0.75)
    level = rnd.random()
    blades.append((level * (0.8 + 0.4 * tuft[3]), x, y, way, tuft))
blades.sort()

image = Image.new('RGB', (N, N), (26, 90, 0))
draw = ImageDraw.Draw(image)
for level, x, y, way, tuft in blades:
    level = min(1, level)
    long = rnd.uniform(0.016, 0.034) * (0.8 + 0.5 * tuft[3])
    wide = rnd.uniform(0.0015, 0.0029)
    bend = rnd.gauss(0, 0.55)
    dry = 1 if rnd.random() < 0.035 + 0.07 * tuft[4] else 0
    # How the strip is turned decides how much light it sends up.
    turned = rnd.uniform(0.62, 1.12)
    light = (0.2 + 0.72 * level**0.8) * turned * (1.12 if dry else 1)
    tone = lambda f: (int(255 * min(1, max(0, light * f))), int(255 * (0.25 * rnd.random() + 0.72 * dry)), int(255 * level))
    px, py = x * PER, y * PER
    reach = PER * 0.06
    for dx in (0, N, -N):
        if not -reach < px + dx < N + reach:
            continue
        for dy in (0, N, -N):
            if not -reach < py + dy < N + reach:
                continue
            u, v = px + dx, py + dy
            s = PER * 0.0011
            draw.polygon(outline(u + s, v + s, way, long, wide, bend, 0.00035), fill=(int(255 * light * 0.34), 60, int(200 * level)))
            shape = outline(u, v, way, long, wide, bend)
            draw.polygon(shape, fill=tone(0.92))
            # The root is in the shade of the rest, and the midrib is a crease.
            draw.polygon(shape[:3] + shape[-3:], fill=tone(0.7))
            draw.polygon(shape[:7] + [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(shape[6::-1], shape[7:])], fill=tone(1.08))

image = image.resize((SIDE, SIDE), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.6, 40, 0))
out = Path(__file__).resolve().parents[1] / 'public/plants/turf.webp'
image.save(out, quality=80, method=6)
r = image.split()[0]
h = r.histogram()
total = SIDE * SIDE
print('kB', out.stat().st_size // 1000, 'mean light', sum(i * n for i, n in enumerate(h)) / total / 255,
      'mean of squares', sum((i / 255) ** 2 * n for i, n in enumerate(h)) / total)
