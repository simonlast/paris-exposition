import sys,numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import trimesh
def field(v,f,h=.0016,pad=.02,band=3):
    m=trimesh.Trimesh(v,f,process=False);n=np.asarray(m.vertex_normals)
    lo=v.min(0)-pad;N=np.ceil((v.max(0)+pad-lo)/h).astype(int)
    t=cKDTree(v);occ=np.zeros(N,bool);i=np.round((v-lo)/h).astype(int);occ[tuple(i.T)]=1
    near=nd.binary_dilation(occ,iterations=band);g=np.argwhere(near);F=np.full(N,9.,np.float32)
    p=g*h+lo;d,k=t.query(p,k=4,workers=2)
    w=1/(d+1e-5);s=((p[:,None]-v[k])*n[k]).sum(-1);s=(s*w).sum(1)/w.sum(1);F[near]=np.clip(s,-band*h,band*h)
    out=~near;lab,c=nd.label(out);o=lab==lab[0,0,0];F[out]=np.where(o,band*h,-band*h)[out];return F,lo,h
def mesh(F,lo,h,out):
    v,f,_,_=marching_cubes(F,0);v=v*h+lo;m=trimesh.Trimesh(v,f[:,::-1],process=False)
    if m.volume<0:m.invert()
    c=max(m.split(only_watertight=False),key=lambda q:len(q.faces));print(out,c.is_watertight,len(c.faces),c.volume.round(4));return np.asarray(c.vertices),np.asarray(c.faces)
S=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
