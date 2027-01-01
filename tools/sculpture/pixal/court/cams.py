"""cams.py : the two cameras for the woman left of the door. x east, y up, z south, metres from the middle of her base's underside"""
import numpy as np
from scipy.optimize import least_squares
K=['A47983','A47966S'];S=np.array([49.49,.88,440.53])
C0={'A47983':np.array([38.288,1.741,445.248])-S,'A47966S':np.array([43.57,1.922,458.083])-S}
F0={'A47983':(2627,742+.0469*1484),'A47966S':(2502,742-.0338*1484)}
# base (half a, high h): near top, near foot, west-back foot ; plinth (half b, high H): near top, near foot, west-back top x, east-front top x
def pts(a,h,b,H):return np.array([[-a,h,a],[-a,0,a],[-a,0,-a],[a,0,a],[-b,0,b],[-b,-H,b],[-b,0,-b],[b,0,b]])
O={'A47983':[(606.5,1083),(606.5,1108.5),(515.5,1106.5),(647,1101),(608,1109),(610,1268),(513,1107),(651,1101)],
'A47966S':[(480,848.5),(480,863.5),None,None,(478.3,866),(477.5,957),(459.3,863),(538,861)]}
# crotch, chin, nose, crown, right toe, left toe, tuft, basket corner
B={'A47983':[(590.7,847.3),(591.3,686.4),(599.8,665.5),(574.5,630.2),(604.8,1079.6),(640.2,1074.6),(544.2,1078),(507.2,682.3)],
'A47966S':[(496.5,709),(505.4,609.1),(509.6,599.4),(503.4,575.7),(501.3,846.4),(523,847.4),(468.2,844.3),(445.5,610.8)]}
def cam(p):
    C,yaw,roll,f,cx,cy=p[:3],p[3],p[4],p[5]*1000,1000.,p[6]*1000
    F=np.array([np.sin(yaw),0,-np.cos(yaw)]);R=np.array([np.cos(yaw),0,np.sin(yaw)]);D=np.array([0,-1.,0]);c,s=np.cos(roll),np.sin(roll);R,D=c*R+s*D,-s*R+c*D
    k=np.array([[f,0,cx],[0,f,cy],[0,0,1]]);Q=np.stack([R,D,F]);return k@np.c_[Q,-Q@C]
pr=lambda P,X:(lambda q:q[:,:2]/q[:,2:])(X@P[:,:3].T+P[:,3])
n=len(B['A47983'])
def res(x):
    W=pts(*x[:4]);X=x[-3*n:].reshape(n,3);r=[(x[:4]-[.25,.1,.26,.83])/[.03,.03,.03,.04],X.ravel()/3,(X[4:7,1]-x[1])/.02]
    for i,k in enumerate(K):
        p=x[4+7*i:11+7*i];q=pr(cam(p),W);r+=[(q[j]-o)/1. for j,o in enumerate(O[k]) if o];r+=[(pr(cam(p),X)-B[k])/2.5,(p[:3]-C0[k])/[.15,.06,.15],[(p[5]*1000-F0[k][0])/25,(p[6]*1000-F0[k][1])/12,p[4]/.012]]
    return np.concatenate([np.ravel(a) for a in r])
if __name__=='__main__':
    x=[.25,.1,.26,.83]
    for k in K:
        d=-C0[k];x+=[*C0[k],np.arctan2(d[0],-d[2])-np.arctan((O[k][0][0]-1000)/F0[k][0]),0,F0[k][0]/1000,F0[k][1]/1000]
    x+=list(np.c_[np.zeros(n),[1.1,1.8,1.9,2.1,.1,.1,.1,1.8],np.zeros(n)].ravel())
    s=least_squares(res,x,max_nfev=400);x=s.x;print('cost',s.cost,'base',x[:4].round(3));X=x[-3*n:].reshape(n,3);out={}
    for m,a in zip('crotch chin nose crown rtoe ltoe tuft basket'.split(),X.round(3)):print(m,a)
    for i,k in enumerate(K):
        p=x[4+7*i:11+7*i];P=cam(p);out[k]=P;q=pr(P,pts(*x[:4]));print(k,'C',p[:3].round(2),(p[:3]-C0[k]).round(2),'f',p[5].round(3),'cy',p[6].round(3),'roll',np.degrees(p[4]).round(2),'corners',[tuple((q[j]-o).round(1)) for j,o in enumerate(O[k]) if o],'body',(pr(P,X)-B[k]).round(1).tolist())
    np.savez('o/cams.npz',**out)
