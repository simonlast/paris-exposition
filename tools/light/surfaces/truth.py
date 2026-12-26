"""Light traced for every dot of a walker's view, as files for the page (?truth=NAME) to lay on its paint.

    python3 tools/light/surfaces/truth.py <NAME-light.npz> …       writes public/light/truth, never committed

node tools/light/surfaces/look.mjs <folder> --gpu --truth --at=NAME:x,z,height,yaw,pitch then draws the
place with the light of the surfaces, with today's and with this.
"""
import os
import sys

import numpy as np
from PIL import Image

out = 'public/light/truth'
os.makedirs(out, exist_ok=True)
grain = np.random.default_rng(1)
for file in sys.argv[1:]:
    name = os.path.basename(file).removesuffix('-light.npz')
    had = {k: v for k, v in np.load(file, allow_pickle=False).items()}
    far = had['far']
    for part, light in (('sky', had['sky']), ('sun', had['sun'].astype('f4') + had['back'])):
        # As in tools/light/tracer/photo.py.
        light = np.maximum(np.nan_to_num(light.astype('f4')), 1 / 256)
        code = np.clip((np.log2(light) + 8) / 9 * 255 + grain.random((*far.shape, 1)), 0, 255)
        Image.fromarray(code.astype('u1')).save(f'{out}/{name}-{part}.webp', quality=92, method=5)
    code = np.clip(np.log2(np.clip(far, 0.25, 16000) / 0.25) / 16 * 255 + 0.5, 0, 255).astype('u1')
    ready = np.where(had['ready'], 255, 0).astype('u1')
    Image.fromarray(np.stack([ready, code, code], -1)).save(f'{out}/{name}-depth.webp', lossless=True)
