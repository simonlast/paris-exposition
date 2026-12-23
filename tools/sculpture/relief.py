"""Carved relief from one photograph, with its edges kept sharp.

Sharpens the plate, estimates which way every point of the surface faces, then
finds the height field with those slopes. Where the slopes disagree, as at a
cut step, the surface may break instead of being smoothed over. See README.md.

  python relief.py photo.jpg out.npz --quad x,y,x,y,x,y,x,y --size W,H --metres W

quad lists the panel's corners in the photo: top left, top right, bottom right,
bottom left. size is the working grid. Writes h, heights in metres, and n, the
surface normals (x right, y up), with out-flat.png, the sharpened and
straightened photograph, and out-check.png.
"""
import argparse, os, time
import cv2, numpy as np
from scipy.fft import dctn, idctn


def facing(img):
    """Marigold normals (OpenRAIL++), seen from the front: x right, y up."""
    import torch
    from diffusers import MarigoldNormalsPipeline
    from PIL import Image
    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True)
    pipe.set_progress_bar_config(disable=True)
    # Without bfloat16 in the processor, float32 is more than ten times faster.
    small = os.path.exists('/proc/cpuinfo') and 'avx512_bf16' in open('/proc/cpuinfo').read()
    with torch.autocast('cpu', torch.bfloat16, enabled=small):
        n = pipe(Image.fromarray(img[..., ::-1].copy()), num_inference_steps=4, processing_resolution=1024,
                 generator=torch.Generator().manual_seed(1)).prediction[0]
    return cv2.resize(np.asarray(n).astype(np.float32), img.shape[1::-1])


def blur(x, s):
    return cv2.GaussianBlur(x.astype(np.float32), (0, 0), s)


def slopes(n, mask, broad):
    """Rise per pixel to the right and downwards, without the camera's tilt."""
    z = np.clip(n[..., 2] / np.linalg.norm(n, axis=2), 0.25, 1) * np.linalg.norm(n, axis=2)
    out = []
    for g in (-n[..., 0] / z, n[..., 1] / z):
        g = g - blur(g * mask, broad) / np.maximum(blur(mask, broad), 0.05)
        out.append(g * mask)
    return out


def ledges(view, light, gain):
    """Extra fall where a narrow shadow lies under an edge.

    The estimate sees an undercut ledge as a groove and climbs out again. A
    shadow line means the surface drops away from the light and stays down.
    """
    tone = (cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255) ** 2.2
    size = view.shape[1] // 60 | 1
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    closed = cv2.morphologyEx(tone, cv2.MORPH_CLOSE, disc)
    dark = np.clip(1 - tone / np.maximum(closed, 0.02) - 0.12, 0, 0.7) * gain
    x, y = np.float32(light) / np.hypot(*light)
    return dark * x, -dark * y


def fine(view, light, gain, wide):
    """Slopes of tool marks, hair and leaves, too small for the estimate.

    Within a hand's breadth the light hardly changes, so what is brighter than
    its surroundings leans towards the light.
    """
    tone = np.log(cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32) + 24)
    d = np.clip(blur(tone, 1) - blur(tone, wide), -0.7, 0.7) * gain
    way = np.array(light) / np.hypot(*light)
    return -way[0] * d, way[1] * d


def integrate(gx, gy, breaks=3, tear=0.05):
    """Heights with these slopes, by reweighted least squares."""
    H, W = gx.shape
    gx, gy = (gx[:, 1:] + gx[:, :-1]) / 2, (gy[1:] + gy[:-1]) / 2
    wave = lambda n: 2 - 2 * np.cos(np.pi * np.arange(n) / n)
    k = wave(H)[:, None] + wave(W)[None] + 2e-5

    def spread(a, b):
        d = np.zeros((H, W))
        d[:, :-1] -= a
        d[:, 1:] += a
        d[:-1] -= b
        d[1:] += b
        return d

    smooth = lambda r: idctn(dctn(r, norm='ortho', workers=-1) / k, norm='ortho', workers=-1)
    h = smooth(spread(gx, gy))
    for _ in range(breaks):
        wx = 1 / np.sqrt(1 + (blur(abs(np.diff(h, axis=1) - gx), 1) / tear) ** 2)
        wy = 1 / np.sqrt(1 + (blur(abs(np.diff(h, axis=0) - gy), 1) / tear) ** 2)
        act = lambda x: spread(wx * np.diff(x, axis=1), wy * np.diff(x, axis=0)) + 2e-5 * x
        r = spread(wx * gx, wy * gy) - act(h)
        y = smooth(r)
        p, rz = y, (r * y).sum()
        for _ in range(25):
            q = act(p)
            a = rz / (p * q).sum()
            h, r = h + a * p, r - a * q
            y = smooth(r)
            rz, old = (r * y).sum(), rz
            p = y + rz / old * p
    return h.astype(np.float32)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('photo'), p.add_argument('out')
    p.add_argument('--quad', required=True), p.add_argument('--size', required=True)
    p.add_argument('--metres', type=float, required=True)
    p.add_argument('--mask', help='white where the panel is visible, in the working grid')
    p.add_argument('--shrink', type=float, default=0.6, help='see sharpen.py; 0 leaves the photograph alone')
    p.add_argument('--broad', type=float, default=0.1, help='forms wider than this share of the panel are flattened')
    p.add_argument('--light', default='0.4,0.9', help='towards the light, right and up')
    p.add_argument('--ledge', type=float, default=2, help='steepness of a fully dark shadow line; 0 for none')
    p.add_argument('--fine', type=float, default=0, help='strength of the smallest forms, taken from the shading')
    p.add_argument('--wide', type=float, default=14, help='largest of those forms, in cells of the grid')
    p.add_argument('--again', action='store_true', help='reuse out-flat.png and out-facing.npy')
    a = p.parse_args()
    t = time.time()
    W, H = map(int, a.size.split(','))
    name = os.path.splitext(a.out)[0]
    if a.again:
        view, n = cv2.imread(name + '-flat.png'), np.load(name + '-facing.npy')
    else:
        from sharpen import sharpen
        img, q = cv2.imread(a.photo), np.float32(a.quad.split(',')).reshape(4, 2)
        x0, y0 = np.maximum(q.min(0) - 20, 0).astype(int)
        x1, y1 = (q.max(0) + 20).astype(int)
        img, q = img[y0:y1, x0:x1], q - [x0, y0]
        if a.shrink:
            img, q = sharpen(img, a.shrink), q * 4 * a.shrink
        to = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
        view = cv2.warpPerspective(img, cv2.getPerspectiveTransform(np.float32(q), to), (W, H), flags=cv2.INTER_CUBIC)
        # What is left of the grain is faint colour. The stone has one.
        lab = cv2.cvtColor(view, cv2.COLOR_BGR2LAB)
        lab[..., 1:] = cv2.GaussianBlur(lab[..., 1:], (0, 0), W / 46)
        view = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        cv2.imwrite(name + '-flat.png', view)
        print('sharpened', round(time.time() - t), flush=True)
        n = facing(view)
        np.save(name + '-facing.npy', n)
        print('normals', round(time.time() - t), flush=True)
    mask = np.ones((H, W), np.float32)
    if a.mask:
        mask = cv2.resize(cv2.imread(a.mask, 0), (W, H)).astype(np.float32) / 255
        mask = cv2.erode(mask, np.ones((15, 15)))
    gx, gy = slopes(n, mask, a.broad * W)
    ex, ey = ledges(view, [float(v) for v in a.light.split(',')], a.ledge)
    if a.fine:
        fx, fy = fine(view, [float(v) for v in a.light.split(',')], a.fine, a.wide)
        gx, gy = gx + fx * mask, gy + fy * mask
    h = integrate(gx + ex * mask, gy + ey * mask)
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    np.savez(a.out, h=h * a.metres / W, n=n.astype(np.float32), metres=a.metres)
    # The photograph, then the heights alone under a raking lamp.
    dy, dx = np.gradient(h)
    m = np.dstack([-dx, dy, np.ones_like(h)])
    m /= np.linalg.norm(m, axis=2, keepdims=True)
    side = np.clip(m @ np.array([-0.5, 0.55, 0.67]), 0, 1) ** (1 / 2.2) * 220
    cv2.imwrite(name + '-check.png', np.vstack([cv2.cvtColor(view, cv2.COLOR_BGR2GRAY), side.astype(np.uint8)]))
    print('done', round(time.time() - t), 'depth mm, 5th to 95th percentile', np.percentile(h[mask > 0.5], [5, 95]) * a.metres / W * 1000)
