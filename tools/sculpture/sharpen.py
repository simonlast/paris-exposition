"""Recover crisp edges from a grainy plate: four times the size, grain gone.

  python sharpen.py photo.jpg out.png --rect x,y,w,h [--shrink 0.6]

Shrinking first averages the starch grains of an Autochrome, so the network
sees edges instead of grain. 0.5 to 0.6 suits the museum's 2000 pixel scans.
Swin2SR (Apache 2.0), about 1 minute for 0.5 megapixels on 4 cores.
"""
import argparse
import cv2, numpy as np

NAME = 'caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr'


def sharpen(img, shrink=0.6):
    """BGR bytes in, BGR bytes out, 4 * shrink times the size."""
    import torch
    from transformers import Swin2SRForImageSuperResolution, Swin2SRImageProcessor
    net = Swin2SRForImageSuperResolution.from_pretrained(NAME).eval()
    if shrink != 1:
        img = cv2.resize(img, None, fx=shrink, fy=shrink, interpolation=cv2.INTER_AREA)
    with torch.no_grad(), torch.autocast('cpu', torch.bfloat16):
        x = Swin2SRImageProcessor.from_pretrained(NAME)(img[..., ::-1].copy(), return_tensors='pt')
        y = net(**x).reconstruction[0].float()
    y = (y.clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype(np.uint8)[..., ::-1]
    return y[:img.shape[0] * 4, :img.shape[1] * 4].copy()


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('photo'), p.add_argument('out'), p.add_argument('--rect', required=True)
    p.add_argument('--shrink', type=float, default=0.6)
    a = p.parse_args()
    x, y, w, h = map(int, a.rect.split(','))
    cv2.imwrite(a.out, sharpen(cv2.imread(a.photo)[y:y + h, x:x + w], a.shrink))
