# base.py -- the base block again with crisp, slightly worn edges
import numpy as np,cv2
from scipy import ndimage as nd
Q=np.load('fields.npz');lo,h,top=Q['lo'],float(Q['h']),float(Q['top']);B=np.load('fB.npy',mmap_mode='r');g=[lo[i]+np.arange(B.shape[i])*h for i in range(3)]
s=B[:,int((-.465-lo[1])/h)]<0;p=np.argwhere(s)*h+lo[[0,2]];(cx,cz),(a,b),ang=cv2.minAreaRect(p.astype('f4'));A=np.radians(ang);a+=h;b+=h;print(cx,cz,a,b,ang)
rng=np.random.default_rng(5)
def no(sc):
    d=rng.normal(size=[max(2,int(q*h/sc)+2) for q in B.shape]);d=nd.zoom(nd.gaussian_filter(d,1.),[x/y for x,y in zip(B.shape,d.shape)],order=1);return (d/d.std()).astype('f4')
n1,n2=no(.012),no(.0035)
gx,gz=np.meshgrid(g[0]-cx,g[2]-cz,indexing='ij');u=(gx*np.cos(A)+gz*np.sin(A))[:,None,:];w=(-gx*np.sin(A)+gz*np.cos(A))[:,None,:];y=g[1][None,:,None];r=.0022+.0007*np.clip(n1,-2,2.5);bot=-.5
qx=abs(u)-a/2+r;qz=abs(w)-b/2+r;qy=abs(y-(top+bot)/2)-(top-bot)/2+r
F=np.sqrt(np.maximum(qx,0)**2+np.maximum(qz,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(np.maximum(qx,qz),qy),0)-r+.00014*n2
np.save('base.npy',np.clip(F/h,-5,5).astype('f4'))
