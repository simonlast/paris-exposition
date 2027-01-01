src=open('../../right/body.py').read().split("P=np.load")[0]
ns={};exec(src,ns)
import numpy as np
v,f,k=ns['v0'],ns['f'],ns['keep']
np.savez('o/s1.npz',v=v,f=f[k[f].all(1)]);print(v[k].min(0),v[k].max(0))
