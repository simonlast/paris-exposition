"""How much of its ground each crown of the esplanade covers in the air photograph.

Writes the third number of src/plants/esplanadeTrees.json. Run with the plan as argument,
the vertical view of 24 May 1925 in site metres: x = px / 5 - 230, z = py / 5 - 215.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageFilter

path = 'src/plants/esplanadeTrees.json'
trunks = [t[:2] for t in json.load(open(path))]
view = Image.open(sys.argv[1]).convert('L').filter(ImageFilter.GaussianBlur(3))
grey = np.asarray(view).astype('f4')
at = np.array([[5 * (x + 230), 5 * (z + 215)] for x, z in trunks])

# The ground nearer to this trunk than to any other, up to 4 m from it.
g = np.arange(-20, 21, 2)
gx, gy = np.meshgrid(g, g)
disc = np.hypot(gx, gy) < 20
around = np.stack([gx[disc], gy[disc]], 1)


def own(k):
    points = at[k] + around
    far = np.hypot(*(at - at[k]).T)
    others = at[(far < 45) & (far > 0)]
    if not len(others):
        return points
    gap = np.hypot(points[:, None, 0] - others[None, :, 0], points[:, None, 1] - others[None, :, 1]).min(1)
    return points[gap >= np.hypot(*around.T)]


def tones(points):
    x, y = points.astype(int).T
    return grey[np.clip(y, 0, grey.shape[0] - 1), np.clip(x, 0, grey.shape[1] - 1)]


cells = [tones(own(k)) for k in range(len(at))]
middle = np.array([np.median(c) for c in cells])
# The exposure differs across the plate, so compare with the crowns within 30 m.
leaf = [np.percentile(middle[np.hypot(*(at - p).T) < 150], 35) for p in at]
cover = [float((c < t + 11).mean()) for c, t in zip(cells, leaf)]
rows = ','.join('[%g,%g,%g]' % (x, z, round(c, 2)) for (x, z), c in zip(trunks, cover))
open(path, 'w').write('[' + rows + ']\n')
print(sum(c < 0.2 for c in cover), 'trunks of', len(cover), 'without a crown')
