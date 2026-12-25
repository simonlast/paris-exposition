"""Registration-independent panel checks. Pillow and NumPy, from repository root."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

# TL TR BR BL, native full plates, top left (0,0). 3–6 px uncertainty in A45530,
# 8–12 px in A47154. The third tile cuts through the bottom of the motif.
corners = [
    ('A45530', (1056,367,1215,344,1282,571,1130,587)),
    ('A45530', (635,427,769,409,857,616,723,630)),
    ('A45530', (950,670,1083,656,1146,825,1011,835)),
    ('A47154', (2296,230,2411,255,2291,445,2171,426)),
    ('A47154', (2309,510,2416,528,2314,681,2225,670)),
]
w, h = 160, 210
def warp(frame, q):
    A, b = [], []
    for (x,y), (u,v) in zip([(0,0),(w,0),(w,h),(0,h)], np.array(q).reshape(-1,2)):
        A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]])
        b.extend([u,v])
    return frame.transform((w,h), Image.Transform.PERSPECTIVE,
        np.linalg.solve(A,b), Image.Resampling.BICUBIC)

def corr(img, template, blur):
    def mono(a):
        return np.asarray(a.convert('L').filter(ImageFilter.GaussianBlur(blur)),float)[8:-8,8:-8]
    a,b = mono(img), mono(template)
    return np.array([np.corrcoef(a.flatten(),t.flatten())[0,1] for t in
            (b,b[::-1,::-1],b[:,::-1],b[::-1])])

if __name__ == '__main__':
    asset = Path(sys.argv[1]) if len(sys.argv)>1 else Path('src/places/bridge/shops/soffitPaint.webp')
    frames = {n:Image.open('public/photos/full/'+n+'.jpg') for n in ['A45530','A47154']}
    template = Image.open(asset).resize((w,h),Image.Resampling.LANCZOS)
    print('panel      span   upright    180° mirrorX mirrorY')
    labels = ['trace','left','lower','upper','lower']
    for i, ((name,points),label) in enumerate(zip(corners,labels)):
        photo = warp(frames[name], points)
        visible = [420,420,360,420,390][i]
        samples = (420,visible) if visible < 420 else (420,)
        for span in samples:
            unit = template.crop((0,0,w,span//2)).resize((w,h), Image.Resampling.LANCZOS)
            scores = corr(photo,unit,4)
            print(f"{name}-{label} {span}", *[f'{s:7.3f}' for s in scores])
            if span == visible:
                assert scores[0] > .25 and scores[0] > max(scores[1:]) + .15
