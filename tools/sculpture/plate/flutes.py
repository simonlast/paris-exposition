# the mouldings run straight up, so every height shares one direction
import numpy as np
q=dict(np.load('Jw.npz'));v=q['v'];n=q['n'].astype(float);x,y,z=v.T
m=(y>.285)&(y<1.32)&(z<-.066)&(z>-.33)
from scipy.spatial import cKDTree
i=np.where(m)[0];geo=np.round(v[i][:,[0,2]]/.0012).astype(int);key=geo[:,0]*100003+geo[:,1];s=np.round(n[i]*2.4).astype(int)
# most common direction in each column of cells, found by votes on a coarse sphere, split by which way it faces
k2=key*1000+(s[:,0]+3)*49+(s[:,1]+3)*7+s[:,2]+3;u,inv,c=np.unique(k2,return_inverse=True,return_counts=True);S=np.zeros((len(u),3))
for a in range(3): S[:,a]=np.bincount(inv,n[i][:,a])
ku=u//1000;o=np.lexsort((-c,ku));f=np.r_[True,ku[o][1:]!=ku[o][:-1]];w=o[f];best=dict(zip(ku[w],w));b=np.array([best[t] for t in key]);N=S[b];N[:,1]=0;ln=np.linalg.norm(N,axis=1);ok=ln>c[b]*.6
n[i[ok]]=N[ok]/ln[ok][:,None];q['n']=n.astype('f4');print(ok.mean(),len(i));np.savez('Jw.npz',**q)
