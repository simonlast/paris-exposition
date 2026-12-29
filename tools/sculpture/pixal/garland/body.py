"""body.py : the carved marble (Powers, Greek Slave, CC0) without arms, pillar and base, turned as she stands and brought onto the outlines of trunk, near and far leg in A47966S. o/body.npz in the figure's frame"""
import numpy as np,trimesh;from scipy.interpolate import PchipInterpolator as PC;from scipy.spatial.transform import Rotation as Ro;from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
from fig import *
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load('o/even.npz');v0,f=z['v'].astype(float),z['f'];use=np.zeros(len(v0),bool);use[f]=1
cy=lambda c:at([(600,c)])[0,1]
Y=PC([.05,.105,.205,.505,.838,1.033,1.23,1.40,1.70],[cy(2440),cy(2370),cy(2265),cy(1800),cy(1345),cy(1095),cy(742),cy(585),cy(230)])
S=1.13;YAW=-57.;V=(v0-[0,0,.03])*S;V[:,1]=Y(v0[:,1]);V1=V.copy();V=Ro.from_euler('y',YAW,degrees=True).apply(V)
ns={};exec(open('../three/bodyref/slave.py').read().split('da,dl=cap')[0],ns);cap,LEGS=ns['cap'],ns['LEGS'];ll,lr=cap(v0,LEGS[1:]),cap(v0,LEGS[:1])
near=z['left'].astype(float);leg=(z['left']|z['right'])*sm((.98-v0[:,1])/.30)*(1-(1-sm(z['s']/.055))*sm((v0[:,1]-.77)/.06))
def edges(k,ys,p):
    E=np.array([np.percentile(V[k&(abs(V[:,1]-y)<.012)][:,0],p) if (k&(abs(V[:,1]-y)<.012)).sum()>8 else [np.nan]*2 for y in ys]);g=np.isfinite(E[:,0]);return np.array([gf(np.interp(ys,ys[g],E[g,j]),2) for j in(0,1)]).T
def line(T):T=np.array(T,float);q=at(T);o=np.argsort(q[:,1]);return lambda ys:np.interp(ys,q[o,1],q[o,0])
ys=np.arange(cy(2300),cy(560),.012);U=V.copy()
# trunk: its front edge; the back lies against the garland
TL=line([(556,590),(545,650),(505,700),(470,768),(484,820),(482,900),(474,1000),(456,1100),(441,1200),(438,1300),(436,1400)])
tr=use&(v0[:,1]<1.40)&(v0[:,1]>.80);yt=ys[ys>cy(1420)];E=edges(tr,yt,[.4,99.6]);kt=1.0;d=gf(TL(yt)-E[:,0],3);d0=d;print('trunk',d.round(3)[::5],'width',(E[:,1]-E[:,0]).round(3)[::5]);U[:,0]+=np.interp(V[:,1],yt,d)*(1-leg);dt=lambda y:np.interp(y,yt,d0)
# near leg: both edges
NL=line([(585,1240),(538,1345),(510,1400),(500,1500),(486,1600),(480,1700),(484,1800),(495,1850),(518,1900),(545,2000),(570,2100),(590,2200),(603,2290)]);NR=line([(715,1240),(712,1400),(704,1500),(694,1600),(680,1700),(668,1800),(668,1900),(678,2000),(676,2100),(655,2200),(645,2290)])
yl=ys[ys<cy(1240)]
FL=line([(438,1300),(440,1400),(445,1500),(458,1600),(472,1700),(490,1800),(528,1950),(588,2100),(630,2290)])
E=edges(use&(near<.4)&z['right']&(v0[:,1]<.84),yl,[.6,99.4]);d=gf(FL(yl)-E[:,0],3);print('far',d.round(3)[::6]);U[:,0]+=np.interp(V[:,1],yl,d)*leg*(1-near)
V=U
# her near leg: both edges on the plate, its depth where the thigh lies against the garland; the mirrored foot is turned back
uu=np.where(z['left'])[0];ML=V1[uu];yy=np.arange(.03,.86,.03);cc=[ML[abs(ML[:,1]-max(y,.12))<.015] for y in yy];C=gf(np.array([(q.min(0)+q.max(0))/2 for q in cc]),1.,axis=0);c=np.array([np.interp(ML[:,1],yy,C[:,i]) for i in range(3)]).T;c[:,1]=0
ML=Ro.from_euler('y',(-20*sm((.75-ML[:,1])/.5))[:,None],degrees=True).apply(ML-c)+c;ML=Ro.from_euler('y',YAW,degrees=True).apply(ML)
AX=np.array([(.0,-1.750,11.273),(.12,-1.750,11.273),(.20,-1.765,11.278),(.34,-1.79,11.283),(.50,-1.822,11.274),(.70,-1.795,11.256),(.90,-1.735,11.228),(1.02,-1.705,11.212),(1.15,-1.71,11.23)]);R0_=world(np.eye(3))-world(np.zeros((1,3)));O_=world(np.zeros((1,3)))[0]
yh=cy(1345);o=[];yl=[]
for y in np.arange(ML[:,1].min()+.02,yh+.10,.02):
    s=ML[abs(ML[:,1]-y)<.012];a,b_=np.percentile(s[:,0],[.6,99.4]);L,R=NL(np.array([y]))[0],NR(np.array([y]))[0];c=(np.array([np.interp(y,AX[:,0],AX[:,1]),y,np.interp(y,AX[:,0],AX[:,2])])-O_)@R0_.T
    k=np.clip((R-L)/(b_-a),.92,1.16) if cy(2150)<y<cy(1500) else 1.05;o.append((s[:,0].mean(),s[:,2].mean(),k,L+(s[:,0].mean()-a)*k,c[2]));yl.append(y)
yl=np.array(yl);o=gf(np.array(o),2.0,axis=0);g=lambda j:np.interp(ML[:,1],yl,o[:,j]);LL=ML.copy();LL[:,0]=(ML[:,0]-g(0))*g(2)+g(3);LL[:,2]=(ML[:,2]-g(1))*g(2)+g(4);print('near leg k',o[::6,2].round(2),'sole',LL[:,1].min().round(3))
w=leg[uu][:,None];V[uu]=LL*w+V[uu]*(1-w)
np.savez('o/hip.npz',a=0,b=0)
at_=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
# head bowed
c=v0[(v0[:,1]>1.465)&(v0[:,1]<1.51)&use];nd=np.array([-.45,0,.9]);n0=c[(c@nd).argmax()]
fwd=Ro.from_euler('y',YAW,degrees=True)
m0=[n0,n0+[.012,-.055,-.022],n0+[.01,.085,-.012],[0,1.64,.06],[.02,1.545,-.045]];M=np.array([at_(p) for p in m0]);print('nose',n0)
px=np.array([(474,425),(543,517),(455,320),(590,212),(715,330)])/K+C0;piv=at_([.0,1.40,.02])
def head(p,x,w):R_=Ro.from_rotvec(np.asarray(x[:3])[None]*w[:,None]);return R_.apply(p-piv)*(1+(x[6]-1)*w)[:,None]+piv+np.asarray(x[3:6])*w[:,None]
def res(x):q=pr(head(M,x,np.ones(5)))-px;return np.r_[(q/[[1],[1],[2],[2.5],[9]]).ravel(),np.array(x[3:6])/.03,(x[6]-1.0)/.015]
s=min((least_squares(res,[a,b,c_,0,0,0,1.03]) for a in(0,.4) for b in(-.5,0,.5) for c_ in(0,.4,.8)),key=lambda r:r.cost);x=s.x;print('head',x.round(3),res(x).round(1))
h0=np.array([.0,1.555,.055]);r_=np.linalg.norm((v0-h0)/[1,1.05,1.12],axis=1);bun=(v0[:,1]>1.47)&(v0[:,2]<.06)&(r_>.092)&(v0[:,0]>-.03);u_=v0[bun].mean(0)-h0;u_/=np.linalg.norm(u_);p_=(v0-h0)@u_;bun=(p_>.060)&(np.linalg.norm(v0-h0-p_[:,None]*u_,axis=1)<.050)&(v0[:,1]>1.51);f=f[~bun[f].any(1)]
w=sm((v0[:,1]+.25*(v0[:,2]-.05)-1.32)/.13);w=w*(1-sm((np.abs(v0[:,0])-.06)/.06)*(1-sm((v0[:,1]-1.42)/.03)));V=head(V,x,w)
m=trimesh.Trimesh(V,f,process=False);c=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(f)),min_len=len(f)//30);m=trimesh.Trimesh(V,f[np.concatenate(c)],process=False);np.savez('o/body.npz',v=np.array(m.vertices),f=np.array(m.faces));print(m.bounds.round(3).tolist())
np.savez('o/bodyw.npz',v=world(m.vertices),f=np.array(m.faces))
mk={k:at_(p) if k!='face' else head(M,x,np.ones(5)) for k,p in dict(sl=[.155,1.36,0],sr=[-.155,1.36,0],neck=[0,1.42,0],face=0,crown=[0,1.66,0]).items()};Rh=Ro.from_rotvec(x[:3]).as_matrix()@fwd.as_matrix();hc=head(np.array([at_([0,1.66,.03])+0]),x,np.ones(1))[0];k_=use&(v0[:,1]>1.47);l_=(V[k_]-hc)@Rh;print('skull',np.percentile(l_[l_[:,1]>-.10],[1,99],axis=0).round(3).tolist());np.savez('o/marks.npz',hc=hc,Rh=Rh,nose=head(M,x,np.ones(5))[0],**mk);print({k:v.round(3).tolist() for k,v in mk.items()})
