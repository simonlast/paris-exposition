"""headfit.py : where her head is. Points of a measured head (Anny, Apache 2.0) on the same points read in two prints"""
import numpy as np,trimesh;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
C=np.load('o/cams.npz');Z=np.load('o/rest.npz');zat=lambda y:np.interp(y,Z['ys'],np.nan_to_num(Z['z'],nan=.13));O=np.array([0,.66,.08])
L={'middle':[0,.712,.053],'eyeL':[.0305,.696,.143],'eyeR':[-.0305,.696,.143],'nose':[0,.6595,.1691],'sub':[0,.646,.157],'mouth':[0,.6295,.153],'chin':[0,.601,zat(.601)]}
R=[('A47983','nose',(598.3,668),.8),('A47983','sub',(594.5,671),1.2),('A47983','mouth',(595.5,676),1),('A47983','chin',(592.8,684),1),('A47983','eyeR',(589.5,659.5),1.8),
('A47966S','middle',(503,592),1),('A47966S','eyeR',(503,592.5),1.3),('A47966S','eyeL',(516,594),2.5),('A47966S','nose',(509.7,601),1.),('A47966S','mouth',(509,606.5),1.8),('A47966S','chin',(509,612.5),1.8)]
X=lambda x,p:Ro.from_rotvec(x[:3]).apply((np.asarray(p)-O)*x[6])+x[3:6]
def pr(P,p):q=P@np.r_[p,1];return q[:2]/q[2]
def res(x):return np.r_[np.concatenate([(pr(C[k],X(x,L[n]))-p)/s for k,n,p,s in R]),(x[6]-1.2)/.08]
if __name__=='__main__':
    b=None
    for yaw in(180,150,210,120,240):
        for pit in(0,20):
            s=least_squares(res,np.r_[(Ro.from_euler('y',yaw,degrees=True)*Ro.from_euler('x',pit,degrees=True)).as_rotvec(),0.05,1.95,.0,1.2]);b=s if b is None or s.cost<b.cost else b
    x=b.x;print('cost',b.cost.round(2),'scale',x[6].round(3),'at',x[3:6].round(3));[print(k,n,(pr(C[k],X(x,L[n]))-p).round(1)) for k,n,p,s in R]
    f=Ro.from_rotvec(x[:3]).apply([0,0,1.]);u=Ro.from_rotvec(x[:3]).apply([0,1.,0]);print('faces azimuth from north',np.degrees(np.arctan2(f[0],-f[2])).round(),'down',np.degrees(np.arcsin(-f[1])).round(),'up',u.round(2))
    v,g=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);np.savez('o/laid.npz',v=X(x,v),f=g,x=x)
