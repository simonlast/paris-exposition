"""A47154 shoulder. Pass a registered Portal shoulder JPEG from npm run compare -- --details."""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageFilter


def measure(data, dx=0, dy=0):
    # Columns give the upright, a strip spanning the weld, then the slope.
    raw, blurred = data
    values = []
    for x, h in [(716, 191), (749, 117), (780, 117)]:
        strip = np.s_[600+dy:600+dy+h, x+dx:x+dx+50]
        roughness = np.percentile(np.abs(np.diff(raw[strip], axis=1)), 95)
        contrast = np.ptp(np.percentile(blurred[strip], [5, 95]))
        values.append((roughness, contrast))
    return np.array(values).T


def check(path):
    root = next(p for p in Path(__file__).resolve().parents if (p / 'public/photos/full/A47154.jpg').is_file())
    photo = Image.open(root / 'public/photos/full/A47154.jpg').convert('L')
    pair = Image.open(path).convert('L')
    if photo.size != (2560, 1900) or pair.size != (1844, 1394):
        raise SystemExit('Expected the native A47154 and its unscaled 1844 x 1394 detail pair')
    # Rebuild the reference from the scan, independently of the comparison left half.
    source = photo.crop((1440, 144, 1998, 970)).resize((900, 1332), Image.Resampling.BILINEAR)
    left = pair.crop((16, 46, 916, 1378))
    model = pair.crop((928, 46, 1828, 1378))
    ref = np.asarray(source, dtype=float)
    if np.mean(np.abs(ref - left)) > 2 or np.mean(np.abs(ref - model)) < 3:
        raise SystemExit('Check crop identity, ordering and duplicated scan')

    def layers(image):
        return np.asarray(image, dtype=float), np.asarray(image.filter(ImageFilter.GaussianBlur(3)), dtype=float)

    source, model = layers(source), layers(model)
    print(path, 'rows = horizontal P95, blurred P95-P05. Columns = cheek, joint, incline.')
    print('A47154', measure(source), 'model', measure(model), sep='\n')
    failures = set()
    for dx in (-2, 0, 2):
        for dy in (-2, 0, 2):
            p, span = measure(model, dx, dy)
            ref_p, ref_span = measure(source, dx, dy)
            if np.any(p > 1.4 * ref_p) or max(p[1:]) > 1.5 * p[0]:
                failures.add('excess horizontal steps at the joint or slope')
            if np.any(span < .55 * ref_span):
                failures.add('lost broad casting contrast')
    if failures:
        raise SystemExit(' and '.join(sorted(failures)))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python shoulder.py PATH/TO/A47154-portal-shoulder.jpg')
    check(sys.argv[1])
