"""footdata.py out.npz : a woman's bare right foot from the open body model Anny (Apache 2.0). Toes along +x, sole at y 0, big toe on the -z side, length 1"""
import sys,torch,anny,numpy as np,trimesh
m=anny.Anny(facial_actions='all',local_changes='all');t=lambda x:torch.tensor([float(x)]);ph={k:t(.5) for k in m.phenotype_labels};ph['age']=t(.62);ph['gender']=t(1.);ph['weight']=t(.45)
o=m(phenotype_kwargs=ph,facial_actions={k:t(0) for k in m.facial_action_labels},local_changes_kwargs={k:t(0) for k in m.local_change_labels});v=o['vertices'][0].detach().numpy()
F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F
V=np.c_[v[:,0],v[:,2],-v[:,1]] # her left +x, up y, forward z
V[:,1]-=V[:,1].min();k=(V[:,0]<0)&(V[:,1]<.22);tm=trimesh.Trimesh(V,F[k[F].all(1)],process=False);P=sorted(tm.split(only_watertight=False),key=lambda p:-len(p.faces));print([len(p.faces) for p in P[:8]])
f=P[0];q=f.vertices;low=q[q[:,1]<.05]
a=q[q[:,1]<.03];u=np.array([a[:,0]-a[:,0].mean(),a[:,2]-a[:,2].mean()]);w,E=np.linalg.eigh(u@u.T);d=E[:,1]*np.sign(E[1,1]);D=np.array([d[0],0,d[1]]);S=np.cross([0,1,0],D) # S: her left, the inner side of a right foot
W=np.c_[q@D,q[:,1],-(q@S)];b=W[W[:,1]<.05/1];L=np.ptp(b[:,0]);W=(W-[b[:,0].max(),0,b[:,2].mean()])/L;print('length',L,'bounds',W.min(0),W.max(0))
nv,nf=trimesh.remesh.subdivide_loop(W,f.faces,2);np.savez(sys.argv[1],v=nv,f=nf)
