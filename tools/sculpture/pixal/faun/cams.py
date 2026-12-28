"""Cameras of ten photographs of one bronze, from points read in each. Axes: x to his left, y up, z the way he faces. Unit: height of the figure"""
import numpy as np,cv2,json
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
D={'s03':dict(HR=(376,141),N=(404.5,227),M=(400.5,259),C=(398,284),ER=(376,196),RC=(347,250),FR=(361,181),TO=(535,616)),
's04':dict(HL=(698,143),N=(672,224),M=(675,247),C=(683,279),EL=(698,196),LC=(731,246),FL=(719,181),TO=(546,584)),
's05':dict(HR=(663,150),HL=(707,143),N=(674,214),M=(678,234),C=(681,264),EL=(705,191),ER=(664,193),LC=(740,237),FL=(733,180),TH=(625,494)),
's00':dict(HR=(438,137),HL=(487,144),N=(477,217),M=(474,243),C=(469,267),ER=(447,192),EL=(480,192),RC=(410,238),FR=(417,176),TH=(583,502),KL=(495,428)),
's06':dict(HR=(259,261),HL=(322,261),N=(305,345),M=(310,371),C=(303,402),ER=(274,318),EL=(319,318),RC=(230,376),FR=(240,304),TH=(420,651),KL=(360,563),KR=(331,571),TO=(383,748)),
'ag':dict(HR=(179,87),HL=(249,84),N=(213,167),M=(215,187),ER=(187,135),EL=(240,133),RC=(153,192),LC=(272,190),FR=(167,117),FL=(262,115),TH=(246,485),KR=(200,378),KL=(242,379),TO=(212,567)),
'a0073':dict(HR=(467,137),HL=(512,137),N=(488,186),M=(489,202),C=(489,221),ER=(471,168),EL=(506,167),RC=(452,193),LC=(529,197),FR=(457,157),FL=(523,154),TH=(505,404)),
'a1':dict(HR=(485,143),HL=(513,146),N=(505,186),M=(504,199),C=(501,218),ER=(488,170),EL=(507,170),RC=(465,198),FR=(468,163),KL=(516,314)),
'a2':dict(HR=(550,145),HL=(563,140),N=(567,184),M=(565,198),C=(560,214),RC=(531,197),FR=(537,164),ER=(549,174)),
'a0080':dict(HR=(463,169),HL=(482,166),N=(464,203),M=(466,217),C=(468,233),EL=(484,189),LC=(501,215),FL=(500,184))}
D['s03']['SB']=(152,628);D['s04']['SB']=(898,594);D['s05']['BL']=(838,529);D['s00']['BR']=(298,551);D['s06']['BR']=(170,680);D['ag'].update(HB_=(124,490),HBL=(303,494));D['a0073'].update(HB_=(432,417),HBL=(551,417))
AZ={'s03':-90,'s04':85,'s05':35,'s00':-40,'s06':-25,'ag':0,'a0073':0,'a1':-40,'a2':-65,'a0080':55} # where the camera stands, from the front, plus: his left
names=list(D);pts=sorted({k for d in D.values() for k in d})
X0=dict(HR=(-.075,.92,.12),HL=(.075,.92,.12),N=(0,.76,.2),M=(0,.71,.19),C=(0,.66,.17),ER=(-.05,.81,.14),EL=(.05,.81,.14),RC=(-.12,.7,.06),LC=(.12,.7,.06),FR=(-.1,.84,.1),FL=(.1,.84,.1),TH=(.05,.2,.55),KL=(.05,.42,.3),KR=(-.05,.42,.3),TO=(0,0,.45),SB=(0,0,-.2),BL=(.12,0,-.12),BR=(-.12,0,-.12),HB_=(-.16,0,0),HBL=(.16,0,0))
S={};
for k in names:
    im=cv2.imread(f'dl/{k}.jpg');y,x=np.where(cv2.imread(f'o/{k}-m.png',0)>0);S[k]=(im.shape[1],im.shape[0],y.max()-y.min(),(x.max()+x.min())/2,(y.max()+y.min())/2)
def cam(p,k): # rotation vector, middle of the figure in the picture, log distance (in figure heights), log scale
    r=R.from_rotvec(p[:3]).as_matrix();w,h,H,cx,cy=S[k];d=np.exp(p[5]);f=np.exp(p[6])*H*d;K=np.array([[f,0,w/2],[0,f,h/2],[0,0,1]]);t=np.array([(cx+p[3]*H-w/2)/f*d,(cy+p[4]*H-h/2)/f*d,d]);return K@np.c_[r,t-r@np.array([0,.5,.2])]
pj=lambda P,X:(lambda q:q[:,:2]/q[:,2:])(X@P[:,:3].T+P[:,3])
def start(k):
    a=np.radians(AZ[k]);e=np.radians(12);o=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);f=-o;r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);return np.r_[R.from_matrix(np.stack([r,-u,f])).as_rotvec(),0,0,np.log(5.),0]
def split(v): n=len(names);return v[:7*n].reshape(n,7),v[7*n:].reshape(-1,3)
mir=[('HR','HL'),('ER','EL'),('RC','LC'),('FR','FL'),('KR','KL'),('BR','BL'),('HB_','HBL')];mid=['N','M','C','SB'];ix={p:i for i,p in enumerate(pts)}
def res(v):
    c,X=split(v);o=[]
    for i,k in enumerate(names):
        H=S[k][2];q=pj(cam(c[i],k),X[[ix[p] for p in D[k]]]);o.append(((q-np.array(list(D[k].values())))/H*400*([.5 if p in('TO','KL','KR','C','SB','BL','BR','HB_','HBL') else 1 for p in D[k]]*np.ones((2,1))).T).ravel());o.append((c[i,5:6]-np.log(5.))*2)
    for a,b in mir:o.append((X[ix[a]]*[-1,1,1]-X[ix[b]])*120)
    o.append(X[[ix[p] for p in mid],0]*120);o.append(X[[ix[p] for p in('TO','SB','BL','BR','HB_','HBL')],1]*120);o.append((X-[X0[p] for p in pts]).ravel()*2);return np.concatenate(o)
if __name__=='__main__':
    v=np.r_[np.concatenate([start(k) for k in names]),np.array([X0[p] for p in pts]).ravel()];s=least_squares(res,v,loss='soft_l1',f_scale=2,x_scale='jac',max_nfev=600);c,X=split(s.x);print('cost',s.cost.round(1))
    for p,x in zip(pts,X):print(p,x.round(3),end=' ')
    P={}
    for i,k in enumerate(names):
        P[k]=cam(c[i],k);q=pj(P[k],X[[ix[p] for p in D[k]]]);e=np.linalg.norm(q-np.array(list(D[k].values())),axis=1);o=-np.linalg.inv(P[k][:,:3])@P[k][:,3];o=o-[0,.5,.2];print('\n',k,'az',np.degrees(np.arctan2(o[0],o[2])).round(1),'up',np.degrees(np.arcsin(o[1]/np.linalg.norm(o))).round(1),'dist',np.linalg.norm(o).round(2),'px',dict(zip(D[k],e.round(1))),end='')
    np.savez('o/cams0.npz',c=c,X=X,**P)
