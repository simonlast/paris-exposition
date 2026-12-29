"""place.py in out : origin over the middle of her slab"""
import sys,numpy as np;from fig import _c,_s,at
X0=at([(226,1370)])[0,0]
z=dict(np.load(sys.argv[1]));wz,wx=_c*X0-_s*.03,_s*X0+_c*.03;z['v']=z['v']-[_c*wz+_s*wx,z['v'][:,1].min(),-_s*wz+_c*wx];print(z['v'].min(0),z['v'].max(0));np.savez(sys.argv[2],**z)
