import numpy as np
from PIL import Image
im=Image.open('plate.jpg').convert('RGB')
# near top, far top, far bottom, near bottom; pixels of the plate
src=np.float64([[141,-1],[374,72],[374,165.5],[141,121]])
W,H=1380,600
dst=np.float64([[0,0],[W,0],[W,H],[0,H]])
A=[];b=[]
for (x,y),(u,v) in zip(dst,src):
    A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];b+=[u,v]
c=np.linalg.solve(np.array(A),np.array(b))
o=im.transform((W,H),Image.PERSPECTIVE,tuple(c),Image.BICUBIC);o.save('frieze.png')
a=np.asarray(o).astype(float);g=a[...,1]
print(g.mean(),g.std())
o2=Image.new('RGB',(W,H));o2.paste(o);o2.save('check.jpg')
