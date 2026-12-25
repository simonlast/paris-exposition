"""The carved stone at the steps of Ti Breiz, for src/places/outer/bretonRelief.json.

    python3 tools/breton_relief.py <A45689S.jpg> <A45690S.jpg>, both 2000 by 1484

The two autochromes show the same stone on the same grey day. Laid over each other,
their grain cancels and the figure appears. A stone lit by an even sky is bright where
it faces up, so the slope of the carving follows from the light, and its height from the
slope. Nothing is drawn in by hand.
"""
import base64
import json
import sys
from pathlib import Path

import cv2
import numpy as np

W, H = 264, 396
first, second = (cv2.imread(p).astype(np.float32) for p in sys.argv[1:3])
corners = [
    np.float32([[376.2, 1059.7], [448, 1058], [448.3, 1220], [373.3, 1218.7]]),
    np.float32([[395.7, 1092.5], [463.7, 1092.5], [471.1, 1251.6], [392.9, 1251.6]]),
]
square = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
a, b = (
    cv2.warpPerspective(p, cv2.getPerspectiveTransform(q, square), (W, H), flags=cv2.INTER_CUBIC).mean(axis=2)
    for p, q in zip((first, second), corners)
)
soft = lambda p, s: cv2.GaussianBlur(p, (0, 0), s)
rule = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6)
_, shift = cv2.findTransformECC(soft(a, 2), soft(b, 2), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, rule, None, 7)
b = cv2.warpAffine(b, shift, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
b = (b - b.mean()) / b.std() * a.std() + a.mean()
light = cv2.bilateralFilter(soft((a + b) / 2, 1.8), 15, 8, 6)
# Only the sunk field. The border round it is plain and built as such.
left, right, top, bottom = 28, 210, 46, 372
light = light[top:bottom, left:right]
light = (light - soft(light, 60)) / light.std()
light = np.clip(light, -2.2, 2.2)

# Height whose slope up the stone matches the light, smooth across it.
h, w = light.shape
pad = cv2.copyMakeBorder(light, h // 2, h // 2, w // 2, w // 2, cv2.BORDER_REFLECT)
wy = 2 * np.pi * np.fft.fftfreq(pad.shape[0])[:, None]
wx = 2 * np.pi * np.fft.fftfreq(pad.shape[1])[None]
z = np.fft.ifft2(np.fft.fft2(pad) * -1j * wy / (wy**2 + 0.25 * wx**2 + 0.0022)).real
z = z[h // 2 : h // 2 + h, w // 2 : w // 2 + w]

size = (72, 128)
small = lambda p: cv2.resize(p.astype(np.float32), size, interpolation=cv2.INTER_AREA)
span = lambda p, lo, hi: np.uint8(np.clip((p - lo) / (hi - lo), 0, 1) * 255)
z, light = small(z), small(light)
packed = lambda p: base64.b64encode(p.tobytes()).decode()
out = Path(__file__).parents[1] / "src/places/outer/bretonRelief.json"
out.write_text(
    json.dumps(
        {
            "width": size[0],
            "height": size[1],
            "rise": packed(span(z, np.percentile(z, 1), np.percentile(z, 99))),
            "tone": packed(span(light, -2.2, 2.2)),
        },
        indent=1,
    )
    + "\n"
)
if len(sys.argv) > 3:
    cv2.imwrite(sys.argv[3], cv2.resize(np.hstack([span(z, *np.percentile(z, [1, 99])), span(light, -2.2, 2.2)]), None, fx=6, fy=6))
