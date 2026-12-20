"""Run from the repo root with a freshly generated comparison pair."""
import sys
from io import BytesIO

from PIL import Image

from strokes import errors, read

pair = sys.argv[1]
for fraction in (.45, .50, .55):
    ref, _ = read('public/photos/full/A47154.jpg', fraction=fraction)
    photo, _ = read(pair, True, fraction, panel=16)
    assert len(ref) == 37
    rms, maximum = errors(ref, photo)
    assert max(rms) < .1 and max(maximum) < .2, (rms, maximum)
    print(f'Threshold {fraction} scan to left panel, RMS x and width', rms.round(3))

# Deliberately shift the photographed strokes right by eight panel pixels.
# A compensating image fit or edge matcher could otherwise mask a regression.
with Image.open(pair) as im:
    im.paste(im.crop((16, 46, 908, 484)), (936, 46))
    buf = BytesIO()
    im.save(buf, format='PNG')
ref, _ = read('public/photos/full/A47154.jpg')
shifted, _ = read(buf, True)
rms, _ = errors(ref, shifted)
assert abs(rms[0] - 8 * 218 * 2560 / 900 / 1180) < .1 and rms[1] < .1, rms
print('Deliberate shift, RMS x and width', rms.round(3))
