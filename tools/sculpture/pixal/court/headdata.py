"""headdata.py out.npz : a woman's head at rest with lowered lids, from the open body model Anny (Apache 2.0). Straight nose and small closed mouth, as in the heads of other bronzes by the same sculptor"""
import sys,torch,anny,numpy as np,trimesh
from scipy.spatial import cKDTree as KD
m=anny.Anny(facial_actions='all',local_changes='all');t=lambda x:torch.tensor([float(x)]);ph={k:t(.5) for k in m.phenotype_labels};ph['age']=t(.80);ph['gender']=t(1.);ph['weight']=t(.42);print(list(ph));[ph.__setitem__(k,t(v_)) for k,v_ in(('caucasian',1.),('african',0.),('asian',0.)) if k in ph]
fa={k:t(0) for k in m.facial_action_labels};fa.update(eyeBlinkLeft=t(.12),eyeBlinkRight=t(.12),eyeLookDownLeft=t(.3),eyeLookDownRight=t(.3),mouthSmileLeft=t(.18),mouthSmileRight=t(.18))
lc={k:t(0) for k in m.local_change_labels};print([k for k in lc if 'nose' in k or 'mouth' in k or 'chin' in k][:60]);lc.update({'nose-scale-horiz-incr':t(-.45),'mouth-scale-vert-incr':t(-.15),'nose-greek-incr':t(.6),'nose-hump-incr':t(0),'mouth-scale-horiz-incr':t(-.2),'eyebrows-trans-up':t(.0)})
o=m(phenotype_kwargs=ph,facial_actions=fa,local_changes_kwargs=lc);v=o['vertices'][0].detach().numpy();L=list(m.bone_labels);H=o['bone_poses'][0,:,:3,3].detach().numpy();J={b:H[i] for i,b in enumerate(L)};print({k:J[k].round(3) for k in('head','eye.L','eye.R')},np.ptp(v,0).round(2))
F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F
s=v[:,2]>J['head'][2]-.13;F=F[s[F].all(1)];P=trimesh.Trimesh(v,F,process=False).split(only_watertight=False);P=sorted(P,key=lambda p:-len(p.faces));print([(len(p.faces),p.bounds.round(2).tolist()) for p in P[:6]])
h=P[0];q=h.vertices;V=np.c_[q[:,0],q[:,2],-q[:,1]] # her left +x, up y, forward z
tm=trimesh.Trimesh(V,h.faces,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(tm,scale_to_box=False);ys=np.arange(V[:,1].min()+.01,V[:,1].max()-.01,.001);l,r,_=I.intersects_location(np.c_[ys*0+.0004,ys,ys*0+2],np.tile([0,0,-1.],(len(ys),1)),multiple_hits=False);z=np.full(len(ys),np.nan);z[r]=l[:,2]
n=np.nanargmax(np.where(ys>J['eye.L'][2]-.07,z,-9));from scipy.signal import argrelextrema as ar
import scipy.ndimage as nd;zz=nd.gaussian_filter1d(np.nan_to_num(z,nan=-1),1.2);mn=[i for i in ar(zz,np.less)[0] if i<n];mx=[i for i in ar(zz,np.greater)[0] if i<n];ch=[i for i in mx if ys[i]<.605];print('nose tip',ys[n],z[n],'hollows',[(ys[i].round(3),z[i].round(3)) for i in mn],'bulges',[(ys[i].round(3),z[i].round(3)) for i in mx])
e=[p for p in P[1:] if len(p.faces)>50];print(len(e))
np.savez(sys.argv[1],v=V,f=h.faces,eyeL=[J['eye.L'][0],J['eye.L'][2],-J['eye.L'][1]],eyeR=[J['eye.R'][0],J['eye.R'][2],-J['eye.R'][1]],ys=ys,z=z,extra=np.concatenate([np.c_[p.vertices[:,0],p.vertices[:,2],-p.vertices[:,1]][p.faces].reshape(-1,3) for p in P[1:]]) if len(P)>1 else np.zeros((0,3)))
v2,f2=trimesh.remesh.subdivide_loop(V,h.faces,2);np.savez('/tmp/headrest.npz',v=v2,f=f2)
