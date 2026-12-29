"""shade.py in out : how much sky each point of the stone sees (120 rays), into the paleness `t`: hollows, the furrow between her and the trunk, under chin and arms"""
import sys,numpy as np,trimesh,igl
z=np.load(sys.argv[1]);v,f,t=z['v'].astype(float),z['f'],z['t'].astype(float)
import scipy.sparse as ss
from scipy.spatial import cKDTree as KD
m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);rg=np.random.default_rng(1)
k=rg.permutation(len(v))[:90000];RT=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);s=np.zeros(len(k));W=0
for i in range(120):
    u=(i+.5)/120;p=i*2.39996;a=np.sqrt(u);d=np.array([a*np.cos(p),a*np.sin(p),np.sqrt(1-u)])   # weighted by the cosine
    e=np.cross(n[k],np.where(abs(n[k][:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]));e/=np.linalg.norm(e,axis=1)[:,None];b=np.cross(n[k],e);D=e*d[0]+b*d[1]+n[k]*d[2];w=np.where(D[:,1]>0,1.,.55)
    s+=w*~RT.intersects_any(v[k]+n[k]*.003,D);W=W+w
a=s/W;d,j=KD(v[k]).query(v,k=4,workers=-1);g=1/(d+1e-4);A=(a[j]*g).sum(1)/g.sum(1);print('sky',np.percentile(A,[2,25,50,75,98]).round(2))
K=float(sys.argv[3]) if len(sys.argv)>3 else .62   # less for a figure in open light
q=1.04-K+K*A.clip(0,1)**.8;np.savez(sys.argv[2],v=z['v'],f=f,t=(t*q/np.median(q)).clip(.30,1.18).astype('f4'))
