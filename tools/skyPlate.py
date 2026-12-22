"""Pack two scanned skies into public/bridge/skies.jpg.

Download sunflowers_puresky_8k.hdr and kloofendal_overcast_puresky_4k.hdr from
Poly Haven (CC0) into a folder, then run
python3 tools/skyPlate.py <folder>. Needs numpy and Pillow.

  sunflowers_puresky           fair summer cumulus, sun at 43 degrees
  kloofendal_overcast_puresky  thin high overcast, sun glow at 23 degrees

The upper three quarters hold the clear hemisphere, zenith at the top. The
last quarter holds the softer overcast one upside down, so the horizons meet
and filtering never mixes a horizon with a zenith. Radiance x is stored as
sRGB(x / (x + KNEE)), which keeps clouds near the sun well short of white in
eight bits. sky.ts reverses it. The sun itself is cut out and drawn there.
"""
import sys
import numpy as np
from PIL import Image

KNEE = 1.0
LUMA = np.array([0.2126, 0.7152, 0.0722], 'f4')


def read(path):
    raw = open(path, 'rb').read()
    start = raw.index(b'\n\n') + 2
    end = raw.index(b'\n', start)
    _, height, _, width = raw[start:end].split()
    height, width = int(height), int(width)
    data = np.frombuffer(raw, 'u1', offset=end + 1)
    out, at = np.empty((height, 4, width), 'u1'), 0
    for y in range(height):
        at += 4
        for channel in range(4):
            x = 0
            while x < width:
                n = int(data[at])
                at += 1
                if n > 128:
                    out[y, channel, x : x + n - 128] = data[at]
                    at += 1
                    x += n - 128
                else:
                    out[y, channel, x : x + n] = data[at : at + n]
                    at += n
                    x += n
    pixel = out.transpose(0, 2, 1)
    return pixel[..., :3] * np.ldexp(1.0, pixel[..., 3].astype(int) - 136).astype('f4')[..., None]


def shrink(sky, width, rows):
    """Average radiance over whole blocks, through a common multiple."""
    for axis, size in ((0, rows), (1, width)):
        n = sky.shape[axis]
        edges = np.arange(size + 1) * n / size
        total = np.concatenate([np.zeros_like(sky.take([0], axis)), sky.cumsum(axis, 'f8')], axis)
        low = np.minimum(edges.astype(int), n - 1)
        part = (edges - low).reshape([-1, 1, 1] if axis == 0 else [1, -1, 1])
        at = total.take(low, axis) + part * sky.take(low, axis)
        sky = (np.diff(at, axis=axis) * size / n).astype('f4')
    return sky


def hemisphere(name, rows, target):
    """Upper half, scaled so the solid-angle mean away from the sun is target."""
    sky = read(f'{sys.argv[1]}/{name}.hdr')
    height, width = sky.shape[0] // 2, sky.shape[1]
    sky = sky[:height]
    y, x = np.unravel_index((sky @ LUMA).argmax(), (height, width))
    up = np.pi / 2 * (1 - (np.arange(height) + 0.5) / height)
    turn = (np.arange(width) - x) * 2 * np.pi / width
    cosine = np.sin(up)[:, None] * np.sin(up[y]) + np.cos(up)[:, None] * np.cos(up[y]) * np.cos(turn)
    print(name, 'sun u', round((x + 0.5) / width, 5), 'elevation', round(np.degrees(up[y]), 2))
    weight = np.cos(up)[:, None] * (cosine < 0.8)
    mean = (sky * weight[..., None]).sum((0, 1)) / weight.sum()
    sky = sky * (np.array(target, 'f4') / mean).astype('f4')
    # Replace the solar core with the brightness of the ring around it.
    ring = (cosine > np.cos(np.radians(4.5))) & (cosine < np.cos(np.radians(3.5)))
    edge = np.median(sky[ring], 0)
    core = np.clip((cosine - np.cos(np.radians(4))) / (np.cos(np.radians(2)) - np.cos(np.radians(4))), 0, 1)[..., None]
    return shrink(np.minimum(sky * (1 - core) + edge * core, 14), 6144, rows)


def encode(x):
    v = x / (x + KNEE)
    return np.where(v < 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)


if __name__ == '__main__':
    clear = hemisphere('sunflowers_puresky_8k', 1536, [0.347, 0.430, 0.484])
    cloud = hemisphere('kloofendal_overcast_puresky_4k', 512, [1.06, 1.13, 1.29])
    plate = encode(np.concatenate([clear, cloud[::-1]]))
    # Half a step of noise hides banding in the smooth blue.
    plate = plate * 255 + np.random.default_rng(1).random(plate.shape) - 0.5
    Image.fromarray(np.clip(plate + 0.5, 0, 255).astype('u1')).save('public/bridge/skies.jpg', quality=90, subsampling=0)
