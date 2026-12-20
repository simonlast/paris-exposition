"""Reproduce vessel brightness ratios on two local photographs and garden pairs."""
from argparse import ArgumentParser
from pathlib import Path
from PIL import Image, ImageStat

# x0,y0,x1,y1 at the widest band. Second vessel in each pair is on the right.
JUNE = ((1521, 1420, 1676, 1480), (2071, 1410, 2294, 1490))
SEPT = ((2026, 1063, 2096, 1087), (2373, 1063, 2457, 1087))
RENDER = ((265, 257, 292, 270), (359, 258, 395, 272))


def test(im, boxes, mask=False):
    def med(which, a, b):
        x0, y0, x1, y1 = boxes[which]
        def x(f):
            return x0 + round((x1 - x0) * f)
        # The September sign cuts across the middle of the central vessel.
        # Neither .16–.29 nor .73–.85 enters its conservative 2050–2073 mask.
        if mask and which == 0 and x(b) > 2050 and x(a) < 2073:
            raise ValueError("Obstructed sample")
        return ImageStat.Stat(im.crop((x(a), y0, x(b), y1))).median[1]

    left, right = [[med(i, a, b) for i in (0, 1)] for a, b in ((.16, .29), (.73, .85))]
    profile = [med(1, i / 10, (i + 1) / 10) for i in range(1, 9)]
    body = [med(i, .25, .75) for i in (0, 1)] if not mask else None
    for label, values in (("belly", body), ("left", left), ("right", right)):
        if values:
            print(label, values, round(values[1] / values[0], 3))
    print("near", profile, "right edge minus low", profile[-1] - min(profile))
    if body:
        return [x / body[0] for x in profile]


def rim(image, paired=False):
    # tools/crops.mjs maps full-scan (1160,879) to the right panel's (928,46).
    if paired and image.size != (1844, 728):
        raise ValueError("Expected the original 900 px terrace-urns crop")
    def rect(y):
        box = (2195, y, 2246, y + 4)
        if not paired:
            return box
        k = 900 / 1190
        return tuple(round(offset + (v - anchor) * k)
                     for v, offset, anchor in zip(box, (928, 46) * 2, (1160, 879) * 2))
    green = [ImageStat.Stat(image.crop(rect(y))).median[1] for y in range(1305, 1348, 4)]
    print("lip", green, "crest minus groove", max(green[:4]) - min(green[3:8]))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--photos", type=Path, default=Path("public/photos/full"))
    parser.add_argument("directories", nargs="*", type=Path)
    args = parser.parse_args()
    print("A45587S · June")
    scan = Image.open(args.photos / "A45587S.jpg").convert("RGB")
    reference = test(scan, JUNE)
    rim(scan)
    print("A47096S · September")
    test(Image.open(args.photos / "A47096S.jpg").convert("RGB"), SEPT, mask=True)
    for directory in args.directories:
        print(directory)
        image = Image.open(directory / "A45587S.jpg").convert("RGB")
        if abs(image.width / image.height - 900 / 344) > .012:
            raise ValueError("Expected a full-width garden pair")
        pair = image.resize((900, 344), Image.Resampling.LANCZOS)
        render = test(pair.crop((453, 0, 900, 344)), RENDER)
        print("normalised profile MAE", round(sum(abs(x - y) for x, y in zip(render, reference)) / 8, 3))
        detail = directory / "A45587S-terrace-urns.jpg"
        if detail.exists():
            rim(Image.open(detail).convert("RGB"), paired=True)
