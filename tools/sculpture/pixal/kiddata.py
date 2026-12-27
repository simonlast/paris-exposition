"""kiddata.py out.npz : a small child's head at rest with closed lids, from the open body model Anny (Apache 2.0)"""
import sys,torch,anny,numpy as np,trimesh
m=anny.Anny(facial_actions='all',local_changes='all');t=lambda x:torch.tensor([float(x)]);ph={k:t(.5) for k in m.phenotype_labels};ph['age']=t(float(sys.argv[2]) if len(sys.argv)>2 else .1);ph['weight']=t(.6)
fa={k:t(0) for k in m.facial_action_labels};fa.update(eyeBlinkLeft=t(1.),eyeBlinkRight=t(1.));lc={k:t(0) for k in m.local_change_labels}
o=m(phenotype_kwargs=ph,facial_actions=fa,local_changes_kwargs=lc);v=o['vertices'][0].detach().numpy();L=list(m.bone_labels);H=o['bone_poses'][0,:,:3,3].detach().numpy();J={b:H[i] for i,b in enumerate(L)};top=v[:,2].max();print('height',np.ptp(v[:,2]),'head joint',J['head'],'eye',J['eye.L'],'top',top)
F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F
hh=top-J['head'][2];s=v[:,2]>J['head'][2]-hh*.42;F=F[s[F].all(1)];P=sorted(trimesh.Trimesh(v,F,process=False).split(only_watertight=False),key=lambda p:-len(p.faces));q=P[0].vertices;V=np.c_[q[:,0],q[:,2],-q[:,1]]
c=(V.max(0)+V.min(0))/2;eye=np.array([J['eye.L'][2],-J['eye.L'][1]]);r=V[V[:,0]<V[:,0].min()+.006];print('size',np.ptp(V,0),'ear',r.mean(0),'eye y z',eye)
np.savez(sys.argv[1],v=V,f=P[0].faces,ear=r.mean(0),eye=eye)
