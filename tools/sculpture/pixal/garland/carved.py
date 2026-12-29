"""carved.py : the face of a really carved marble head (Hiram Powers, Greek Slave, Smithsonian scan, CC0) laid on the fitted head's place. o/carved.npz"""
import sys,numpy as np,trimesh;from scipy.spatial import cKDTree as KD;from scipy.spatial.transform import Rotation as Ro
z=np.load('dl/slave.npz');v,f=z['v'].astype(float),z['f'];k=(v[:,1]>.56)&(v[:,0]<.1);f=f[k[f].all(1)];u=np.unique(f);r=-np.ones(len(v),int);r[u]=range(len(u));v,f=v[u],r[f]
c=v[v[:,1]>.66].mean(0);sv=v-c
A=np.load('o/rest.npz');a=A['v'];fc=a[(a[:,2]>.085)&(a[:,1]>.602)&(a[:,1]<.755)&(np.abs(a[:,0])<.062)];O=np.array([0,.68,.07]);p=fc-O;t=KD(sv);best=None
sn=trimesh.Trimesh(sv,f,process=False).vertex_normals
P=np.load('o/slave-view.npy');M=np.linalg.inv(P[:,:3]);o=-M@P[:,3];I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,f,process=False),scale_to_box=False)
B=[]
for px in((328,402),(505,387),(428,518),(428,566),(425,645)): # eyes, nose tip, lips, chin, read in the scan seen from its front
    d=M@np.array([*px,1.]);d/=np.linalg.norm(d);B.append(I.intersects_location([o],[d],multiple_hits=False)[0][0]-c)
zat=lambda y:np.interp(y,A['ys'],np.nan_to_num(A['z'],nan=.13));Q=np.array(B);P_=np.array([[-.0305,.694,.128],[.0305,.694,.128],[0,.6595,.1691],[0,.6295,.153],[0,.606,zat(.606)]])-O
def fit(P,Q,w):
    w=w/w.sum();pm,qm=w@P,w@Q;U,S,V=np.linalg.svd(((Q-qm)*w[:,None]).T@(P-pm));D=np.diag([1,1,np.sign(np.linalg.det(U@V))]);R=U@D@V;s=(S*np.diag(D)).sum()/(w@((P-pm)**2).sum(1));return R,s,qm-s*R@pm
R,s,T=fit(P_,Q,np.ones(5));print('marks off mm',(np.linalg.norm((P_@R.T)*s+T-Q,axis=1)/s*1000).round(1),'scale',s)
best=(0,R,s,T,0,0)
e,R,s,T,yaw,pit=best;print('gap mm',e*1000,'scale',s,yaw,pit,'forward',R[:,2].round(2))
L=(sv-T)@R/s+O+[0,0,.005];np.savez('o/carved-local.npz',v=L,f=f)
x=np.load('o/laid.npz')['x'];V=Ro.from_rotvec(x[:3]).apply((L-[0,.66,.08])*x[6])+x[3:6];np.savez('o/carved.npz',v=V,f=f);print(V.min(0),V.max(0))
