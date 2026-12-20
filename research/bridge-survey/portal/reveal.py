"""Column response of the southwest support in the 751 stone diagnostic."""
from pathlib import Path
from PIL import Image,ImageFilter
import statistics as stat, sys
controls=[(7740,4528,4556),(7748,4529,4557),(7756,4529,4558),(7764,4530,4560),(7772,4529,4561),(7780,4528,4562),(7788,4528,4562),(7796,4529,4561)]
def inspect(path):
 im=Image.open(path).convert('L')
 if im.size==(8470,6167): im=im.crop((6520,2960,8470,5000))
 if im.size==(1950,2040): im=im.resize((975,1020),Image.Resampling.LANCZOS)
 assert im.size==(975,1020)
 im=im.filter(ImageFilter.GaussianBlur(2.0))
 def y(x,y):
  return stat.mean(im.getpixel((round((x-6520)/2)+i,round((y-2960)/2))) for i in (-1,0,1))
 lut=[[y(x,a), y(x,(a+b)/2), y(x,b),y(x,4420)] for x,a,b in controls]
 avg=[stat.median(v) for v in zip(*lut)]
 west=stat.median(y(x,v) for x in range(7680,7712,4) for v in [4522,4558])
 print(Path(path).parent.name, 'top | valley | lower | shaft | west | mean peak-valley',*(round(v,1) for v in [*avg,west,(avg[0]+avg[2])/2-avg[1]]))
for p in sys.argv[1:]: inspect(p)
