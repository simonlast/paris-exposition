"""Check whether the pale stem has a consistent darker flank in five panels.

Run from the repository root after check.py. Luminance samples are in the
original scans. Relative height is unknown, so no depth is reconstructed here.
"""
import numpy as np
from PIL import Image, ImageFilter
from check import corners, warp

# Transects across the upright part and the diagonal, in 320 x 420 art units.
# Each transect has a start and end at the nominal left and right edges.
upright = [(69,257,96,255), (66,286,97,287), (65,313,100,316)]
diagonal = [(139,131,157,146), (168,116,184,137), (195,100,210,123)]


def contrast(tile, spans, span, offset):
    data = np.asarray(tile.convert('L').filter(ImageFilter.GaussianBlur(1.5)),float)
    def sample(x,y,u,v,f):
        a = (x+(u-x)*f)/2
        b = (y+(v-y)*f)*210/span
        return data[round(b)-2:round(b)+3,round(a)-2:round(a)+3].mean()
    profile = np.array([[sample(*r,t+offset) for t in [-.28,.5,1.28]] for r in spans])
    left, centre, right = np.median(profile, axis=0)
    return centre-left, centre-right


if __name__ == '__main__':
    for (code, quad), span in zip(corners, [420,420,360,420,390]):
        with Image.open('public/photos/full/'+code+'.jpg') as frame:
            tile=warp(frame,quad)
        for label,spans in [('upright',upright),('diagonal',diagonal)]:
            results=np.array([contrast(tile,spans,span,k) for k in [-.18,0,.18]])
            delta=results[:,0]-results[:,1]
            print(code,span,label,'left/right contrast',*results[1].round(1),
                  'left minus right range',delta.min().round(1),delta.max().round(1))
