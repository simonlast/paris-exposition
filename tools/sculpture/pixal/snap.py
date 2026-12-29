"""snap.py : what the 3 mm grid took from the carved marble comes back. Vertices near its skin lie on it again, finer mesh there"""
import numpy as np,trimesh,igl
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def snap(v,f,bv,bf,where,weight,far=.0042,cos=.45):
    """where(p) -> which points take part; weight(p) -> how much, 0 at the edge of the part"""
    v,f=trimesh.remesh.subdivide(v,f,face_index=np.where(where(v[f].mean(1)))[0])[:2];bv=np.asfortranarray(bv.astype(float));bf=np.asfortranarray(bf.astype('i8'));k=np.where(where(v))[0]
    d,j,c=igl.point_mesh_squared_distance(np.asfortranarray(v[k]),bv,bf)[:3];m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals)[k];nb=trimesh.Trimesh(bv,bf,process=False).face_normals[j]
    w=sm((far-np.sqrt(d))/.002)*sm(((n*nb).sum(1)-cos)/.3)*weight(v[k]);q=np.zeros(len(v));q[k]=w;E=m.edges_unique;a_,b_=np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]];g=np.maximum(np.bincount(a_,minlength=len(v)),1)
    for _ in range(3):q=np.minimum(q,np.bincount(a_,q[b_],len(v))/g)
    v=v.copy();v[k]+=(c-v[k])*q[k][:,None];print('snap',len(k),q[k].mean().round(2));return v,f
