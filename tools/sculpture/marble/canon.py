import sys,numpy as np,torch,trimesh
sys.argv=['x'];import pose as Q
from person import *
from scipy.spatial import cKDTree
who=Q.who;R=torch.load('reg.pt')
c=np.load('c/head-full.npz');v=c['v'].astype('f8');f=c['f'];d=np.load('slave.npz');M=trimesh.Trimesh(d['v'],d['f'],process=False)
hm=d['v'][:,1]>1.42;tr=cKDTree(d['v'][hm]);N=M.vertex_normals[hm];S=d['v'][hm];rng=np.random.default_rng(1);sub=rng.choice(len(v),30000,False)
for i in range(25):   # point to plane
    dd,j=tr.query(v[sub]);g=dd<.004;p=v[sub][g];n=N[j[g]];r=((S[j[g]]-p)*n).sum(1);k=np.abs(r)<np.quantile(np.abs(r),.9);A=np.c_[np.cross(p,n),n][k];x=np.linalg.lstsq(A,r[k],rcond=None)[0]
    from scipy.spatial.transform import Rotation as Ro
    v=Ro.from_rotvec(x[:3]).apply(v)+x[3:]
print('plane miss mm',np.abs(r[k]).mean()*1000)
np.savez('c/head-full.npz',v=v.astype('f4'),f=f)
with torch.no_grad():
    r=turn(R['pose']);t={bone[n]:r[i] for i,n in enumerate(BENDS)};x=[None]*NB
    for j in range(NB):
        q=who.parent[j];x[j]=t.get(j,torch.eye(3)) if q<0 else (x[q]@t[j] if j in t else x[q])
    U=T([[1,0,0],[0,0,1],[0,-1,0]]);A=(U@x[bone['head']]@U.T);vv,b=who.pose(t,R['build'].clamp(0,1));y=turn(R['turn'][None])[0]
    Rh=(y@A).numpy();o=((b[bone['head']]-b[bone['root']])@(y*torch.exp(R['scale'])).T+R['place']).numpy()
np.savez('c/frame.npz',R=Rh,o=o);h=(v-o)@Rh;np.savez('c/headH.npz',v=h,f=f);print(h.min(0),h.max(0))
