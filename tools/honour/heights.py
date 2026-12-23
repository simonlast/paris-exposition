"""hgt.py normals.npy picture.png out.npz metres [edge cut] : a relief whose bodies stand off the ground"""
import sys;sys.path.insert(0,__file__.rsplit('/',2)[0]+'/sculpture')
import cv2,numpy as np
from relief import integrate,blur
n=np.load(sys.argv[1]).astype('f4');n=np.dstack([cv2.medianBlur(n[...,i],5) for i in range(3)]);p=cv2.imread(sys.argv[2],0);met=float(sys.argv[4]);H,W=p.shape
off=np.zeros((H,W),'u1')
for r in (sys.argv[10].split(';') if len(sys.argv)>10 else []):
    # things the redraw invented: plain ground
    cv2.fillPoly(off,[np.array(list(map(int,r.split(',')))).reshape(-1,2)],1)
o_=blur(cv2.dilate(off,np.ones((5,5),'u1')).astype('f4'),1.5)[...,None];n=n*(1-o_)+np.array([0,0,1],'f4')*o_
z=np.clip(n[...,2],.25,1);gx=-n[...,0]/z;gy=n[...,1]/z
m=np.ones((H,W),'f4');br=.1*W
# plain ground faces the viewer: take out the camera's tilt read from the median
gx-=np.median(gx);gy-=np.median(gy)
gx=gx-.7*blur(gx,br);gy=gy-.7*blur(gy,br)
h=integrate(gx.astype('f4'),gy.astype('f4'))
dark=float(sys.argv[5]) if len(sys.argv)>5 else 165
g=((n[...,2]/np.linalg.norm(n,axis=2)>.955)&(cv2.GaussianBlur(p,(0,0),3)<dark)).astype('u1')
g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9),'u1'));g=cv2.erode(g,np.ones((7,7),'u1')).astype('f4');c,l,st,ce=cv2.connectedComponentsWithStats(g.astype('u1'));no=[]
for q in (sys.argv[6].split(',') if len(sys.argv)>6 and sys.argv[6] else []):
    # flat cloth taken for ground, named by the middle of the patch: x:y
    d=np.hypot(*(ce[1:]-np.array(list(map(float,q.split(':'))))).T);k=int(np.argmin(d))+1
    if d[k-1]<25: no.append(k)
for i in range(1,c):
    if st[i,4]<250 or i in no: g[l==i]=0

for r in (sys.argv[7].split(';') if len(sys.argv)>7 else []):
    x0,y0,x1,y1=map(int,r.split(','));g[y0:y1,x0:x1]=np.maximum(g[y0:y1,x0:x1],n[y0:y1,x0:x1,2]/np.linalg.norm(n[y0:y1,x0:x1],axis=2)>.93)
g[off>0]=1;G=g.copy();lab=[(i,int(ce[i,0]),int(ce[i,1]),st[i,4]) for i in range(1,c) if st[i,4]>=250]
base=blur(h*g,45)+1e-3*blur(h*g,160);w_=blur(g,45)+1e-3*blur(g,160);base/=np.maximum(w_,1e-9);h=h-base
flatten=np.maximum(blur(g,2.5),blur(off.astype('f4'),1.5)*1.17);h=np.maximum(h,-.002*W/met)*(1-.85*flatten)
for r in (sys.argv[8].split(';') if len(sys.argv)>8 and sys.argv[8] else []):
    # a round rod sunk into the ground beside a body: x0,y0,x1,y1,radius
    x0,y0,x1,y1,q=map(float,r.split(','));Y,X=np.mgrid[:H,:W].astype('f4');t=np.clip(((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1);d2=(X-x0-t*(x1-x0))**2+(Y-y0-t*(y1-y0))**2
    h=np.maximum(h,np.where(d2<q*q,q*(1-d2/(q*q))*.8,-9))
if len(sys.argv)>9:
    # leave out the frame round the panel
    x0,y0,x1,y1=map(int,sys.argv[9].split(','));c_=lambda a:cv2.resize(a[y0:y1,x0:x1],(W,H),interpolation=cv2.INTER_CUBIC)
    h,gx,gy,flatten=map(c_,(h,gx,gy,flatten));p=c_(p);G=c_(G)
nn=np.dstack([-gx*(1-.85*flatten),gy*(1-.85*flatten),np.ones_like(gx)]);nn/=np.linalg.norm(nn,axis=2,keepdims=True)
np.savez(sys.argv[3],h=(h*met/W).astype('f4'),n=nn.astype('f4'),metres=met)
dy,dx=np.gradient(h);q=np.dstack([-dx,dy,np.ones_like(h)]);q/=np.linalg.norm(q,axis=2,keepdims=True)
s=np.clip(q@np.array([-.5,.55,.67]),0,1)**(1/2.2)*220;g=(h-np.percentile(h,1))/np.ptp(np.percentile(h,[1,99]))*255
cv2.imwrite(sys.argv[3][:-4]+'.jpg',np.vstack([s,np.clip(g,0,255)]).astype('u1'));o=np.dstack([p,p,p]);o[G>0]=o[G>0]//2+np.array([0,0,127],'u1')
for i,x,y,_ in lab: cv2.putText(o,str(i),(x-10,y+5),0,.6,(0,255,255) if i not in no else (255,0,0),2)
cv2.imwrite(sys.argv[3][:-4]+'-over.jpg',o);print('depth mm',np.percentile(h,[1,25,50,75,99])*met/W*1000)
