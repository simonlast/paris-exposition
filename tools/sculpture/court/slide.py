"""2. Slide the new head along the line of sight until its skull lies on the old one."""
import numpy as np
from scipy.spatial import cKDTree
b=np.load('Vs.npz')['v'].astype(float);W=np.load('Hw.npz');w=W['v'].astype(float)
y,t,*_=np.load('Vcam.npy');c,q=np.cos(y),np.sin(y);R=np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]])@np.array([[c,0,-q],[0,1,0],[q,0,c]]);Z=R[2]
top=b[b[:,1]>.40];print('body head',top.min(0),top.max(0),'mean',top.mean(0))
# head: skull of the body above the ears, moved along the line of sight until it lies on the new head
P=b[(b[:,1]>.41)][::7]
def icp(P,Q,T,n=30,trim=.5):
    K=cKDTree(Q)
    for i in range(n):
        d,j=K.query(P-T);o=d<np.quantile(d,trim);e=(P[o]-T-Q[j[o]]).mean(0);T=T+e
    return T,d[o].mean()
r=[]
for s in np.arange(-.2,.12,.02):
    T,e=icp(P,w[::5],Z*s);r.append((e,s,T))
r.sort(key=lambda q:q[0])
for e,s,T in r[:4]:print('head',round(e,5),round(s,3),T.round(4),'in view',(R@T).round(4))
np.save('Thead.npy',r[0][2])
