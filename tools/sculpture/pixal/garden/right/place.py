"""place.py in out : origin over the middle of her slab"""
import sys,numpy as np;from fig import _c,_s,at
WZ=at([(321,1400)])[0,0]
z=dict(np.load(sys.argv[1]));wz,wx=WZ,.035;z['v']=z['v']-[_c*wz+_s*wx,z['v'][:,1].min(),-_s*wz+_c*wx];print(z['v'].min(0),z['v'].max(0));np.savez(sys.argv[2],**z)
