import sys,numpy as np;z=dict(np.load(sys.argv[1]));z['v']=z['v']-[-1.69,z['v'][:,1].min(),11.15];print(z['v'].min(0),z['v'].max(0));np.savez(sys.argv[2],**z)
