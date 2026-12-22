"""Carved relief from one photograph.

Finds the height field whose own shading, occlusion and cast shadow repeat the
photograph. A monocular normal estimate only steers the broad forms, which
shading alone leaves ambiguous. See README.md.

  python relief.py photo.jpg out.npz --quad x,y,x,y,x,y,x,y --size W,H --metres W

quad lists the panel's corners in the photo: top left, top right, bottom right,
bottom left. size is the working grid. Heights come out in metres.
"""
import argparse, time
import cv2, numpy as np, torch, torch.nn.functional as F
from PIL import Image


def prior(img):
    """Marigold normals (OpenRAIL++), seen from the front: x right, y up."""
    from diffusers import MarigoldNormalsPipeline
    pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True)
    pipe.set_progress_bar_config(disable=True)
    with torch.autocast('cpu', torch.bfloat16):
        n = pipe(Image.fromarray(img), num_inference_steps=4, processing_resolution=1024,
                 generator=torch.Generator().manual_seed(1)).prediction[0]
    return np.asarray(n).astype(np.float32)


def blur(x, s):
    if s < 0.3:
        return x
    r = int(3 * s + 1)
    k = torch.exp(-0.5 * (torch.arange(-r, r + 1).float() / s) ** 2)
    k /= k.sum()
    x = F.conv2d(F.pad(x, (r, r, 0, 0), 'replicate'), k.view(1, 1, 1, -1))
    return F.conv2d(F.pad(x, (0, 0, r, r), 'replicate'), k.view(1, 1, -1, 1))


def wide(x, s):
    """Blur for large radii, worked at reduced size."""
    f = max(1, int(s / 3))
    if f == 1:
        return blur(x, s)
    # Move the reduced grid about, or its cells print through into the carving.
    H, W = x.shape[2:]
    a, b = (int(k) for k in np.random.randint(0, f, 2))
    x = F.pad(x, (a, -(W + a) % f, b, -(H + b) % f), 'replicate')
    y = F.interpolate(blur(F.avg_pool2d(x, f), s / f), scale_factor=f, mode='bilinear', align_corners=False)
    return y[..., b:b + H, a:a + W]


def slopes(h):
    x = F.pad(h, (1, 1, 1, 1), 'replicate')
    return (x[..., 1:-1, 2:] - x[..., 1:-1, :-2]) / 2, (x[..., :-2, 1:-1] - x[..., 2:, 1:-1]) / 2


class Light(torch.nn.Module):
    """A broad key plus sky. Heights are in pixels."""

    def __init__(self):
        super().__init__()
        self.key = torch.nn.Parameter(torch.tensor([-0.35, 0.75, 0.8]))
        self.mix = torch.nn.Parameter(torch.tensor([0.45, 0.55]))
        self.hollow = torch.nn.Parameter(torch.tensor([0.5, 0.4, 0.3, 0.2]))
        self.cast = torch.nn.Parameter(torch.tensor(0.35))

    def forward(self, h):
        gx, gy = slopes(h)
        key = F.normalize(self.key, dim=0)
        n = torch.cat([-gx, -gy, torch.ones_like(gx)], 1)
        n = n / n.norm(dim=1, keepdim=True)
        lit = (n * key.view(1, 3, 1, 1)).sum(1, keepdim=True).clamp(min=0)
        sky = 1
        for w, s in zip(self.hollow, (1.5, 4, 10, 25)):
            sky = sky * torch.exp(-w.clamp(0, 2) * F.relu(wide(h, s) - h) / s)
        # Something standing towards the key hides it.
        flat = key[:2].detach() / key[:2].detach().norm()
        climb = (key[2] / key[:2].norm()).detach()
        rise = []
        for d in (1.5, 3, 5, 8, 12, 18):
            sx, sy = float(flat[0] * d), float(-flat[1] * d)
            H, W = h.shape[2:]
            y, x = torch.meshgrid(torch.arange(H) + sy, torch.arange(W) + sx, indexing='ij')
            grid = torch.stack([(2 * x + 1) / W - 1, (2 * y + 1) / H - 1], -1)[None].float()
            rise.append((F.grid_sample(h, grid, padding_mode='border', align_corners=False) - h - d / climb * 0.5) / d)
        shade = torch.sigmoid(8 * torch.stack(rise).amax(0) - 1)
        return self.mix[0] * sky + self.mix[1] * lit * (1 - self.cast.clamp(0, 0.9) * shade)


def solve(photo, normal, mask, steps, smooth, broad, log=print):
    H, W = photo.shape
    I = torch.tensor(photo)[None, None].float()
    M = torch.tensor(mask)[None, None].float()
    P = torch.tensor(normal).permute(2, 0, 1)[None].float()
    gx, gy = -P[:, :1] / P[:, 2:].clamp(min=0.3), -P[:, 1:2] / P[:, 2:].clamp(min=0.3)
    # Remove the camera's own tilt from the estimate.
    gx, gy = gx - wide(gx * M, 120) / wide(M, 120).clamp(min=0.05), gy - wide(gy * M, 120) / wide(M, 120).clamp(min=0.05)
    light, h = Light(), None
    for level, n in zip((8, 4, 2, 1), steps):
        size = (H // level, W // level)
        area = lambda t: F.interpolate(t, size=size, mode='area')
        i, m, px, py = area(I), area(M), area(gx), area(gy)
        h = torch.zeros(1, 1, *size) if h is None else 2 * F.interpolate(h.detach(), size=size, mode='bicubic', align_corners=False)
        h.requires_grad_()
        opt = torch.optim.Adam([{'params': [h], 'lr': 0.12 if level > 2 else 0.05}, {'params': light.parameters(), 'lr': 0.01}])
        base = (wide(i * m, 60 / level) / wide(m, 60 / level).clamp(min=0.05)).clamp(min=0.004)
        for k in range(n):
            for g in opt.param_groups:
                g['lr'] = g['lr'] if k < n * 0.7 else g['lr'] * 0.985
            r = light(h)
            # Uneven weathering and lens falloff are not carving.
            tone = (wide(r * m, 60 / level) / wide(m, 60 / level).clamp(min=0.05)).clamp(min=0.02)
            data = ((r / tone - i / base).abs() * m).mean()
            sx, sy = slopes(h)
            s = 14 / level
            near = ((wide(sx, s) - wide(px, s)).abs() + (wide(sy, s) - wide(py, s)).abs()).mean()
            xx = h[..., :, 2:] + h[..., :, :-2] - 2 * h[..., :, 1:-1]
            yy = h[..., 2:, :] + h[..., :-2, :] - 2 * h[..., 1:-1, :]
            facet = torch.sqrt(xx ** 2 + 1e-4).mean() + torch.sqrt(yy ** 2 + 1e-4).mean()
            level_out = (wide(h, 90 / level) * level / 90).abs().mean()
            loss = data + broad * near + smooth * facet + 0.05 * level_out
            opt.zero_grad(), loss.backward(), opt.step()
        log(f'1/{level}: shading error {data.item():.4f}, prior {near.item():.3f}, facets {facet.item():.3f}, key', F.normalize(light.key, dim=0).detach().numpy().round(2))
    return h.detach()[0, 0].numpy(), (r / tone * base).detach()[0, 0].numpy()


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('photo'), p.add_argument('out')
    p.add_argument('--quad', required=True), p.add_argument('--size', required=True)
    p.add_argument('--metres', type=float, required=True)
    p.add_argument('--mask', help='white where the panel is visible, in the working grid')
    p.add_argument('--grain', type=float, default=5, help='denoising strength')
    p.add_argument('--smooth', type=float, default=0.12), p.add_argument('--broad', type=float, default=0.25)
    p.add_argument('--steps', default='200,150,60,30')
    p.add_argument('--prior', help='cache for the normal estimate')
    a = p.parse_args()
    t = time.time()
    W, H = map(int, a.size.split(','))
    q = np.float32(a.quad.split(',')).reshape(4, 2)
    img = cv2.imread(a.photo)
    if a.grain:
        x0, y0 = np.maximum(q.min(0) - 40, 0).astype(int)
        x1, y1 = (q.max(0) + 40).astype(int)
        img, q = cv2.fastNlMeansDenoisingColored(img[y0:y1, x0:x1], None, a.grain, 14, 5, 21), q - [x0, y0]
    view = cv2.warpPerspective(img, cv2.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [W, 0], [W, H], [0, H]])), (W, H), flags=cv2.INTER_CUBIC)
    cv2.imwrite(a.out.replace('.npz', '-flat.png'), view)
    try:
        normal = np.load(a.prior)
    except (OSError, TypeError):
        normal = prior(view[..., ::-1].copy())
        if a.prior:
            np.save(a.prior, normal)
    print('prior', round(time.time() - t), flush=True)
    grey = (cv2.cvtColor(view, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255) ** 2.2
    mask = cv2.imread(a.mask, 0).astype(np.float32) / 255 if a.mask else np.ones((H, W), np.float32)
    h, again = solve(grey, normal, mask, [int(s) for s in a.steps.split(',')], a.smooth, a.broad, lambda *z: print(round(time.time() - t), *z, flush=True))
    np.savez(a.out, h=h * a.metres / W, metres=a.metres)
    # Photograph, the fitted shading, then the same carving under a raking lamp.
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    side = np.clip(n @ (np.array([0.75, 0.35, 0.56])), 0, 1)
    show = lambda z: (np.clip(z, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
    cv2.imwrite(a.out.replace('.npz', '-check.png'), np.vstack([cv2.cvtColor(view, cv2.COLOR_BGR2GRAY), show(again), show(side * 0.8)]))
