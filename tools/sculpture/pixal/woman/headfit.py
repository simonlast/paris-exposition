"""headfit.py : where her head is. Points of a measured head (Anny, Apache 2.0) on the same points read in three prints"""
import numpy as np,trimesh;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
C=np.load('o/cams.npz');Z=np.load('o/rest.npz');zat=lambda y:np.interp(y,Z['ys'],np.nan_to_num(Z['z'],nan=.13));O=np.array([0,.66,.08])
L={'eyeL':[.0305,.683,.146],'eyeR':[-.0305,.683,.146],'nose':[0,.648,.1722],'sub':[0,.635,.162],'mouth':[0,.6165,.158],'chin':[0,.588,zat(.588)]}
A=lambda X,Y:(1692+X/8.34,722+Y/8.34);B=lambda X,Y:(1108+(X-667)/10.42,862+Y/10.42);D=lambda X,Y:(1348+(X-1333)/10.42,838+Y/10.42)
R=[('A45591S','eyeR',A(328,380),1),('A45591S','eyeL',A(468,388),1.3),('A45591S','nose',A(385,470),.8),('A45591S','sub',A(372,497),.8),('A45591S','mouth',A(352,548),1),('A45591S','chin',A(372,640),1.2),
('A46336S','nose',B(1052,425),1),('A46336S','chin',B(968,590),1.2),('A46336S','mouth',B(990,520),1.5),('A46336S','eyeR',B(985,372),1.8),('A46195S','nose',D(1695,362),1.),('A46195S','chin',D(1645,468),1.4),('A46195S','eyeR',D(1652,310),1.6)]
X=lambda x,p:Ro.from_rotvec(x[:3]).apply((np.asarray(p)-O)*x[6])+x[3:6]
def pr(P,p):q=P@np.r_[p,1];return q[:2]/q[2]
def res(x):return np.r_[np.concatenate([(pr(C[k],X(x,L[n]))-p)/s for k,n,p,s in R]),(x[6]-1.27)/.05]
if __name__=='__main__':
    b=None
    for yaw in(180,150,210,120):
        for pit in(0,20):
            s=least_squares(res,np.r_[(Ro.from_euler('y',yaw,degrees=True)*Ro.from_euler('x',pit,degrees=True)).as_rotvec(),.13,1.97,-.08,1.27]);b=s if b is None or s.cost<b.cost else b
    x=b.x;print('cost',b.cost.round(2),'scale',x[6].round(3),'at',x[3:6].round(3));[print(k,n,(pr(C[k],X(x,L[n]))-p).round(1)) for k,n,p,s in R]
    f=Ro.from_rotvec(x[:3]).apply([0,0,1.]);u=Ro.from_rotvec(x[:3]).apply([0,1.,0]);print('faces azimuth from north',np.degrees(np.arctan2(f[0],-f[2])).round(),'down',np.degrees(np.arcsin(-f[1])).round(),'up',u.round(2))
    v,g=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);np.savez('o/laid.npz',v=X(x,v),f=g,x=x)
