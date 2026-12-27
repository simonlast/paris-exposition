"""The marbles of Saint-Pons on the portico by the Garden of the birds, for src/places/outer/saintPons.ts.

  python3 tools/saint_pons.py        writes public/paintings/saint-pons.webp

Six kinds side by side, 1.4 m square each. Tone and grain are read from the autochromes A45606S and
A45605S: the paint of a stone is its brightness over that of the white wall beside it in the same
light. The plates show the run of the veins and the size of the clouds, not each vein, so the course
of single veins is made here.
"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

N = 1024
r = np.random.default_rng(1925)


def cloud(across, along=None):
    """Smooth noise, -1 to 1, with clouds of so many pixels across and along (down)."""
    along = along or across
    k = 4 if min(across, along) >= 16 else 1
    n = N // k
    f = gaussian_filter(r.standard_normal((n, n)), (along / k, across / k), mode='wrap')
    f = np.asarray(Image.fromarray((f / f.std()).astype(np.float32)).resize((N, N), 3))
    return f / 2


def heap(across, along=None, octaves=4):
    along = along or across
    s = sum(cloud(across / 2**i, along / 2**i) * 0.55**i for i in range(octaves) if across / 2**i > 0.7)
    return s / s.std() / 2


def bend(f, by, size):
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    return map_coordinates(f, [y + by * cloud(size), x + by * cloud(size)], order=1, mode='wrap')


def veins(f, width):
    """Thin lines where a field crosses zero, of about equal width everywhere."""
    gy, gx = np.gradient(f)
    return np.exp(-((np.abs(f) / (np.hypot(gx, gy) + 1e-3) / width) ** 1.3))


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


grain = lambda k: (r.standard_normal((N, N)) * k)[..., None]

# Shafts: blue grey, the bands run up the shaft, a few white threads.
bands = bend(heap(18, 300, 5), 22, 70) * 0.75 + bend(heap(14, 34), 10, 40) * 0.45
turquin = mix((66, 68, 75), (116, 118, 126), 0.5 + 0.55 * bands)
fleck = np.clip(bend(heap(9, 30), 8, 24) - 0.42, 0, 1) * np.clip(0.5 + cloud(70, 200), 0, 1)
turquin = mix(turquin, (158, 158, 158), 1.5 * fleck)
soft = lambda size: np.clip(0.35 + 1.1 * cloud(size, 1.6 * size), 0, 1)
turquin = mix(turquin, (42, 43, 48), 0.7 * veins(bend(heap(60, 420, 5), 20, 40), 1.9) * soft(110))
turquin = mix(turquin, (184, 183, 180), 0.8 * veins(bend(heap(110, 500, 5), 30, 50), 1.3) * soft(80))
# Tall slabs: nearly black with a net of pale clouds.
dark = mix((38, 40, 42), (74, 76, 77), 0.42 + 0.6 * bend(heap(60), 40, 70))
net = np.maximum(veins(bend(heap(75), 30, 50), 2.6), 0.8 * veins(bend(heap(44), 20, 40), 1.6))
dark = mix(dark, (112, 114, 112), 1.3 * np.clip(bend(heap(24), 14, 30) - 0.45, 0, 1))
dark = mix(dark, (138, 139, 134), 0.75 * net * np.clip(0.5 + 1.1 * cloud(80), 0, 1))
# The low wall under the columns: rose grey with pale scratches.
rose = mix((140, 126, 119), (170, 158, 148), 0.5 + 0.6 * bend(heap(70), 40, 90))
rose = mix(rose, (196, 188, 177), 0.7 * veins(bend(heap(60), 30, 30), 1.4) * np.clip(0.2 + cloud(60), 0, 1))
rose = mix(rose, (104, 92, 89), 0.6 * veins(bend(heap(110), 50, 60), 1.8) * np.clip(0.3 + cloud(100), 0, 1))
# Planters: cream, with grey and yellow stains that run down.
cream = mix((221, 214, 197), (203, 194, 172), 0.45 + 0.6 * bend(heap(60, 190), 30, 80))
cream = mix(cream, (164, 160, 148), 0.55 * np.clip(bend(heap(26, 110), 22, 60) - 0.35, 0, 1) * 1.6)
cream = mix(cream, (178, 160, 124), 0.5 * veins(bend(heap(90, 240), 30, 50), 1.9) * np.clip(0.3 + cloud(100), 0, 1))
# The sunk square over the door: brown grey, clouded all over.
brown = mix((94, 90, 78), (143, 139, 124), 0.5 + 0.6 * bend(heap(40), 24, 60))
brown = mix(brown, (178, 172, 155), 0.6 * np.clip(bend(heap(18), 12, 30) - 0.45, 0, 1) * 1.7)
# Skirting: black with bold white veins.
black = mix((34, 34, 35), (58, 57, 56), 0.5 + 0.5 * bend(heap(60), 30, 60))
black = mix(black, (190, 186, 176), 0.9 * veins(bend(heap(52), 34, 26), 2.3) * np.clip(0.45 + 1.2 * cloud(50), 0, 1))


def lift(c, by):
    """Drawn in the walk's shade the dark stones came out half as bright beside the wall as on A45606S."""
    light = np.clip(c / 255, 0, 1) ** 2.2 * by
    return 255 * np.clip(light, 0, 1) ** (1 / 2.2)


rows = [[lift(turquin, 1.6), lift(dark, 2.2), lift(rose, 1.5)], [cream, brown, lift(black, 2.2)]]
sheet = np.vstack([np.hstack([c + grain(2.2) for c in row]) for row in rows])
Image.fromarray(np.clip(sheet, 0, 255).astype(np.uint8)).save('public/paintings/saint-pons.webp', quality=86, method=6)
