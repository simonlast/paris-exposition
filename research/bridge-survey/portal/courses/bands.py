"""From the repo root run python bands.py path/to/751-stone.png [more crops ...]."""
from pathlib import Path
import sys, json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter1d

M = np.array(json.loads(Path(__file__).with_name('P.json').read_text())).reshape(4,4).T
X = np.linspace(-5.06, -3.58, 321)
V = np.linspace(.92,.06,80)  # measured from bottom
K = np.arange(2,10)
PITCH = .4056


def project(x,y,z):
    shape = np.broadcast(x,y,z).shape
    p = M @ np.stack(np.broadcast_arrays(x,y,z,1)).reshape(4,-1)
    uv = p[:2] / p[3] - [[6520],[2960]]
    return uv.reshape((2,) + shape)


def profile(file):
    with Image.open(file) as im:
        if im.size == (8470,6167):
            im = im.crop((6520,2960,8470,5000))
        assert im.size in ((1950,2040),(975,1020)), im.size
        scale = im.width/1950
        src = np.asarray(im.convert('L'), np.float32)

    def sample(a,b):
        u,v = np.broadcast_arrays(a*scale-.5,b*scale-.5)
        assert u.min() >= 0 and v.min() >= 0 and u.max()<src.shape[1]-1 and v.max()<src.shape[0]-1
        return map_coordinates(src,[v,u],order=1)

    # Darks relative to geometric beds, in native pixels, positive down.
    beds = np.arange(2,11)[:,None,None]
    s,t = project(X,-4.816+PITCH*beds,.224)
    dy = np.arange(-40,41)
    lines = np.median(sample(s,t+dy[:,None]),axis=2)
    drift = dy[gaussian_filter1d(lines,2).argmin(axis=1)]
    v,k = V[:,None],K[:,None,None]
    a,b = project(X,-4.816+PITCH*(k+v),.224+.084*np.sin(np.pi*v)**.64)
    raw = sample(a,b)
    shifted = sample(a,b + drift[:-1,None,None]*(1-v) + drift[1:,None,None]*v)
    def reduce(img):
        return np.median(img,axis=-1).reshape(8,10,8).mean(axis=-1)
    bands = reduce(raw)
    trend = np.median(bands,axis=0)
    delta = bands[:,6:8].mean(axis=1)-bands[:,1:3].mean(axis=1)
    texture = np.median(np.std(raw,axis=2))
    print(file)
    print('  bed offset dy ', *drift, 'native px')
    print('  fixed bands L ', *trend.round().astype(int))
    print('  7–8 minus 2–3  %+.1f (range %+.1f to %+.1f), lateral SD %.1f' %
          (np.median(delta),delta.min(),delta.max(),texture))
    print('  bed-aligned L ', *np.median(reduce(shifted),axis=0).round().astype(int))
    return trend


if __name__ == '__main__':
    print('mm below top    ', *np.rint((1-V.reshape(10,8).mean(1))*PITCH*1e3).astype(int))
    ref = profile('public/photos/full/751.jpg')
    for path in sys.argv[1:]:
        error = profile(path) - ref
        print('  fixed centred RMS %.2f L' % np.std(error))
