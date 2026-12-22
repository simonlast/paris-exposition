"""bounce.py x-shade.webp [albedo] : pale stone lights its own hollows. Jimenez et al. 2016, multi-bounce occlusion for a given albedo."""
import sys,numpy as np
from PIL import Image
r=float(sys.argv[2]) if len(sys.argv)>2 else .8;v=np.asarray(Image.open(sys.argv[1]).convert('L')).astype(float)/255
a,b,c=2.0404*r-.3324,-4.7951*r+.6417,2.7552*r+.6903;w=np.maximum(np.maximum(v,((v*a+b)*v+c)*v),.2)
Image.fromarray(np.round(np.clip(w,0,1)*255).astype('u1')).convert('RGB').save(sys.argv[1],quality=85,method=4);print('mean',v.mean().round(3),'to',w.mean().round(3))
