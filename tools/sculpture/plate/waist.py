"""Calms the torn waist at the back and lays one rolled edge of cloth across it, as on the front. Inferred: no plate shows this side."""
from fill import *
from soften import soften
sys.path.insert(0,'.')
from handlib import seg,smin
from weldn import field
from skimage.measure import marching_cubes
import trimesh
d=np.load('kc.npz');M=man(d['v'],d['f']);print(M.num_tri(),flush=True)
M=fill(M,180,5,(0,0,0),.3,[(172,190),(190,182),(232,200),(262,240),(318,243),(322,285),(300,292),(262,278),(225,288),(200,266),(172,250)],grow=3,deep=.03,N=400)
def back_at(a,b):
    g=M.to_mesh();S=Scan(np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts));o,q,R=ortho(180,5,np.array([0.,0,0]),.3,500);i=int(b)*500+int(a);return S.cast(o[i:i+1],q[i:i+1])[2][0]
for a,b,r,sg in((292,474,.058,4.5),(292,474,.058,4.5),(292,480,.058,4.5),(292,440,.045,4),(210,190,.04,4),(210,190,.03,4)): M=soften(M,back_at(a,b),r,sg)
g=M.to_mesh();V=np.asarray(g.vert_properties)[:,:3].astype(float);F=np.asarray(g.tri_verts);S=Scan(V,F);N=500;o,q,R=ortho(180,5,np.array([0.,0,0]),.3,N)
from scipy.interpolate import CubicSpline
px=np.array([(146,236),(172,250),(205,268),(235,280),(272,281),(308,284),(334,276)],float);t=np.linspace(0,1,len(px));p=CubicSpline(t,px)(np.linspace(0,1,40)).round(1);P=[]
for a,b in p:
    i=int(b)*N+int(a);h,_,x=S.cast(o[i:i+1],q[i:i+1])
    if h[0]>=0: P.append(x[0]+q[0]*.0045)
P=np.array(P);k=np.exp(-np.linspace(-1,1,9)**2*2);k/=k.sum();P=np.stack([np.convolve(np.pad(P[:,j],4,'edge'),k,'valid') for j in range(3)],1);print(len(P),P[[0,-1]].round(3))
R_=.0095*np.clip(np.sin(np.linspace(0,np.pi,len(P)))*2.2,.25,1);LO,HI=P.min(0)-.03,P.max(0)+.03;D,X,Y,Z,h=field(V,F,LO,HI,h=.0013,reach=.012,N=2500000);G=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1).astype('f4');T=np.full(D.shape,.03,'f4')
for i in range(len(P)-1):
    lo=np.minimum(P[i],P[i+1])-.02;hi=np.maximum(P[i],P[i+1])+.02;s_=tuple(slice(*np.searchsorted(A,[lo[j],hi[j]])) for j,A in enumerate((X,Y,Z)));T[s_]=np.minimum(T[s_],seg(G[s_],P[i],P[i+1],R_[i],R_[i+1]))
D=smin(D,nd.gaussian_filter(T,1.),.009);v,t,_,_=marching_cubes(np.pad(D,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];B=m3.Manifold()
for c in trimesh.Trimesh(v,t).split(only_watertight=True):
    if len(c.faces)<1500: continue
    if c.volume<0:c.invert()
    B=B+man(c.vertices,c.faces)
bx=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());M=(M-bx)+(B^big);M=max(M.decompose(),key=lambda k:k.volume())
g=M.to_mesh();np.savez('kd.npz',v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts));print(M.status(),M.num_tri())
