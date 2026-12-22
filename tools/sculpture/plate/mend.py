import sys;sys.path.insert(0,'/home/user/py')
import numpy as np,trimesh
from scipy import sparse
from rl import Scan,ortho
d=np.load('wo.npz');v,f=d['v'].astype(float),d['f'];n=d['n'].astype(float)
e=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);A=sparse.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(v),)*2);A=A+A.T;A=sparse.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
sc=Scan(v,f);g=np.zeros(len(v))
for a,el in((-45,0),(-38,4)):       # what the plate saw, a little to either side
    r=np.radians([a,el]);q=np.array([np.sin(r[0])*np.cos(r[1]),np.sin(r[1]),np.cos(r[0])*np.cos(r[1])]);o=v+n*.0025;t=sc.I.intersects_any(o,np.tile(q,(len(v),1)));g=np.maximum(g,np.where(t,0,np.clip((n@q-.05)/.3,0,1)))
for k in range(12): g=g*.5+(A@g)*.5
hand=((v[:,1]>.385)|(v[:,1]<-.44));w=(1-g)*np.where(hand,.10,1.)
head=(abs(v[:,0])<.05)&(v[:,1]>.19)&(v[:,1]<.32)&(v[:,2]<.09);face=head&(n[:,2]>-.2);w[face]*=.05
if len(sys.argv)>1: w*=float(sys.argv[1])
np.save('seen.npy',g);p=v.copy()
for k in range(260): p=p+(w*(.63 if k%2==0 else -.50))[:,None]*(A@p-p)
for k in range(40): p=p+(w*.5)[:,None]*(A@p-p)
s=.42*(1-w)*np.where(hand|face,.25,1)
for k in range(14): p=p+(s*(1 if k%2==0 else -.9))[:,None]*(A@p-p)
m=trimesh.Trimesh(p,f,process=False);np.savez('wm.npz',v=p.astype('f4'),f=f,n=np.asarray(m.vertex_normals).astype('f4'),up=1);print('seen',g.mean().round(2),'moved',np.linalg.norm(p-v,axis=1).mean()*2000,'mm')
