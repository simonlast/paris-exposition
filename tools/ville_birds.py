# python3 tools/ville_birds.py: the marble band over the garden of the birds, face by face from A45409S.
# Four walls of the east end, straightened by their corners in the plate (2000 x 1484). Leaves,
# gilt tiles and window frames are masked and filled from the one slab that nothing covers.
import cv2
import numpy as np

plate = cv2.imread('public/photos/full/A45409S.jpg').astype(np.float32)
px, high = 160, 1.61
STRONG = 1.0
tall = round(px * high)
# Top left, top right, bottom right, bottom left, and the length of the wall in metres.
faces = [
    ([(310, 393), (736, 347), (736, 543), (310, 575)], 4.808),
    ([(736, 347), (1163, 387), (1163, 570), (736, 543)], 4.0),
    ([(1163, 387), (1290, 456), (1290, 610), (1163, 570)], 4.808),
    ([(1268, 462), (1420, 471), (1420, 611), (1268, 605)], 2.0),
]


def straight(corners, wide):
    to = np.float32([(0, 0), (wide, 0), (wide, tall), (0, tall)])
    return cv2.warpPerspective(plate, cv2.getPerspectiveTransform(np.float32(corners), to), (wide, tall), flags=cv2.INTER_CUBIC)


def soft(image, s):
    return cv2.GaussianBlur(image, (0, 0), s)


def spread(image, seen, s):
    # A mean of what is seen alone.
    w = soft(seen, s)[..., None] + 1e-4
    return soft(image * seen[..., None], s) / w


# Window frames, as drawn on a sheet of all four faces at 128 px to the metre, and the gilt tiles in metres.
frames = [
    [(92, 212), (92, 200), (205, 95), (440, 95), (552, 200), (552, 212)],
    [(645, 212), (645, 200), (755, 95), (965, 95), (1072, 200), (1072, 212)],
    [(1188, 212), (1188, 200), (1298, 95), (1498, 95), (1608, 200), (1608, 212)],
]
tiles = [[(4.12, 4.65)], [(0.18, 0.60), (3.33, 3.87)], [(0.12, 0.67), (3.5, 4.03)], []]

# White stone just below the end wall, in the same shade, gives the colour of the light.
stone = plate[640:705, 1325:1415].reshape(-1, 3).mean(0)
sheets, masks, start = [], [], 0
for i, (corners, long) in enumerate(faces):
    wide = round(px * long)
    raw = straight(corners, wide) / stone * np.array([196, 209, 216], np.float32)
    grey = raw.mean(-1)
    # The grain of the plate is coloured, so colour is smoothed more than light and dark, and both
    # along the veins rather than across them: like patches are averaged with like, so a vein keeps its edge.
    even = np.uint8((raw * 150 / np.median(grey)).clip(0, 255))
    clean = cv2.fastNlMeansDenoisingColored(even, None, 4, 12, 7, 25).astype(np.float32) * np.median(grey) / 150
    tone = clean.mean(-1, keepdims=True)
    calm = soft(clean - tone, 5) + soft(tone, 0.8)[..., None]
    b, g, r = [calm[..., k] for k in range(3)]
    level = np.median(soft(grey, 4))
    seen = np.ones(grey.shape, np.float32)
    # Leaves are dark or green, twigs are thin and dark.
    fine = soft(grey, 1.5)
    seen[(fine < 0.70 * level) | (g > r * 1.03) | ((b < 0.62 * g) & (g > r * 0.96)) | (fine < 0.86 * soft(grey, 12))] = 0
    cv2.fillPoly(seen, [np.int32([(x * 1.25 - start, y * 1.25) for x, y in frames[i]])], 0) if i < 3 else None
    for x0, x1 in tiles[i]:
        seen[round(0.12 * px) : round(0.68 * px), max(0, round((x0 - 0.04) * px)) : round((x1 + 0.04) * px)] = 0
    start += wide
    seen = (soft(cv2.erode(seen, np.ones((5, 5))), 4) > 0.6).astype(np.float32)
    sheets.append(calm)
    masks.append(seen)
    print(i, 'seen', seen.mean().round(2))

bare = sheets[3][8:-6, 16:-10]
bare = cv2.resize(bare, (sheets[3].shape[1], tall))
# The end of the slab beside the next wall stands in shade. Even that out from side to side.
light = cv2.GaussianBlur(np.float32(np.percentile(bare.mean(-1), 75, 0))[None], (0, 0), 14)
bare = bare * (light.mean() / light)[..., None]
masks[3][:] = 1
# Slabs laid end to end by half turns, veins to veins and pale stone to pale stone, with soft seams.
lap = 40
step = bare.shape[1] - lap
row, weight = np.zeros((tall, step * 9 + lap, 3), np.float32), np.zeros((tall, step * 9 + lap, 1), np.float32)
ramp = np.minimum(1, np.minimum(np.arange(bare.shape[1]) + 1, bare.shape[1] - np.arange(bare.shape[1])) / lap)[None, :, None]
for k in range(9):
    row[:, k * step : k * step + bare.shape[1]] += (bare if k % 2 else bare[::-1, ::-1]) * ramp
    weight[:, k * step : k * step + bare.shape[1]] += ramp
row /= weight
out = []
for i, (sheet, seen) in enumerate(zip(sheets, masks)):
    w = sheet.shape[1]
    tile = row[:, [90, 560, 1130, 0][i] :][:, :w]
    # Only the veins of the filling count. Its broad tone follows what is seen around it.
    wide = spread(sheet, seen, 60)
    known = np.clip(soft(seen, 60) * 4, 0, 1)[..., None]
    filling = tile + (wide - spread(tile, np.ones_like(seen), 60)) * known * 0.5
    mix = np.clip(soft(seen, 9) * 2 - 1, 0, 1)[..., None]
    image = sheet * mix + filling * (1 - mix)
    # The eaves shade the band from above. The stone alone should stay.
    light = soft(image.mean(-1), 60)
    out.append(image * (188 / light)[..., None])
atlas = np.concatenate(out, 1)
# The veins are as strong as in the plate (Simon, 23 December: "nice streaked marble").
mean = soft(atlas, 90)
atlas = mean + (atlas - mean) * STRONG
# The stone runs from pale grey to golden brown and has no other colour. What the plate shows of
# pink and green beside that is the grain of its starch.
tone = atlas.mean(-1, keepdims=True)
tint = atlas / tone - 1
middle = tint.reshape(-1, 3).mean(0)
way = np.linalg.eigh(np.cov((tint - middle).reshape(-1, 3).T))[1][:, -1]
way = way * np.sign(way[2])
gold = ((tint - middle) @ way)[..., None]
# Only the golden veins are dark. Grey shade on pale stone came from the eaves, the next wall and
# twigs, and round white spots are bare film.
vein = np.clip((gold - np.percentile(gold, 25)) / np.ptp(np.percentile(gold, [25, 92])), 0, 1)
low, top = 188 - 78 * vein, 200 - 52 * vein
tone = np.where(tone < low, low - 0.3 * (low - tone), np.where(tone > top, top + 0.12 * (tone - top), tone))
# What the enlarging of the plate softened.
fine = tone[..., 0].astype(np.float32)
tone = tone + 0.8 * (fine - soft(fine, 3))[..., None]
atlas = tone * (1 + middle + 0.88 * gold * way)
# The slab in full view shows its rim in shade. That is the joint, not the stone.
atlas[:, -out[3].shape[1] :] = cv2.resize(atlas[8:-6, -out[3].shape[1] + 14 : -10], (out[3].shape[1], tall))
cv2.imwrite('public/paintings/ville-marble-birds.webp', np.uint8(atlas.clip(0, 255)), [cv2.IMWRITE_WEBP_QUALITY, 90])
show = np.concatenate([np.concatenate(sheets, 1) * 188 / 150 * 0.9, atlas, np.repeat(np.concatenate(masks, 1)[..., None] * 255, 3, 2)])
cv2.imwrite('/tmp/g/v.jpg', show.clip(0, 255))
print(atlas.shape)
