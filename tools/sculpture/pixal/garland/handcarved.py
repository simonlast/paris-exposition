"""handcarved.py : her right hand, hidden in both plates: the relaxed left hand of the same carved marble (Powers, Greek Slave, CC0), mirrored. o/handR.npz"""
import sys,numpy as np,trimesh;from scipy.spatial.transform import Rotation as Ro
z=np.load('dl/slave.npz');v,f=z['v'].astype(float),z['f'];w=np.array([.155,-.11,.268])
k=(v[:,1]<-.075)&(v[:,1]>-.36)&(v[:,0]>.095)&(v[:,2]>.155)
m=trimesh.Trimesh(v,f[k[f].all(1)],process=False);m.merge_vertices();P=m.split(only_watertight=False);P=sorted(P,key=lambda p:-len(p.faces))
for p in P[:5]:print(len(p.faces),p.bounds.round(3).tolist())
h=min(P[:5],key=lambda p:np.abs(p.vertices-w).sum(1).min());q=h.vertices-w
V=np.c_[-q[:,2],q[:,1],-q[:,0]]*.86;F=h.faces[:,::-1]
e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,n=np.unique(e,axis=0,return_counts=True);rim={tuple(x) for x in o[n==1]};op=np.array([x for x in np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]) if tuple(sorted(x)) in rim]);c=V[np.unique(op)].mean(0);print('rim',len(op),c)
F=np.vstack([F,np.c_[op[:,::-1],np.full(len(op),len(V))]]);V=np.vstack([V,c])
V=Ro.from_euler('zyx',[float(a) for a in sys.argv[1:4]],degrees=True).apply(V)+np.array([float(a) for a in sys.argv[4:7]]);m=trimesh.Trimesh(V,F,process=False);print('volume',m.volume);F=F if m.volume>0 else F[:,::-1];np.savez('o/handR.npz',v=V,f=F);print(V.min(0),V.max(0))
