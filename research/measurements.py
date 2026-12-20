"""Produce a Markdown table from unmodified registered pairs and their scores."""

import argparse
import json
from pathlib import Path

import numpy as np


def table(data, offsets):
    print("| View | Fine | Light | Windows | Median px | P90 px |")
    print("| --- | ---: | ---: | ---: | ---: | ---: |")
    for key, levels in data.items():
        region = offsets[key]
        distances = [np.hypot(v["dx"], v["dy"]) for v in region["vectors"]]
        if len(distances) >= 3:
            median, high = (f"{q:.1f}" for q in np.percentile(distances, [50, 90]))
        else:
            median, high = "—", "—"
        finest = levels[-1]
        print(
            f"| {key} | {finest['corrected'] * 100:.1f} | "
            f"{finest['broad']['agreement'] * 100:.1f} | "
            f"{len(distances)}/{region['attempted']} | {median} | {high} |"
        )


def report(folder, revision):
    def load(file):
        return json.loads((folder / file).read_text())

    frames, crops = load("outlines.json"), load("details.json")
    offsets = load("offsets.json")
    names = frames.keys() | crops.keys()
    if not frames or not crops or names != offsets.keys():
        raise ValueError(
            "Use one clean capture directory for frames, crops and offsets"
        )
    for name in names:
        if not (folder / (name + ".jpg")).is_file():
            raise ValueError(f"Missing capture for {name}")

    print(f"# Geometric review at {revision}\n")
    print(
        f"{len(frames)} paired cameras and {len(crops)} crops. "
        "Fine measures chance-corrected agreement of oriented edges. Light measures "
        "the broad brightness pattern. Both use a 512 px panel. Windows gives "
        "accepted and attempted [local matches](../offsets.md). Distances "
        "describe only these matches in original panel pixels. A blank means "
        "fewer than three survived. A low distance with sparse coverage leaves "
        "most of the view unexplained. These diagnostics cannot certify visual quality."
    )
    print("\n## Full comparisons\n")
    table(frames, offsets)
    print("\n## Detail comparisons\n")
    table(dict(sorted(crops.items())), offsets)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("revision", help="Commit used for the captures")
    args = parser.parse_args()
    report(args.folder, args.revision)
