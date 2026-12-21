"""Run beside register.py from the repo root, followed by raw capture directories."""

import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
from register import bulb_check, corners, crop, panels, rms, samples
from check import corr, warp


def rgb(img, quad, span, side):
    # A single colour channel expanded to grey passes through the Y samples unchanged.
    return np.stack(
        [samples(c, quad, span, side) for c in img.convert("RGB").split()], axis=1
    )


def evaluate(directory, faces):
    for code, (x, y, w, h) in crop.items():
        raw = Image.open("public/photos/full/" + code + ".jpg")
        view = Image.open(directory / (code + "-soffit.png")).convert("RGB")
        assert view.size == (w, h)
        errors = []
        for (key, picks), (label, span, side, beads) in zip(corners, panels):
            if key != code:
                continue
            ref = np.reshape(picks, (4, 2))
            quad = min(np.array(faces[code]["faces"]), key=lambda p: rms(p - ref)) - [
                x,
                y,
            ]
            a = samples(raw, ref, span, side)
            b = samples(view, quad, span, side)
            A = rgb(raw, ref, span, side)
            B = rgb(view, quad, span, side)
            errors.append(
                [
                    np.abs(a - b).mean(),
                    np.abs(A - B).mean(),
                    np.abs(A[1] / A[0] - B[1] / B[0]).mean(),
                ]
            )
            r = corr(warp(raw, ref.ravel()), warp(view, quad.ravel()), 4)
            lamps = np.array(faces[code]["bulbs"])
            links = np.linalg.norm(lamps[:, None] - beads, axis=2).argmin(axis=0)
            lamp = bulb_check(view, lamps[links] - [x, y])
            contrast = lambda m: (m[2:] - m[0]) / (m[2:] + m[0])
            assert lamp >= 25 and r[0] > 0.22 and r[0] > max(r[1:]) + 0.1
            assert all(abs(contrast(a) - contrast(b)) <= [0.10, 0.15, 0.20, 0.15])
            print(
                code,
                label,
                np.round([a, b]).astype(int).tolist(),
                "r",
                round(r[0], 3),
                "minimum lamp excess",
                round(lamp, 1),
            )
        print(
            directory, code, "Y, RGB, plain/rail MAE", np.mean(errors, axis=0).round(3)
        )


if __name__ == "__main__":
    if not sys.argv[1:]:
        raise SystemExit(__doc__)
    board = Path(__file__).with_name("board.mjs")
    faces = json.loads(subprocess.check_output(["node", board]))
    for directory in sys.argv[1:]:
        evaluate(Path(directory), faces)
