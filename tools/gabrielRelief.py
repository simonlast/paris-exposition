#!/usr/bin/env python3
"""Carved pediments of Gabriel's palaces on the Place de la Concorde.

They stand as they did in 1925. The City of Paris photographed three of the four
well enough on 8 May 2025 (Panoramax, Licence Ouverte). The western one is only a blur. Each pediment is laid flat on its two lower
tips and its peak, and in that soft light a hollow is dark because it sees little sky,
so the tone of the stone serves as its height. The depth is ours, everything else is
the photograph's.

    python3 tools/gabrielRelief.py [picture.png]

Needs numpy and opencv.
"""
import base64
import json
import math
import sys
import urllib.request

import cv2
import numpy as np

OUT = 'src/places/city/gabrielRelief.json'
STEP = 0.08
# Half the width of a pediment over its cornice, and the heights of its tips and peak.
REACH, FOOT, PEAK = 8.3, 22.0, 25.6
TOP = 0.42
EYE = 3.3
# Photograph, place of the camera before the middle of the palace, bearing of the
# front in the panorama, then where the two tips and the peak fall on a first, rough
# plane. The last step moves them to where they belong.
PEDIMENTS = {
    'marineWest': ('3c90e34a-dc4a-42d5-b40d-f4ed6f27523a', (-18.46, 34.05), 90.99, [(-43.75, 21.92), (-27.33, 22.0), (-35.63, 25.53)]),
    'marineEast': ('5cb11b23-6bad-45d3-8370-502a92dea247', (30.28, 24.36), 121.99, [(27.08, 24.72), (44.55, 24.83), (35.77, 28.42)]),
    'crillonEast': ('90c15275-e5ce-45f9-99f2-8d2dd387c81c', (42.42, 69.01), 149.99, [(27.5, 25.44), (43.56, 24.9), (35.6, 28.56)]),
}


def fetch(name):
    head = {'User-Agent': 'research-client/1.0'}
    ask = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=90).read()
    found = json.loads(ask('https://api.panoramax.xyz/api/search?ids=' + name))
    data = ask(found['features'][0]['assets']['hd']['href'])
    return cv2.imdecode(np.frombuffer(data, np.uint8), 0).astype(np.float32)


def flatten(photo, place, turn, seen, x, y):
    # From the pediment to the rough plane, then into the panorama.
    true = np.array([[-REACH, FOOT, 1], [REACH, FOOT, 1], [0, PEAK, 1]])
    move = np.linalg.solve(true, np.array(seen))
    u, v = (move[0, k] * x + move[1, k] * y + move[2, k] for k in (0, 1))
    along, deep = u - place[0], place[1]
    bearing = np.arctan2(along, deep) + math.radians(turn)
    rise = np.arctan2(v - EYE, np.hypot(along, deep))
    high, wide = photo.shape
    px = ((bearing / (2 * math.pi) + 0.5) % 1 * wide).astype(np.float32)
    py = ((0.5 - rise / math.pi) * high).astype(np.float32)
    return cv2.remap(photo, px, py, cv2.INTER_CUBIC)


def main():
    photos, out, show = {}, {}, []
    fine = 0.02
    x, y = np.meshgrid(np.arange(-5.8, 5.8, fine), np.arange(24.6, 22.0, -fine))
    # The field lies inside the raking cornice.
    inside = y < 23.92 - (PEAK - FOOT) / REACH * abs(x)
    for name, (picture, place, turn, seen) in PEDIMENTS.items():
        photos.setdefault(picture, None)
        if photos[picture] is None:
            photos[picture] = fetch(picture)
        flat = flatten(photos[picture], place, turn, seen, x, y)
        sharp, wide = cv2.GaussianBlur(flat, (0, 0), 2.5), cv2.GaussianBlur(flat, (0, 0), 40)
        spread = max(8, float((sharp - wide)[inside].std()))
        h = np.clip(0.45 + (sharp - wide) / (4.2 * spread), 0, 1) * inside
        k = round(STEP / fine)
        s = cv2.GaussianBlur(h.astype(np.float32), (0, 0), k * 0.4)[::k, ::k]
        show.append(np.hstack([flat, h * 255]))
        level = np.pad(np.where(s > 0.03, np.clip(np.round(s * 254) + 1, 1, 255), 0).astype(np.uint8), 1)
        out[name] = dict(x=round(-5.8 - STEP, 3), y=round(24.6 + STEP, 3), step=STEP, wide=level.shape[1], top=TOP,
                         data=base64.b64encode(level.tobytes()).decode())
    json.dump(out, open(OUT, 'w'), separators=(',', ':'))
    if len(sys.argv) > 1:
        cv2.imwrite(sys.argv[1], np.vstack(show).clip(0, 255).astype(np.uint8))


main()
