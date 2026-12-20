"""Within-plate colour checks for upper-bank paving in tools/compare.mjs pairs."""
from argparse import ArgumentParser
from pathlib import Path
from statistics import mean
from PIL import Image, ImageStat

# Rectangles in a 900 × 344 thumbnail with the title retained. First is open
# ground, second is adjacent diffuse wall. The two British views share one site.
PATCHES = {
    "A45534":  ((155, 298, 276, 324), (100, 148, 142, 230)),
    "A45536":  ((178, 315, 302, 324), (215, 105, 260, 221)),
    "A47102S": ((232, 297, 340, 327), (196, 237, 290, 253)),
    "A47152S": ((115, 315, 290, 337), (282, 214, 308, 238)),
}
CONTROL = {"A47154": ((164, 308, 240, 327), (253, 179, 270, 257))}


def measure(pair, two, side, dx=0, dy=0):
    """Component medians reduce sensitivity to plate grain and film defects."""
    samples = []
    for x0, y0, x1, y1 in two:
        x = side * 453 + dx
        crop = pair.crop((x0 + x, y0 + dy, x1 + x, y1 + dy))
        samples.append(ImageStat.Stat(crop).median)
    (r, g, b), (R, G, B) = samples
    if min(g, G) < 30:
        raise ValueError("Patch too dark. Check registration.")
    warm = (r - b) - (R - B)
    relative = 255 * ((r - b) / g - (R - B) / G)
    luma = (r - R) * .2126 + (g - G) * .7152 + (b - B) * .0722
    return samples, warm, relative, luma


ALTERNATE = {
    "A45534":  ((284, 309, 345, 323), (146, 97, 178, 124)),
    "A45536":  ((38, 311, 126, 323), (302, 58, 329, 108)),
    "A47152S": ((40, 315, 106, 331), (97, 181, 119, 232)),
    "A47102S": ((128, 304, 196, 316), (84, 239, 131, 250)),
}


def report(directory, patches):
    print(directory)
    print("plate   side      floor RGB   wall RGB     ΔRB   jitter    Δrel   ΔY′")
    errors = []
    for ident, two in (patches | CONTROL).items():
        path = directory / (ident + ".jpg")
        if ident in CONTROL and not path.exists():
            continue
        with Image.open(path) as image:
            if abs(image.width / image.height - 900 / 344) > .012:
                raise ValueError(f"{path} is not a full-width archive pair")
            pair = image.convert("RGB").resize((900, 344), Image.Resampling.LANCZOS)
        records = []
        for side, label in enumerate(["photo", "model"]):
            samples, warm, relative, luma = measure(pair, two, side)
            jitter = [measure(pair, two, side, x, y)[1]
                      for x in (-2, 0, 2) for y in (-2, 0, 2)]
            rgb = " ".join("/".join(f"{c:3}" for c in value) for value in samples)
            print(f"{ident:7} {label:5} {rgb} {warm:+5} {min(jitter):+4}…{max(jitter):+3}"
                  f" {relative:+6.1f} {luma:+6.1f}")
            records.append((warm, relative, luma))
        if ident in PATCHES:
            errors.append([abs(a - b) for a, b in zip(*records)])
    # Britain gets one third of the vote across its two projections.
    print("Equal-site mean absolute differences in ΔRB, Δrel, ΔY′",
          *(round(mean((mean(v[:2]), v[2], v[3])), 1) for v in zip(*errors)))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("directories", nargs="+", type=Path)
    parser.add_argument("--alternate", action="store_true", help="Probe secondary patches")
    args = parser.parse_args()
    for directory in args.directories:
        report(directory, ALTERNATE if args.alternate else PATCHES)
