"""A47152S transom. Usage from repo root: python3 research/pomone-score.py [--against old.jpg] candidate.jpg [...]
Use the paired A47152S-entrance-grille.jpg from npm run compare or the native x900,y690,w640,h475 archival cut rendered
at 1280x950. No image registration search or exposure correction.
Python 3.10+, NumPy and Pillow. Add SciPy for --layers.
"""
import argparse
from PIL import Image, ImageFilter
import numpy as np

def rectify(path, quad):
    m, b = [], []
    for (x,y),(u,v) in zip([(0,0),(534,0),(534,435),(0,435)],quad):
        m.extend([[x,y,1,0,0,0,-x*u,-y*u],[0,0,0,x,y,1,-x*v,-y*v]])
        b.extend([u,v])
    h = np.linalg.solve(m,b)
    q = Image.open(path).convert('L').transform((534,435),Image.Transform.PERSPECTIVE,
                                               h,Image.Resampling.BICUBIC)
    def blur(r):
        return np.asarray(q.filter(ImageFilter.GaussianBlur(r)),float)
    return blur(1.1),blur(1.1)-blur(4.2)

# Bounds in cm on the rectified original. Fixed before local variant tests.
controls = {
    'scales': (290,99,357,155),
    'lower': (123,227,430,318),
    'upper cup': (309,117,363,152),
    'twins': (177,263,249,314),
    'side arc': (330,242,386,280),
    'heart': (231,99,258,182),
    'spray': (192,211,241,249),
    'shoulder': (289,159,354,198),
    'corona': (100,54,451,217),
}

def metrics(ref, image, window):
    x,y,X,Y = window
    base = ref[y:Y,x:X]
    def corr(dx,dy):
        q = image[y+dy:Y+dy,x+dx:X+dx]
        return np.corrcoef(base.ravel(),q.ravel())[0,1] if q.std()>0 else 0.
    # Nine signed correlations. No per-field alignment or peak selection.
    values = np.array([corr(u,v) for u in (-1,0,1) for v in (-1,0,1)])
    strength = image[y:Y,x:X].std()/base.std()
    return values, strength

def score(z, ref, previous=None):
    def corr(a,b):
        return round(np.corrcoef(a.flatten(),b.flatten())[0,1],3) if b.std()>0 else 0.
    glass,detail = z
    a,b = ref
    m=np.s_[10:385,14:518]
    print('5/50/95% gray', np.rint(np.percentile(glass[m],[5,50,95])).astype(int),
          'field r',corr(a[m],glass[m]),'detail r',corr(b[m],detail[m]))
    # Fixed inner fields chosen on rectified source. Exclude name band.
    # Recall and precision of strong positive ridges within a 5x5 cm box.
    # Report again at ±13 cm as a local registration control.
    regressions = []
    for k,(x,y,X,Y) in controls.items():
        s=np.s_[y:Y,x:X]
        values, strength = metrics(b,detail,(x,y,X,Y))
        flags = []
        if previous is not None:
            old,_ = metrics(b,previous[1],(x,y,X,Y))
            delta = values-old
            losses = (delta < 0).sum()
            flags.append(f'delta {delta[4]:+.3f} losses {losses}/9')
            if delta[4] <= -.03 and losses >= 7:
                flags.append('REGRESSION')
                regressions.append(k)
        if values[4] < .10:
            flags.append('UNRESOLVED')
        if not .7 <= strength <= 1.45:
            flags.append('CONTRAST')
        def coverage(a,b):
            # Strong local ridges selected independently on each image.
            ar=a[s] > np.percentile(a[s],85)
            if not ar.any():
                return np.zeros(3)
            br=np.lib.stride_tricks.sliding_window_view(b,(5,5))
            return np.array([(br[y-2:Y-2,x-2+dx:X-2+dx].max((2,3))[ar]>
                             np.percentile(b[s],85)).mean() for dx in (0,-13,13)])
        q=.5*(coverage(b,detail)+coverage(detail,b))
        print(' ',k,'contrast',round(strength,2),'r',corr(b[s],detail[s]),
              'hits/shifted',round(q[0],2),round(q[1:].mean(),2),*flags)
    for x,y in [(337,77),(251,139),(258,286),(491,76)]:
        print((x,y),round(glass[y-9:y+9,x-15:x+15].mean()),end=' ')
    print()

    return regressions

ref=rectify('public/photos/full/A47152S.jpg',[(940,741),(1503,709),(1498,1190),(940,1197)])
def capture(path):
    # Four projections of the unchanged backing plane at z = 7.048 m
    # through the archive camera. Expressed in 2x cropped scan pixels.
    quad=[(76.19,70.40),(1215.51,10.03),(1215.34,980.38),(76.44,1002.75)]
    w,h=Image.open(path).size
    if w==1844 and 1170 < h < 1185:
        # tools/compare.mjs, right photo, fixed native crop from tools/crops.mjs
        th=round(900*938/758)
        quad=[(928+(u/2+900-851)*900/758,
               h-th-16+(v/2+690-620)*th/938) for u,v in quad]
    elif (w,h)!=(1280,950):
        raise ValueError('Expected the untouched entrance-grille comparison or lossless crop')
    return rectify(path,quad)

# Corroborating photograph. Independent chart fit from non-lettered glass.
second = [(930.87,745.29),(1494.81,712.33),(1490.40,1194.23),(931.46,1202.05)]
regions = {
    'whole': (17,12,516,380),
    'upper left': (35,12,160,190),
    'left of heart': (145,124,222,192),
    'high right': (324,33,395,86),
    'right return': (312,174,469,320),
    'upright cuts': (347,199,378,219),
    'slant tips': (354,220,385,244),
    'turned cuts': (389,225,416,260),
    'lower flutes': (328,248,386,279),
    'dark pane': (424,180,456,222),
    'end cup': (417,267,454,303),
    'right C': (438,135,469,176),
    'right combs': (485,161,510,211),
    'left spray': (128,245,183,293),
    'twins': controls['twins'],
    'name': (170,323,363,366),
    'name interior': (170,328,363,362),
    'shoulder': controls['shoulder'],
}

def layers(paths):
    from shape_layers import ridges, score as compare
    b = rectify('research/photographs/full/A47153S.jpg',second)[0]
    # The tight PNG ends inside the bottom rail. Never filter through
    # missing samples, even when comparing it to a complete JPEG.
    complete = all(Image.open(path).size != (1280,950) for path in paths)
    height = 435 if complete else 400
    windows = regions.copy()
    if complete:
        windows['bottom rail'] = (17,391,515,423)
    candidates = [capture(path)[0] for path in paths]
    for i,path in enumerate(paths):
        print(f'#{i+1} {path}')
    print('region           A/B   per candidate: agreement (shifted) energy')
    for sigma in (1.4,3.2,7.0):
        print(f'sigma {sigma} cm')
        a, other, *renders = (ridges(im[:height],sigma) for im in [ref[0],b,*candidates])
        for name,bounds in windows.items():
            row = [compare(a,other,r,bounds) for r in renders]
            cells = [f'{v.match:+.3f} ({v.shifted:+.3f}) {v.energy:.2f}' for v in row]
            print(f'{name:15} {row[0].repeat:.3f}', '  '.join(cells))

args=argparse.ArgumentParser(description=__doc__)
args.add_argument('--layers',action='store_true',help='Compare form at three scales using two photographs')
args.add_argument('--against',help='Earlier comparison or equivalent crop')
args.add_argument('images',nargs='+')
opts=args.parse_args()
if opts.layers:
    if opts.against:
        args.error('Pass all --layers candidates as positional arguments')
    layers(opts.images)
    raise SystemExit
previous=capture(opts.against) if opts.against else None
print('A47152S')
score(ref,ref)
failed=[]
for path in opts.images:
    print(path)
    failed.extend(score(capture(path),ref,previous))
if failed:
    raise SystemExit('Regional regressions: '+', '.join(sorted(set(failed))))
