"""swap the coarse hands for the detailed ones inside the distance grid"""
import numpy as np,os
from sdf import field
def smin(a,b,k):h=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-h*h*k*.25
band=.034
def fit_hands(M,g,lo,n,h,bare=False):
    for name,w,d,ball,R in (('Rg',(-.062,.056,.033),(0,-.8,.35),(-.058,.0,.06),.095),('Lg',(.128,.03,.095),(.1,-1,0),(.142,-.03,.085),.075)):
        if not bare and not os.path.exists(name+'c.npz'):continue
        w,d,b=(np.array(q,float) for q in(w,d,ball));d/=np.linalg.norm(d)
        i0=np.maximum(((b-R-lo)/h).astype(int),0);i1=np.minimum(((b+R-lo)/h).astype(int)+1,n);sl=tuple(slice(a,z) for a,z in zip(i0,i1));s=M[sl]
        X,Y,Z=np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij');P=np.stack([X,Y,Z],-1);side=(P-w)@d;rr=R-np.linalg.norm(P-b,axis=-1);on=(side>-band/2)&(rr>0);body=np.full(s.shape,5.);ease=1.
        if name=='Rg':   # the thigh behind the hand stays: a smooth sheet fitted round the gap
            t=np.load('thigh.npz');q=P-t['c'];u=q@t['U'];y=q[...,1];r=q@t['D']-np.stack([np.ones_like(u),u,y,u*u,u*y,y*y,u**3,u*u*y,u*y*y,y**3],-1)@t['q'];on&=r>-.004;body=np.clip(r/h,-5,5);ease=np.clip((r+.001)/.005,0,1)
        p=None if bare else np.load(name+'c.npz');U=np.full(s.shape,5.,'f4') if bare else field(p['v'].astype(float),p['f'],lo+i0*h,i1-i0,h)
        a=np.clip(side/band+.5,0,1);a=a*a*(3-2*a);mix=s*(1-a)+U*a
        if name=='Rg':mix=np.where((r<.004)&(U>4),5,mix)
        M[sl]=np.where(on,np.minimum(mix,s*(1-ease)+body*ease) if name=='Rg' else mix,np.minimum(s,np.where(side>0,U,5)))
        if name=='Rg':
            from scipy.ndimage import gaussian_filter as G
            q=M[sl];w8=np.clip((.007-abs(r))/.003,0,1)*np.clip((U-3)/2,0,1)*np.clip(rr/.02,0,1);w8=G(w8.astype('f4'),2);M[sl]=q*(1-w8)+G(q,.0035/h)*w8
    return M.astype('f4')
