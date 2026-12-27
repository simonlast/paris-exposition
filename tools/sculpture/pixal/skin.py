"""skin.py: oriented points from several shapes -> one closed surface each for her and for him (screened Poisson on a grid)."""
import json,sys,numpy as np,trimesh,cv2,time
from scipy import ndimage as nd, fft as sf
from skimage.measure import marching_cubes
import fitmask as F
def poisson(p,n,w,h=.004,al=4.,it=40,pad=.06,blur=1.2):
    lo=p.min(0)-pad;N=np.array([sf.next_fast_len(int(x),True) for x in np.ceil((np.ptp(p,0)+2*pad)/h)]);q=(p-lo)/h;i0=np.floor(q).astype(int);t=q-i0;V=[np.zeros(N,'f4') for _ in range(3)];S=np.zeros(N,'f4');area=1.
    for c in np.ndindex(2,2,2):
        c=np.array(c);ww=np.prod(np.where(c,t,1-t),1)*w;idx=tuple((i0+c).T);np.add.at(S,idx,ww)
        for k in range(3):np.add.at(V[k],idx,ww*n[:,k])
    # density: every patch of skin counts once however many points fell on it
    D=nd.gaussian_filter(S,2.);D0=np.percentile(D[tuple(i0.T)],50);g=1/np.maximum(D,D0*.15);V=[nd.gaussian_filter(v*g,blur) for v in V];S=S*g
    m=np.sqrt(sum(v**2 for v in V)).max();fr=np.meshgrid(*[2*np.sin(np.pi*sf.fftfreq(N[k])) for k in (0,1)],2*np.sin(np.pi*sf.rfftfreq(N[2])),indexing='ij');k2=sum(f**2 for f in fr).astype('f4')
    b=-sum((np.roll(V[k],-1,k)-np.roll(V[k],1,k))/2 for k in range(3));W=S*al*.05;sig=float(W.mean())+1e-5
    A=lambda x:sf.irfftn(sf.rfftn(x,workers=4)*k2,N,workers=4).astype('f4')+W*x
    M=lambda x:sf.irfftn(sf.rfftn(x,workers=4)/(k2+sig),N,workers=4).astype('f4')
    b=-b*-1;x=np.zeros(N,'f4');r=b-A(x);z=M(r);d=z.copy();rz=(r*z).sum()
    for _ in range(it):
        Ad=A(d);a=rz/(d*Ad).sum();x+=a*d;r-=a*Ad;z=M(r);rn=(r*z).sum();d=z+rn/rz*d;rz=rn
    lev=np.median(nd.map_coordinates(x,q[::7].T,order=1));x=x-lev;s=np.sign(x[0,0,0]);x*=s # outside positive
    l,_=nd.label(x<0);c=np.bincount(l.ravel());c[0]=0;x=np.where((x<0)&(l!=c.argmax()),1e-4,x);v,f,_,_=marching_cubes(x,0);v=v*h+lo;m=trimesh.Trimesh(v,f);return (m if m.volume>0 else trimesh.Trimesh(v,f[:,::-1])),x,lo
def outward(path,n,seed=0,nd_=48,part=None):
    z=np.load(path);v,f=z['v'].astype(float),z['f'];M=trimesh.Trimesh(v,f,process=False);p,t=trimesh.sample.sample_surface(M,n,seed=seed)
    if part is not None:g=part(p);p,t=p[g],t[g]
    N=M.face_normals[t];I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);i=np.arange(nd_)+.5;y=1-2*i/nd_;a=i*2.399963;Dn=np.c_[np.cos(a)*np.sqrt(1-y*y),y,np.sin(a)*np.sqrt(1-y*y)];m=np.zeros((len(p),3));c=np.zeros(len(p))
    for d in Dn:
        s=np.sign(N@d);e=~I.intersects_any(p+N*s[:,None]*.0015+d*.002,np.tile(d,(len(p),1)));m[e]+=d;c+=e
    fl=np.sign((m*N).sum(1));k=(c>=7)&(fl!=0);return p[k],(N*fl[:,None])[k]
