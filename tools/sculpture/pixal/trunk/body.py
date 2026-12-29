"""body.py : the carved marble on two like legs (../even.py), turned as she stands and brought onto the edges of trunk, far leg and near leg in A47966S. o/body.npz in her own frame, o/bodyw.npz in the court's"""
import numpy as np,trimesh;from scipy.interpolate import PchipInterpolator as PC;from scipy.spatial.transform import Rotation as Ro;from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
from fig import *
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load('o/even.npz');v0,f=z['v'].astype(float),z['f'];use=np.zeros(len(v0),bool);use[f]=1
cy=lambda c:at([(680,c)])[0,1]
# heights: sole, ankle, knee, fork, navel, breast, shoulder, crown
Y=PC([.090,.145,.215,.505,.838,1.033,1.215,1.40,1.70],[cy(967),cy(953),cy(932),cy(850),cy(768),cy(719),cy(673),cy(630),cy(556)])
S=1.17;YAW=-77.;V=(v0-[0,0,.03])*S;V[:,1]=Y(v0[:,1]);V1=V.copy();V=Ro.from_euler('y',YAW,degrees=True).apply(V)
near=z['left'].astype(float);leg=(z['left']|z['right'])*sm((.98-v0[:,1])/.30)*(1-(1-sm(z['s']/.055))*sm((v0[:,1]-.77)/.06))
def edges(V,k,ys,p):
    E=np.array([np.percentile(V[k&(abs(V[:,1]-y)<.012)][:,0],p) if (k&(abs(V[:,1]-y)<.012)).sum()>8 else [np.nan]*2 for y in ys]);g=np.isfinite(E[:,0]);return np.array([gf(np.interp(ys,ys[g],E[g,j]),2) for j in(0,1)]).T
def line(T,z=0.):T=np.array(T,float);q=at(T,z);o=np.argsort(q[:,1]);return lambda ys:np.interp(ys,q[o,1],q[o,0])
ys=np.arange(.0,cy(560),.012);U=V.copy()
# trunk: its front edge
TL=line([(658,632),(652,645),(648,658),(642,674),(650,687),(652.5,705),(653,720),(655,735),(656,750),(651,765),(649,785),(648,800),(648,820)])
tr=use&(v0[:,1]<1.40)&(v0[:,1]>.80);yt=ys[(ys>cy(800))&(ys<cy(640))];E=edges(V,tr,yt,[.4,99.6]);d=gf(TL(yt)-E[:,0],2.5);print('trunk',d.round(3)[::5],'width',(E[:,1]-E[:,0]).round(3)[::5]);U[:,0]+=np.interp(V[:,1],yt,d)*(1-leg)
# legs: the far one by its front edge, the near one by both
FL=line([(651,765),(649,785),(648,800),(648,820),(651,845),(653.5,857),(660,872),(667,892),(676,908),(681.5,918),(683.5,928),(683,936),(673,948),(660,955)],-.07)
NL=line([(660,768),(663,790),(667,815),(674,835),(680,855),(685,875),(686.5,890),(687,905),(687.5,920),(689,932),(684,945)],.07);NR=line([(710,768),(709.5,800),(709,840),(708.5,870),(709,890),(708,910),(707.5,935),(708,950)],.07)
def lay(k,L,R,tw,zc):
    uu=np.where(k)[0];M=V1[uu];yy=np.arange(.03,1.0,.03);cc=[M[abs(M[:,1]-max(y,.17))<.015] for y in yy];C=gf(np.array([(q.min(0)+q.max(0))/2 for q in cc]),1.,axis=0);c=np.array([np.interp(M[:,1],yy,C[:,i]) for i in range(3)]).T;c[:,1]=0
    M=Ro.from_euler('y',(tw*sm((.75-M[:,1])/.5))[:,None],degrees=True).apply(M-c)+c;M=Ro.from_euler('y',YAW,degrees=True).apply(M);yh=1.0;o=[];yl=np.arange(.10,yh+.10,.02)
    for y in yl:
        s=M[abs(M[:,1]-y)<.012];a,b=np.percentile(s[:,0],[.6,99.4]);l=L(np.array([y]))[0];K=np.clip((R(np.array([y]))[0]-l)/(b-a),.88,1.14) if R is not None and .17<y<.80 else 1.0
        o.append((s[:,0].mean(),K,l+(s[:,0].mean()-a)*K,s[:,2].mean(),zc(y)))
    o=gf(np.array(o),1.6,axis=0);g=lambda j:np.interp(M[:,1],yl,o[:,j]);Q=M.copy();Q[:,0]=(M[:,0]-g(0))*g(1)+g(2);Q[:,2]=(M[:,2]-g(3))*g(1)+g(3)+g(4);print('k',o[::6,1].round(2),'dx',(o[:,2]-o[:,0]).round(3)[::6]);return uu,Q
for k,L,R,tw,zc in((z['right']&use,FL,None,0,lambda y:0.),(z['left']&use,NL,NR,-22,lambda y:0.)):
    uu,Q=lay(k,L,R,tw,zc);w=leg[uu][:,None];U[uu]=Q*w+U[uu]*(1-w)
V=U
at_=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
c=v0[(v0[:,1]>1.465)&(v0[:,1]<1.51)&use];n0=c[(c@np.array([-.45,0,.9])).argmax()]
fwd=Ro.from_euler('y',YAW,degrees=True)
m0=[n0,n0+[.012,-.055,-.022],n0+[.01,.085,-.012],[.02,1.545,-.045]];M=np.array([at_(p) for p in m0])
px=np.array([(653.5,598.5),(660.5,618.5),(655,570),(678,585)]);piv=at_([.0,1.40,.02])
def head(p,x,w):R_=Ro.from_rotvec(np.asarray(x[:3])[None]*w[:,None]);return R_.apply(p-piv)*(1+(x[6]-1)*w)[:,None]+piv+np.asarray(x[3:6])*w[:,None]
def res(x):q=pr(head(M,x,np.ones(4)))-px;return np.r_[(q/[[1],[1],[2],[6]]).ravel(),np.array(x[3:6])/.03,(x[6]-1.0)/.02,np.array([x[0]/.35,x[2]/.2,(x[1]-.50)/.08])]
s=min((least_squares(res,[a,b,c_,0,0,0,1.0]) for a in(-.2,0,.3) for b in(.4,.6) for c_ in(-.3,0,.3)),key=lambda r:r.cost);x=s.x;print('head',x.round(3),res(x).round(1))
h0=np.array([.0,1.555,.055]);r_=np.linalg.norm((v0-h0)/[1,1.05,1.12],axis=1);bun=(v0[:,1]>1.47)&(v0[:,2]<.06)&(r_>.092)&(v0[:,0]>-.03);u_=v0[bun].mean(0)-h0;u_/=np.linalg.norm(u_);p_=(v0-h0)@u_;bun=(p_>.060)&(np.linalg.norm(v0-h0-p_[:,None]*u_,axis=1)<.050)&(v0[:,1]>1.51);f=f[~bun[f].any(1)]
w=sm((v0[:,1]+.25*(v0[:,2]-.05)-1.32)/.13);w=w*(1-sm((np.abs(v0[:,0])-.06)/.06)*(1-sm((v0[:,1]-1.42)/.03)));V=head(V,x,w)
m=trimesh.Trimesh(V,f,process=False);c=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(f)),min_len=len(f)//30);m=trimesh.Trimesh(V,f[np.concatenate(c)],process=False);np.savez('o/body.npz',v=np.array(m.vertices),f=np.array(m.faces));print(m.bounds.round(3).tolist())
np.savez('o/bodyw.npz',v=world(m.vertices),f=np.array(m.faces));mk={k:world(at_(p)[None])[0] for k,p in dict(sl=[.155,1.36,0],sr=[-.155,1.36,0],neck=[0,1.42,0]).items()};np.savez('o/marks.npz',**mk);print({k:v.round(3).tolist() for k,v in mk.items()})
