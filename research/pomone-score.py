"""A47152S transom. Usage from repo root: python .../score.py <detail.png> [...]
Use the paired A47152S-entrance-grille.jpg from npm run compare or the native x900,y690,w640,h475 archival cut rendered
at 1280x950. No image registration search or exposure correction.
Python 3.10+, NumPy and Pillow.
"""
import sys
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

def score(z, ref):
    def corr(a,b):
        return round(np.corrcoef(a.flatten(),b.flatten())[0,1],3)
    glass,detail = z
    a,b = ref
    m=np.s_[10:385,14:518]
    print('5/50/95% gray', np.rint(np.percentile(glass[m],[5,50,95])).astype(int),
          'field r',corr(a[m],glass[m]),'detail r',corr(b[m],detail[m]))
    # Fixed inner fields chosen on rectified source. Exclude name band.
    # Recall and precision of strong positive ridges within a 5x5 cm box.
    # Report again at ±13 cm as a local registration control.
    for k,(x,y,X,Y) in {
        'scales':(290,99,357,155),'heart':(231,99,258,182),
        'spray':(192,211,241,249),'shoulder':(289,159,354,198),
        'corona':(100,54,451,217),'lower':(123,227,430,318)
    }.items():
        s=np.s_[y:Y,x:X]
        strength=np.std(detail[s])/np.std(b[s])
        def coverage(a,b):
            # Strong local ridges selected independently on each image.
            ar=a[s] > np.percentile(a[s],85)
            br=np.lib.stride_tricks.sliding_window_view(b,(5,5))
            return np.array([(br[y-2:Y-2,x-2+dx:X-2+dx].max((2,3))[ar]>
                             np.percentile(b[s],85)).mean() for dx in (0,-13,13)])
        q=.5*(coverage(b,detail)+coverage(detail,b))
        print(' ',k,'contrast',round(strength,2),'r',corr(b[s],detail[s]),
              'hits/shifted',round(q[0],2),round(q[1:].mean(),2))
    for x,y in [(337,77),(251,139),(258,286),(491,76)]:
        print((x,y),round(glass[y-9:y+9,x-15:x+15].mean()),end=' ')
    print()

ref=rectify('public/photos/full/A47152S.jpg',[(940,741),(1503,709),(1498,1190),(940,1197)])
score(ref,ref)
for path in sys.argv[1:]:
    print(path)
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
    score(rectify(path,quad),ref)
