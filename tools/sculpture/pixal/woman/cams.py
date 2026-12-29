"""cams.py : the four cameras from the square slab under her. x east, y up, z south, metres from the middle of the slab's top"""
import numpy as np
from scipy.optimize import least_squares
K=['A45591S','A46194S','A46195S','A46336S']
# slab: near corner top, near corner foot, left corner foot ; block: near corner, left corner ; right corner foot
O={'A45591S':[(1703,1217.5),(1703,1250.7),(1644.5,1234.4),(1675.7,1269),(1608.7,1245),None],
'A46194S':[(1404.8,1113),(1404.8,1131.4),(1324.3,1128.4),(1403.1,1141),None,None],
'A46195S':[(1389.1,1111.9),(1389.1,1130.9),(1308.6,1126.8),(1387.3,1139.4),(1284.3,1135.3),None],
'A46336S':[(1140,1252),(1140,1278.5),(1041.6,1270.4),(1131.6,1293.5),(1008,1280),(1264.5,1274)]}
S=np.array([-20.07,.78,163.3])
C0={'A45591S':[-17.1104,1.62,152.5644],'A46194S':[-5.6437,1.72,148.2324],'A46195S':[-5.8,1.72,148.0],'A46336S':[-10,1.7,151.]}
F0={'A45591S':(2454,742+.2073*1484),'A46194S':(2485,741.5+.1912*1483),'A46195S':(2485,741.5+.1912*1483),'A46336S':(2485,741.5+.1912*1483)}
# points on the figure, read by hand: crown, chin, neckline at her left shoulder, corner of the cloth at the knee, foot of her left hand, toe, front fold at the slab, where the folds start under the breast
B={'A45591S':[(1741,733),(1739.1,799.6),(1778,831),(1711.3,1078.7),(1813.2,1003.3),(1714,1202),(1763.8,1212),(1737.9,878.6)],
'A46336S':[(1137.5,868.4),(1139,927.8),(1173.3,936.5),(1109.3,1146.2),(1200.4,1087.4),(1125.7,1242.4),(1183.5,1248.5),(1139,982.5)],
'A46195S':[(1366.6,845.8),(1373.7,887.2),(1402,899),(1356.8,1040.8),(1424.1,996.7),(1365,1102.3),(1415,1110),(1382.4,927.8)],
'A46194S':[(1380.4,845.8),(1387.1,887.2),(1415.9,899),(1370.6,1040.8),(1438.3,996.7),(1379.2,1102.3),(1429.7,1110),(1395.8,927.8)]}
def corners(a,hs,b,hb):return np.array([[a,0,-a],[a,-hs,-a],[a,-hs,a],[b,-hs-hb,-b],[b,-hs-hb,b],[-a,-hs,-a]])
def cam(p):
    C,yaw,roll,f,cx,cy=p[:3],p[3],p[4],p[5]*1000,1000.,p[6]*1000
    F=np.array([np.sin(yaw),0,np.cos(yaw)]);R=np.array([-np.cos(yaw),0,np.sin(yaw)]);D=np.array([0,-1.,0]);c,s=np.cos(roll),np.sin(roll);R,D=c*R+s*D,-s*R+c*D
    k=np.array([[f,0,cx],[0,f,cy],[0,0,1]]);Q=np.stack([R,D,F]);return k@np.c_[Q,-Q@C]
pr=lambda P,X:(lambda q:q[:,:2]/q[:,2:])(X@P[:,:3].T+P[:,3])
def unpack(x):return x[:4],{k:x[4+7*i:11+7*i] for i,k in enumerate(K)}
def res(x):
    s,c=unpack(x);W=corners(*s);X=x[-24:].reshape(8,3);r=[(s-[.56,.22,.75,.06])/[.06,.06,.08,.03],X[5:7,1]/.02]
    for k in K:
        q=pr(cam(c[k]),W);r+=[(q[i]-o)/1.0 for i,o in enumerate(O[k]) if o];r+=[(pr(cam(c[k]),X)-B[k])/2.5]
        t=[.12,.05,.12] if k in('A45591S','A46194S') else [1.5,.15,1.5] if k=='A46195S' else [6,.2,6]
        r+=[(c[k][:3]-(np.array(C0[k])-S))/t,[(c[k][5]*1000-F0[k][0])/12,(c[k][6]*1000-F0[k][1])/(12 if k in('A45591S','A46194S') else 60),c[k][4]/.012]]
    return np.concatenate([np.ravel(a) for a in r])
x=[.56,.22,.75,.06]
for k in K:
    C=np.array(C0[k])-S;d=-C;u=O[k][0][0];x+=[*C,np.arctan2(d[0],d[2])+np.arctan((u-1000)/F0[k][0]),0,F0[k][0]/1000,F0[k][1]/1000]
x+=list(np.c_[np.zeros(8),[2.1,1.8,1.7,.6,.95,0,0,1.5],np.zeros(8)].ravel())
r=least_squares(res,x);s,c=unpack(r.x);print('slab half, high; block half, slope',s.round(3))
W=corners(*s);out={};X=r.x[-24:].reshape(8,3);print(X.round(2));print({k:(pr(cam(c[k]),X)-B[k]).round(1).tolist() for k in K})
for k in K:
    P=cam(c[k]);out[k]=P;q=pr(P,W);C=c[k][:3];print(k,'C',C.round(2),'azimuth from north',np.degrees(np.arctan2(C[0],-C[2])).round(1),'dist',np.hypot(C[0],C[2]).round(2),'f',c[k][5].round(3),'cy',c[k][6].round(3),'miss',[tuple((q[i]-o).round(1)) for i,o in enumerate(O[k]) if o])
np.savez('o/cams.npz',**out)
