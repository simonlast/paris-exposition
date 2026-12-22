"""wrap.py -- a sound solid from a cracked or double skin: swell the points by d, keep only what the outside air can reach, shrink back by d.
wrap(points, lo, n, h, d) -> distance in cells, negative inside. Closes any crack narrower than 2 d.
With core, a point that must be inside, wider leaks are found (the narrowest place on the easiest way out) and stopped, and their places printed."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
def wrap(v,lo,n,h,d,band=6,core=None):
    if core is not None:v=np.vstack([v,plug(v,lo,n,h,d,core)])
    k=int(np.ceil(d/h))+3;I=((v-lo)/h).round().astype(int);ok=((I>=0)&(I<n)).all(1);B=np.zeros(n,bool);B[tuple(I[ok].T)]=1
    N=nd.binary_dilation(B,nd.generate_binary_structure(3,2),iterations=k);q=np.argwhere(N);u=np.full(n,k*h,'f4')
    u[N]=cKDTree(v).query(q*h+lo,workers=4,distance_upper_bound=k*h*1.8)[0].clip(0,k*h)
    air=u>d;L,_=nd.label(air);keep=L==L[0,-1,0]
    if core is not None and keep[tuple(((np.array(core)-lo)/h).astype(int))]:raise SystemExit("air still reaches the inside: use a larger d")
    u[air&~keep]=0  # trapped air becomes solid
    p,_,_,_=marching_cubes(u,d);p=p*h+lo;S=~keep;e=nd.distance_transform_edt(S);near=S&(e<=band+d/h+1);F=np.where(S,-band,band).astype('f4')
    F[near]=(d-cKDTree(p).query(np.argwhere(near)*h+lo,workers=4)[0])/h;o=~S&N;F[o]=u[o]/h
    return F.clip(-band,band)

def plug(v,lo,n,h,d,core):
    from skimage.graph import route_through_array
    H=h;n=np.ceil(np.array(n)*h/H).astype(int);I=((v-lo)/H).round().astype(int);I=I[((I>=0)&(I<n)).all(1)];B=np.zeros(n,bool);B[tuple(I.T)]=1;e=nd.distance_transform_edt(~B)*H;c=tuple(((np.array(core)-lo)/H).astype(int));out=[np.zeros((0,3))]
    for _ in range(60):
        L,_n=nd.label(e>d)
        if L[c]!=L[0,-1,0]:return np.vstack(out)
        p,_c=route_through_array(np.where(e>d,1/np.maximum(e,1e-3)**3,1e12),c,(0,n[1]-1,0),fully_connected=False);p=np.array(p);t=e[tuple(p.T)];w=p[t.argmin()];r=t.min()/H+1
        R=int(np.ceil(r));o=np.stack(np.meshgrid(*[np.arange(-R,R+1)]*3,indexing='ij'),-1).reshape(-1,3);K=w+o[(o*o).sum(1)<=r*r];K=K[((K>=0)&(K<n)).all(1)];e[tuple(K.T)]=0;q=K*H+lo;out.append((q[:,None]+np.random.default_rng(0).uniform(-.5,.5,(1,8,3))*H).reshape(-1,3));print('leak',(w*H+lo).round(3),'half width',t.min().round(4),flush=True)
    raise SystemExit('still leaking')
