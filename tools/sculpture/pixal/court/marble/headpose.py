"""headpose.py : the marble's own head brought into the pose of the head that was laid on both plates (faces matched point by point), o/head.npz"""
import numpy as np,trimesh;from scipy.spatial import cKDTree as KD;from scipy.spatial.transform import Rotation as Ro
z=np.load('o/slave.npz');v0,f=z['v'].astype(float),z['f'];q=np.load('o/laid.npz');X=q['x'];R=Ro.from_rotvec(X[:3]).as_matrix();L=(q['v']-X[3:6])@R/X[6]+[0,.648,.08]
face=L[(L[:,2]>.075)&(L[:,1]>.585)&(L[:,1]<.745)];use=np.zeros(len(v0),bool);use[f]=1;H=v0[use&(v0[:,1]>1.40)]
best=None
for yaw in(15,26,37):
  for roll in(-15,0,15):
    r=Ro.from_euler('zxy',[roll,0,yaw],degrees=True).as_matrix();s=1.;n=np.array([.024,-.031,.155]);n=Ro.from_euler('y',26,degrees=True).inv().apply(n)+[0,1.555,.055];t=np.array([0,.647,.169])-r@n
    for i in range(60):
        P=H@r.T*s+t;d,k=KD(P).query(face);w=d<np.quantile(d,.8);a,b=H[k[w]],face[w];ma,mb=a.mean(0),b.mean(0);U,S,Vt=np.linalg.svd((b-mb).T@(a-ma));D=np.diag([1,1,np.linalg.det(U@Vt)]);r=U@D@Vt;s=np.clip((S*np.diag(D)).sum()/((a-ma)**2).sum(),.85,1.15);t=mb-s*r@ma
    e=d[w].mean()
    if best is None or e<best[0]:best=(e,r,s,t,yaw,roll)
e,r,s,t,*o=best;print('err',e,'scale',s,o,Ro.from_matrix(r).as_euler('zxy',degrees=True).round(1))
l=v0@r.T*s+t;l=(l-[0,.565,.08])*1.20+[0,.578,.084];w=((l-[0,.648,.08])*X[6])@R.T+X[3:6];k=(v0[:,1]>1.36)&use;F=f[k[f].all(1)];np.savez('o/head.npz',v=w,f=F);np.savez('o/headl.npz',v=l,f=F)
