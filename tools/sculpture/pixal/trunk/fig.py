"""fig.py : the figure's own frame (x to the picture's right, y up, z towards the photographer of A47966S, origin under her) and its camera"""
import numpy as np
P0=np.load('o/cams.npz')['A47966S'];O=np.array([-1.62,-.045,7.42]);_o=-np.linalg.inv(P0[:,:3])@P0[:,3]-O;ANG=np.arctan2(-_o[2],-_o[0]);_c,_s=np.cos(ANG),np.sin(ANG)
R0=np.array([[-_s,0,-_c],[0,1,0],[_c,0,-_s]]);A=np.eye(4);A[:3,:3]=R0;A[:3,3]=O;P=P0@A
world=lambda p:np.asarray(p)@R0.T+O
def pr(X):q=np.c_[X,np.ones(len(X))]@P.T;return q[:,:2]/q[:,2:]
def at(c,z=0.):  # pixel of the plate -> x,y at a depth
    p=np.atleast_2d(np.asarray(c,float));z=np.broadcast_to(z,len(p));o=np.zeros((len(p),2))
    for i,(a,b) in enumerate(p):
        M=np.array([[P[0,0]-a*P[2,0],P[0,1]-a*P[2,1]],[P[1,0]-b*P[2,0],P[1,1]-b*P[2,1]]]);r=-np.array([(P[0,2]-a*P[2,2])*z[i]+P[0,3]-a*P[2,3],(P[1,2]-b*P[2,2])*z[i]+P[1,3]-b*P[2,3]]);o[i]=np.linalg.solve(M,r)
    return o
