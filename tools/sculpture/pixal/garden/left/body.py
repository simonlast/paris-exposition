"""body.py : the carved marble (Powers, Greek Slave, CC0) without arms, pillar and base, brought onto the outlines that A47983 shows of the middle figure. o/carved.npz"""
import numpy as np,trimesh;from scipy.interpolate import PchipInterpolator as PC;from scipy.spatial.transform import Rotation as Ro;from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
from fig import *
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load('o/s1.npz');v0,f=z['v'].astype(float),z['f'];use=np.zeros(len(v0),bool);use[f]=1
cy=lambda c:at([(230,c)])[0,1];Y=PC([.05,.10,.505,.838,1.033,1.23,1.40,1.70],[cy(1345),cy(1308),cy(1010),cy(755),cy(590),cy(425),cy(275),cy(40)])
V=v0.copy();V[:,1]=Y(v0[:,1]);S=(cy(275)-cy(1308))/1.30;print('scale',S,'height',cy(50)-cy(1308))
T=np.array([(340,114,326),(430,114,330),(500,122,328),(560,132,328),(620,132,334),(690,116,346),(760,108,350),(840,108,350),(920,110,348),(1000,113,344),(1080,122,342),(1160,130,340),(1240,136,336),(1310,136,336)],float)
ty=np.array([cy(c) for c in T[:,0]]);tl=at(T[:,[1,0]])[:,0];tr=at(T[:,[2,0]])[:,0];o=np.argsort(ty)
ys=np.arange(ty.min(),ty.max(),.012);ok=use&(v0[:,1]<1.30);E=np.array([np.percentile(V[ok&(abs(V[:,1]-y)<.012)][:,0],[.3,99.7]) if (ok&(abs(V[:,1]-y)<.012)).sum()>8 else [np.nan]*2 for y in ys]);g=np.isfinite(E[:,0]);E=np.array([gf(np.interp(ys,ys[g],E[g,j]),2) for j in(0,1)]).T
L=np.interp(ys,ty[o],tl[o]);R=np.interp(ys,ty[o],tr[o]);k=(R-L)/(E[:,1]-E[:,0]);d=L-E[:,0]*k;k,d=gf(k,2),gf(d,2);print('widths x',k.round(2)[::8])
top=ys[-1];kk=np.interp(V[:,1],ys,k);dd=np.interp(V[:,1],ys,d);V[:,0]=V[:,0]*kk+dd;V[:,2]=V[:,2]*np.where(v0[:,1]<1.4,S*1.02,S)
# the trailing foot comes forward beside the other, a copy of the good one mirrored
ns={};exec(open('../../right/body.py').read().split('da,dl=cap')[0],ns);cap,LEGS=ns['cap'],ns['LEGS'];u0=v0
ll,lr=cap(u0,LEGS[1:]),cap(u0,LEGS[:1]);far=sm((lr-ll+.01)/.02)*(v0[:,1]<.60);V[:,0]-=.0*far;V[:,2]+=.17*far*sm((.50-v0[:,1])/.42)
toe=sm((.25-v0[:,1])/.10)*(lr<ll);ank=V[use&(lr<ll)&(np.abs(v0[:,1]-.205)<.012)].mean(0);V=ank+Ro.from_rotvec(np.c_[0*toe,-.62*toe,0*toe]).apply(V-ank)
rf=use&(u0[:,0]<-.03)&(u0[:,1]<.27)&(lr<.03);G=f[rf[f].all(1)][:,::-1];ring=lambda q:V[q].mean(0);ra=ring(rf&(np.abs(v0[:,1]-.205)<.012));la=ring(use&(u0[:,0]>-.09)&(lr>ll)&(np.abs(v0[:,1]-.205)<.012));Q=(V-ra)*[-1,1,1];Q=Ro.from_euler('y',2,degrees=True).apply(Q)+[la[0]+.012,ra[1],la[2]];np.savez('o/footL.npz',v=Q[np.unique(G)],f=np.searchsorted(np.unique(G),G));print('ankles',ra,la)
f=f[~((lr>ll)&(u0[:,0]>-.09)&(v0[:,1]<.205))[f].any(1)]
at_=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
# head: bowed, a little to her left, tilted
c=v0[(v0[:,1]>1.465)&(v0[:,1]<1.51)&use];nd=np.array([-.45,0,.9]);n0=c[(c@nd).argmax()];m0=[n0,n0+[.012,-.055,-.022],n0+[.01,.085,-.012],[0,1.64,.06]];M=np.array([at_(p) for p in m0]);print('nose',n0,M.round(3))
px=np.array([(152,138),(176,196),(166,96),(228,48)])/K+C0;piv=at_([.0,1.40,.02])
def head(p,x,w):R_=Ro.from_rotvec(np.asarray(x[:3])[None]*w[:,None]);return R_.apply(p-piv)*(1+(x[6]-1)*w)[:,None]+piv+np.asarray(x[3:6])*w[:,None]
def res(x):q=pr(head(M,x,np.ones(4)))-px;return np.r_[(q/[[1],[1],[1.2],[1.2]]).ravel(),np.array(x[3:6])/.05,(x[6]-.93)/.03,(x[0]-.0)/.1,(x[1]+.75)/.12]
x=least_squares(res,[.3,-.2,0,0,0,0,1.]).x;print('head',x.round(3),res(x).round(1))
w=sm((v0[:,1]+.25*(v0[:,2]-.05)-1.32)/.13);w=w*(1-sm((np.abs(v0[:,0])-.06)/.06)*(1-sm((v0[:,1]-1.42)/.03)));V=head(V,x,w)
h0=np.array([.0,1.555,.055]);r_=np.linalg.norm((v0-h0)/[1,1.05,1.12],axis=1);bun=(v0[:,1]>1.47)&(v0[:,2]<.06)&(r_>.092)&(v0[:,0]>-.03);u_=v0[bun].mean(0)-h0;u_/=np.linalg.norm(u_);p_=(v0-h0)@u_;bun=(p_>.060)&(np.linalg.norm(v0-h0-p_[:,None]*u_,axis=1)<.050)&(v0[:,1]>1.51);f=f[~bun[f].any(1)]
m=trimesh.Trimesh(V,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));np.savez('o/carved.npz',v=np.array(m.vertices),f=np.array(m.faces));print(m.bounds.round(3).tolist())
mv=np.array(m.vertices);tp=mv[:,1].max();s__=mv[abs(mv[:,1]-tp+.07)<.01];hc=np.array([(s__[:,0].min()+s__[:,0].max())/2,tp-.086,(s__[:,2].min()+s__[:,2].max())/2]);np.savez('o/marks.npz',hc=hc,face=head(M,x,np.ones(4)),sl=at_([-.155,1.36,0]),sr=at_([.155,1.36,0]));print('hc',hc,'shoulders',at_([-.155,1.36,0]),at_([.155,1.36,0]));print('elbow px',at([(105,300),(92,560),(138,745),(328,300),(347,560),(285,590)]).round(3).tolist())
