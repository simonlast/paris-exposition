"""plinth.py : the two blocks from their corners in A47966S. Frame of cams.npz: x east, y up, z south"""
import numpy as np,cv2
from scipy.optimize import least_squares
P=np.load('../court/o/cams.npz')['A47966S'];uv=lambda u,v:(610+u/6,970+v/6)
def pr(X):q=np.c_[X,np.ones(len(X))]@P.T;return q[:,:2]/q[:,2:]
# A: left-far, near corner, right end at B ; B: near corner, right-far. top and foot
O=np.array([uv(150,85),uv(335,118),uv(582,135),uv(928,122),uv(150,715),uv(340,775),uv(582,787),uv(928,692)]);C=uv(487,0)[0]
def pts(p,top):
    x,z,t,la,step,lb,wb=p[:7];e=np.array([np.cos(t),np.sin(t)]);n=np.array([-np.sin(t),np.cos(t)]) # e along left faces (to near), n along right faces (away right)
    A=np.array([x,z]);inn=A+n*step;B=inn+e*lb
    q=[A-e*la,A,B,B+n*wb,inn];return np.array([[a[0],top,a[1]] for a in q])
def res(p):
    T=pr(pts(p,p[7]));F=pr(pts(p,p[7]-p[8]));return np.r_[(T[:4]-O[:4]).ravel(),(F[:4]-O[4:]).ravel(),(T[4,0]-C),(p[7]-p[8]+.6)*500]
if __name__=='__main__':
    best=None
    for t in np.radians(np.arange(0,360,30)):
        for s in(1,-1):
            r=least_squares(res,[-1.5,6.6,t,.5,s*.2,.1,s*.5,-.12,.5],max_nfev=300)
            if best is None or r.cost<best.cost:best=r
    print(best.cost,best.x.round(3),np.degrees(best.x[2]).round(1));print(best.fun.round(1));print(pts(best.x,best.x[7]).round(3));np.save('o/plinth.npy',best.x)
