"""Close torn or folded skin at chosen spots, and leave the rest alone.

  python heal.py in.npz out.npz --at x,z,height,facing,base x,y,z,reach,close,soft ...

A spot is a point in the scene, the radius it reaches, how wide a slit to close
(metres) and how soft to make it (cells of 2.5 mm). Bending a cast to a
photograph can crumple the skin where two limbs meet; this mends it. The result
is one closed skin in the same frame.
"""
import sys,numpy as np,trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
at=sys.argv.index('--at');A=[float(q) for q in sys.argv[at+1].split(',')]
d=np.load(sys.argv[1]);v=d['v'].astype(float);f=d['f'];h=.0025
s=np.radians(A[3]);turn=np.array([[np.cos(s),0,np.sin(s)],[0,1,0],[-np.sin(s),0,np.cos(s)]]);foot=np.array([A[0],A[4],A[1]])
foot_=v[v[:,1]<v[:,1].min()+.03*np.ptp(v[:,1])];mid=(foot_.min(0)+foot_.max(0))/2
v=(v-[mid[0],v[:,1].min(),mid[2]])*A[2]/np.ptp(v[:,1])
lo=v.min(0)-6*h;n=np.ceil((v.max(0)-lo)/h).astype(int)+6
I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,f,process=False),scale_to_box=False)
def solid(ax):
    o=[k for k in range(3) if k!=ax];a,b=np.meshgrid(np.arange(n[o[0]]),np.arange(n[o[1]]),indexing='ij')
    O=np.zeros((a.size,3));O[:,ax]=lo[ax]-.1;O[:,o[0]]=lo[o[0]]+a.ravel()*h+1.3e-5;O[:,o[1]]=lo[o[1]]+b.ravel()*h+1.7e-5
    D=np.zeros(3);D[ax]=1;loc,ri,_=I.intersects_location(O,np.tile(D,(len(O),1)),multiple_hits=True)
    c=np.zeros((n[ax],a.size),np.int16);np.add.at(c,(np.ceil((loc[:,ax]-lo[ax])/h).astype(int).clip(0,n[ax]-1),ri),1)
    return np.moveaxis((np.cumsum(c,0)%2==1).reshape(n[ax],n[o[0]],n[o[1]]),0,ax)
B=np.sum([solid(k) for k in range(3)],0)>=2
from scipy.spatial import cKDTree
band=np.argwhere(nd.binary_dilation(B,iterations=5)&~nd.binary_erosion(B,iterations=5));pt=band*h+lo
sm=trimesh.Trimesh(v,f,process=False);vn=sm.vertex_normals
dd,ii=cKDTree(v).query(pt,k=3,workers=4);wt=1/(dd+1e-5)**2;wt/=wt.sum(1,keepdims=True)
sd=(((pt[:,None]-v[ii])*vn[ii]).sum(2)*wt).sum(1)/h
if np.mean(np.sign(sd)==np.where(B[tuple(band.T)],-1,1))<.5: sd=-sd
b0=B[tuple(band.T)];sd=np.where(b0,np.minimum(sd,.7),np.maximum(sd,-.7)) # the count decides beyond a cell
F=np.where(B,5,-5).astype('f4');F[tuple(band.T)]=np.clip(-sd,-5,5);F=nd.gaussian_filter(F,.7)
for spot in sys.argv[at+2:]:
    x,y,z,R,r,sig=(float(q) for q in spot.split(','))
    k=(np.array([x,y,z])-foot)@turn;c=((k-lo)/h).astype(int);m=int(R/h)+8
    sl=tuple(slice(max(q-m,0),min(q+m,N)) for q,N in zip(c,n));b=B[sl];r=r/h
    C=nd.distance_transform_edt(nd.distance_transform_edt(~b)<=r)>r;C|=b
    D=np.where(C,nd.distance_transform_edt(C)-.5,.5-nd.distance_transform_edt(~C)).clip(-8,8);g=nd.gaussian_filter(D.astype('f4'),sig)
    P=np.ogrid[sl];dist=np.sqrt(sum((p-q)**2 for p,q in zip(P,c)))*h;w=np.clip((R-dist)/(R*.4),0,1);w=w*w*(3-2*w)
    print('filled',int((C&~b).sum()));F[sl]=F[sl]*(1-w)+g*w
q,t,_,_=marching_cubes(F,0);q=q*h+lo;t=t[:,::-1]
M=trimesh.Trimesh(q,t,process=False);P=M.split(only_watertight=False);M=max(P,key=lambda p:len(p.faces));print(len(M.faces),M.is_watertight,round(M.volume,4))
if M.volume<0:M.invert()
np.savez(sys.argv[2],v=M.vertices.astype('f4'),f=M.faces.astype('i4'),up=1)
