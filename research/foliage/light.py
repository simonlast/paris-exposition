"""Compare blue-band sky openings on matching renderer crops, without moving either image.

The blue channel separates pale sky from sunlit green leaves. This is a relative
brightness test after softening high-frequency grain on both images equally.
It can't prove species, branching pattern, absolute colour, or path of the sun.
"""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np,sys

# Native camera rectangles, then clear sky sample, body sample and skyline sample in crop pixels.
views=[
 ('A45587S-garden',1600,699,450,358,(30,15,320,64),(103,157,319,235),(90,98,330,157)),
 ('A47102S-entrance',2040,773,400,670,(206,42,351,160),(139,212,244,343),(169,154,324,395)),
 ('A47102S-dome',1364,440,332,368,(42,10,232,59),(172,137,223,208),(134,97,259,168)),
 ('A73764X-seine',1190,644,580,272,(61,11,445,54),(88,106,378,127),(68,65,486,110)),
]

def part(a,r):
 x,y,X,Y=r
 return a[y:Y,x:X]

def test(code,source,ref,box,edge):
 b=np.array(source.convert('RGB').getchannel('B').filter(ImageFilter.GaussianBlur(1.45)))
 sky=np.median(part(b,ref))
 low=np.percentile(part(b,box),15)
 if sky-low<17:raise ValueError(f'{code}: no sky separation')
 def openings(p,t):
  return (part(b,p)>low+(sky-low)*t).mean()*100
 return [float(round(v,2)) for v in [100*(sky-low)/sky,openings(box,.64),openings(edge,.64),openings(box,.77)]]

for code,x,y,w,h,ref,box,edge in views:
 print(code,'contrast, body, perimeter, body@.77 (%)')
 plate=Image.open(Path(__file__).resolve().parents[2]/'public'/'photos'/'full'/(code.split('-')[0]+'.jpg')).crop((x,y,x+w,y+h))
 print('source',test(code,plate,ref,box,edge))
 for p in sys.argv[1:]:
  target=Image.open(Path(p)/(code+'.jpg'))
  assert target.width==1844
  im=target.crop((928,46,1828,target.height-16)).resize((w,h),Image.Resampling.LANCZOS)
  print(p,test(code,im,ref,box,edge))
