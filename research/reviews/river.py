"""Luma and local contrast in river camera pairs emitted by compare.mjs --west."""

from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image


# Coordinates relative to each 942 px panel including its title strip.
# Use a range of scales. Opening versus water diagnoses haze. Adjacent
# water windows diagnose loss of texture and compression of reflections.
VIEWS = {
    "751": (711, {
        "opening": (322, 380, 410, 411),
        "west water": (75, 446, 225, 562),
        "arch reflection": (392, 440, 526, 475),
        "waterline": (327, 418, 410, 437),
    }),
    "A73764X": (724, {
        "beyond deck": (78, 400, 350, 433),
        "reflection": (100, 460, 266, 484),
        "foreground": (130, 519, 420, 643),
    }),
}


def measure(panel, box):
    left, top, right, bottom = box
    rgb = panel[top:bottom, left:right]
    y = rgb @ [0.2126, 0.7152, 0.0722]
    low, high = np.percentile(y, [10, 90])
    return f"{y.mean():5.1f} / {high-low:4.1f}"


def report(directories):
    for plate, (height, boxes) in VIEWS.items():
        print(plate, *boxes, sep="  |  ")
        source = None
        for directory in directories:
            with Image.open(directory / (plate + ".jpg")) as image:
                if image.size != (1896, height):
                    raise ValueError(f"Unexpected {plate} panel shape {image.size}")
                pair = np.asarray(image.convert("RGB"), dtype=float)
            if source is None:
                source = pair[:, :942]
                print("Photo", *(measure(source, b) for b in boxes.values()), sep="  |  ")
            elif not np.array_equal(source, pair[:, :942]):
                raise ValueError(f"{directory} changed the {plate} reference")
            print(directory, *(measure(pair[:, 954:], b) for b in boxes.values()), sep="  |  ")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("directories", type=Path, nargs="+")
    report(parser.parse_args().directories)
