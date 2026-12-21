"""Sample the upper openings in five native plates and optional compare --raw directories."""

from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

# Native upper-left x, y, half-width and half-height. Use odd patches centred
# on the picks. Stay inside the lights, avoiding the uprights and roof planting.
front = {
    "wall": (1260, 411, 46, 8),
    "first": (1120, 505, 28, 4),
    "field": (1265, 493, 34, 5),
    "last": (1412, 482, 33, 5),
    "shade": (1265, 463, 25, 2),
    "left": (922, 525, 9, 4),
    "right": (1667, 479, 20, 5),
}
garden = {
    "wall": (415, 347, 60, 9),
    "first": (293, 443, 10, 2),
    "field": (415, 423, 17, 2),
    "last": (542, 399, 17, 2),
    # At y404 the fitted model shows the physical trim, not the glass.
    "shade": (415, 416, 10, 1),
}
oblique = {
    "wall": (1347, 511, 25, 6),
    "field": (1312, 559, 20, 4),
    "last": (1392, 555, 22, 4),
    "shade": (1314, 537, 17, 2),
    "left": (1125, 565, 8, 4),
    "right": (1533, 546, 19, 5),
}


def row(label, path, points, crop=(0, 0, 2560, 1900)):
    with Image.open(path) as image:
        if image.size != crop[2:]:
            raise ValueError(f"{path} must be {crop[2:]}, got {image.size}")
        luma = np.asarray(image.convert("L"), float)

    def median(x, y, w, h):
        u, v = np.meshgrid(np.arange(x - w, x + w + 1), np.arange(y - h, y + h + 1))
        # Small affine displacement to the second exposure at each station.
        if label == "A47153S":
            u, v = u - 9 + 0.0015 * (u - 930), v + 5 - 0.0011 * (u - 930)
        if label == "A45588S":
            u, v = (
                u + 10.7916 + 0.0004684 * u + 0.0021078 * v,
                v - 4.7172 - 0.0026891 * u - 0.0001429 * v,
            )
        return np.median(map_coordinates(luma, (v - crop[1], u - crop[0]), order=1))

    s = {k: median(*box) for k, box in points.items()}
    field = s["field"]
    triples = "/".join(
        str(round(s[k])) if k in s else "—" for k in ("first", "field", "last")
    )
    sides = "/".join(f"{s[k] / field:.2f}" for k in ("left", "right") if k in s)
    print(
        f"| {label} | {s['wall']:.0f} | {triples} | {field / s['wall']:.2f} |"
        f" {field - s['shade']:.1f} | {sides or '—'} |"
    )


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument(
        "directories", type=Path, nargs="*", help="paired --raw drum crops"
    )
    photos = Path(__file__).resolve().parents[1] / "public/photos/full"
    directories = args.parse_args().directories
    print(
        "| Image | Header wall | Broad field | Centre/wall | Centre−head | Returns/centre |"
    )
    print("|---|---:|---:|---:|---:|---:|")
    for plates, points, crop in [
        (("A47152S", "A47153S"), front, (670, 230, 1190, 411)),
        (("A45587S", "A45588S"), garden, (65, 135, 1300, 860)),
        (("A47096S",), oblique, None),
    ]:
        for plate in plates:
            row(plate, photos / f"{plate}.jpg", points)
        if crop:
            for directory in directories:
                name = plates[0]
                row(
                    f"{name} {directory.name}",
                    directory / f"{name}-drum.png",
                    points,
                    crop,
                )
