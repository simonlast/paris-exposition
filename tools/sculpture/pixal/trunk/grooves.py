"""grooves.py : every cut in the bark that the plate shows, found as a dark line, thinned to its middle, kept only when long -> o/grooves.npz
   d = distance in plate pixels to the nearest cut, w = strength there"""
import numpy as np,cv2
from scipy import ndimage as nd
from skimage.morphology import skeletonize,remove_small_objects
from skimage.measure import label,regionprops
K=6;X0,Y0=725,500;W,H=45,480   # plate window
a=np.load('o/avg.npy').mean(2)[Y0-480:Y0-480+H,X0-580:X0-580+W].astype('f4')
b=cv2.resize(a,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC);b=cv2.GaussianBlur(b,(0,0),2.2)
loc=cv2.GaussianBlur(b,(0,0),28);sd=np.sqrt(cv2.GaussianBlur((b-loc)**2,(0,0),40))+4;n=(b-loc)/sd
# dark lines, looked for with long thin strokes in every direction
px=(np.arange(W*K)+.5)/K+X0;py=(np.arange(H*K)+.5)/K+Y0;PX,PY=np.meshgrid(px,py)
free=(((PX-745.5)/16)**2+((PY-780)/14)**2<1)|(PY<572)|(PY>942)   # knot, crown and foot: cuts in every direction, elsewhere along the stem
best=np.full(n.shape,-9.,'f4')
for t in np.arange(0,180,7.5):
    c,s=np.cos(np.radians(t)),np.sin(np.radians(t));g=np.arange(-20,21);X,Y=np.meshgrid(g,g);u=X*c+Y*s;v=-X*s+Y*c;S=4.2
    k=np.exp(-u*u/(2*8**2))*(v*v/S**2-1)*np.exp(-v*v/(2*S*S));k-=k.mean();k/=np.abs(k).sum();q=cv2.filter2D(n,-1,k.astype('f4'));best=np.where(free|(abs(t-90)<33),np.maximum(best,q),best)
hi=best>np.where(free,.40,.27);lo=best>np.where(free,.26,.13);L,_=nd.label(lo,np.ones((3,3)));keep=np.unique(L[hi]);m=np.isin(L,keep[keep>0])
m&=(PX>732)&(PX<764)&~((PY>846)&(PY<878));m&=~(PY<536)&~((PX>755)&(PY<585))&~((PX>756)&(PY>930))
sk=skeletonize(m);l=label(sk,connectivity=2);out=np.zeros_like(sk)
# spurs shorter than 3 plate pixels are cut off
def prune(s,n):
    k=np.ones((3,3));s=s.copy()
    J=s&(nd.convolve(s.astype(int),k,mode='constant')>3);J=nd.binary_dilation(J,k);b=s&~J;l,c=nd.label(b,k)
    e=s&(nd.convolve(s.astype(int),k,mode='constant')==2)
    for i,o in enumerate(nd.find_objects(l),1):
        q=l[o]==i
        if q.sum()<n and (e[o]&q).any():s[o]&=~q
    return skeletonize(s)
l=label(prune(prune(sk,3*K),3*K),connectivity=2)
for r in regionprops(l):
    y,x=r.centroid;y=y/K+Y0;x=x/K+X0;fr=(((x-745.5)/16)**2+((y-780)/14)**2<1) or y<572 or y>942
    if r.area>=(5 if fr else 9)*K:out[l==r.label]=1
d,ix=nd.distance_transform_edt(~out,return_indices=True);w=np.clip(best[ix[0],ix[1]]/.45,.35,1);np.savez('o/grooves.npz',d=(d/K).astype('f4'),w=cv2.GaussianBlur(w.astype('f4'),(0,0),4),K=K,X0=X0,Y0=Y0)
v=cv2.cvtColor(np.clip(128+n*50,0,255).astype('u1'),8);q=v.copy();q[nd.binary_dilation(out)]=(0,0,255);n=960
cv2.imwrite('/tmp/gr.png',np.hstack([np.hstack([v[i*n:(i+1)*n],q[i*n:(i+1)*n]]) for i in range(3)]))
