"""The craftsmen over the first gateways, from print PH1985:0163 of the Canadian Centre for Architecture.

The print may be measured, not published. Its hollows were rubbed with a dark wash, so tone says how deep each line lies.
Bodies swell with the distance from those lines, because the light hardly models them. Writes ht.npz and h.jpg.

python tools/honour/trades_print.py 361422.jpg, then
python tools/sculpture/panel.py ht.npz honour-trades --faces 40000 --far 4500 --map 1536 --back .01"""
import sys
import cv2
import numpy as np
import torch
from transformers import Swin2SRForImageSuperResolution, Swin2SRImageProcessor

W, H, metres = 1392, 700, 3.5
blur = lambda x, s: cv2.GaussianBlur(x.astype('f4'), (0, 0), s)

# The panel, enlarged four times and laid flat by its corners. The larger picture is only read, never shown.
part = cv2.imread(sys.argv[1])[375:580, 1000:1280]
name = 'caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr'
net, prep = Swin2SRForImageSuperResolution.from_pretrained(name).eval(), Swin2SRImageProcessor.from_pretrained(name)
with torch.no_grad():
    big = net(**prep(part[..., ::-1].copy(), return_tensors='pt')).reconstruction[0]
big = (big.clamp(0, 1).permute(1, 2, 0).numpy() * 255)[..., ::-1][:820, :1120].astype('u1')
corners = np.float32([(13, 64.2), (266.7, 9.7), (266.7, 157.5), (13, 193.3)]) * 4 + 1.5
M = cv2.getPerspectiveTransform(corners, np.float32([(0, 0), (W, 0), (W, H), (0, H)]))
t = cv2.cvtColor(cv2.warpPerspective(big, M, (W, H), flags=cv2.INTER_CUBIC), cv2.COLOR_BGR2GRAY).astype('f4')

rel = np.log(blur(t, 1) + 12) - np.log(blur(t, 130) + 12)
dark = np.clip((-0.10 - rel) / 0.8, 0, 1)
wide = np.clip((-0.02 - blur(rel, 9)) / 0.55, 0, 1)


def swell(cut, reach, soft):
    d = cv2.distanceTransform((blur(rel, 1.6) > cut).astype('u1'), cv2.DIST_L2, 5)
    return blur(np.sqrt(1 - (1 - np.clip(d / reach, 0, 1)) ** 2), soft)


body = 0.5 * swell(-0.30, 95, 7) + 0.3 * swell(-0.22, 40, 3.5) + 0.2 * swell(-0.16, 18, 1.8)
form = np.clip(blur(rel, 2.2) - blur(rel, 26), -0.35, 0.35)
grain = np.clip(rel - blur(rel, 2.5), -0.3, 0.3)
h = 0.078 * body + 0.030 * (1 - wide) - 0.020 * blur(dark, 1.1) + 0.022 * form + 0.004 * grain
lo, hi = np.percentile(h, [1, 99.8])
# About 12 cm from the ground to the nearest shoulder. The depth is inferred from the shade under the arms.
h = blur((np.clip(h, lo, hi) - lo) * 0.125 / (hi - lo), 0.8)
down, across = np.gradient(h / (metres / W))
n = np.dstack([-across, down, np.ones_like(h)]).astype('f4')
n /= np.linalg.norm(n, axis=2, keepdims=True)
np.savez('ht.npz', h=h, n=n, metres=metres)
lit = [np.clip(n @ np.float32(l), 0, 1) ** 0.45 * 230 for l in ((-0.45, 0.6, 0.66), (0.7, 0.3, 0.64))]
cv2.imwrite('h.jpg', np.vstack([*lit, h / h.max() * 255]).astype('u1'))
