"""Stereographic 180 degree reflection chart from the measured local probe."""

from pathlib import Path
import io
import json
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates


def linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def encode(x):
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def down(a):
    return 0.25 * (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2])


def read(face, u, v):
    n = len(face)
    return np.stack(
        [
            map_coordinates(q, [v * n - 0.5, u * n - 0.5], order=1, mode="nearest")
            for q in face.transpose(2, 0, 1)
        ],
        axis=-1,
    )


def cube(faces, x, y, z):
    axis = np.argmax(abs(np.stack((x, y, z))), axis=0)
    result = np.zeros((len(x), 4))
    for i, (scale, a, b) in enumerate(
        ((x, -z, -y), (-x, z, -y), (y, x, z), (-y, x, -z), (z, x, -y), (-z, -x, -y))
    ):
        select = (axis == i // 2) & (scale > 0)
        m = 0.5 / scale[select]
        result[select] = read(faces[i], 0.5 + a[select] * m, 0.5 + b[select] * m)
    return result


def atmosphere(faces, x, y, z):
    return (
        cube([down(f) for f in faces], x, y, z) * 0.85
        + cube([down(down(f)) for f in faces], x, y, z) * 0.15
    )


def atlas(n, faces, normal, scale):
    t = (np.arange(n * 2) + 0.5) / (2 * n) - 0.5
    p, q = (a.ravel() / scale for a in np.meshgrid(t, -t))
    rr = p * p + q * q
    d = 1 - rr
    nx, ny, nz = normal
    if ny or not np.isclose(nx * nx + nz * nz, 1):
        raise ValueError("Expected horizontal unit normal")
    rgb = atmosphere(faces, 2 * p * nz + d * nx, 2 * q, -2 * p * nx + d * nz)
    rgb[rr > 1.10] = 0
    chart = down(rgb.reshape(n * 2, n * 2, 4))

    return chart


buf = Path(sys.argv[2]).read_bytes()
faces = np.frombuffer(buf, dtype=np.uint8).reshape(6, 256, 256, 4) / 255
faces[..., :3] = linear(faces[..., :3])
field = json.loads(sys.argv[1])
chart = atlas(field["size"], faces, field["normal"], field["scale"])
rgb = chart[..., :3]
alpha = chart[..., 3]
print(
    "Top, centre and bottom alpha",
    *[round(np.mean(alpha[y - 5 : y + 5, 90:102]), 3) for y in [48, 96, 144]],
    file=sys.stderr,
)
if np.mean(alpha[41:55, 90:102]) > 0.02 or np.mean(alpha[135:150, 90:102]) < 0.98:
    raise ValueError("Unexpected field orientation or occupancy")
rgb[:] = encode(rgb)
# Lossless WebP otherwise fills transparent pixels with nearby colours.
# The receiver needs premultiplied radiance to be zero there.
pixels = np.round(chart * 255).astype(np.uint8)
pixels[pixels[..., 3] == 0, :3] = 0
encoded = io.BytesIO()
Image.fromarray(pixels).save(encoded, "WEBP", lossless=True, method=5, exact=True)
encoded.seek(0)
if not np.array_equal(pixels, np.asarray(Image.open(encoded))):
    raise ValueError("The field encoder changed transparent RGB or coverage")
sys.stdout.buffer.write(encoded.getvalue())
