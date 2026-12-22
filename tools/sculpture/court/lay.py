"""1. Lay the restored head and hand, shaped on their own, over the body: both cameras saw the same photograph."""
import cv2,numpy as np
V=cv2.imread('Vc.png',-1);H=cv2.imread('Hc.png',-1)
def pre(a):g=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2GRAY).astype('f4');m=(a[...,3]>127);return np.where(m,g*.35+110,0).astype('f4')
v=pre(V);h=pre(H);best=None
top=v[:600]
for r in np.arange(4.2,5.6,.05):
    t=cv2.resize(h[40:1470,60:1470],None,fx=1/r,fy=1/r,interpolation=cv2.INTER_AREA);q=cv2.matchTemplate(top,t,cv2.TM_CCOEFF_NORMED);_,m,_,p=cv2.minMaxLoc(q)
    if best is None or m>best[0]:best=(m,r,p)
print(best);m,r,p=best   # Vc px = p + (Hc px - (60,40))/r
np.save('reg.npy',[r,p[0],p[1]])
y,t,D,s,cx,cy=np.load('Vcam.npy');yh,th,Dh,sh,chx,chy=np.load('Hcam.npy')
def rot(y,t):c,q=np.cos(y),np.sin(y);return np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]])@np.array([[c,0,-q],[0,1,0],[q,0,c]])
Rb,Rh=rot(y,t),rot(yh,th);S=6.
# bust centre (its image centre) in Vc 256 px
ux=(p[0]+(chx*S-60)/r)/S;uy=(p[1]+(chy*S-40)/r)/S;k=(sh/r)/s
d=np.load('Hs.npz');vh=d['v'].astype(float);b=np.load('Vs.npz');vb=b['v'].astype(float)
C=vh@Rh.T*k   # camera-aligned, origin projects at u
C[:,0]+=(ux-cx)/s;C[:,1]-=(uy-cy)/s
from scipy.spatial import cKDTree
B=vb@Rb.T
# depth from the front: compare foremost surface over the picture
def zb(P):
    g=np.full((400,400),-9.);i=((P[:,0]+.6)/1.2*400).astype(int);j=((P[:,1]+.6)/1.2*400).astype(int);o=(i>=0)&(i<400)&(j>=0)&(j<400);np.maximum.at(g,(j[o],i[o]),P[o,2]);return g
a,c=zb(B),zb(C);ok=(a>-5)&(c>-5);dz=a[ok]-c[ok];print('k',k,'dz',np.percentile(dz,[10,25,50,75,90]).round(4),ok.sum())
C[:,2]+=np.median(dz);W=C@Rb;np.savez('Hw.npz',v=W.astype('f4'),f=d['f'],up=1)
print(W.min(0),W.max(0),vb.min(0),vb.max(0))
m=np.vstack([vb,W+[.62,0,0],W+[1.3,0,0],vb+[1.3,0,0]]);n=len(vb);w=len(W);f=np.vstack([b['f'],d['f']+n,d['f']+n+w,b['f']+n+2*w]);np.savez('ov.npz',v=m.astype('f4'),f=f,up=1)
