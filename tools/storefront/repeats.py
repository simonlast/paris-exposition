# Repeat stacking: fold every copy of a printed motif on to one cell. The copies fall on different
# pixel phases, so their mean resolves more than any single copy.
import sys; sys.path.insert(0,'/tmp/w')
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.optimize import minimize
def norm(a,s=14):
    a=a.astype(float);m=gaussian_filter(a,s);d=np.sqrt(gaussian_filter((a-m)**2,s))+4;return np.clip((a-m)/d,-2.5,2.5)
def cells(im,mask,S,T,o=(0,0),warp=(0,0,0,0),n=(24,60)):
    y,x=np.nonzero(mask);v=im[y,x]
    cx,cy=im.shape[1]/2,im.shape[0]/2;u=(x-cx)/cx;w=(y-cy)/cy
    X=x+warp[0]*u*w*20+warp[1]*u*u*20;Y=y+warp[2]*u*w*20+warp[3]*u*u*20
    M=np.linalg.inv(np.array([S,T]).T);a=M[0,0]*(X-o[0])+M[0,1]*(Y-o[1]);b=M[1,0]*(X-o[0])+M[1,1]*(Y-o[1])
    return a%1,b%1,v
def fold(a,b,v,n):
    i=(a*n[0]).astype(int)%n[0]*n[1]+(b*n[1]).astype(int)%n[1]
    c=np.bincount(i,minlength=n[0]*n[1]);s=np.bincount(i,v,minlength=n[0]*n[1]);return s/np.maximum(c,1),c
def fit(im,mask,S,T,n=(20,50)):
    def f(p):
        a,b,v=cells(im,mask,(p[0],p[1]),(p[2],p[3]),(0,0),p[4:]*.1);m,c=fold(a,b,v,n);return -(m*m*c).sum()/(v*v).sum()
    best=None
    for k in range(6):
        r=np.random.default_rng(k);p=np.array([*S,*T,0,0,0,0],float)+ (r.normal(0,1,8)*[1.5,1.5,2,3,2,2,2,2] if k else 0)
        q=minimize(f,p,method='Nelder-Mead',options=dict(maxiter=1500,xatol=.01,fatol=1e-5,initial_simplex=np.vstack([p]+[p+np.eye(8)[i]*[2,2,3,4,4,4,4,4][i] for i in range(8)])))
        if best is None or q.fun<best.fun: best=q
    return best
def cellimg(im,mask,p,nx,ny,sig=.7):
    # kernel average on a fine grid with wraparound
    a,b,v=cells(im,mask,(p[0],p[1]),(p[2],p[3]),(0,0),np.array(p[4:])*.1)
    A=np.zeros((ny,nx));C=A.copy();np.add.at(A,((b*ny).astype(int)%ny,(a*nx).astype(int)%nx),v);np.add.at(C,((b*ny).astype(int)%ny,(a*nx).astype(int)%nx),1)
    return gaussian_filter(A,sig,mode='wrap')/(gaussian_filter(C,sig,mode='wrap')+1e-6)
def save(c,f,k=6,tile=(1,1)):
    c=np.tile(c,tile[::-1]);lo,hi=np.percentile(c,[1,99]);im=Image.fromarray(np.uint8(np.clip((c-lo)/(hi-lo),0,1)*255));im.resize((im.width*k,im.height*k),3).save(f)
