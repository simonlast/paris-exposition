#!/usr/bin/env python3
"""Carvings on the river front of the Palais Bourbon, from an open street photograph.

Cortot's pediment (1841) and the reliefs of Rude and Pradier beside the portico
still stand as they did in 1925. The City of Paris photographed them under a
grey sky on 7 November 2024 (Panoramax, Licence Ouverte). In that light a hollow
is dark because it sees little sky, so the tone of the stone serves as its
height. The depth is ours, everything else is the photograph's.

    python3 tools/bourbonRelief.py [picture.png]

Both cameras were solved together from the twelve columns, the cornices and
IGN's outline, to about 3 pixels. Needs numpy and opencv.
"""
import base64
import json
import math
import sys
import urllib.request

import cv2
import numpy as np

OUT = 'src/places/city/bourbonRelief.json'
FOCUS = 2048 / math.tan(math.radians(47.5))
# Place, height above the street, and turn of the camera, from the middle of the
# front: x to the right as one looks at it, z towards the river.
CAMERAS = {
    'c9774dd9-ce59-44de-b4cf-caecf9bab895': dict(x=8.38, y=2.25, z=59.57, turn=2.076, pitch=-2.986, roll=2.925),
    '6b2bb708-25b3-430b-9168-5f8028d3fa49': dict(x=8.63, y=2.25, z=84.02, turn=-2.394, pitch=-1.804, roll=1.972),
}
NEAR, FAR = CAMERAS
STEP = 0.08
# Reach of each panel in metres, the plane it stands in, its thickness, and the
# pictures that show it: a column hides a part of the left one from each place.
PANELS = {
    'pediment': (-20, 20, 20.65, 26.5, 0.0, 0.62, [(NEAR, -99)]),
    'right': (24.4, 32.0, 13.1, 15.75, -15.0, 0.26, [(NEAR, -99)]),
    'left': (-33.5, -26.9, 13.1, 15.75, -15.0, 0.26, [(NEAR, -99), (FAR, -29)]),
}


def project(camera, x, y, z):
    t, p, r = (math.radians(camera[k]) for k in ('turn', 'pitch', 'roll'))
    ray = np.stack([x - camera['x'], y - camera['y'], np.full_like(x, camera['z'] - z)], -1)
    ahead = np.array([math.sin(t) * math.cos(p), math.sin(p), math.cos(t) * math.cos(p)])
    right = np.array([math.cos(t), 0, -math.sin(t)])
    up = np.cross(ahead, right)
    right, up = right * math.cos(r) + up * math.sin(r), up * math.cos(r) - right * math.sin(r)
    deep = ray @ ahead
    return 2048 + FOCUS * (ray @ right) / deep, 1080 - FOCUS * (ray @ up) / deep


def fetch(name):
    head = {'User-Agent': 'research-client/1.0'}
    ask = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=90).read()
    found = json.loads(ask('https://api.panoramax.xyz/api/search?ids=' + name))
    data = ask(found['features'][0]['assets']['hd']['href'])
    return cv2.imdecode(np.frombuffer(data, np.uint8), 0).astype(np.float32)


def main():
    photos = {name: fetch(name) for name in CAMERAS}
    out, show = {}, []
    fine = 0.02
    for name, (a, b, low, top, z, thick, views) in PANELS.items():
        x, y = np.meshgrid(np.arange(a, b, fine), np.arange(top, low, -fine))
        flat = np.zeros(x.shape, np.float32)
        for view, start in views:
            u, v = project(CAMERAS[view], x, y, z)
            seen = cv2.remap(photos[view], u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC)
            # The two pictures differ in exposure.
            edge = (x > start) & (x < start + 0.4)
            seen *= flat[edge].mean() / seen[edge].mean() if edge.any() else 1
            flat = np.where(x > start, seen, flat)
        # Light falls off under the raking cornice: compare with the middle tone around.
        near, wide = cv2.GaussianBlur(flat, (0, 0), 2.5), cv2.GaussianBlur(flat, (0, 0), 45)
        h = np.clip(0.5 + (near - wide) / 60, 0, 1)
        if name == 'pediment':
            h[y > 26.3 - 0.272 * abs(x)] = 0
        k = round(STEP / fine)
        s = cv2.GaussianBlur(h, (0, 0), k * 0.4)[::k, ::k]
        show.append(np.hstack([flat, h * 255]))
        level = np.pad(np.where(s > 0.03, np.clip(np.round(s * 254) + 1, 1, 255), 0).astype(np.uint8), 1)
        out[name] = dict(x=round(a - STEP, 3), y=round(top + STEP, 3), step=STEP, wide=level.shape[1], top=thick,
                         data=base64.b64encode(level.tobytes()).decode())
    json.dump(out, open(OUT, 'w'), separators=(',', ':'))
    if len(sys.argv) > 1:
        w = max(s.shape[1] for s in show)
        cv2.imwrite(sys.argv[1], np.vstack([np.pad(s, ((0, 10), (0, w - s.shape[1]))) for s in show]).astype(np.uint8))


main()
