"""Pack a CC0 scan of floated plaster: its tone and the two slopes of its relief.

python tools/plaster_scan.py .test/surfaces writes public/south/plaster-scan.webp.

Three grey squares of 1024 px, one below the other: tone relative to its own mean (half
grey, square root as in stone_scans.py), slope to the right and slope upwards. All three
come from the same spot of the same wall, so an arc of the float is dark where it is deep.
One square is about a metre and a half of wall, judged by the sweep of an arm.
"""

import io
import sys
import zipfile
from pathlib import Path

import cv2
import numpy as np
from stone_scans import SIZE, broad, layer, read

NAME = "Plaster002"


def slopes(cache):
    read(cache, NAME, "Color")  # fetches the archive when it is not there
    with zipfile.ZipFile(io.BytesIO((cache / f"{NAME}-2K.zip").read_bytes())) as z:
        data = np.frombuffer(z.read(f"{NAME}_2K-JPG_NormalGL.jpg"), np.uint8)
    im = cv2.imdecode(data, cv2.IMREAD_COLOR).astype(np.float32) / 127.5 - 1
    im = cv2.resize(im, (SIZE, SIZE), interpolation=cv2.INTER_AREA)
    out = []
    for k in (2, 1):
        v = im[..., k] / np.maximum(im[..., 0], 0.2)
        out.append(0.5 + 0.5 * np.clip((v - broad(v, 0.1)) * 1.5, -1, 1))
    return out


if __name__ == "__main__":
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    tone = np.sqrt(np.clip(layer(cache, NAME, "Color", 0.6, 1.0), 0, 1))
    # A data texture starts at the foot, so the squares lie upside down.
    strip = np.vstack([a[::-1] for a in (tone, *slopes(cache))])
    out = (np.clip(strip, 0, 1) * 255 + 0.5).astype(np.uint8)
    to = Path(__file__).resolve().parents[1] / "public/south/plaster-scan.webp"
    cv2.imwrite(str(to), cv2.cvtColor(out, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 80])
    print(to, to.stat().st_size, [round(float(a.std()), 4) for a in (tone, strip[SIZE : 2 * SIZE], strip[2 * SIZE :])])
