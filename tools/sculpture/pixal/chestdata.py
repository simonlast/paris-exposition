"""chestdata.py out.npz : a woman's chest at rest from the open body model Anny (Apache 2.0), small firm breasts as in the other bronzes by the same sculptor"""
import sys,torch,anny,numpy as np,trimesh
m=anny.Anny(phenotypes='all');print(list(m.phenotype_labels));t=lambda x:torch.tensor([float(x)]);ph={k:t(.5) for k in m.phenotype_labels};ph.update(age=t(.62),gender=t(1),weight=t(.45))
for k,x in(('cupsize',.50),('firmness',1.)):
    if k in ph:ph[k]=t(x)
o=m(phenotype_kwargs=ph);v=o['vertices'][0].detach().numpy();L=list(m.bone_labels);H=o['bone_poses'][0,:,:3,3].detach().numpy();J={b:H[i] for i,b in enumerate(L)};print([b for b in L if 'spine' in b or 'clav' in b or 'breast' in b or 'upperarm' in b or 'neck' in b])
F=m.faces.numpy();F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F;V=np.c_[v[:,0],v[:,2],-v[:,1]];top=J['head'][2]-.05;s=(V[:,1]>top-.62)&(V[:,1]<top+.02)&(np.abs(V[:,0])<.20);F=F[s[F].all(1)];p=max(trimesh.Trimesh(V,F,process=False).split(only_watertight=False),key=lambda p:len(p.faces));q=p.vertices
sh=np.array([[J[b][0],J[b][2],-J[b][1]] for b in L if b.startswith('upperarm') and ('01' in b or len([1 for c in L if c.startswith('upperarm')])==2)][:2]);nip=[]
for s in(1,-1):
    k=(q[:,0]*s>.04)&(q[:,0]*s<.14)&(q[:,1]<sh[:,1].mean()-.05)&(q[:,1]>sh[:,1].mean()-.25);i=np.where(k)[0];nip.append(q[i[q[i,2].argmax()]])
np.savez(sys.argv[1],v=q,f=p.faces,sh=sh,nip=np.array(nip));print(sh.round(3),np.round(nip,3),len(q));a,b=trimesh.remesh.subdivide_loop(q,p.faces,2);np.savez('/tmp/chestrest.npz',v=a,f=b)
