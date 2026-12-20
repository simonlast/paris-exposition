"""Compare lossless 751-stone.png to the native original in native pixels.

python score.py [one or more 751-stone.png paths]
Each block gives contrast, positive centroid, and visible half-peak width.
Jitter is applied to the entire image at 9 positions, independent of the registration.
"""
from read import folder, proj, sample, Image, np
import sys
from pathlib import Path

def tracks(k,d):
    # A common 39 native-pixel chord along a depth line for each section.
    p = np.stack([proj(k,t,[d,d+.01]) for t in np.linspace(.2,.8,16)])
    axis = p[:,:,1] - p[:,:,0]
    axis /= np.linalg.norm(axis, axis=1)[:,None]
    return p[:,:,0,None] + axis[:,:,None]*s

def probe(img, paths, scale, corner):
    # Do not maximize over position. The same -2..+2 centre and flank windows apply to both.
    offset = np.stack(np.meshgrid([-2,0,2],[-2,0,2]),axis=-1).reshape(-1,1,1,2,1)
    uv = (paths[None] + offset - corner)/scale - .5
    rows = sample(img, np.moveaxis(uv, -2, 0))
    left = np.mean(rows[...,2:7],axis=-1)
    right = np.mean(rows[...,-7:-2],axis=-1)
    resid = rows - (left[...,None]+right[...,None])/2 - s*(right-left)[...,None]/30
    profiles = np.median(resid,axis=2)
    contrast = np.mean(profiles[...,17:22],axis=-1)
    for i,p in enumerate(profiles[4]):
        c = contrast[:,i]
        f = np.maximum(p[10:29],0)
        centre = (f @ s[10:29])/max(1e-8,f.sum())
        peak = f.max()
        width = (f>.5*peak).sum()
        print(f'k{i+1}  C {c[4]:+5.1f} [{c.min():+5.1f},{c.max():+5.1f}]  ' +
              (f'centroid {centre:+4.1f}  width {width:2d}' if c[4]>4 and peak>5 else 'unresolved'))

if __name__ == '__main__':
    s = np.arange(-19,20)
    paths = np.stack([tracks(k,d) for k,d in enumerate([.53,.76,.53,.735],1)])
    print('native 751')
    photo = Image.open(Path.cwd()/'public/photos/full/751.jpg')
    probe(np.asarray(photo.crop((7100,3300,7900,4660)).convert('L'),float),paths,1,np.array([[7100],[3300]]))
    for name in sys.argv[1:]:
        print(name)
        im = Image.open(Path(name))
        assert im.size == (975,1020)
        probe(np.asarray(im.convert('L'),float),paths,2,np.array([[6520],[2960]]))
