"""headlay.py : the pose of the marble's head once more, on its profile in A47983 and crown, chin and middle in A47966S. o/laid.npz -> o/laid2.npz (pose only) and o/head.npz"""
import numpy as np;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro;from fig import *
q=np.load('o/headl.npz');l=q['v']-[0,.648,.08];x0=np.load('o/laid.npz')['x']
W=lambda x,p:np.asarray(p)@Ro.from_rotvec(x[:3]).as_matrix().T*x[6]+x[3:6]
# point on the head | side plate x, y | weight
SIDE=[((0,.047,.092),(383,148),1),((0,.016,.096),(391.7,164),1),((0,-.027,.110),(418.4,216.3),2),((0,-.045,.092),(400,232),1),((0,-.065,.0865),(402,247),1),((0,-.090,.080),(393.5,276),1),((0,-.105,.050),(378,290.4),2)]
TOP=(0,.128,.010) # crown of the hair
FRONT=[((0,.128,0),(None,67.7),.7),((0,-.105,.05),(None,262),.4),((0,0,-.01),(px('A47966S',W(x0,[(0,0,-.01)]))[0,0]+7.7,None),1.)]
def res(x):
    r=[]
    for p,t,w in SIDE:r+=list((px('A47983',W(x,[p]))[0]-t)*w/3)
    r.append((px('A47983',W(x,[TOP]))[0,1]-59.3)/3)
    for p,t,w in FRONT:
        o=px('A47966S',W(x,[p]))[0];r+=[(o[i]-t[i])*w/3 for i in(0,1) if t[i] is not None]
    d=x-x0;return r+list(d[:3]/[.12,.02,.03])+[(x[6]/x0[6]-.975)/.006]+[d[5]/.05]
s=least_squares(res,x0);x=s.x;print('rot deg',np.degrees(x[:3]-x0[:3]).round(1),'move',(x[3:6]-x0[3:6]).round(3),'scale',x[6]/x0[6]);print(np.round(np.array(res(x))[:14].reshape(-1,2)*3,1))
np.savez('o/laid2.npz',x=x);np.savez('o/head.npz',v=W(x,l),f=q['f'])
