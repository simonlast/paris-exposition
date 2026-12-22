"""Turn a heap of thin crossing leaves into one carved mass: gaps narrower than a chisel are filled, so
the light copy keeps clean leaves instead of splinters."""
import sys;sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture')
import numpy as np,trimesh,manifold3d as m3,pack,trimesh.remesh as rm
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
u=np.load('U.npz');t=max(trimesh.Trimesh(u['v'],u['f'],process=False).split(only_watertight=False),key=lambda c:len(c.faces));V,F=t.vertices,t.faces
h=.003;OPEN=.0031;SOFT=.0024;r=float(sys.argv[1]) if len(sys.argv)>1 else .011
import pickle
P=pickle.load(open('parts.pkl','rb'));lv=np.vstack([np.asarray(q[1]) for q in P if q[0]=='leaf']);lo,hi=lv.min(0)-.05,lv.max(0)+.05;print('leaves',lo.round(2),hi.round(2))
X,Y,Z=[np.arange(a,b,h) for a,b in zip(lo,hi)];gx,gy=np.meshgrid(X,Y,indexing='ij');o=np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,2.)]+1e-5
I=trimesh.ray.ray_pyembree.RayMeshIntersector(t,scale_to_box=False);p,ri,ti=I.intersects_location(o,np.tile([0,0,-1.],(gx.size,1)),multiple_hits=True)
s=np.where(t.face_normals[ti][:,2]>0,1,-1);K=np.zeros((gx.size,len(Z)+1),np.int16);np.add.at(K,(ri,np.clip(np.ceil((p[:,2]-Z[0])/h),0,len(Z)).astype(int)),s);occ=(np.cumsum(K[:,::-1],1)[:,::-1][:,1:]>0).reshape(len(X),len(Y),len(Z))
# closing by a ball, but only near leaves, so her head and hands stay clear
C=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1).reshape(-1,3);near=cKDTree(lv[::7]).query(C,distance_upper_bound=.02,workers=-1)[0].reshape(occ.shape)<.02
b=cKDTree(np.asarray(np.load('Fh.npz')['v'][:10]));D=nd.distance_transform_edt(~occ)*h;big=D<=r;E=nd.distance_transform_edt(big)*h;cl=(E>r+h*.3)|occ;cl&=near;cl=nd.distance_transform_edt(cl)*h>OPEN;cl=nd.distance_transform_edt(~cl)*h<=OPEN;sd=nd.gaussian_filter(np.where(cl,nd.distance_transform_edt(cl),-nd.distance_transform_edt(~cl))*h,SOFT/h)
ap=cl.copy();air,_n=nd.label(~cl);out=air==air[0,0,0];cl=~out;sd=np.where(cl&~ap,np.maximum(sd,.004),sd)
lab,n=nd.label(sd>-.0008);sz=np.bincount(lab.ravel());sz[0]=0;sd=np.where(lab==sz.argmax(),sd,np.minimum(sd,-.002))
v,f,_,_=marching_cubes(sd,-.0008);v=v*h+lo+[0,0,h/2];m=trimesh.Trimesh(v,f);m.invert() if m.volume<0 else 0;print('mass',len(m.faces),m.is_watertight)
np.savez('mass.npz',v=m.vertices,f=m.faces)
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
N=np.load('N.npz');W=man(N['v'],N['f'])+man(m.vertices,m.faces);g=W.to_mesh();v,f=np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts);print(W.status(),len(f))
t=max(trimesh.Trimesh(v,f,process=False).split(only_watertight=False),key=lambda c:len(c.faces));np.savez('U2.npz',v=t.vertices,f=t.faces)
v,f=rm.subdivide_to_size(t.vertices,t.faces,.012,max_iter=8);t=trimesh.Trimesh(v,f,process=True);v,f=np.asarray(t.vertices),np.asarray(t.faces)
# keep the finished surface's own directions away from the leaves
J=np.load('J.npz');v=v-[0,v[:,1].min(),0];n=np.array(pack.normals(v,f));d,i=cKDTree(J['v']).query(v,workers=-1);far=cKDTree(lv[::3]-[0,u['v'][:,1].min(),0]).query(v,distance_upper_bound=.012)[0]>.012;k=far&(d<.004);n[k]=J['n'][i[k]]
np.savez('J2.npz',v=v.astype('f4'),f=f.astype('i4'),n=n.astype('f4'),up=1);print('J2',len(f),v.min(0),v.max(0))
