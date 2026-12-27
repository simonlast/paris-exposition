"""Pictures of the study in the Hôtel du Collectionneur.

python3 tools/house/study.py <folder>

The folder holds ship.png, study-small.png and study-carpet.png, squared up from
plate 35 of Ruhlmann's album at the Musée des Arts décoratifs. The plate may only
be linked, so the two paintings and the carpet are drawn again in a few flat
tones. The plate is black and white: all colour is inferred, but for the carpet,
which La Construction moderne calls white with thin black lines.
"""
import sys

import cv2
import numpy as np

folder = sys.argv[1] + "/"
rng = np.random.default_rng(35)
read = lambda n: cv2.cvtColor(cv2.imread(folder + n), cv2.COLOR_BGR2GRAY)


def save(name, rgb, quality):
    o = np.clip(rgb, 0, 255).astype(np.uint8)[..., ::-1]
    cv2.imwrite(f"public/paintings/{name}.webp", o, [cv2.IMWRITE_WEBP_QUALITY, quality])


def strokes(g, tones, size, soft, rough=0.1):
    """A few tones laid as brushwork, from the darkest to the lightest."""
    big = cv2.resize(g, size, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    big = cv2.bilateralFilter(big, 9, 10, 4)
    lo, hi = np.percentile(big, [1, 99.3])
    t = np.clip((big - lo) / (hi - lo), 0, 1) * (len(tones) - 1)
    H, W = big.shape
    bristle = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=7, sigmaY=1.4)
    t = np.clip(t + rough * bristle / bristle.std(), 0, len(tones) - 1.001)
    k = np.floor(t)
    step = np.clip((t - k - 0.5) * soft + 0.5, 0, 1)
    d = np.float32(tones)
    i = k.astype(int)
    out = d[i] + (d[i + 1] - d[i]) * step[..., None]
    return out * (1 + 0.025 * bristle / bristle.std())[..., None]


# ---- Ships under sail, 0.88 by 0.73 m. A bronze cock hides the lower left corner.
g = read("ship.png")
g = g[22:800, 14:940]
hide = np.zeros_like(g)
hide[545:, :118] = 255
g = cv2.inpaint(g, hide, 9, cv2.INPAINT_TELEA)
patch = g[545:, 330:470].copy()
fade = np.clip((np.arange(140) - 100) / 40, 0, 1)
g[545:, :140] = (patch * (1 - fade) + g[545:, :140] * fade).astype(np.uint8)
tones = [(48, 47, 46), (92, 84, 74), (131, 119, 101), (163, 152, 130), (189, 180, 158), (208, 201, 182)]
save("house-ship", strokes(g, tones, (1024, 860), 2.2), 78)

# ---- The small picture in the alcove, 0.5 by 0.45 m: a rider in a hat among others.
g = read("study-small.png")[26:376, 38:418]
f = g.astype(np.float32)
f = f - cv2.GaussianBlur(f, (0, 0), 90) + 128
save("house-rider", strokes(f.clip(0, 255).astype(np.uint8), tones, (512, 460), 1.8), 78)

# ---- Carpet, 3.5 by 2.46 m, 300 px to the metre: fine scribbles on pale wool. They are
# drawn from the plate where it shows them. Chairs hide more than half: there the same
# scribbles are laid again, turned round or over.
S = 300
W, H = int(3.5 * S), int(2.46 * S)
Y, X = np.mgrid[:H, :W]
g = read("study-carpet.png")
seen = np.full(g.shape, 255, np.uint8)
k = 900 / 1100
for hidden in (
    [(0, 400), (80, 330), (135, 283), (160, 298), (140, 325), (200, 325), (305, 180), (335, 190), (240, 335), (295, 395), (352, 490), (455, 365), (480, 385), (405, 545), (355, 625), (275, 775), (185, 990), (0, 990)],
    [(390, 990), (525, 685), (632, 500), (660, 500), (616, 638), (700, 622), (770, 616), (818, 632), (858, 470), (892, 480), (856, 650), (890, 715), (902, 655), (924, 665), (895, 790), (885, 990)],
    [(330, 0), (300, 0), (985, 462), (1100, 470), (1100, 0)],
    [(990, 440), (925, 990), (1100, 990), (1100, 440)],
    [(0, 0), (1100, 0), (1100, 104), (300, 100), (0, 92)],
    [(0, 0), (42, 0), (30, 990), (0, 990)],
    [(0, 938), (1100, 960), (1100, 990), (0, 990)],
):
    cv2.fillPoly(seen, [np.int32(np.array(hidden) * k)], 0)
f = g.astype(np.float32)
open_ = (seen > 0).astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
f = np.where(open_ > 0, f, blur(f * open_, 14) / np.maximum(blur(open_, 14), 1e-3))
f = np.where(blur(open_, 14) > 1e-3, f, 100)
f = f / np.maximum(blur(f, 16), 1)
b = blur(f, 1.5)
xx, yy, xy = (cv2.Sobel(b, cv2.CV_32F, *d) for d in ((2, 0), (0, 2), (1, 1)))
line = np.maximum((xx + yy) / 2 + np.sqrt((xx - yy) ** 2 / 4 + xy**2), 0)
inner = cv2.erode(seen, np.ones((7, 7))) > 0
# In the shade of the chairs the lines are fainter, not thinner.
force = np.sqrt(blur(line**2 * inner, 26) / np.maximum(blur(np.float32(inner), 26), 1e-3))
line = np.clip(line / np.maximum(force, 0.45 * force[inner].max()) / 1.9 - 0.4, 0, 1) * inner
line = np.minimum(line * 1.6, 1)
_, lab, stats, _ = cv2.connectedComponentsWithStats(np.uint8(line > 0.1), connectivity=8)
line *= (stats[:, 4] > 60)[lab]
spot = np.clip((blur(f, 9) - blur(f, 3.2)) * 14 - 0.35, 0, 1) * inner * (blur(line, 3) < 0.1)
origin = np.float32([8, 41])
ink, flecks = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
full = np.zeros((H, W), bool)
moves = [(1, 1, 0, 0), (-1, -1, W, H)]
for a, b in ((-1, -1), (-1, 1), (1, -1)):
    for dx in range(-900, 901, 90):
        for dy in range(-420, 421, 105):
            moves.append((a, b, dx + (W if a < 0 else 0), dy + (H if b < 0 else 0)))


def lay(move):
    a, b, dx, dy = move
    m = np.float32([[a, 0, dx - a * origin[0]], [0, b, dy - b * origin[1]]])
    to = lambda p: cv2.warpAffine(np.float32(p), m, (W, H))
    return to, to(inner) > 0.99


while not full.all():
    # Whatever covers most of what is still bare goes on next.
    gain, best = max(((lay(q)[1] & ~full).sum(), n) for n, q in enumerate(moves)) if full.any() else (H * W, 0)
    if gain < 60:
        break
    to, there = lay(moves[best])
    new = there & ~full
    ink[new], flecks[new] = to(line)[new], to(spot)[new]
    full |= there
print("carpet covered", full.mean())
marks = np.dstack([ink * 255, flecks * 255]).astype(np.float32) / 255
wool = np.float32([214, 207, 192]) * (1 + rng.normal(0, 0.035, (H, W)).astype(np.float32))[..., None]
wool *= (1 + 0.02 * cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 9) * 20)[..., None]
black = np.float32([38, 36, 36])
out = wool + (np.float32([168, 160, 146]) - wool) * (marks[..., 1:] * 0.45)
out = out + (black - out) * cv2.GaussianBlur(marks[..., 0], (0, 0), 0.6)[..., None]
d = np.minimum(np.minimum(Y, H - 1 - Y), np.minimum(X, W - 1 - X))
wave = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 5) * 25
out[d + wave < 0.05 * S] = black
save("house-study-carpet", out, 74)
