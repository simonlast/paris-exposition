"""kface.py seated.npz -- the shaped face set into the child of G3.npz: closed skin, eased into the ball skull behind and the neck below"""
import sys,numpy as np,trimesh
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter as G
from sdf import field
from wrap import wrap
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
a=np.load(sys.argv[1]);dx=np.array([float(q) for q in sys.argv[2].split(',')]) if len(sys.argv)>2 else 0;v=a['v'].astype(float)+dx;f=a['f'];P=[v];r=v[f]
for _ in range(5):
    e=np.linalg.norm(r-np.roll(r,1,1),axis=2).max(1);r=r[e>.0006]
    if not len(r):break
    A,B,C=r[:,0],r[:,1],r[:,2];p,q,s=(A+B)/2,(B+C)/2,(C+A)/2;P.append(np.vstack([p,q,s]));r=np.vstack([np.stack(t,1) for t in((A,p,s),(p,B,q),(s,q,C),(p,q,s))])
lowy=v[:,1].min();rim=v[v[:,1]<lowy+.006];H=trimesh.convex.convex_hull(np.vstack([rim,rim+[0,.002,0]]));P.append(trimesh.sample.sample_surface(H,200000)[0]);P=np.vstack(P)
d=np.load('G3.npz');V,F_,k=d['v'].astype(float),d['f'],int(d['split']);c,cf=V[k:],F_[F_[:,0]>=k]-k
h=.0010;lo=np.minimum(P.min(0),[-.11,-.16,.05])-.012;n=np.ceil((np.maximum(P.max(0),[.03,0,.19])+.012-lo)/h).astype(int);print(n)
core=v.mean(0)
for w in(.0012,.0016,.0022,.003):
    try:U=wrap(P,lo,n,h,w,core=core,band=14);print('swell',w);break
    except SystemExit as e:print(e)
np.savez('kU.npz',U=U,lo=lo,h=h);K=field(c,cf,lo,n,h,band=16)
g=[(lo[i]+np.arange(n[i])*h).reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)];q=np.array([-.0418,-.0656,.1254]);u=[g[i]-q[i] for i in range(3)];rr=np.sqrt(sum(a*a for a in u))+1e-6
fc=(u[0]*.6157-u[2]*.788)/rr;uy=u[1]/rr          # towards his gaze, up
# the painted cap line goes; brows, eyes, nose, mouth and ears stay
e_=u[0]*.6157-u[2]*.788;hi=S((uy-.38)/.2);U0=U.copy()
from scipy.optimize import least_squares
pt,_,_,_=marching_cubes(U,0);pt=pt*h+lo;ps=pt[(pt[:,1]>q[1]+.014)&(np.linalg.norm(pt-q,axis=1)<.07)][::7]
el=least_squares(lambda z:(np.sqrt((((ps-z[:3])/z[3:])**2).sum(1))-1)*.045,[*q,.045,.045,.045],loss='soft_l1',f_scale=.0008,bounds=([*(q-.02),.036,.036,.036],[*(q+.02),.06,.06,.06])).x;print('skull',el.round(4))
E_=(np.sqrt(sum(((g[i]-el[i])/el[3+i])**2 for i in range(3)))-1)*el[3:].mean()/h;hi=S((uy-.24)/.34);U=U*(1-hi)+np.clip(E_,-14,14)*hi
cut=(-(np.maximum(0,.0)+ .004-e_))/h*-1  # keep the old child only behind the ears
gone=np.where((rr<.074)&(g[1]>-.119),(e_-.002+.020*S((g[1]+.108)/.014))/h,-30);U=np.maximum(U,(-.114+.026*S((-e_-.004)/.022)-g[1])/h);K2=np.maximum(K,gone);nk=S((uy+.55)/.2)
Z=smin(K2,U,.012/h);soft=(S(1.5-abs(e_+.022)/.018)*S((.0035/h*2-abs(Z))/4)).astype('f4')*S((uy+.30)/.2)*(rr<.066)*(1-S((.019-abs(np.sqrt(np.maximum(rr*rr-e_*e_-u[1]**2,0))-.045))/.006)*S((.030-abs(g[1]+.085))/.006)*S((e_+.020)/.006));Z=Z*(1-soft)+G(Z,.004/h)*soft;ch=(S(1-abs(g[1]+.117)/.012)*S((.082-rr)/.012)*S((uy*-1-.55)/.2)).astype('f4')
for sg in(.004,.004):Z=Z*(1-ch)+G(Z,sg/h)*ch
bk=(S(1-abs(e_+.015)/.016)*S((-g[1]-.074)/.010)*S((g[1]+.125)/.010)*S((.070-rr)/.01)*S((-uy-.1)/.2)).astype('f4');Z=Z*(1-bk*.8)+G(Z,.0035/h)*bk*.8
Z=G(Z,.5)
m=np.zeros(n,bool);b=(rr<.085);np.savez('kZ.npz',Z=Z.astype('f4'),lo=lo,h=h)
p,t,_,_=marching_cubes(np.where(b,Z,5),0);np.savez('kt.npz',v=((p*h+lo-q)*6).astype('f4'),f=t[:,::-1].astype('i4'),up=1)
