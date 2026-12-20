"""Rasterize the A45530 pigment shapes with a small, repeatable brush edge.

Run from the project root. Requires PyMuPDF, Pillow and NumPy.
"""
from pathlib import Path
import numpy as np
import pymupdf
from PIL import Image

source = Path(__file__).with_name('soffit.svg')
target = Path('src/soffitPaint.webp')
size = 640, 840
with pymupdf.open(stream=source.read_bytes(), filetype='svg') as doc:
    pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(4,4), alpha=False)
    paint = Image.frombytes('RGB', (pix.width,pix.height), pix.samples)

# Interrupt the straight vector edges on scales of 5–45 mm. Only contour positions
# change, RMS displacement under 2 mm. No imposed brightness/noise/shading.
rng = np.random.default_rng(1925)
def edge():
    def brush(d):
        shape = (size[1]//d,size[0]//d)
        field = rng.standard_normal(shape).astype('float32')
        return np.asarray(Image.fromarray(field).resize(size, Image.Resampling.BICUBIC))
    return .92*brush(32) + .58*brush(11) + .29*brush(4)
x = np.clip(np.arange(size[0]) + edge(),0,size[0]-1)
y = np.clip(np.arange(size[1])[:,None] + edge(),0,size[1]-1)
pixels = np.asarray(paint.resize(size, Image.Resampling.LANCZOS), 'float32')
ix,iy = x.astype(int), y.astype(int)
def row(j):
    left = pixels[j,ix]
    right = pixels[j,np.minimum(ix+1,size[0]-1)]
    return left + (right-left)*(x-ix)[:,:,None]
line = row(iy)
out = line + (row(np.minimum(iy+1,size[1]-1))-line)*(y-iy)[:,:,None]
Image.fromarray(np.rint(out).astype('uint8')).save(target, quality=94, method=4)
