"""place.py in out : into the frame of her two blocks, front faces along x, origin over their middle, foot at 0"""
import sys,numpy as np
z=dict(np.load(sys.argv[1]));v=z['v'].astype(float);t=np.radians(-7.75);c,s=np.cos(t),np.sin(t);dx,dz=v[:,0]+1.792,v[:,2]-7.5745
z['v']=np.c_[dx*c+dz*s-.2,v[:,1]-v[:,1].min(),-dx*s+dz*c+.15];print(z['v'].min(0),z['v'].max(0));np.savez(sys.argv[2],**z)
