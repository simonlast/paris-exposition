"""Relief from the lit and shadowed parts of a plate, with the solved detail laid over it."""
import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2
from scipy import ndimage as N
def cast(h,key,cell):
    """Hard-ish cast shadow of a height field (metres)."""
    H,W=h.shape;k=np.array(key,float);k/=np.linalg.norm(k);f=np.hypot(k[0],k[1]);s=np.zeros_like(h)
    for d in np.arange(1,int(h.max()/cell*f/k[2])+3,1.):
        sh=N.shift(h,(k[1]/f*d*1.,-k[0]/f*d),order=1,mode='nearest')
        s=np.maximum(s,sh-d*cell*k[2]/f-h)
    return np.exp(-s/(cell*.8))
def relit(h,key,cell,sky=.38):
    gy,gx=np.gradient(h,cell);n=np.dstack([-gx,gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    k=np.array(key,float);k/=np.linalg.norm(k)
    ao=1
    for r in (3,8,18): ao=ao*np.exp(-np.clip(N.gaussian_filter(h,r)-h,0,None)/(r*cell)*.8)
    return sky*ao+np.clip(n@k,0,1)*cast(h,key,cell)
def show(z,m=1.05): return np.uint8(np.clip(z/m,0,1)**(1/2.2)*255)
