"""Check authored flower details on painted-ceiling pairs from the repository root.

Keep beside register.py and run python path/to/check_d08.py .test/comparisons.
The chart and the original photographic quadrangles are fixed. The candidate
must match the currently loaded shape and camera. Orientation scores are local.
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from register import corners, panels, warp, image, rms, corr, test

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('pairs',type=Path)
folder = cli.parse_args().pairs
data = json.loads(subprocess.check_output(['node', Path(__file__).with_name('board.mjs')]))
test(folder, data)

# Compare only the two painted contours. No shift search. The lower Lina loop
# is too indefinite to be used as evidence, but keep its result visible.
windows = [(163, 2, 270, 94), (183, 125, 307, 244)]
print('Panel, upper coil r, right cup r')
for (code, picks), (name, span, _, _) in zip(corners, panels):
    ref = np.array(picks).reshape(4, 2)
    face = min(np.array(data[code]['faces']), key=lambda f: rms(f - ref))
    source = Image.open('public/photos/full/' + code + '.jpg')
    render, pixel = image(folder, code)
    size = 320, round(420 * span)
    a = warp(source, picks).resize(size)
    b = warp(render, pixel(face).ravel()).resize(size)
    scores = [corr(a.crop(w), b.crop(w), 6)[0] for w in windows]
    print(code, name, *np.round(scores, 3))
