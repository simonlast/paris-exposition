"""Recover low-frequency inlay boundaries on the British pavilion soffit.

Usage from repository root: python research/british-inlays.py > src/places/britain/inlays.json
Requires Pillow, scipy, numpy and Shapely 2.1+. No photo pixels are shipped.
"""
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import numpy as np
import shapely as sh
import json

# centres relative to the two inspection crops. Columns are projected
# axes for the local U and B tangents including foreshortening.
front = np.asarray(Image.open('public/photos/full/A45534.jpg').convert('L'), float)[620:, 863:]
side = np.asarray(Image.open('public/photos/full/A45536.jpg').convert('L'), float)[711:, 1902:]
measurements = [
    (front, 115, 792, 10, 0, 0, 26),
    (front, 114, 651, 10, 0, 0, 26),
    (front, 113, 510, 10, 0, 0, 25),
    (front, 111, 373, 10, 0, 0, 25),
    (side, 165, 752, 24, 0, 0, -30),
    (side, 165, 592, 24, 0, 0, -30),
    (side, 165, 431, 24, 0, 0, -30),
    (side, 160, 270, 24, 0, 0, -30),
    (side, 124, 85, -14, -24, 19, -10),
    (front, 295, 134, -21, 0, 0, -20),
    (front, 155, 219, -14, 23, -10, -6),
]

def boundary(im, x, y, a, b, c, d):
    q = np.arange(-24,25)
    u,v = np.meshgrid(q/24,q/24)
    val = map_coordinates(im,[y+b*u+d*v,x+a*u+c*v],order=1)
    val = gaussian_filter(val,1.03)
    disk = u*u+v*v < .945
    # Keep only islands of light clearly separated from the local ground.
    lit = (val > np.quantile(val[disk],.452)) & disk
    rows,cols = np.where(lit)
    x,y = q[cols]*2,q[rows]*2
    shape = sh.union_all(sh.box(x-1,y-1,x+1,y+1))
    polys = []
    for p in sh.get_parts(shape):
        if p.area < 36: continue
        p = p.buffer(1.4).buffer(-1.55).simplify(1.55)
        for poly in sh.get_parts(p):
            if poly.area < 32: continue
            rings = [poly.exterior,*[r for r in poly.interiors if sh.Polygon(r).area>50]]
            polys.append([np.rint(r.coords).astype(int)[:-1].flatten().tolist() for r in rings])
    return polys

print(json.dumps([boundary(*row) for row in measurements], separators=(',',':')))
