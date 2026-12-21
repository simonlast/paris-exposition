"""Distances to the nearest dark branch inside each photographed opening.
Compare distribution of bright pixels across radii and thresholds. The
outside ROI is deliberately retained up to the distance transform so that
a void reaching the sampled border does not acquire an artificial edge.
Run from the checkout root with test:canopy output dirs, or individual
450:358 garden crops. Never resize a plate, warp a crop or shift a camera.
"""

import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, label


def crop(path):
    image = Image.open(path / "A45587S-garden.jpg" if path.is_dir() else path)
    if image.width == 1844:
        image = image.crop((928, 46, 1828, image.height - 16))
    if abs(image.width / image.height - 450 / 358) > 0.005:
        raise ValueError(image.size)
    return image.resize((450, 358), Image.Resampling.LANCZOS)


def measure(image, threshold=0.64):
    a = np.asarray(
        image.convert("RGB").getchannel("B").filter(ImageFilter.GaussianBlur(1.45)),
        float,
    )
    body = np.s_[157:235, 103:319]
    sky = np.median(a[15:64, 30:320])
    shade = np.percentile(a[body], 15)
    if sky - shade < 17:
        raise ValueError("No sky")
    holes = (a - shade) / (sky - shade) > threshold
    labels, n = label(holes[body])
    counts = np.bincount(labels.ravel())[1:]
    r = distance_transform_edt(holes)[body]
    return np.array(
        [
            np.mean(r > 0) * 100,
            n,
            100 * counts.max(initial=0) / max(1, counts.sum()),
            r.max(),
            *(
                np.mean((r > i) & (r <= j)) * 100
                for i, j in [(0, 3), (3, 8), (8, 16), (16, np.inf)]
            ),
        ]
    )


if __name__ == "__main__":
    plate = Image.open("public/photos/full/A45587S.jpg").crop((1600, 699, 2050, 1057))
    for th in (0.58, 0.64, 0.77):
        print(th, "open%, n, share%, max r, 0-3%, 3-8%, 8-16%, 16+%")
        for k, img in [("source", plate)] + [
            (Path(f).name, crop(Path(f))) for f in sys.argv[1:]
        ]:
            print(k, np.round(measure(img, th), 2))
