"""amap.py mesh.npz out.npz [N] -- position, normal, sky share of a mesh in the photograph's own frame (A.png, 1536)"""
import sys,json,numpy as np,trimesh
N=int(sys.argv[3]) if len(sys.argv)>3 else 768;d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];D=3.
k=json.load(open('al-D.json'))['mother'][1:];R=trimesh.transformations.euler_matrix(*np.radians(k[:3]),'sxyz')[:3,:3]
u,w=np.meshgrid((np.arange(N)+.5)/N*2-1,1-(np.arange(N)+.5)/N*2);q=np.stack([u.ravel()*.5/.92/D,w.ravel()*.5/.92/D,-np.ones(N*N)],1)@R;q/=np.linalg.norm(q,axis=1,keepdims=True)
o=(np.array([0,0,D])-[k[3],k[4],0])/k[5]@R
m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);l,r,t=I.intersects_location(np.tile(o,(N*N,1)),q,multiple_hits=False)
b=trimesh.triangles.points_to_barycentric(v[f[t]],l);n=(m.vertex_normals[f[t]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)
P=np.full((N*N,3),np.nan,'f4');Q=P.copy();P[r]=l;Q[r]=n@R.T   # normals in camera axes
np.savez(sys.argv[2],p=P.reshape(N,N,3),n=Q.reshape(N,N,3),o=o,R=R)
