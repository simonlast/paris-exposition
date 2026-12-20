"""Read 751-stone.png at native half-scale. CPU ray mask comes from mask.mjs."""
from pathlib import Path
import argparse, json
import numpy as np
from PIL import Image

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('frames', nargs='*', type=Path)
cli.add_argument('--reference', type=Path, default=Path('public/photos/full/751.jpg'))
cli.add_argument('--rays', type=Path, default=Path("mask.json"))
args = cli.parse_args()
frames = args.frames or sorted((Path(".")).glob('*/751-stone.png'))
raw = np.asarray(json.loads(args.rays.read_text())['surface'])
x, y, wall, shade = (a.astype(int) for a in raw.T[:4])
step = x[1] - x[0]
nx = len(np.unique(x))
def blur(data, sigma):
    n = int(np.ceil(3*sigma))
    w = np.exp(-.5*(np.arange(-n,n+1)/sigma)**2)
    w /= w.sum()
    q = data.reshape(-1,nx)
    for axis in [0,1]:
        q = np.apply_along_axis(lambda a: np.convolve(a,w,'same'),axis,q)
    return q.ravel()

# Limit the view to the exposed wall. Keep away from the mortar itself, visible
# floor and the silhouette of the real rail against the wall. No per-frame fit.
v = (wall == 3)
region = (x >= 6772) & (x <= 6852) & (y >= 4640) & (y <= 4760)
clear = abs(x - (6837 + .048*(y-4629))) >= 7
keep = region & clear & (blur(v.astype(float), 4/step) > .965)
rays = blur((shade > 0).astype(float), 2.32/step)
lit = keep & (rays < .05)
umbra = keep & (rays > .7)
print('native grid', step, 'px. Kept, lit and shadow samples', keep.sum(),lit.sum(),umbra.sum())
print('frame                  contrast correlation lit_med dark_med L1_Rol IoU(.10/.15/.20)')
def panel(file):
    im = Image.open(file)
    if im.size == (8470,6167):
        im = im.crop((6520,2960,8470,5000))
    if im.size == (1950,2040):
        im = im.resize((975,1020),Image.Resampling.LANCZOS)
    assert im.size == (975,1020),file
    a = np.asarray(im.convert('L'),float)
    row = (y-2960)//2
    level = a[row,(x-6520)//2]
    # Divide by the same wall towards the centre of each course to remove the
    # large vertical gradient. No per-variant registration or level offsets.
    base = np.maximum(1, np.median(a[:,(6872-6520)//2:(6950-6520)//2],axis=1))
    ratio = 1-level/base[row]
    return ratio
ref = panel(args.reference)
for file in [args.reference, *frames]:
    p = panel(file)
    # All optical comparisons in relative display levels, not irradiance.
    a, b = np.median(p[lit]), np.median(p[umbra])
    rho = np.corrcoef(p[keep],rays[keep])[0,1]
    gap = np.mean(abs(p[keep] - ref[keep]))
    true = (rays>.5) & keep
    vals = []
    for t in [.10,.15,.20]:
        q = keep & (p > t)
        vals.append((q&true).sum()/max(1,(q|true).sum()))
    print(f'{file.parent.name:<22} {b-a:+.3f} {rho:+.3f}      {a:+.3f}  {b:+.3f}   {gap:.3f}  '+
          '/'.join(f'{val:.2f}' for val in vals))
