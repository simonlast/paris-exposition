"""flowers.py : height of the garland, in mm, over its rolled-out skin. Roses where the photograph shows them, leaves on its pale spots; round the unseen sides the seen strip repeats, mirrored"""
import numpy as np,cv2
from scipy import ndimage as nd
from strip import ARC,px
rng=np.random.default_rng(3);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
i0=int(np.load('o/strip.npy')[0]);a,b=280,520 # seen strip, mm
c=cv2.imread('o/strip.png',0).astype('f4');g=cv2.GaussianBlur(np.log(c+10),(0,0),2);d=g-cv2.GaussianBlur(g,(0,0),40)
# x mm, height m, half width, half height mm
ROSE=[(358,.34,23,29),(411,.285,23,29),(362,.262,30,32),(410,.495,27,35),(310,.51,29,29),(322,.435,33,30),(481,.632,21,24),(350,.09,22,38),(431,.095,24,29),(457,1.003,23,33),(388,1.035,31,29),(446,.872,31,29),(319,.94,29,27),(328,.86,25,22),(415,.93,26,25),(330,.70,24,22),(440,.70,26,28),(300,1.215,25,25),(352,1.24,27,26),(300,1.33,26,27),(390,1.32,24,26),(345,1.39,26,24),(470,.42,26,28),(455,.17+.12,18,20),(375,1.09,20,18)]
E=[]
s=cv2.GaussianBlur(d,(0,0),6);pk=(s==nd.maximum_filter(s,17))&(s>-.12);J=[cv2.GaussianBlur(q,(0,0),9) for q in(lambda x,y:(x*x,x*y,y*y))(cv2.Sobel(s,cv2.CV_32F,1,0),cv2.Sobel(s,cv2.CV_32F,0,1))]
for v,u in np.argwhere(pk):
    y=1.6-v*px
    if not(a-4<u<b+4) or y>1.40 or y<.01 or any(((u-x)/(rx+3))**2+((y-Y)*1000/(ry+3))**2<1 for x,Y,rx,ry in ROSE):continue
    xx,xy,yy=[q[v,u] for q in J];th=.5*np.arctan2(2*xy,xx-yy)+np.pi/2;E.append((u,y,rng.uniform(13.5,17),rng.uniform(22,29),th))
def grid(x0,x1,y0,y1):
    # leaves in the gaps nothing fills yet
    for y in np.arange(y0,y1,.020):
        for x in np.arange(x0,x1,20):
            u,Y=x+rng.uniform(-6,6),y+rng.uniform(-.006,.006)
            if all(((u-e[0])/19)**2+((Y-e[1])/.021)**2>1 for e in E) and not any(((u-r[0])/(r[2]-1))**2+((Y-r[1])*1000/(r[3]-1))**2<1 for r in ROSE):E.append((u,Y,rng.uniform(13,16.5),rng.uniform(21,27),rng.uniform(0,np.pi)))
grid(a,b,.02,.125);grid(a,b,.225,1.42);print('roses',len(ROSE),'leaves',len(E))
W=int(ARC[-1]*1000);Hh=c.shape[0];H=np.full((Hh,W+240),-2.6,'f4')
def put(u,y,R,f):
    v=(1.6-y)*1000;x0,x1,y0,y1=int(u-R),int(u+R)+1,int(v-R),int(v+R)+1;x0=max(x0,0);y0=max(y0,0);x1=min(x1,W+240);y1=min(y1,Hh)
    if x1<=x0 or y1<=y0:return
    X,Y=np.meshgrid(np.arange(x0,x1)-u,np.arange(y0,y1)-v);h=f(X,Y);H[y0:y1,x0:x1]=np.maximum(H[y0:y1,x0:x1],h)
def rose(rx,ry,ph,sg):
    def f(X,Y):
        r=np.sqrt((X/rx)**2+(Y/ry)**2);t=np.arctan2(Y/ry,X/rx)*sg;k=r*3.1+.16*np.sin(5*t+ph)*np.clip(r*2,0,1)+t/(2*np.pi)*(r<.62)*.9;w=k-np.floor(k)
        return np.where(r<1.04,9.5*np.sqrt(np.clip(1.09-r*r,0,1))-3.4*np.clip((w-.55)/.45,0,1)**1.5-2.2*np.exp(-(r/.13)**2)+.5-1.2*sm((.12-np.abs(w-.02))/.12),-9)
    return f
def leaf(w,l,th,z,bend):
    def f(X,Y):
        p=X*np.cos(th)+Y*np.sin(th);q=-X*np.sin(th)+Y*np.cos(th);q=q+bend*(p/l)**2*w;e=np.abs(q)/(w*np.sqrt(np.clip(1-(p/l)**2,1e-3,1))*(1-.25*p/l));o=np.clip(1-e**2.2,0,1)
        return np.where((np.abs(p)<l)&(e<1),z+5.5*o**.6-2.0*np.exp(-(q/1.7)**2)*(np.abs(p)<l*.8)-.5*np.abs(np.sin((p*.8+np.abs(q)*.8)/2.6))*o-1.8*(p/l)**2,-9)
    return f
L=b-a;S=i0+a
for k in range(-3,8):
    fx=k%2;fl=k%4>=2
    mx=lambda x:S+k*L+((b-x) if fx else (x-a))
    def my(y):
        if fl:
            for lo,hi in((.225,.75),(.80,1.14)):
                if lo<=y<=hi:return lo+hi-y
        return y
    for (x,y,p,q) in ROSE+[(x,1.42+(1.40-y),p,q) for x,y,p,q in ROSE if y>1.24]:put(mx(x),my(y),max(p,q)*1.1,rose(p,q,rng.uniform(0,6),1-2*fx))
    for (x,y,w,l,th) in E+[(x,1.42+(1.42-y),w,l,-th) for x,y,w,l,th in E if y>1.24]:
        y2=my(y);t2=th*(-1 if fx else 1)*(-1 if y2!=y else 1);put(mx(x),y2,l*1.05,leaf(w,l,t2,rng.uniform(-.8,1.8),rng.uniform(-.5,.5)))
y=(1.6-np.arange(Hh)*px)[:,None];x=np.arange(W+240)[None];fl=(3.*np.sqrt(np.abs(np.sin(np.pi*x/22)))-1)
m1=sm((y-.158)/.004)*sm((.204-y)/.004);m2=sm((.002-y)/.004);H=H*(1-m1-m2)+fl*(m1+m2)
m=sm((y-.128)/.005)*sm((.160-y)/.004);H=H*(1-m)+1.5*m;m=sm((y-.200)/.004)*sm((.226-y)/.005);H=H*(1-m)-5*m
for lo,hi in((.755,.795),(1.148,1.185)):m=sm((y-lo+.012)/.012)*sm((hi+.012-y)/.012);H=H*(1-.35*m)-2.*m
H=nd.gaussian_filter(H,.9)[:,:W].astype('f4');np.save('o/flowers.npy',H.astype('f4'));v=cv2.Sobel(H,cv2.CV_32F,1,0)*.12+cv2.Sobel(H,cv2.CV_32F,0,1)*.16
sh=(120+v*110+H*5).clip(0,255).astype('u1');cv2.imwrite('/tmp/f.png',np.hstack([sh[300:1500,S-100:S+500],(128+d*560).clip(0,255).astype('u1')[300:1500,a:b]]))
