# evens the last seams of the raw joined stone: old rims, the ring where each arm meets its shoulder, a thumb that broke through
import numpy as np;from join import *;from scipy.spatial import cKDTree as KD
d=np.load('o/raw.npz');v,f=d['v'],d['f'];z=np.load('o/carved.npz');F=z['f']
e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,c=np.unique(e,axis=0,return_counts=True);rim=z['v'][np.unique(o[c==1])];rim=rim[rim[:,1]>.02]
def box(a,b):return ((v>np.array(a))&(v<np.array(b))).all(1)
L=box((-1.78,1.425,7.545),(-1.56,1.50,7.75));R=box((-1.76,1.42,7.05),(-1.55,1.50,7.275));T=box((-1.95,1.65,7.24),(-1.5,1.745,7.42))
print(L.sum(),R.sum(),T.sum(),np.ptp(v[T],0) if T.any() else '')
a=np.linspace(0,1,60)[:,None];ln=np.array([-1.665,1.462,7.312])*(1-a)+np.array([-1.735,1.245,7.325])*a;dl=KD(ln).query(v)[0]   # the edge of the old arm cut before the far shoulder
T=box((-1.72,1.68,7.293),(-1.603,1.728,7.43))
rim=np.vstack([rim,v[L],v[R],v[T],v[dl<.022]])
v=even(v,f,rim,.022);assert np.isfinite(v).all();np.savez('o/j2.npz',v=v,f=f)
