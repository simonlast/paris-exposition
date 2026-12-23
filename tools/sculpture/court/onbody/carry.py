"""carry the carved shape from the body it has to the body the plate shows; the garland keeps its place and takes the plate's outline"""
import numpy as np,sys,cv2,trimesh
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from view import *
from grid import g
a=np.load('w0.npz');b=np.load('f0.npz');K_=1.989;OFF=np.array([0,1.12,0])
ix=np.where(~np.load('skip.npy'))[0];AH=a['v'][~np.isin(np.arange(len(a['v'])),ix)]-[0,.03,0];A,Bv=a['v'][ix]-[0,.03,0],b['v'][ix].astype(float)
def far(P,n):
    s=[0];d=np.linalg.norm(P-P[0],axis=1)
    for _ in range(n):j=int(d.argmax());s.append(j);d=np.minimum(d,np.linalg.norm(P-P[j],axis=1))
    return np.array(s)
d=np.load('Wcut.npz');v=d['v'].astype(float)*K_+OFF;f=d['f']
# without the slab: it is built again afterwards, flat
s=far(A,420);S,D=A[s],Bv[s]-A[s]
rng=np.random.default_rng(0);c=v[rng.choice(len(v),40000,replace=False)];dist=np.minimum(cKDTree(A).query(c)[0],cKDTree(AH).query(c)[0]-.03)
G=c[(dist>.085)&((c[:,1]<1.75))];G=G[far(G,260)];S=np.r_[S,G];D=np.r_[D,np.zeros_like(G)]
LE=np.array([(225,107),(250,101),(300,95),(340,94),(400,97),(450,96),(500,97),(550,98),(570,91),(585,87),(603,86)],float)
RE=np.array([(130,225),(150,240),(180,251),(210,260),(250,262),(264,255),(300,260),(350,260),(390,256),(402,254),(450,254),(500,254),(560,253),(585,258),(640,259)],float)
def solve():
    r=RBFInterpolator(S,D,kernel='thin_plate_spline',smoothing=np.r_[np.full(421,2e-4),np.full(len(S)-421,1e-3)],degree=1);return lambda p:p+np.concatenate([r(p[i:i+40000]) for i in range(0,len(p),40000)])
sm=np.arange(0,len(v),12);X,Y=None,None
go=solve();right=np.array([np.cos(np.radians(CAM[3])),0,np.sin(np.radians(CAM[3]))])
cs,sn=np.cos(SITE['f']),np.sin(SITE['f']);rl=right@np.array([[cs,0,sn],[0,1,0],[-sn,0,cs]])   # the plate's right, in her frame
for it in range(3):
    q=go(v[sm]);p=pix(q);add=[];dd=[];e=[]
    for E,sg in((LE,-1),(RE,1)):
        for y,x in E:
            k=np.where(abs(p[:,1]-y)<2.5)[0]
            if not len(k):continue
            j=k[np.argmax(sg*p[k,0])];m=(x-p[j,0])*.0037;e.append(round(x-p[j,0],1));near=k[abs(p[k,0]-p[j,0])<3][::4][:12]
            for t in near:add.append(v[sm][t]);dd.append(q[t]+rl*m-v[sm][t])
    print(it,e);
    if it==2:break
    base=len(s)+len(G);S=np.r_[S[:base],np.array(add)] if it==0 else np.r_[S,np.array(add)];D=np.r_[D[:base],np.array(dd)] if it==0 else np.r_[D,np.array(dd)]
    # drop the held points beside the ones that move
    k=np.ones(len(S),bool);t=cKDTree(np.array(add)).query(S[421:base])[0];k[421:base]=t>.16;keep=k
    S0,D0=S,D;S,D=S[keep],D[keep]
    go=solve()
    S,D=S0,D0
q=go(v);np.savez('W1.npz',v=q,f=f)
im,ms,_=draw(q,f,2);p=cv2.resize(cv2.imread('her.png'),None,fx=2,fy=2);c=p.copy();ct,_=cv2.findContours(ms,0,2);cv2.drawContours(c,ct,-1,(0,0,255),1)
a=np.hstack([c,im])[:1400];b=np.vstack([np.hstack([g(q,f,t,-.65,.65,0,2.15,325) for t in(0,90)]),np.hstack([g(q,f,t,-.65,.65,0,2.15,325) for t in(-90,180)])]);b=cv2.copyMakeBorder(b,0,max(0,1400-len(b)),0,0,0)[:1400];cv2.imwrite('W1.jpg',np.hstack([a,b]))
