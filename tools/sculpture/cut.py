"""Cut a figure out of a plate for trellis.py, from a few point prompts.

  python cut.py crop.png cut.png --on x,y;x,y --off x,y [--grain 5]

Points are in crop pixels: on the figure, and on what surrounds it. Writes the
1536 pixel cut on a transparent ground, and cut-check.png with the rest in
magenta. SAM (Apache 2.0) draws the outline.
"""
import argparse
import cv2, numpy as np, torch
from transformers import SamModel, SamProcessor

p = argparse.ArgumentParser()
p.add_argument('photo'), p.add_argument('out')
p.add_argument('--on', required=True), p.add_argument('--off', default='')
p.add_argument('--add', default='', help='parts it misses, as polygons: x,y x,y x,y;x,y ...')
p.add_argument('--grain', type=float, default=5)
a = p.parse_args()
img = cv2.imread(a.photo)
img = cv2.fastNlMeansDenoisingColored(img, None, a.grain, 14, 5, 21) if a.grain else img
points = lambda s: [[float(k) for k in q.split(',')] for q in s.split(';') if q]
on, off = points(a.on), points(a.off)
name = 'facebook/sam-vit-large'
model, prep = SamModel.from_pretrained(name, use_safetensors=True).eval(), SamProcessor.from_pretrained(name)
i = prep(img[..., ::-1].copy(), input_points=[[*on, *off]], input_labels=[[1] * len(on) + [0] * len(off)], return_tensors='pt')
with torch.no_grad():
    o = model(**i, multimask_output=True)
    b = o.iou_scores[0, 0].argmax()
    o = model(**i, input_masks=o.pred_masks[:, 0, b][:, None], multimask_output=False)
k = prep.image_processor.post_process_masks(o.pred_masks, i['original_sizes'], i['reshaped_input_sizes'], binarize=False)[0][0, 0].numpy()
mask = np.clip(k * 40 + 127, 0, 255).astype(np.uint8)
for part in filter(None, a.add.split(';')):
    cv2.fillPoly(mask, [np.int32([q.split(',') for q in part.split()])], 255)
_, parts, stats, _ = cv2.connectedComponentsWithStats((mask > 127).astype(np.uint8))
mask[~np.isin(parts, [j for j in range(1, len(stats)) if stats[j, 4] > 0.01 * stats[1:, 4].max()])] = 0
# Grain frays the outline. Even it out over a few pixels.
mask = cv2.GaussianBlur((mask > 127).astype(np.float32), (0, 0), max(1, img.shape[0] / 300))
mask = (np.clip((mask - 0.5) * 3 + 0.5, 0, 1) * 255).astype(np.uint8)
y, x = np.where(mask > 127)
x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1
s = 1536 * 0.92 / max(x1 - x0, y1 - y0)
M = np.float32([[s, 0, 768 - s * (x0 + x1) / 2], [0, s, 768 - s * (y0 + y1) / 2]])
warp = lambda t: cv2.warpAffine(t, M, (1536, 1536), flags=cv2.INTER_CUBIC)
cv2.imwrite(a.out, np.dstack([warp(img), warp(mask)]))
show = img.copy()
show[mask < 128] = (255, 0, 255)
cv2.imwrite(a.out.replace('.png', '-check.png'), np.hstack([img, show]))
