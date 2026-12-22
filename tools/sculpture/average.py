"""Average two exposures of the same figure to lift it out of the grain.

  python average.py a.jpg x,y,w,h b.jpg x,y,w,h out.png [--up 3]

Aligns b on a with an affine fit, matches its tone, and averages. Keep to
plates taken moments apart from nearly the same spot. A low score in the
output (under about 0.8) means they do not match; use the better one alone.
"""
import argparse
import cv2, numpy as np

p = argparse.ArgumentParser()
for k in ('a', 'boxa', 'b', 'boxb', 'out'):
    p.add_argument(k)
p.add_argument('--up', type=float, default=3)
a = p.parse_args()


def crop(path, box):
    x, y, w, h = (int(k) for k in box.split(','))
    return cv2.imread(path)[y:y + h, x:x + w]


A, B = crop(a.a, a.boxa), crop(a.b, a.boxb)
h, w = A.shape[:2]
soft = lambda t: cv2.GaussianBlur(cv2.cvtColor(t, cv2.COLOR_BGR2GRAY), (0, 0), 1.5).astype(np.float32)
W = np.float32([[1, 0, (B.shape[1] - w) / 2], [0, 1, (B.shape[0] - h) / 2]])
best = None
# Start from several offsets: the fit only finds the nearest match.
for dx in (-0.1, 0, 0.1):
    for dy in (-0.06, 0, 0.06):
        try:
            c, m = cv2.findTransformECC(soft(A), soft(B), W + np.float32([[0, 0, dx * w], [0, 0, dy * h]]), cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5)
        except cv2.error:
            continue
        best = (c, m) if best is None or c > best[0] else best
print('match', round(best[0], 3), best[1].round(3).tolist())
s = 1 / a.up
size = (round(w * a.up), round(h * a.up))
lift = lambda t, m: cv2.warpAffine(t, np.float32(np.hstack([m[:, :2] * s, m[:, 2:]])), size, flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP).astype(np.float32)
x, y = lift(A, np.float32([[1, 0, 0], [0, 1, 0]])), lift(B, best[1])
for c in range(3):
    q = np.linspace(2, 98, 25)
    y[..., c] = np.polyval(np.polyfit(np.percentile(y[..., c], q), np.percentile(x[..., c], q), 3), y[..., c])
cv2.imwrite(a.out, np.clip((x + y) / 2, 0, 255).astype(np.uint8))
