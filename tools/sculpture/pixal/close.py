"""close.py raw out [h] [min open rays of 48]: the outer skin only, turned outward, made one closed surface"""
import sys;sys.path.insert(0,'.')
import numpy as np,skin
h=float(sys.argv[3]) if len(sys.argv)>3 else .003
p,m=skin.outward(sys.argv[1],1500000);print(len(p));m_,_,_=skin.poisson(p,m,np.ones(len(p)),h=h,al=20.,it=60,blur=1.);np.savez(sys.argv[2],v=m_.vertices,f=m_.faces);print('volume',m_.volume,len(m_.faces),m_.is_watertight)
