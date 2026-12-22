"""thigh height field under her right hand, saved for asm.py; and his fist's place"""
import numpy as np,trimesh
from scipy.spatial import cKDTree
d=np.load('Gm.npz');v=d['v'].astype(float);n=trimesh.Trimesh(v,d['f'],process=False).vertex_normals
c=np.array([-.055,.01,.055]);t=np.load('taken.npy');near=np.linalg.norm(v-c,axis=1)<.12;hand=cKDTree(v[t]).query(v,distance_upper_bound=.008)[0]<.008
D=np.array([-.94,0,.34]);D/=np.linalg.norm(D);U=np.array([D[2],0,-D[0]]);A=lambda u,y:np.stack([np.ones_like(u),u,y,u*u,u*y,y*y,u**3,u*u*y,u*y*y,y**3],1)
s=near&~hand&(n@D>.45)&(v[:,1]<.09);h=(v-c)@D;u=(v-c)@U;y=v[:,1]-c[1];w=s.copy()
for _ in range(12):
    q=np.linalg.lstsq(A(u[w],y[w]),h[w],rcond=None)[0];r=h-A(u,y)@q;w=s&(abs(r)<max(.0025,np.quantile(abs(r[s]),.6)))
np.savez('thigh.npz',c=c,D=D,U=U,q=q)
