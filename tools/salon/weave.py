"""Turn the smooth drawing of the salon's carpet into dyed wool of two tones.

python3 tools/salon/weave.py <drawing> public/paintings/salon-carpet.webp

The drawing was unrolled from the photographs and has soft edges and washes in
between. Wool changes colour from knot to knot, so each place takes the dark or
the light dye, whichever it is nearer to among its neighbours. The plain centre
and the floor keep their tone. Run it on the drawing only, never on its own result
(the drawing is the picture as of commit 9aa8f07e).
"""
import sys

import cv2
import numpy as np

im = cv2.imread(sys.argv[1])
tone = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
soft = cv2.GaussianBlur(tone, (0, 0), 3)
mean = cv2.GaussianBlur(soft, (0, 0), 70)
spread = np.sqrt(cv2.GaussianBlur((soft - mean) ** 2, (0, 0), 70))
z = (soft - mean) / np.maximum(spread, 6)
t = np.clip((z + 0.55) / 1.1, 0, 1)
t = (t * t * (3 - 2 * t))[..., None]
# Only where there is a pattern.
drawn = cv2.GaussianBlur(np.clip((spread - 9) / 6, 0, 1), (0, 0), 20)[..., None]
own = im.astype(np.float32)
inside = drawn[..., 0] > 0.8
dark = np.median(own[inside & (z < -1)], 0)
light = np.median(own[inside & (z > 0.9)], 0)
dyed = (dark + (light - dark) * t) * 0.95 + (tone - soft)[..., None]
out = own + (dyed - own) * drawn * 0.7
cv2.imwrite(sys.argv[2], out.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 72])
