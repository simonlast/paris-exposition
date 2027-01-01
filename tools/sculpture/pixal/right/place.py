"""place.py in out : origin over the middle of her slab"""
import sys,numpy as np;z=dict(np.load(sys.argv[1]));z['v']=z['v']-[5.1275,z['v'][:,1].min(),.03];print(z['v'].min(0),z['v'].max(0));np.savez(sys.argv[2],**z)
