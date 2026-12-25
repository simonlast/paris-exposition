"""Copy the painted group over the door of the Yugoslav pavilion.

Two plates from one tripod, A47915S and A47916S, are laid over each other and averaged,
which takes out half of the film grain. The camera solved from the architect's 1:10 drawing of the
door lays the wall flat. Bare twigs and two wires in front of the painting are closed from the
paint beside them. The outer toes of the right foot stand behind a trunk in both plates, so
the last 9 cm there continue the paint next to them.

python3 tools/yugoslavia.py <folder of 2000 px plates>    write public/paintings/yugoslavia.webp
"""
import json
import pathlib
import sys

import cv2
import numpy as np

root = pathlib.Path(__file__).resolve().parent.parent
# Eye, turn, pitch, roll and focal length in pixels, metres from the middle of the front at ground level.
eye = np.array([12.377, 2.816, 12.660])
yaw, pitch, roll, focal = -0.968, 0.120, -0.014, 2257.671
middle = 985, 748
scale = 420
# Lines that stand in front: width in metres, then points.
before = [
    (0.022, (-2.12, 6.385), (-1.2, 6.378), (-0.75, 6.385), (-0.3, 6.41), (0.0, 6.425), (0.3, 6.445), (0.6, 6.48), (0.85, 6.51), (1.2, 6.55), (1.5, 6.59), (2.0, 6.63)),
    (0.022, (-2.12, 6.295), (-1.6, 6.28), (-1.1, 6.28), (-0.55, 6.29), (-0.2, 6.325), (0.1, 6.345), (0.4, 6.37), (0.7, 6.43), (1.0, 6.475), (1.3, 6.515), (1.65, 6.56)),
    (0.03, (0.33, 6.82), (0.4, 6.72), (0.47, 6.63), (0.53, 6.56), (0.6, 6.53), (0.64, 6.51)),
    (0.055, (0.62, 6.51), (0.75, 6.5), (0.85, 6.485), (0.95, 6.45), (1.1, 6.405), (1.2, 6.375), (1.35, 6.34)),
    (0.055, (1.35, 6.34), (1.5, 6.295), (1.6, 6.25), (1.72, 6.2)),
    (0.03, (0.1, 6.59), (0.16, 6.52), (0.24, 6.43), (0.36, 6.37), (0.48, 6.315), (0.6, 6.385), (0.68, 6.42), (0.78, 6.44), (0.95, 6.43), (1.08, 6.41)),
    (0.026, (0.58, 6.49), (0.68, 6.42)),
    (0.024, (0.76, 6.8), (0.765, 6.6), (0.755, 6.5)),
    (0.024, (0.765, 6.66), (0.79, 6.58), (0.82, 6.5)),
    (0.024, (0.86, 6.47), (0.89, 6.39), (0.95, 6.3)),
    (0.03, (1.35, 6.34), (1.25, 6.28), (1.17, 6.2)),
    (0.024, (1.205, 6.62), (1.205, 6.36)),
    (0.03, (1.1, 6.37), (1.25, 6.35)),
    (0.03, (1.3, 6.355), (1.4, 6.38), (1.55, 6.39), (1.66, 6.42)),
    (0.03, (1.47, 6.38), (1.44, 6.27), (1.42, 6.16), (1.4, 6.3)),
    (0.024, (1.42, 6.55), (1.44, 6.4)),
]
# The outline of the group, clockwise from the toes on the left, shared with the scene. Heights here
# count from the zero of the drawings, 23.5 cm under the ground.
outline = [(x, y + 0.235) for x, y in json.loads((root / 'src/places/outer/yougoslavie.json').read_text())]
left, foot = np.min(outline, 0)
right, head = np.max(outline, 0)


def ray(points):
    d = np.asarray(points, float) - eye
    ahead = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), -np.cos(yaw) * np.cos(pitch)])
    across = np.array([np.cos(yaw), 0, np.sin(yaw)])
    up = np.cross(across, ahead)
    across, up = across * np.cos(roll) + up * np.sin(roll), up * np.cos(roll) - across * np.sin(roll)
    far = d @ ahead
    return np.stack([middle[0] + focal * (d @ across) / far, middle[1] - focal * (d @ up) / far], 1)


def linear(a):
    return (np.float32(a) / 255) ** 2.2


def average(folder):
    """Both plates on the grid of A47916S. Only the front of the building is matched."""
    base, other = (cv2.imread(str(folder / (k + '.jpg'))) for k in ('A47916S', 'A47915S'))
    sift = cv2.SIFT_create(8000)
    (k, d), (K, D) = (sift.detectAndCompute(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY), None) for i in (base, other))
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(d, D, k=2) if m.distance < 0.75 * n.distance]
    a = np.float32([k[m.queryIdx].pt for m in pairs])
    b = np.float32([K[m.trainIdx].pt for m in pairs])
    on = (a[:, 0] > 1050) & (a[:, 0] < 1800) & (a[:, 1] > 400)
    H, _ = cv2.findHomography(b[on], a[on], cv2.RANSAC, 2)
    a = linear(base)
    b = linear(cv2.warpPerspective(other, H, base.shape[1::-1], flags=cv2.INTER_CUBIC))
    patch = slice(450, 1250), slice(1130, 1700)
    for c in range(3):
        b[..., c] *= np.median(a[patch][..., c] / np.maximum(b[patch][..., c], 0.002))
    return (a + b) / 2


def flat(plate):
    w, h = round((right - left) * scale), round((head - foot) * scale)
    x, y = np.meshgrid(left + (np.arange(w) + 0.5) / scale, head - (np.arange(h) + 0.5) / scale)
    at = ray(np.stack([x.ravel(), y.ravel(), np.zeros(x.size)], 1)).astype(np.float32).reshape(h, w, 2)
    return cv2.remap(plate, at[..., 0], at[..., 1], cv2.INTER_CUBIC)


def pixels(points):
    return np.int32([((x - left) * scale, (head - y) * scale) for x, y in points])


def paint(folder):
    a = flat(average(folder))
    a = np.clip(a, 0, 1) ** (1 / 2.2)
    front = np.zeros(a.shape[:2], np.uint8)
    for wide, *points in before:
        cv2.polylines(front, [pixels(points)], False, 255, round(wide * scale), cv2.LINE_AA)
    # The trunk before the foot.
    cv2.fillPoly(front, [pixels([(1.89, 6.0), (1.895, 5.72), (1.92, 5.6), (1.94, 5.4), (2.1, 5.4), (2.1, 7.1), (1.6, 7.1), (1.62, 6.5), (1.8, 6.05)])], 255)
    small = np.uint8(a * 255)
    small = cv2.inpaint(small, np.uint8(front > 60) * 255, 9, cv2.INPAINT_TELEA)
    # Film grain only. Its colour is coarser than its light.
    lab = cv2.cvtColor(np.float32(small) / 255, cv2.COLOR_BGR2LAB)
    calm = cv2.cvtColor(cv2.fastNlMeansDenoisingColored(small, None, 4, 14, 7, 25).astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    lab[..., 0] = 0.35 * lab[..., 0] + 0.65 * calm[..., 0]
    lab[..., 1:] = cv2.GaussianBlur(calm[..., 1:], (0, 0), 0.012 * scale)
    # Bring the bare plaster beside the group to the white of the wall in the scene.
    wall = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(wall, [pixels([(-0.1, 7.05), (0.1, 7.05), (0.1, 6.96), (-0.1, 6.96)])], 255)
    white = np.array([np.median(lab[..., c][wall > 0]) for c in range(3)])
    aim = np.array([91.0, 0.3, 5.0])
    lab[..., 0] *= aim[0] / white[0]
    lab[..., 1:] = (lab[..., 1:] - white[1:]) * 1.15 + aim[1:]
    # Beyond the outline only bare plaster, so that the edge of the cut never shows.
    inside = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(inside, [pixels(outline)], 255)
    m = cv2.GaussianBlur(np.float32(cv2.erode(inside, np.ones((7, 7)))) / 255, (0, 0), 0.005 * scale)[..., None]
    lab = lab * m + np.float32(aim) * (1 - m)
    return np.uint8(np.clip(cv2.cvtColor(np.float32(lab), cv2.COLOR_LAB2BGR), 0, 1) * 255)


if __name__ == '__main__':
    picture = paint(pathlib.Path(sys.argv[1]))
    out = root / 'public/paintings/yugoslavia.webp'
    cv2.imwrite(str(out), picture, [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(out, picture.shape, out.stat().st_size)
