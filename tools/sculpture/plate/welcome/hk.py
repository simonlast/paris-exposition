import sys;sys.path.insert(0,"..")
import numpy as np,trimesh,manifold3d as m3
from handlib import seg,smin,finger
from weldn import field
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from at import at,ray,O,P_
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,"f4"),np.asarray(F,"u4")))
def prism(poly,d0,d1): return m3.Manifold.hull_points([at(u,v,d).tolist() for u,v in poly for d in(d0,d1)])
from rl import Scan
def hand(P,arm,wrist,pw,rows,rad,thumb,tr,pr=.0085,heel=()):
    p=None
    for i,r in enumerate(rows):
        s=seg(P,wrist+(rows[i][0]-np.mean([k[0] for k in rows],0))*.45,r[0],pw,pr);p=s if p is None else smin(p,s,.007)
    f=smin(seg(P,arm[0],arm[1],arm[2],arm[3]),seg(P,arm[1],wrist,arm[3],pw*1.15),.004);
    for a,b,c,d in heel: p=smin(p,seg(P,a,b,c,d),.010)
    f=smin(f,p,.014);fs=None
    for r,(a,b) in zip(rows,rad):
        s=finger(P,r,a,b);fs=s if fs is None else smin(fs,s,.0010)
    f=smin(f,fs,.004);t=None
    for i in range(len(thumb)-1):
        s=seg(P,thumb[i],thumb[i+1],tr[i],tr[i+1]);t=s if t is None else smin(t,s,.002)
    return smin(f,t,.006)
def put(M,cut,fn,pts,joint,k=.008,h=.0012,pad=.024,sig=5,groove=None):
    A=(M-cut).to_mesh();LO,HI=pts.min(0)-pad,pts.max(0)+pad
    D,X,Y,Z,h=field(np.asarray(A.vert_properties)[:,:3].astype(float),np.asarray(A.tri_verts),LO,HI,h=h,reach=.012,N=900000)
    G=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1);H=np.concatenate([fn(g[None])for g in G],0) if fn else np.full(D.shape,.03);F=smin(D,np.minimum(nd.gaussian_filter(H,.8),.03),k) if fn else D
    d=np.linalg.norm(G-joint[0],axis=-1);w=np.clip((joint[1]-d)/(joint[1]*.45),0,1);w=w*w*(3-2*w);S=nd.gaussian_filter(np.clip(F,-.012,.012),sig);F=F+(S-F)*w
    if groove: Q=np.concatenate([groove(g[None])for g in G],0);F=-smin(-F,np.minimum(Q,.03),.0022)
    v,t,_,_=marching_cubes(np.pad(F,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];B=m3.Manifold()
    for c in trimesh.Trimesh(v,t).split(only_watertight=True):
        if len(c.faces)<1500: continue
        if c.volume<0:c.invert()
        B=B+man(c.vertices,c.faces)
    box=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());return (M-cut-box)+(B^big)
A=lambda l:[at(*p) for p in l]
al=lambda *g:np.array([p for l in g for p in l])
