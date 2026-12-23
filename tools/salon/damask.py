"""Cover of Ruhlmann's grey seats in the round salon, drawn as woven tone on tone.

python3 tools/salon/damask.py

Read off ar-ruhl-01 (side of the armchair), ruhlmann-1925-12 (its back) and
maciet-309-20-50 (a chair's seat): round blossoms with ribbed petals and a jagged
leaf, on a ground of short curling strokes. Places and sizes are those of the
photographs. The strokes are finer than the photographs show and only stand for
the weave. Each half is 0.82 m wide and 0.88 m high.
"""
import cv2
import numpy as np

W, H = 984, 1056
S = 1200  # pixels to a metre
rng = np.random.default_rng(19)
yy, xx = np.mgrid[:H, :W].astype(np.float32)

# Ground: strokes that follow a slow swirl.
flow = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 60)
angle = flow / flow.std() * 1.4
noise = rng.normal(0, 1, (H, W)).astype(np.float32)
stroke = np.zeros_like(noise)
for k in range(-4, 5):
    stroke += cv2.remap(noise, xx + k * np.cos(angle), yy + k * np.sin(angle), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
stroke = cv2.GaussianBlur(stroke, (0, 0), 0.9)
stroke = np.tanh(stroke / stroke.std() * 1.3)
tone = 0.485 + 0.02 * stroke

# u and v from 0 to 1, v from the foot of the cover up: radius in metres, flatness, turn, petals.
blossoms = [
    (0.80, 0.42, 0.055, 0.78, 1.5, 15),
    (0.70, 0.235, 0.042, 0.7, 1.3, 13),
    (0.13, 0.115, 0.07, 0.82, 0.6, 17),
    (0.24, 0.17, 0.062, 0.7, 2.0, 15),
    (0.96, 0.26, 0.05, 0.75, 1.6, 13),
    (0.62, 0.03, 0.045, 0.8, 0.3, 13),
    (0.60, 0.93, 0.062, 0.9, 0.4, 17),
    (0.45, 0.76, 0.066, 0.86, 2.6, 17),
    (0.72, 0.65, 0.046, 0.68, 0.7, 13),
    (0.30, 0.61, 0.045, 0.8, 1.7, 13),
    (0.86, 0.86, 0.05, 0.8, 1.1, 15),
    (0.12, 0.83, 0.05, 0.8, 2.3, 15),
    (0.10, 0.45, 0.05, 0.8, 0.9, 15),
]
for u, v, r, flat, turn, n in blossoms:
    x, y = xx - u * W, yy - (1 - v) * H
    c, s = np.cos(turn), np.sin(turn)
    p, q = (x * c + y * s) / (r * S), (y * c - x * s) / (r * S * flat)
    d, a = np.hypot(p, q), np.arctan2(q, p + 0.18)
    rim = 0.93 + 0.07 * np.abs(np.cos(a * n / 2)) ** 0.6 + 0.04 * np.sin(a * 3 + u * 40)
    inside = np.clip((rim - d) * r * S / 1.6, 0, 1)
    rib = np.abs(np.sin(a * n / 2)) ** 0.35
    fine = 0.5 + 0.5 * np.cos(a * n * 3)
    petal = 0.595 - 0.09 * (1 - rib) * np.clip(d * 3 - 0.5, 0, 1) - 0.025 * fine * np.clip(d * 2 - 0.6, 0, 1)
    heart = np.clip((0.2 - np.hypot(p + 0.18, q)) * 14, 0, 1)
    petal = petal - 0.1 * heart
    tone = tone * (1 - inside) + petal * inside

# The leaf, with its torn edge: each side has its own outline.
t = np.clip((1 - yy / H - 0.04) / 0.43, 0, 1)
at = [0, 0.1, 0.13, 0.24, 0.27, 0.36, 0.4, 0.47, 0.5, 0.56, 0.6, 0.66, 0.7, 0.8, 0.84, 0.93, 1]
left = [0, 0.022, 0.034, 0.045, 0.062, 0.066, 0.05, 0.078, 0.092, 0.1, 0.115, 0.094, 0.082, 0.078, 0.062, 0.045, 0.018]
right = [0, 0.016, 0.02, 0.05, 0.046, 0.07, 0.074, 0.07, 0.088, 0.112, 0.13, 0.108, 0.086, 0.07, 0.066, 0.042, 0.012]
away = (xx / W - 0.45) * 0.82
torn = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 7)
torn = torn / torn.std() * 0.0028
half = np.where(away < 0, np.interp(t, at, left), np.interp(t, at, right))
leaf = np.clip((half + torn - np.abs(away)) * S / 2, 0, 1) * (t > 0) * (t < 1)
tone = tone * (1 - leaf) + (0.568 + 0.012 * stroke) * leaf

# Satin turns over with the light: on the armchair's sides the figure is the darker
# part, on its back and on the seats the lighter one. Left half: light figure.
tone = cv2.GaussianBlur(tone, (0, 0), 0.7)
tone = np.hstack([tone, 1.05 - tone])

# Warp and weft.
tone += 0.012 * np.sin(np.hstack([yy, yy]) * np.pi / 1.5) + rng.normal(0, 0.008, (H, 2 * W))
o = (tone[..., None] * np.float32([1.0, 1.015, 1.03]) * 255).clip(0, 255).astype(np.uint8)
cv2.imwrite("public/paintings/salon-damask.webp", o, [cv2.IMWRITE_WEBP_QUALITY, 82])
