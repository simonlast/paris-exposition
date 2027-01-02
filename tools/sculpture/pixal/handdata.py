"""handdata.py out.npz : the right hand of an adult at rest, from the open body model Anny (Apache 2.0), with its joints and skin weights"""
import sys,torch,anny,numpy as np
m=anny.create_fullbody_model();L=list(m.bone_labels);ph={k:torch.tensor([.5]) for k in m.phenotype_labels};ph['age']=torch.tensor([.67]);ph['gender']=torch.tensor([1.])
o=m(phenotype_kwargs=ph);g=lambda k:o[k][0].detach().numpy();v,H,T=g('rest_vertices'),g('rest_bone_heads').reshape(-1,3),g('rest_bone_tails').reshape(-1,3)
B=[L.index('wrist.R')]+[L.index(f'finger{i}-{j}.R') for i in range(1,6) for j in (1,2,3)];la=L.index('lowerarm02.R')
w,wi=m.vertex_bone_weights.numpy(),m.vertex_bone_indices.numpy();W=np.zeros((len(v),len(L)));np.add.at(W,(np.arange(len(v))[:,None],wi),w);hand=[i for i,b in enumerate(L) if b.endswith('.R') and ('finger' in b or 'metacarpal' in b or b=='wrist.R')]
a=H[B[0]];ax=H[la]-a;ax/=np.linalg.norm(ax);F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]);s=(W[:,hand+[la]].sum(1)>.5)&((v-a)@ax<.075);F=F[s[F].all(1)];u,i=np.unique(F,return_inverse=True);R=W[u];Q=R[:,B];Q[:,0]=1-Q[:,1:].sum(1)
np.savez(sys.argv[1],v=v[u],f=i.reshape(-1,3),w=Q,h=H[B],t=T[B],arm=ax);print(len(u),v[u].min(0),v[u].max(0),H[B].round(3),T[B][[3,6,9,12,15]].round(3))
