"""The laurel and dove on the gable of the mausoleum of Champagne, for src/places/outer/reimsLaurel.json.

    python3 tools/reims_laurel.py <A47891.jpg, 1520 by 2048>

The stone is one pale grey and cut deep, so on the autochrome the gaps between the leaves are
nearly black. How dark a point is beside the stone round it gives its depth, and a leaf is a little
round between its gaps. Nothing is drawn in by hand.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

corner = (608, 758, 836, 1024)
plate = np.asarray(Image.open(sys.argv[1]).convert("L").crop(corner)).astype(float)
plate = (ndimage.median_filter(plate, 3) + ndimage.gaussian_filter(plate, 0.6)) / 2
# The lens and the grain have softened the edges of the leaves.
plate = plate + 1.1 * (plate - ndimage.gaussian_filter(plate, 2.2))
# Pixels of the plate to a metre, across and up; the middle of the gable; a height to count from.
ACROSS, UP, MIDDLE, LEVEL, AT = 132.17, 129.51, 103.98, 7.1553, 17.49
STEP, LEFT, TOP, FOOT = 0.0065, -0.76, 7.08, 5.46
x, y = np.meshgrid(np.arange(LEFT, 0.7601, STEP), np.arange(TOP, FOOT, -STEP))
light = ndimage.map_coordinates(plate, [AT + (LEVEL - y) * UP, MIDDLE + x * ACROSS], order=3, mode="nearest")
inside = np.abs(x) < 1.66 * (7.19 - y) / 3.84 - 0.055
# The pale of the stone round each point.
held = np.where(inside, light, np.nan)
pale = ndimage.generic_filter(held, lambda v: np.nanpercentile(v, 80) if np.isfinite(v).any() else np.nan, size=19)
pale = ndimage.gaussian_filter(np.where(np.isfinite(pale), pale, np.nanmean(pale)), 5)
rise = np.clip((light / pale - 0.52) / 0.38, 0, 1)
rise = rise * rise * (3 - 2 * rise)
gap = ndimage.distance_transform_edt(rise > 0.55) * STEP
height = ndimage.gaussian_filter(rise * (1 - 0.42 * np.exp(-gap / 0.02)), 0.6)
packed = np.uint8(np.clip(height, 0, 1) * 255)
out = Path(__file__).parents[1] / "src/places/outer/reimsLaurel.json"
out.write_text(
    json.dumps(
        {
            "wide": packed.shape[1],
            "high": packed.shape[0],
            "left": LEFT,
            "top": TOP,
            "step": STEP,
            "height": base64.b64encode(packed.tobytes()).decode(),
        }
    )
    + "\n"
)
