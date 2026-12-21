"""Find large detached leaf silhouettes in 1280x950 tests/canopy.mjs PNGs.

Use a directory for all six walking poses or give individual PNG paths.
Only the upper 525 rows have enough clear sky. A gap at this resolution
can reflect alpha filtering even with a connected mesh. Coincident objects,
near-white leaves and pieces touching a frame edge can escape the test.
Use the exact under.png name for the central pose only. The local support
check must move with the fan if the tree or camera is repositioned.
"""

from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, find_objects, label

poses = ("under", "rise", "low", "bark", "portico", "walk")


def measure(path):
    rgb = Image.open(path).convert("RGB")
    if rgb.size != (1280, 950):
        raise ValueError(f"{path} needs a 1280x950 unadorned walking frame")
    _, g, b = np.asarray(rgb, dtype=np.int16).transpose(2, 0, 1)
    # The dark stems must count as bridges. Exclude the blue sky and clouds.
    visible = (g < 153) & (b < g + 15)
    if not 30000 <= visible[:525].sum() <= 630000:
        raise ValueError(f"{path} unexpected upper coverage")
    # Allow a one-pixel expansion each way before grouping. Count only
    # original support in each group, with no fill or enlarged area.
    neighbours = np.ones((3, 3), dtype=bool)
    ids, count = label(binary_dilation(visible, neighbours), neighbours)
    # Pale twigs contribute to connectivity. Only score the greener
    # pixels to reject cool grey cloud edges in the rotating view.
    area = np.bincount(ids[visible & (b < g - 2)], minlength=count + 1)
    groups = []
    for i, (y, x) in enumerate(find_objects(ids), 1):
        if not area[i] or not x.start or not y.start or x.stop == 1280 or y.stop > 525:
            continue
        groups.append(
            (int(area[i]), x.start, y.start, x.stop - x.start, y.stop - y.start)
        )
    # Keep the upper left lobe in the central under-tree view. Removing
    # the fold entirely hides the detached part but empties its branch.
    # The original 17,694 pixels fell to 10,322 with that failure.
    support = int(visible[225:384, 204:418].sum()) if path.name == "under.png" else None
    return max(groups, default=(0, 0, 0, 0, 0)), support


if __name__ == "__main__":
    if not sys.argv[1:]:
        raise SystemExit("usage: python islands.py DIRECTORY_OR_PNG ...")
    failed = False
    for path in map(Path, sys.argv[1:]):
        for frame in (
            [path / (tag + ".png") for tag in poses] if path.is_dir() else [path]
        ):
            (n, x, y, w, h), support = measure(frame)
            # Earlier six-frame maximum 190. An exposed cutout on the
            # upper left of the under-tree pose reached 688 pixels.
            bad = n > 350 or (support is not None and support < 14000)
            extra = f"  lobe={support}" if support is not None else ""
            print(f"{frame}  {n} px  x{x} y{y}  {w}x{h}{extra}", "FAIL" if bad else "")
            failed |= bad
    sys.exit(int(failed))
