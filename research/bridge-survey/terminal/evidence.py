"""Check modern points and registered 751-stone frames from the project root."""
from pathlib import Path
import argparse, sys
import numpy as np
from PIL import Image

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--cache', type=Path)
cli.add_argument('frames', type=Path, nargs='*')
args = cli.parse_args()

if args.cache:
    sys.path.insert(0, 'research/bridge-survey/axes')
    import survey
    cloud = survey.bridge(np.load(args.cache, mmap_mode='r'))
    x, y, z, kind, strip = cloud[:, :5].T
    # Face window, unclassified, no virtual or withheld returns.
    q = (x > -23.5) & (x < -22.7) & (y > -5.9) & (y < -4.6)
    face = q & (z > 56.9) & (z < 57.45) & (kind == 1)
    print('X Y Z strip radius relative to trial vertical axis')
    for X,Y,Z,_,S in cloud[face,:5]:
        print(f'{X:.3f} {Y:.3f} {Z:.3f} {S:.0f} {np.hypot(X+23.04,Z-57.74):.3f}')

for file in [Path('public/photos/full/751.jpg'),*args.frames]:
    p = Image.open(file)
    if p.size == (8470,6167):
        p = p.crop((6520,2960,8470,5000))
    elif p.size == (975,1020):
        p = p.resize((1950,2040),Image.Resampling.LANCZOS)
    assert p.size == (1950,2040), file
    a = np.asarray(p.convert('L'))
    print(file)
    for x,y,w,h in [(6698,4618,20,72),(6790,4618,30,72),(6595,4738,46,19)]:
        print(x,y,np.median(a[y-2960:y-2960+h,x-6520:x-6520+w]))
    print('Body edge x at y4630–4680 by tens')
    for y in range(4630,4681,10):
        rise = np.flatnonzero(np.median(a[y-2962:y-2957,130:260],axis=0)>112)
        print(int(6650+rise[0]) if len(rise) else '-', end=' ')
    print()
