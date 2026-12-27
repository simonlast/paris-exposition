import torch,anny,numpy as np,warnings;warnings.filterwarnings('ignore')
m=anny.create_fullbody_model(skinning_method='lbs') if 0 else anny.create_fullbody_model()
print(m.phenotype_labels);L=list(m.bone_labels);print([b for b in L if 'leg' in b or 'foot' in b or 'toe' in b][:40])
ph={k:torch.tensor([.5]) for k in m.phenotype_labels};ph['age']=torch.tensor([.12]);o=m(phenotype_kwargs=ph);v=o['vertices'][0].detach().numpy();H=o['bone_poses'][0,:,:3,3].detach().numpy()
F=m.faces.numpy();print(v.shape,F.shape,np.ptp(v,axis=0));j={b:H[i] for i,b in enumerate(L)}
# one lower leg only: from just above the knee down
kn=j[[b for b in L if b.startswith('lowerleg01.R')][0]];up=np.argmax(np.ptp(v,axis=0));print(kn,up)
hx=np.sign(kn[0]);s=(v[:,up]<kn[up]+.07)&(v[:,0]*hx>0);T=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F;T=T[s[T].all(1)];u,i=np.unique(T,return_inverse=True)
np.savez('leg.npz',v=v[u],f=i.reshape(-1,3),knee=kn,ankle=j[[b for b in L if b.startswith('foot.R')][0]],**{b.replace('.','_'):j[b] for b in L if b.endswith('.R') and 'toe' in b});print(len(u),{k:x.round(3) for k,x in np.load('leg.npz').items() if x.shape==(3,)})
