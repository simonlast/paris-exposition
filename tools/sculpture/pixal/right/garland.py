"""garland.py : the bundle she holds behind her, as a bent flat column from hand to hand, and its outline with arc length"""
import numpy as np
Y1=.97
def axis(u):return 5.115+.165*u,-.142+.055*np.abs(u)**2.2
_u=np.linspace(-1,1,400);AX=np.c_[axis(_u)]
def outline(r=.066):
    t=np.gradient(AX,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];n=np.c_[t[:,1],-t[:,0]]
    a=np.linspace(0,np.pi,60)[1:-1];e1=AX[-1]+r*(np.cos(a)[:,None]*n[-1]+np.sin(a)[:,None]*t[-1]);e0=AX[0]+r*(-np.cos(a)[:,None]*n[0]-np.sin(a)[:,None]*t[0]);p=np.vstack([AX+r*n,e1,(AX-r*n)[::-1],e0]);return p,np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
