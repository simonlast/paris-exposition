"""signed distance (cm) of the full-size head scan on a 0.7 mm grid, in the head's own axes"""
import numpy as np,trimesh,scipy.ndimage as nd
from scipy.spatial import cKDTree
z=np.load('c/frame.npz');R,o=z['R'],z['o'];s=np.load('slave.npz')   # whole coarse scan closes the neck
c=np.load('c/headH.npz');v,f=c['v']*100,c['f'];n=trimesh.Trimesh(v,f,process=False).vertex_normals
w=((s['v']-o)@R)*100;H=.07;lo=np.array([-10.5,-13,-15.6]);sh=np.array([300,414,420]);hi=lo+sh*H
g=[lo[i]+(np.arange(sh[i])+.5)*H for i in range(3)]
A,B=np.meshgrid(g[0],g[1],indexing='ij');vv=np.vstack([w]);M=trimesh.Trimesh(vv,s['f'],process=False)
I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);q=np.c_[A.ravel()+1e-4,B.ravel()+1e-4,np.full(A.size,-60.)]
l,r,t=I.intersects_location(q,np.tile([0,0,1.],(len(q),1)));sg=np.sign(M.face_normals[t][:,2])
ins=np.zeros(sh,'i2');k=np.clip(((l[:,2]-lo[2])/H).round().astype(int),0,sh[2]);D=np.zeros((A.size,sh[2]+1),'i2');np.add.at(D,(r,k),-sg.astype('i2'));ins=(np.cumsum(D,1)[:,:-1]>0).reshape(sh)
F=(nd.distance_transform_edt(~ins)-nd.distance_transform_edt(ins)).astype('f4')*H
band=np.abs(F)<.45;ix=np.argwhere(band);p=lo+(ix+.5)*H
ok=p[:,1]>-12;d,j=cKDTree(v).query(p,k=1,workers=4);e=((p-v[j])*n[j]).sum(1);far=np.abs(e)<.5*d;e=np.where(far,np.sign(e)*d,e);use=(d<.45)
F[tuple(ix[use].T)]=e[use];np.savez('h/F0.npz',F=F,lo=lo,h=H);print(F.shape,band.mean(),use.mean())
