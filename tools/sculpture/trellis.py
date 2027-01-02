"""Photograph to mesh on a CPU, with Microsoft's TRELLIS.2 weights (MIT).

A compact port of the inference path only. The original needs CUDA builds of
flash-attn, flex_gemm and o_voxel; plain PyTorch covers the same arithmetic.
Weights are read as safetensors, so nothing downloaded is executed.

  python trellis.py cutout.png out.npz [--seed 1] [--res 1024] [--ss file.npz]

cutout.png is RGBA with the background already removed. See README.md.
"""
import argparse, math, os, time
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from safetensors import safe_open

CKPT = os.environ.get('TRELLIS_CKPT', '/home/user/ckpt')
# Half precision only where the processor has it in hardware: without, it is emulated and four times slower.
BF = torch.bfloat16 if any(k in open('/proc/cpuinfo').read() for k in ('avx512_bf16', 'amx_bf16')) else torch.float32
MEAN = [0.781296, 0.018091, -0.495192, -0.558457, 1.060530, 0.093252, 1.518149, -0.933218, -0.732996, 2.604095, -0.118341, -2.143904, 0.495076, -2.179512, -2.130751, -0.996944, 0.261421, -2.217463, 1.260067, -0.150213, 3.790713, 1.481266, -1.046058, -1.523667, -0.059621, 2.220780, 1.621212, 0.877230, 0.567247, -3.175944, -3.186688, 1.578665]
STD = [5.972266, 4.706852, 5.445010, 5.209927, 5.320220, 4.547237, 5.020802, 5.444004, 5.226681, 5.683095, 4.831436, 5.286469, 5.652043, 5.367606, 5.525084, 4.730578, 4.805265, 5.124013, 5.530808, 5.619001, 5.103930, 5.417670, 5.269677, 5.547194, 5.634698, 5.235274, 6.110351, 5.511298, 6.237273, 4.879207, 5.347008, 5.405691]
start = time.time()


def log(*a):
    print(f'{time.time() - start:7.0f}s', *a, flush=True)


def load(name, dtype=None):
    with safe_open(f'{CKPT}/{name}.safetensors', 'pt') as f:
        return {k: f.get_tensor(k).to(dtype) if dtype else f.get_tensor(k) for k in f.keys()}


# ---- Image conditioning: DINOv3 ViT-L/16 -------------------------------------------------
def conditions(path, sizes, room=1.0):
    import timm
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)[..., 3] > 0.8 * 255
    ys, xs = np.where(a)
    cx, cy, s = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, max(np.ptp(xs), np.ptp(ys)) * room // 2
    im = im.crop((int(cx - s), int(cy - s), int(cx + s), int(cy + s)))
    x = np.asarray(im).astype(np.float32) / 255
    im = Image.fromarray((x[..., :3] * x[..., 3:] * 255).astype(np.uint8))
    net = timm.create_model('vit_large_patch16_dinov3', pretrained=False, dynamic_img_size=True, num_classes=0)
    with safe_open(f'{CKPT}/dino.safetensors', 'pt') as f:
        missing = net.load_state_dict({k: f.get_tensor(k) for k in f.keys()}, strict=False)
    log('dino', missing)
    net.norm = torch.nn.Identity()
    net.eval()
    out = []
    for size in sizes:
        y = np.asarray(im.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
        y = (y - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
        h = net.forward_features(torch.tensor(y).permute(2, 0, 1)[None].float())
        out.append(F.layer_norm(h, h.shape[-1:])[0])
        log('features', size, tuple(out[-1].shape))
    return out


# ---- The 1.3B flow transformer, shared by the coarse and detailed stages ------------------
class Flow:
    heads, width = 12, 1536

    def __init__(self, name):
        self.w = load(name, BF)
        self.f = {k: v.float() for k, v in self.w.items() if v.ndim < 2 or 'gamma' in k or not k.startswith('blocks')}
        self.context = {}

    def phases(self, coords):
        n = self.width // self.heads // 2 // 3
        freq = 1 / 10000 ** (torch.arange(n).float() / n)
        p = (coords.float()[..., None] * freq).reshape(len(coords), -1)
        p = F.pad(p, (0, self.width // self.heads // 2 - p.shape[1]))
        return p.cos(), p.sin()

    def rotate(self, x, phase):
        c, s = (p[:, None] for p in phase)
        a, b = x[..., ::2], x[..., 1::2]
        return torch.stack([a * c - b * s, a * s + b * c], -1).flatten(-2)

    def rms(self, x, gamma):
        return F.normalize(x.float(), dim=-1) * gamma * (self.width / self.heads) ** 0.5

    def attend(self, q, k, v, out):
        h = F.scaled_dot_product_attention(*(t.to(BF).transpose(0, 1)[None] for t in (q, k, v)))
        return self.lin(h[0].transpose(0, 1).flatten(1), out)

    def lin(self, x, k):
        return F.linear(x, self.w[k + '.weight'], self.w[k + '.bias'])

    def full(self, x, k):
        return F.linear(x, self.f[k + '.weight'], self.f[k + '.bias'])

    def __call__(self, x, t, cond, phase, key):
        f, H = self.f, self.heads
        half = torch.exp(-math.log(10000) * torch.arange(128).float() / 128) * t * 1000
        e = self.full(torch.cat([half.cos(), half.sin()])[None], 't_embedder.mlp.0')
        e = self.full(F.silu(self.full(F.silu(e), 't_embedder.mlp.2')), 'adaLN_modulation.1')[0]
        x = self.full(x, 'input_layer')
        cond = cond.to(BF)
        for i in range(30):
            b = f'blocks.{i}.'
            s1, c1, g1, s2, c2, g2 = (f[b + 'modulation'] + e).chunk(6)
            h = F.layer_norm(x, x.shape[-1:], eps=1e-6) * (1 + c1) + s1
            q, k, v = self.lin(h.to(BF), b + 'self_attn.to_qkv').reshape(len(x), 3, H, -1).unbind(1)
            q = self.rotate(self.rms(q, f[b + 'self_attn.q_rms_norm.gamma']), phase)
            k = self.rotate(self.rms(k, f[b + 'self_attn.k_rms_norm.gamma']), phase)
            x = x + self.attend(q, k, v, b + 'self_attn.to_out').float() * g1
            h = F.layer_norm(x, x.shape[-1:], f[b + 'norm2.weight'], f[b + 'norm2.bias'], 1e-6)
            q = self.lin(h.to(BF), b + 'cross_attn.to_q').reshape(len(x), H, -1)
            if (key, i) not in self.context:
                k, v = self.lin(cond, b + 'cross_attn.to_kv').reshape(len(cond), 2, H, -1).unbind(1)
                self.context[key, i] = self.rms(k, f[b + 'cross_attn.k_rms_norm.gamma']).to(BF), v
            k, v = self.context[key, i]
            q = self.rms(q, f[b + 'cross_attn.q_rms_norm.gamma'])
            x = x + self.attend(q, k, v, b + 'cross_attn.to_out').float()
            h = F.layer_norm(x, x.shape[-1:], eps=1e-6) * (1 + c2) + s2
            h = self.lin(F.gelu(self.lin(h.to(BF), b + 'mlp.mlp.0'), approximate='tanh'), b + 'mlp.mlp.2')
            x = x + h.float() * g2
        return self.full(F.layer_norm(x, x.shape[-1:]), 'out_layer')


def sample(model, coords, channels, cond, rescale_t, rescale, steps=12, strength=7.5, seed=1):
    x = torch.randn(len(coords), channels, generator=torch.Generator().manual_seed(seed))
    phase, none = model.phases(coords), torch.zeros_like(cond[0])
    ts = np.linspace(1, 0, steps + 1)
    ts = rescale_t * ts / (1 + (rescale_t - 1) * ts)
    for i, (t, u) in enumerate(zip(ts[:-1], ts[1:])):
        # Further views take turns, so each step costs the same.
        view = i % len(cond)
        v = model(x, t, cond[view], phase, f'image {view}')
        if t >= 0.6:
            w = strength * v + (1 - strength) * model(x, t, none, phase, 'none')
            a, b = x - t * v, x - t * w
            b = rescale * b * (a.std() / b.std()) + (1 - rescale) * b
            v = (x - b) / t
        x = x - (t - u) * v
        log(f't {t:.3f}', len(x), 'tokens')
    return x


# ---- Coarse occupancy --------------------------------------------------------------------
def occupancy(z):
    w = load('ssdec', torch.float32)

    def norm(x, k):
        return F.layer_norm(x.movedim(1, -1), x.shape[1:2], w[k + '.weight'], w[k + '.bias']).movedim(-1, 1)

    def conv(x, k):
        return F.conv3d(x, w[k + '.weight'], w[k + '.bias'], padding=1)

    def res(x, k):
        h = conv(F.silu(norm(x, k + '.norm1')), k + '.conv1')
        return x + conv(F.silu(norm(h, k + '.norm2')), k + '.conv2')

    def up(x, k):
        x = conv(x, k + '.conv')
        b, c, d = x.shape[0], x.shape[1] // 8, x.shape[2]
        return x.reshape(b, c, 2, 2, 2, d, d, d).permute(0, 1, 5, 2, 6, 3, 7, 4).reshape(b, c, 2 * d, 2 * d, 2 * d)

    x = conv(z.T.reshape(1, 8, 16, 16, 16), 'input_layer')
    for k in ('middle_block.0', 'middle_block.1', 'blocks.0', 'blocks.1'):
        x = res(x, k)
    x = up(x, 'blocks.2')
    x = up(res(res(x, 'blocks.3'), 'blocks.4'), 'blocks.5')
    x = res(res(x, 'blocks.6'), 'blocks.7')
    return conv(F.silu(norm(x, 'out_layer.0')), 'out_layer.2')[0, 0]


# ---- Sparse shape decoder ----------------------------------------------------------------
class Decoder:
    def __init__(self):
        self.w = load('shape_dec_next_dc_f16c32_fp16', torch.float32)

    def lin(self, x, k):
        return F.linear(x, self.w[k + '.weight'], self.w[k + '.bias'])

    def neighbours(self, c):
        n = int(c.max()) + 3
        key = lambda q: ((q[:, 0] + 1) * n + q[:, 1] + 1) * n + q[:, 2] + 1
        keys, order = key(c).sort()
        out = []
        for d in torch.cartesian_prod(*[torch.arange(-1, 2)] * 3):
            want = key(c + d)
            i = torch.searchsorted(keys, want).clamp(max=len(keys) - 1)
            out.append(torch.where(keys[i] == want, order[i], len(c)))
        return torch.stack(out, 1)

    def conv(self, x, near, k):
        w, x = self.w[k + '.weight'].flatten(1), F.pad(x, (0, 0, 0, 1))
        rows = max(256, 60_000_000 // w.shape[1])
        return torch.cat([F.linear(x[n].flatten(1), w, self.w[k + '.bias']) for n in near.split(rows)])

    def norm(self, x, k=None):
        a = (self.w[k + '.weight'], self.w[k + '.bias']) if k else (None, None)
        return F.layer_norm(x, x.shape[-1:], *a, 1e-6)

    def __call__(self, z, c, stop=None):
        x, c = self.lin(z, 'from_latent'), c.long()
        for i, n in enumerate((4, 16, 8, 4, 0)):
            if i == stop:
                return c
            near = self.neighbours(c)
            for j in range(n):
                b = f'blocks.{i}.{j}'
                h = self.norm(self.conv(x, near, b + '.conv'), b + '.norm')
                x = x + torch.cat([self.lin(F.silu(self.lin(p, b + '.mlp.0')), b + '.mlp.2') for p in h.split(100_000)])
            log('decode', i, tuple(x.shape))
            if i == 4:
                break
            b = f'blocks.{i}.{n}'
            split = self.lin(x, b + '.to_subdiv') > 0
            parent, child = split.nonzero().unbind(1)
            h = self.conv(F.silu(self.norm(x, b + '.norm1')), near, b + '.conv1')
            h = h.reshape(len(x), 8, -1)[parent, child]
            x = x.reshape(len(x), 8, -1)[parent, child]
            c = c[parent] * 2 + torch.stack([child & 1, child >> 1 & 1, child >> 2], 1)
            near = self.neighbours(c)
            h = self.conv(F.silu(self.norm(h)), near, b + '.conv2')
            x = h + x.repeat_interleave(h.shape[1] // x.shape[1], 1)
        return self.lin(F.layer_norm(x, x.shape[-1:]), 'output_layer'), c


def mesh(h, c, grid):
    """Dual vertices joined across every crossed voxel edge."""
    v = (c + 2 * h[:, :3].sigmoid() - 0.5) / grid - 0.5
    weight = F.softplus(h[:, 6])
    n = grid + 2
    key = lambda q: (q[:, 0] * n + q[:, 1]) * n + q[:, 2]
    keys, order = key(c).sort()
    faces = []
    for axis, ring in enumerate(([[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]])):
        at = c[h[:, 3 + axis] > 0]
        ids, ok = [], torch.ones(len(at), dtype=torch.bool)
        for d in ring:
            want = key(at + torch.tensor(d))
            i = torch.searchsorted(keys, want).clamp(max=len(keys) - 1)
            ok &= keys[i] == want
            ids.append(order[i])
        q = torch.stack(ids, 1)[ok]
        w = weight[q]
        first = (w[:, 0] * w[:, 2] > w[:, 1] * w[:, 3])[:, None]
        faces += [torch.where(first, q[:, [0, 1, 2]], q[:, [0, 1, 3]]), torch.where(first, q[:, [0, 2, 3]], q[:, [1, 2, 3]])]
    return v.numpy().astype(np.float32), torch.cat(faces).numpy().astype(np.int32)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('image'), p.add_argument('out')
    p.add_argument('--also', nargs='*', default=[], help='other views of the same piece')
    p.add_argument('--seed', type=int, default=1)
    p.add_argument('--res', type=int, default=1024, choices=(512, 1024))
    p.add_argument('--room', type=float, default=1.0, help='1.2 leaves a tenth free all round, for a piece whose top or foot comes out cut off')
    p.add_argument('--ss', help='reuse the coarse stage of an earlier run')
    p.add_argument('--coarse', type=int, nargs='*', help='only the coarse stage, for each of these seeds: choose the one that has the pose right, then hand it to --ss')
    a = p.parse_args()
    torch.set_grad_enabled(False)
    low, high = zip(*[conditions(q, (512, 1024), a.room) for q in (a.image, *a.also)])
    mean, std = torch.tensor(MEAN), torch.tensor(STD)
    if a.ss:
        coords = torch.tensor(np.load(a.ss)['coords'])
    else:
        box = torch.cartesian_prod(*[torch.arange(16)] * 3)
        for seed in a.coarse or [a.seed]:
            z = sample(Flow('ss_flow_img_dit_1_3B_64_bf16'), box, 8, low, 5, 0.7, seed=seed)
            full = occupancy(z) > 0
            coords = torch.argwhere(F.max_pool3d(full[None].float(), 2)[0] > 0.5)
            np.savez(a.out.replace('.npz', f'-ss{seed if a.coarse else ""}.npz'), coords=coords.numpy(), full=full.numpy())
            log('occupied', len(coords))
        if a.coarse:
            raise SystemExit
    x = sample(Flow('slat_flow_img2shape_dit_1_3B_512_bf16'), coords, 32, low, 3, 0.5, seed=a.seed) * std + mean
    decode = Decoder()
    v, f = mesh(*decode(x, coords), 512)
    np.savez(a.out.replace('.npz', '-512.npz'), v=v, f=f)
    log('512 mesh', len(v), len(f))
    if a.res == 1024:
        coords = ((decode(x, coords, 4) + 0.5) / 512 * 64).long().unique(dim=0)
        x = sample(Flow('slat_flow_img2shape_dit_1_3B_1024_bf16'), coords, 32, high, 3, 0.5, seed=a.seed) * std + mean
        np.savez(a.out.replace('.npz', '-slat.npz'), x=x.numpy(), coords=coords.numpy())
        v, f = mesh(*decode(x, coords), 1024)
        np.savez(a.out, v=v, f=f)
        log('1024 mesh', len(v), len(f))
