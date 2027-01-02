import sys,numpy as np
a,b=np.load(sys.argv[1]),np.load(sys.argv[2]);np.savez(sys.argv[3],v=np.r_[a['v'],b['v']],f=np.r_[a['f'],b['f']+len(a['v'])])
