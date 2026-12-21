"""Audit shoulder-height reflections in A47154 after node tests/windowStudy.mjs."""
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter

folder = Path(sys.argv[1] if len(sys.argv) > 1 else ".test/window")
source = Image.open("public/photos/full/A47154.jpg").crop((2030, 1120, 2440, 1530))


def grey(image):
    return np.array(image.convert("L").resize((410, 410), Image.Resampling.LANCZOS), float)


target = grey(source)
# The full field excludes masonry. The second region excludes the door.
fields = [(40, 75, 363, 370), (147, 158, 311, 216), (265, 157, 354, 317)]
print("camera          field   band   right    above     band    below")
for key in ["source", "stock", "mirror", "reflection"]:
    sample = target if key == "source" else grey(Image.open(folder / f"plate-{key}.png"))
    scores = []
    for x, y, right, bottom in fields:
        pair = [gaussian_filter(arr, 3)[y:bottom, x:right].flatten() for arr in (target, sample)]
        scores.append(np.corrcoef(*pair)[0, 1])
    # Mean intensity of three strips in native pixels, either side
    # of and through the pale band. A general exposure lift is insufficient.
    strips = [sample[y:y+18, 160:293].mean() for y in (149, 171, 195)]
    assert np.isfinite(scores + strips).all()
    print(f"{key:13}", *(f"{s:6.3f}" for s in scores), *(f"{s:8.2f}" for s in strips))
