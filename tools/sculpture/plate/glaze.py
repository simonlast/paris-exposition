"""glaze.py cast : writes cast-tone.webp for ware with runs of pale glaze over a dark coat.

Pale glaze lies thick on what faces up, breaks at every ledge into threads that run straight down,
and leaves hollows dark. Dark to pale is one to six, as on the sunlit elephant in A46203S. 255 is the
stuff's colour times 1.25. The stuff needs `weather: 0` and a tiny `runs`, which keeps the coat smooth."""
import sys

import numpy as np
from PIL import Image

from patina import noise, pack, read

SIZE = 1536
if __name__ == '__main__':
    cast = sys.argv[1]
    v, uv, nn, f = read(cast + '.bin')
    own, bary = pack.raster(uv, f, SIZE)
    at = own >= 0
    tri = f[own[at]]
    p = (v[tri] * bary[at][..., None]).sum(1)
    n = (nn[tri] * bary[at][..., None]).sum(1)
    shade = np.asarray(Image.open(cast + '-shade.webp').convert('L').resize((SIZE,) * 2)) / 255
    up = np.clip(n[:, 1], -1, 1)
    # Turned off the axes, so that the noise's own cells never line up with a flank.
    p = p @ np.array([[0.857, 0, 0.515], [0, 1, 0], [-0.515, 0, 0.857]])
    # Threads wander a little and never line up from one side to the other.
    warp = p + 0.004 * np.stack([noise(p * [1, 0.35, 1], 24, 3, 1), 0 * p[:, 0], noise(p * [1, 0.35, 1], 24, 4, 1)], 1)
    thread = 0.6 * noise(warp, [270, 4.5, 270], 5, 2) + 0.5 * noise(warp, [95, 4, 95], 6, 2)
    wide = noise(p, [16, 6, 16], 7, 2)
    fine = noise(p, 420, 8, 2)
    flat = np.clip((up - 0.45) / 0.4, 0, 1)
    k = 0.56 + 0.8 * thread * (1 - 0.7 * flat) + 0.35 * wide + 0.3 * flat + 0.05 * fine
    k = np.clip(k, 0, 1) ** 1.25 * np.clip((shade[at] - 0.15) / 0.5, 0.15, 1)
    pools = 0.12 * np.clip(noise(p, [22, 8, 22], 9, 2), -1, 1)
    tone = np.full((SIZE,) * 2, 90.0, 'f4')
    tone[at] = np.clip(255 * (0.17 + 0.83 * k**1.25) * (1 + pools) * (0.95 + 0.1 * fine), 14, 255)
    (tone,) = pack.spread(at, tone)
    Image.fromarray(np.round(tone).astype('u1')).convert('RGB').save(cast + '-tone.webp', quality=84, method=4)
    print('tone', np.percentile(tone[at], [2, 25, 50, 75, 98]).round())
