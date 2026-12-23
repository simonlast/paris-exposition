"""Which way every part of the Nantes frieze faces, from its one small photograph.

python tools/bernard/nantes.py nav-4D28255.jpg WORK writes nantes4.png and s1 to s4.npy to WORK.
The straight photograph has 55 pixels to the metre. It is enlarged four times without a
painting model, and Marigold reads each group by itself. It reads them as carving only at
their raw tones and 704 pixels: evened out, softened or on a white border it sees a flat print.
It never understood the seated group, s3. So that is traced (forms.py), lit, multiplied with
the photograph and read again beside a piece it does understand.
About four minutes on a processor. Needs torch, transformers and diffusers.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
import torch
from diffusers import MarigoldNormalsPipeline
from PIL import Image
from transformers import Swin2SRForImageSuperResolution, Swin2SRImageProcessor

from forms import facing, heights

photo, work = cv2.imread(sys.argv[1]), Path(sys.argv[2])
name = 'caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr'
net, prepare = Swin2SRForImageSuperResolution.from_pretrained(name).eval(), Swin2SRImageProcessor.from_pretrained(name)
large = np.zeros((photo.shape[0] * 4, photo.shape[1] * 4, 3), 'u1')
for a, b in (0, 112), (180, 260), (268, 410), (604, 712), (830, 1000):
    c = photo[28:170, a:b]
    with torch.no_grad():
        y = net(**prepare(c[..., ::-1].copy(), return_tensors='pt')).reconstruction[0]
    y = (y.clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype('u1')[..., ::-1]
    large[28 * 4 : 170 * 4, a * 4 : b * 4] = y[: c.shape[0] * 4, : c.shape[1] * 4]
cv2.imwrite(str(work / 'nantes4.png'), large)
grey = cv2.imread(str(work / 'nantes4.png'), 0)
soft = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)

# float32: this is ten times faster than bfloat16 where the processor lacks it.
pipe = MarigoldNormalsPipeline.from_pretrained('prs-eth/marigold-normals-v1-1', use_safetensors=True, torch_dtype=torch.float32)
pipe.set_progress_bar_config(disable=True)


def read(im):
    with torch.no_grad():
        n = pipe(
            Image.fromarray(np.dstack([im] * 3)),
            num_inference_steps=4,
            processing_resolution=704,
            generator=torch.Generator().manual_seed(1),
        ).prediction[0]
    return cv2.resize(np.asarray(n).astype('f4'), im.shape[::-1])


for name, a, b in ('s1', 598, 702), ('s2', 838, 992), ('s4', 270, 408):
    np.save(work / name, read(soft(grey[43 * 4 : 154 * 4, a * 4 : b * 4], 1.2)))

z, a = heights(), grey[172:616, 24:440].astype('f4') / 255
light = np.clip(facing(soft(z, 1.2), 0.006) @ np.float32([0.55, 0.45, 0.7]), 0, 1.2) * np.clip(
    1 - (soft(z, 9) - z) * 18, 0.35, 1.1
)
light = light / np.median(light) * 0.55
fine = soft(a, 1.1)
fine = 0.5 + fine - soft(fine, 40)
X, Y = np.zeros(z.shape, 'f4'), np.zeros(z.shape, 'f4')


def lean(n):
    return [n[..., i] / np.maximum(n[..., 2], 0.25) for i in (0, 1)]


# A soft and a hard print of the same group are read, and the two mixed.
hard = np.clip(light**0.65 * 0.68 * (0.05 + 1.85 * fine), 0, 1)
even = np.clip(light * (0.45 + 1.1 * (0.5 + (fine - 0.5) * 0.75)), 0, 1)
for im, share in (even, 0.5), (hard, 0.6):
    im = (im**0.9 * 255).astype('u1')[4:444, 28:384]
    p, q = lean(read(np.hstack([im, soft(grey[176:616, 270 * 4 : 370 * 4], 1)]))[:, : im.shape[1]])
    X[4:444, 28:384] += share * p
    Y[4:444, 28:384] += share * q
p, q = lean(facing(z, 0.00469))
X += 0.12 * np.clip(p, -3, 3)
Y += 0.12 * np.clip(q, -3, 3)
# The photograph's own lines: hair, fingers and folds.
L = np.log(np.minimum(a * 255, 215) + 45)
d = 0.7 * np.clip(soft(L, 1.5) - soft(L, 13), -0.35, 0.3)
# Low down the plate has more grain than carving.
d *= np.interp(np.arange(444), (230, 310), (1, 0.3)).astype('f4')[:, None]
n = np.dstack([X + d, Y + 0.69 * d, np.ones_like(X)])
np.save(work / 's3', (n / np.linalg.norm(n, axis=2, keepdims=True)).astype('f4'))
