import sys;sys.path.insert(0,'..')
import numpy as np
from rl import Scan
P_=np.load('cam.npy');el,Di,F_,cx,cy=P_;c_,s_=np.cos(el),np.sin(el)
back=lambda p:np.array([p[0],p[1]*c_+p[2]*s_,-p[1]*s_+p[2]*c_])
def at(u,v,z):
    """plate pixel (cut.png) and a depth z of the statue -> point"""
    a,b=(u-cx)/(F_*Di),(cy-v)/(F_*Di)  # x=a w, y'=b w, w=Di-z'
    # world z = -y' s + z' c = -b w s + (Di-w) c
    w=(Di*c_-z)/(c_+b*s_);return back(np.array([a*w,b*w,Di-w]))
O=back(np.array([0,0,Di]))
def ray(u,v): d=back(np.array([(u-cx)/(F_*Di),(cy-v)/(F_*Di),-1.]));return d/np.linalg.norm(d)
