"""headfit.py : a measured head (Anny, Apache 2.0) on the points read in the mean of both plates, its depth from the computed shape"""
import sys,numpy as np,trimesh;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
P=np.load('o/cams.npz')['A47966S'];Z=np.load('o/rest.npz');zat=lambda y:np.interp(y,Z['ys'],np.nan_to_num(Z['z'],nan=.13));O=np.array([0,.66,.08])
top=Z['v'][:,1].max();L={'eyeL':[.0305,.696,.143],'nose':[0,.6595,.1691],'sub':[0,.646,.157],'mouth':[0,.6295,.153],'chin':[0,.612,zat(.612)],'jaw':[.012,.597,.125],'brow':[-.02,.725,zat(.725)-.004],'crown':[0,top-.004,.05]}
R=[('eyeL',(1103,545.5),3.),('nose',(1090.5,560),.5),('sub',(1096,563),2),('mouth',(1101,570.5),1),('chin',(1106.5,577),.7),('jaw',(1114,580),1),('brow',(1087,543),1.2),('crown',(1117,510),6)]
s=np.load(sys.argv[1])['v'];h=s[(s[:,1]>1.56)&(s[:,2]<11.32)] if len(sys.argv)>1 else None
X=lambda x,p:Ro.from_rotvec(x[:3]).apply((np.asarray(p)-O)*x[6])+x[3:6]
def pr(p):q=P@np.r_[p,1];return q[:2]/q[2]
mid=(h.min(0)+h.max(0))/2;print('shape head',h.min(0).round(3),h.max(0).round(3))
o=-np.linalg.inv(P[:,:3])@P[:,3];ray=(mid-o)/np.linalg.norm(mid-o)
def res(x):return np.r_[np.concatenate([(pr(X(x,L[n]))-p)/s for n,p,s in R]),(x[6]-1.03)/.02,(X(x,[0,.71,.055])-mid)@ray/.015]
b=None
for yaw in range(180,361,30):
    for pit in(0,25):
        q=least_squares(res,np.r_[(Ro.from_euler('y',yaw,degrees=True)*Ro.from_euler('x',pit,degrees=True)).as_rotvec(),mid,1.05]);b=q if b is None or q.cost<b.cost else b
x=b.x;print('cost',b.cost.round(2),'scale',x[6].round(3),'at',x[3:6].round(3),'depth',(res(x)[-1]*.015).round(3));[print(n,(pr(X(x,L[n]))-p).round(1)) for n,p,s in R]
f=Ro.from_rotvec(x[:3]).apply([0,0,1.]);u=Ro.from_rotvec(x[:3]).apply([0,1.,0]);print('faces azimuth from north',np.degrees(np.arctan2(f[0],-f[2])).round(),'down',np.degrees(np.arcsin(-f[1])).round(),'up',u.round(2))
v,g=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);np.savez('o/laid.npz',v=X(x,v),f=g,x=x)
