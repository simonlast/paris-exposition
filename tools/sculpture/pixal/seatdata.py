"""seatdata.py out.npz : an adult's hips and thighs at rest, from the open body model Anny (Apache 2.0), with the weights of both legs"""
import sys,torch,anny,numpy as np
m=anny.create_fullbody_model();L=list(m.bone_labels);ph={k:torch.tensor([.5]) for k in m.phenotype_labels};ph['age']=torch.tensor([.67]);ph['gender']=torch.tensor([1.]);ph['weight']=torch.tensor([.45])
o=m(phenotype_kwargs=ph);g=lambda k:o[k][0].detach().numpy();v,H=g('rest_vertices'),g('rest_bone_heads').reshape(-1,3)
print([b for b in L if 'leg' in b or 'pelvis' in b or 'spine' in b or b=='root'])
w,wi=m.vertex_bone_weights.numpy(),m.vertex_bone_indices.numpy();W=np.zeros((len(v),len(L)));np.add.at(W,(np.arange(len(v))[:,None],wi),w)
legs=[[i for i,b in enumerate(L) if b.endswith(s) and ('leg' in b or 'foot' in b or 'toe' in b)] for s in('.L','.R')];arm=[i for i,b in enumerate(L) if any(k in b for k in('arm','wrist','finger','meta','shoulder','clav'))]
F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]);J={b:H[i] for i,b in enumerate(L)};s=(W[:,arm].sum(1)<.3)&(v[:,2]<J['spine02'][2]+.05 if 'spine02' in J else True);F=F[s[F].all(1)]
import trimesh;P=trimesh.Trimesh(v,F,process=False).split(only_watertight=False);k=max(P,key=lambda p:len(p.faces));from scipy.spatial import cKDTree as KD;ii=KD(v).query(k.vertices)[1]
np.savez(sys.argv[1],v=k.vertices,f=k.faces,w=np.stack([W[ii][:,l].sum(1) for l in legs],1),hipL=J['upperleg01.L'],hipR=J['upperleg01.R'],kneeL=J['lowerleg01.L'],kneeR=J['lowerleg01.R'],spine=J['spine03'],root=J['root'])
print(len(k.vertices),np.ptp(v,0),{a:J[a].round(3).tolist() for a in('upperleg01.L','upperleg01.R','lowerleg01.L','spine03','spine05','root')})
z=np.c_[k.vertices[:,0],k.vertices[:,2],-k.vertices[:,1]];np.savez('/tmp/seatrest.npz',v=z,f=k.faces)
