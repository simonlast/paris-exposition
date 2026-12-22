"""headroll.py in out -- close the head's skin on a grid, calm the strands into bands, lay a low roll of hair over each ear as in the 1937 photograph"""
import time,sys,numpy as np,trimesh
from scipy.ndimage import gaussian_filter as G
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from sdf import field
from wrap import wrap
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
t0=time.time();d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f']
h=.0009;_q=np.load('Shp.npy');lo=_q.min(0)-.014;hi=_q.max(0)+.014;n=np.ceil((hi-lo)/h).astype(int);F=wrap(np.load('Shp.npy'),lo,n,h,.0016,core=(-.078,.45,.055));print('field',time.time()-t0,flush=True)
g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).astype('f4')
# strands: hair lies above the plane through the hairline and the nape
face=np.array([-.078,.40,.088]);hair=S((g[...,1]-.452-(g[...,2]-.095)*-.12)/.008+.5)
F=F-(G(F,.0009/h)-G(F,.0034/h))*hair*.45
F=F*.4+.6*G(F,.8)
for c in((-.033,.4815,.071),(-.1238,.4815,.0661),(-.126,.452,.0475)):   # stray curls and the top of an ear: shave whatever stands proud
    r=np.sqrt(((g-np.array(c,'f4'))**2).sum(-1));w=S((.0125-r)/.005)
    for _ in range(3):F=F*(1-w)+np.maximum(F,G(F,.0036/h))*w
def bez(p,k=80):
    p=np.array(p);t=np.linspace(0,1,k)[:,None];return (1-t)**3*p[0]+3*t*(1-t)**2*p[1]+3*t*t*(1-t)*p[2]+t**3*p[3]
for P,out in((((-.036,.452,.087),(-.030,.440,.062),(-.036,.434,.036),(-.052,.446,.006)),(1,0,.0)),(((-.110,.449,.090),(-.121,.440,.068),(-.1262,.435,.040),(-.108,.446,.010)),(-1,0,.0))):
    c=bez(P);T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];o=np.array(out,float);N=o-T*(T@o)[:,None];N/=np.linalg.norm(N,axis=1)[:,None];B=np.cross(T,N)
    B*=np.sign(B[:,1:2]);s=np.linspace(0,1,80);H=.0050+.0140*np.sin(np.pi*s)**.7;W=.0040+.0066*np.sin(np.pi*s)**.7
    a=np.maximum(((c.min(0)-.03-lo)/h).astype(int),0);b=np.minimum(((c.max(0)+.03-lo)/h).astype(int),n);sl=tuple(slice(*q) for q in zip(a,b));q=g[sl].reshape(-1,3)
    _,i=cKDTree(c).query(q,workers=4);r=q-c[i];x=(r*N[i]).sum(1)/W[i];y=(r*B[i]).sum(1)/H[i];z=(r*T[i]).sum(1)/.006
    R=np.sqrt(x*x+y*y+z*z*((i==0)|(i==79))+1e-9);D=(R-1)*np.minimum(W[i],H[i])*1.05+.00038*np.cos(y*2*np.pi*2.6)*S(R/.5)*np.sqrt(np.sin(np.pi*s))[i];D=(D/h).reshape(F[sl].shape)
    A=F[sl];k=.0022/h;t=np.clip(.5+.5*(A-D)/k,0,1);F[sl]=A*(1-t)+D*t-k*t*(1-t)
F=G(F,.45);F[-1]=6
from scipy.ndimage import label
I=F<0;L,k=label(I);F[I&(L!=np.bincount(L[I]).argmax())]=1.;O=~(F<0);L,k=label(O);F[O&(L!=L[0,-1,0])]=-1.
print('surface',time.time()-t0,flush=True)
p,q,_,_=marching_cubes(np.pad(F,1,constant_values=9),0);m=trimesh.Trimesh((p-1)*h+lo,q[:,::-1],process=False);m.invert() if m.volume<0 else 0
np.savez(sys.argv[2],v=np.asarray(m.vertices,'f4'),f=m.faces,up=1);print(m.is_watertight,len(m.faces))
