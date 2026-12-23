# python3 tools/ville_quiet.py: the band of marble with as much pale stone as A45409S shows.
# In the plate about half of the band is plain grey cream. The pale end of the traced slab
# is laid on beside it, from pieces of itself with soft rims, to a little over twice the width.
import cv2
import numpy as np

slab = cv2.imread('public/paintings/ville-marble.webp').astype(np.float32)
h, w = slab.shape[:2]
extra, blend = 470, 80
pale = slab[262:452, 4:150]
roll = np.random.default_rng(5)
size = 96
rim = np.hanning(size + 2)[1:-1]
rim = np.outer(rim, rim)[..., None].astype(np.float32)
full = w + extra
total, weight = np.zeros((h, full, 3), np.float32), np.full((h, full, 1), 1e-4, np.float32)
for y in range(-size // 2, h, 22):
    for x in range(0, full, 22):
        a, b = roll.integers(0, pale.shape[0] - size), roll.integers(0, pale.shape[1] - size)
        piece = pale[a : a + size, b : b + size]
        piece = piece * (0.35 + 0.65 * pale.mean((0, 1)) / piece.mean((0, 1)))
        piece = piece[:: roll.choice([-1, 1]), :: roll.choice([-1, 1])]
        rows, cols = (np.arange(size) + y) % h, (np.arange(size) + x) % full
        # A sharp preference for one piece keeps the grain that a mean would lose.
        strong = rim**2 * roll.uniform(0.1, 2) ** 3
        total[np.ix_(rows, cols)] += piece * strong
        weight[np.ix_(rows, cols)] += strong
out = total / weight
ramp = np.zeros(full, np.float32)
ramp[extra : extra + blend] = np.linspace(0, 1, blend)
ramp[extra + blend : -blend] = 1
ramp[-blend:] = np.linspace(1, 0, blend)
ramp = ramp[None, :, None]
veined = np.concatenate([np.zeros((h, extra, 3), np.float32), slab], 1)
out = out * (1 - ramp) + veined * ramp
# The plate's pale stone is as neutral as the white wall below it, and its ochre is no darker, only
# far yellower: red over blue 2.37 against 1.50 (wall 1.55). So the pale part turns neutral, and
# the veins keep their whole colour and lose some of their dark.
yellow = np.clip((out[..., 2:] / np.maximum(out[..., :1], 1) - 1.12) / 0.2, 0, 1)
yellow = cv2.GaussianBlur(yellow, (0, 0), 3)[..., None]
grey = out.mean(-1, keepdims=True)
neutral = grey * np.array([0.955, 1.0, 1.045], np.float32)
out = neutral + (out - neutral) * (0.25 + 0.85 * yellow)
light = out.mean(-1, keepdims=True)
level = light.mean() - 8
out *= (level + (light - light.mean()) * 0.8) / light
cv2.imwrite('public/paintings/ville-marble-quiet.webp', np.uint8(out.clip(0, 255)), [cv2.IMWRITE_WEBP_QUALITY, 90])
