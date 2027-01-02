"""Finds the hour of a photograph from its shadows.

Draws the view of each photo with the sun at every hour of its day, beside the
plate: pick the tile whose shadows fall as in the plate, then set the hour in
tools/light/photoHours.ts. Needs the triangles of the last `node tools/bounce.mjs`.

  python3 tools/light/hours.py A45607S:182 A47100:267 [--hours=8,8.5,9] [--near=70] [--ahead=28]

The number is the day of the year, the hours are UTC. Only triangles within `near`
metres of a point `ahead` metres before the camera are used. Raise it when a tall
building further off may throw the shadow. Sheets go to .test/light/hours.
"""
import json
import subprocess
import sys
from glob import glob
from pathlib import Path

import numpy as np
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from PIL import Image, ImageDraw

options = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))
jobs = [a.split(':') for a in sys.argv[1:] if not a.startswith('--')]
hours = [float(h) for h in options.get('hours', '7,8,9,10,11,12,13.5,15,16.5').split(',')]
near, ahead = float(options.get('near', 70)), float(options.get('ahead', 28))
out = Path('.test/light/hours')
out.mkdir(parents=True, exist_ok=True)

command = ['node', 'tools/light/cameras.mjs', json.dumps([[i, int(d)] for i, d in jobs]), json.dumps(hours)]
views = json.loads(subprocess.check_output(command, text=True).splitlines()[-1])
corners = np.memmap('.test/bounce/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
paint = np.memmap('.test/bounce/colours.bin', 'u1', 'r').reshape(-1, 3)
first = np.concatenate([np.array(corners[i:i + 4_000_000, 0]) for i in range(0, len(corners), 4_000_000)])


def turned(view):
    """Rotation of the camera, whose own axes are right, up and backward."""
    yaw, pitch, roll = np.radians([-view['yaw'], view['pitch'], view.get('roll', 0)])
    c, s = np.cos, np.sin
    about_y = np.array([[c(yaw), 0, s(yaw)], [0, 1, 0], [-s(yaw), 0, c(yaw)]])
    about_x = np.array([[1, 0, 0], [0, c(pitch), -s(pitch)], [0, s(pitch), c(pitch)]])
    about_z = np.array([[c(roll), -s(roll), 0], [s(roll), c(roll), 0], [0, 0, 1]])
    return about_y @ about_x @ about_z


def plate(name, size):
    files = [f'/mnt/project-files/kahn/{name}.jpg', *glob(f'public/photos/**/{name}.jpg', recursive=True)]
    found = [f for f in files if Path(f).exists()]
    return (Image.open(found[0]).convert('RGB') if found else Image.new('RGB', (1, 1))).resize(size)


for view in views:
    camera = turned(view)
    # Views from the air give their height outright.
    level = view['eye'] + view['height'] - view['y'] if view['eye'] < 20 else view['eye']
    eye = np.array([view['x'], level, view['z']])
    middle = eye - camera[:, 2] * ahead
    kept = np.flatnonzero((np.abs(first[:, [0, 2]] - middle[[0, 2]]) < near).all(1))
    triangles, colours = np.ascontiguousarray(corners[kept]), paint[kept] / 255
    scene = rtcs.EmbreeScene()
    mesh = TriangleMesh(scene, triangles)

    width = 470 if view['aspect'] > 1 else 330
    height = round(width / view['aspect'])
    tan = np.tan(np.radians(view['fov']) / 2)
    x, y = np.meshgrid((np.arange(width) + 0.5) / width * 2 - 1, 1 - (np.arange(height) + 0.5) / height * 2)
    ray = np.stack([x * tan * view['aspect'], (y + 2 * view.get('shift', 0)) * tan, -np.ones_like(x)], -1)
    ray = ray.reshape(-1, 3) / np.linalg.norm(ray, axis=-1).reshape(-1, 1)
    ray = (ray @ camera.T).astype('f4')
    start = np.tile(eye.astype('f4'), (len(ray), 1))
    hit = scene.run(start, ray, output=1)
    seen = hit['primID'] >= 0
    face = triangles[hit['primID'][seen]]
    normal = np.cross(face[:, 1] - face[:, 0], face[:, 2] - face[:, 0])
    normal /= np.linalg.norm(normal, axis=1)[:, None].clip(1e-9)
    normal[(normal * ray[seen]).sum(1) > 0] *= -1
    point = (start[seen] + ray[seen] * hit['tfar'][seen, None] + normal * 0.015).astype('f4')
    colour = colours[hit['primID'][seen]]

    tiles = [plate(view['id'], (width, height))]
    for hour, sun in zip(hours, np.array(view['suns'], 'f4')):
        facing = normal @ sun
        lit = facing > 0 if sun[1] > 0 else np.zeros(len(facing), bool)
        light = np.zeros(len(facing))
        clear = scene.run(point[lit], np.tile(sun, (lit.sum(), 1)), query='OCCLUDED') < 0
        light[lit] = facing[lit] * clear
        shown = np.full((width * height, 3), 0.7)
        shown[seen] = colour * (light[:, None] * 1.6 + 0.22)
        tile = Image.fromarray((shown.clip(0, 1).reshape(height, width, 3) ** 0.45 * 255).astype('u1'))
        bearing, high = np.degrees(np.arctan2(sun[0], -sun[2])) % 360, np.degrees(np.arcsin(sun[1]))
        ImageDraw.Draw(tile).text((4, 4), f'{hour:g} h, bearing {bearing:.0f}, height {high:.0f}', fill=(255, 0, 0))
        tiles.append(tile)
    across = 4 if view['aspect'] > 1 else 5
    sheet = Image.new('RGB', (width * across, height * -(-len(tiles) // across)))
    for i, tile in enumerate(tiles):
        sheet.paste(tile, (i % across * width, i // across * height))
    sheet.save(out / f"{view['id']}.jpg", quality=88)
    print(out / f"{view['id']}.jpg", flush=True)
    del scene, mesh
