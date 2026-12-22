"""beside.py mesh.npz camera.npy cut.png out.jpg -- the photograph and the shape side by side, from the photographer's own place."""
import sys,numpy as np,cv2,trimesh
d=np.load(sys.argv[1]);v=d['v'].astype(float);f=d['f'];y,t,D,s,cx,cy=np.load(sys.argv[2]);N=1100;k=N/256
m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
c,q=np.cos(y),np.sin(y);Ry=np.array([[c,0,-q],[0,1,0],[q,0,c]]);Rx=np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]]);R=Rx@Ry
X,Y=np.meshgrid((np.arange(N)+.5)/k,(np.arange(N)+.5)/k);r=np.stack([(X-cx)/s/D,-(Y-cy)/s/D,-np.ones_like(X)],-1).reshape(-1,3)@R;o=np.array([0,0,D])@R
r/=np.linalg.norm(r,axis=1)[:,None];loc,ri,ti=I.intersects_location(np.tile(o,(len(r),1)),r,multiple_hits=False);vn=m.vertex_normals;bc=trimesh.triangles.points_to_barycentric(v[f[ti]],loc);n=(vn[f[ti]]*bc[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None]
L=np.array([.75,.6,.1])@R;L/=np.linalg.norm(L);S=I.intersects_any(loc+n*1e-3,np.tile(L,(len(loc),1)));g=(.45+.2*n@(np.array([-.2,.5,.8])@R)+.55*np.where(S,0,(n@L).clip(0,1)))*235
im=np.full(N*N,40.);im[ri]=g;im=im.reshape(N,N).clip(0,255).astype('u1');a=cv2.imread(sys.argv[3],-1);a=np.where(a[...,3:]>127,a[...,:3],40).astype('u1');a=cv2.resize(a,(N,N),interpolation=3)
w=slice(int(N*.3),int(N*.7));cv2.imwrite(sys.argv[4],np.hstack([a[:,w],np.dstack([im]*3)[:,w]]))
