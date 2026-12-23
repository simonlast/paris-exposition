"""Old bronze: dark between the leaves, bright on what stands out. Run after panel.py.

python tools/illustration/tone.py medallion.npz public/sculpture/illustration-medallion-shade.webp
"""
import sys
import cv2
import numpy as np
from PIL import Image

z = np.load(sys.argv[1])
H, cell = z['h'], .552 / z['h'].shape[0]
shade = np.array(Image.open(sys.argv[2]).convert('L')).astype('f4') / 255
# How far each point stands above the ground round it, and above the lowest ground of all.
near = H - cv2.GaussianBlur(H, (0, 0), .009 / cell)
up = np.clip((near + .0002) / .0016, 0, 1) + np.clip((H - .008) / .005, 0, 1)
tone = .3 + .7 * np.clip(up, 0, 1)
tone = cv2.resize(cv2.GaussianBlur(tone.astype('f4'), (0, 0), .8), shade.shape[::-1], interpolation=cv2.INTER_AREA)
Image.fromarray(np.uint8(np.round(shade * tone * 255))).convert('RGB').save(sys.argv[2], quality=80, method=6)
