"""The site from straight above beside the air photograph of 24 May 1925.

    python3 tools/airSheets.py jobs <folder>
    node tools/locate.mjs <folder>          draws six tiles, then make a file named stop there
    python3 tools/airSheets.py sheets <folder>

The sheets hold the photograph on the left and the scene on the right, on the same
grid of site metres. Findings go in docs/critique/layout.md. Needs OpenCV.
"""
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np

from plate_fit import project

ROOT = Path(__file__).resolve().parent.parent
# Name, west, north, east, south, pixels to the metre.
SHEETS = [
    ('cours-west', -230, -175, 0, -55, 6), ('cours-east', 0, -175, 230, -55, 6),
    ('river-west', -300, -110, 0, 130, 5), ('river-east', 0, -110, 300, 130, 5),
    ('esplanade-north', -110, 60, 110, 290, 6), ('esplanade-middle', -90, 270, 90, 440, 7),
    ('esplanade-south', -90, 420, 90, 600, 7), ('city-west', -260, 130, -60, 600, 4),
    ('city-east', 90, 80, 300, 600, 4), ('invalides', -200, 560, 200, 690, 5),
]
WIDE, HIGH = 2600, 3600


def camera():
    text = (ROOT / 'src/archive/surveys/aerialSurvey.ts').read_text()
    text = text[text.index("id: 'A-145_0002'"):]
    text = text[:text.index('},')]
    return {k: float(re.search(rf'\b{k}: (-?[\d.]+)', text)[1])
            for k in ('near', 'x', 'y', 'z', 'eye', 'yaw', 'pitch', 'fov', 'shift')}


def jobs(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for r in range(3):
        for c in range(2):
            crop = dict(width=WIDE, height=HIGH, x=c * WIDE // 2, y=r * HIGH // 3, w=WIDE // 2, h=HIGH // 3)
            job = dict(id='A-145_0002', flight=True, aspect=WIDE / HIGH, crop=crop, **camera())
            (folder / f'air-{r}{c}.json').write_text(json.dumps(job))


def sheets(folder):
    photo = cv2.imread(str(ROOT / 'public/photos/full/A-145_0002.jpg'))
    scene = cv2.vconcat([cv2.hconcat([cv2.imread(str(folder / f'air-{r}{c}.jpg')) for c in (0, 1)])
                         for r in range(3)])
    lens = camera()
    ground = np.array([[-300, 0, -170], [300, 0, -170], [300, 0, 690], [-300, 0, 690.]])
    pixels = project([lens.get(k, 0) for k in ('x', 'z', 'eye', 'yaw', 'pitch', 'roll', 'fov', 'shift')],
                     (WIDE, HIGH), ground)
    place = cv2.getPerspectiveTransform(np.float32(ground[:, [0, 2]]), np.float32(pixels))
    for name, west, north, east, south, k in SHEETS:
        step = np.array([[1 / k, 0, west], [0, 1 / k, north], [0, 0, 1]])
        pair = []
        for picture in (photo, scene):
            view = cv2.warpPerspective(picture, place @ step, ((east - west) * k, (south - north) * k),
                                       flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
            if picture is photo:
                low, high = np.percentile(view, [1, 99])
                view = np.clip((view.astype(np.float32) - low) * 255 / (high - low), 0, 255).astype(np.uint8)
            grid = view.copy()
            for x in range(-(-west // 20) * 20, east + 1, 20):
                cv2.line(grid, ((x - west) * k, 0), ((x - west) * k, view.shape[0]), (0, 255, 255))
            for z in range(-(-north // 20) * 20, south + 1, 20):
                cv2.line(grid, (0, (z - north) * k), (view.shape[1], (z - north) * k), (0, 255, 255))
            view = cv2.addWeighted(grid, 0.35, view, 0.65, 0)
            for x in range(-(-west // 20) * 20, east, 20):
                cv2.putText(view, str(x), ((x - west) * k + 3, 14), 0, 0.5, (0, 0, 255))
            for z in range(-(-north // 20) * 20, south, 20):
                cv2.putText(view, str(z), (3, (z - north) * k - 3), 0, 0.5, (0, 0, 255))
            pair += [view, np.zeros((view.shape[0], 10, 3), np.uint8)]
        cv2.imwrite(str(folder / f'{name}.jpg'), np.hstack(pair[:3]), [cv2.IMWRITE_JPEG_QUALITY, 88])


{'jobs': jobs, 'sheets': sheets}[sys.argv[1]](Path(sys.argv[2]))
