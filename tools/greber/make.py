"""The herms of Gréber's garden: a tapering shaft and a bowed head in a wreath.
Shaft, shoulders, height, tilt of the head, the wreath and
the roll at the nape are measured in A47177 and A47960S, whose head is 40 pixels wide.
Head, hair and neck are one real carving, Hiram Powers's Greek Slave (CC0), see hair.py.
    python tools/greber/make.py herm.npz
    python tools/sculpture/pack.py herm.npz public/sculpture/greber-herm --height 1.83 --faces 26000 --far 2500 --cells 1300
"""
import sys,numpy as np
from scipy import ndimage
from pathlib import Path
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from one_skin import one_skin
rng=np.random.default_rng(1925)
parts=[]
def add(v,f):parts.append((np.asarray(v,float),np.asarray(f,int)))
def loft(rings):
    V=[];F=[];r=len(rings[0])
    for q in rings:V+=q
    for i in range(len(rings)-1):
        for k in range(r):p,q=i*r+k,i*r+(k+1)%r;F+=[(p,q+r,q),(p,p+r,q+r)]
    F+=[(0,k,k+1) for k in range(1,r-1)]+[((len(rings)-1)*r,(len(rings)-1)*r+k+1,(len(rings)-1)*r+k) for k in range(1,r-1)]
    v=np.array(V,float);f=np.array(F)
    if np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()<0:f=f[:,::-1]
    add(v,f)
_grain=ndimage.gaussian_filter(rng.normal(size=(64,64,256)),(1.4,1.4,1.4),mode='wrap');_grain/=_grain.std()*3
def uneven(x,z,y):   # worked stone, about 3 cm from one soft hollow to the next
    return sum(ndimage.map_coordinates(_grain,[[x*k],[z*k],[y*k]],order=1,mode='wrap')[0]*w for k,w in((60,1),(130,.35)))
def rect(w,d,y,z=0,c=.006):
    # A corner cut by c, points along the sides, and a faint unevenness of worked stone.
    x,q=w/2,d/2;k=[(-x+c,-q),(x-c,-q),(x,-q+c),(x,q-c),(x-c,q),(-x+c,q),(-x,q-c),(-x,-q+c)];o=[]
    for i in range(8):
        a,b=np.array(k[i]),np.array(k[(i+1)%8]);m=2 if i%2 else 14
        for t in np.arange(m)/m:
            g=a+(b-a)*t;h=.0011*uneven(g[0]+i,g[1],y);g=g*(1+h/np.linalg.norm(g));o.append((g[0],y,g[1]+z))
    return o
def rise(a,b,m):return [rect(*(np.array(a)+(np.array(b)-a)*t)) for t in np.linspace(0,1,m)]
# Widths in A47177: 22 cm at the foot, 17 cm above it, 27 cm at the shoulders.
loft(rise((.222,.2,0),(.222,.2,.148),9)+[rect(.212,.19,.155)])
loft(rise((.165,.155,.14),(.17,.16,.2),4)+rise((.171,.161,.22),(.2605,.2222,1.36),58)
    # Round shoulders that slope up under the hair and hollow into the neck, whose foot is a
    # softened square. They leave the shaft in its own line, so no rule shows, as in both plates.
    # The flare of the shaft eases into them over 10 cm. A quicker turn shows as a seam.
    +[rect(.2605-.1195*t**3.4-.041*t**12+.0173*t*(1-t)**3,.2222-.0862*t**3.4-.04*t**12+.0118*t*(1-t)**3,1.36+.19*t,.003*t**5,.006+.028*t**5)
      for t in np.linspace(.03,1,56)])
S=1.13;bow=np.radians(24);R=np.array([[1,0,0],[0,np.cos(bow),-np.sin(bow)],[0,np.sin(bow),np.cos(bow)]])
piv=np.array([0,-.12,-.1])
NECK=np.linspace(-.25,-.05,201);WIDE=ndimage.gaussian_filter1d(np.interp(NECK,[-.2,-.17,-.145,-.115,-.085],[.1,.094,.084,.078,.1]),11,mode='nearest')
def place(v):
    v=np.asarray(v,float);t=np.clip((v[:,1]+.17)/.075,0,1);t=t*t*(3-2*t)
    d=(v-piv);o=np.empty_like(v)
    for i in range(3):o[:,i]=(1-t)*d[:,i]+t*(d@R.T)[:,i]
    # The scan's neck widens to chest and shoulders. They keep within a slope that runs out
    # into the shaft's own shoulders, which are wider than deep.
    o=o*S+np.array([0,1.6,-.012]);g=np.clip((-.1-v[:,1])/.1,0,1);z0=-.018*(1-g);deep=1+.25*g
    x,z=o[:,0].copy(),(o[:,2]-z0)*deep;r=np.hypot(x,z)+1e-9
    m=np.interp(v[:,1],NECK,WIDE);n=.85*m;k=np.where(r>n,n+(m-n)*(1-np.exp(-(r-n)/(m-n))),r)/r
    w=np.clip((-.08-v[:,1])/.03,0,1)*np.clip(np.maximum((.045-v[:,2])/.03,(-.1-v[:,1])/.02),0,1);w=w*w*(3-2*w);k=1-w+w*k
    o[:,0]=x*k;o[:,2]=z0+z*k/deep;return o
shaft=parts[:];del parts[:]
head=np.load(Path(__file__).with_name('head.npz'));hv,hf=head['v']/1e5,head['f']
add(place(hv),hf)
# The wreath is laid on the carved head itself, so it hugs brow and hair all the way round.
ray=RayMeshIntersector(trimesh.Trimesh(hv,hf,process=False));AN=np.radians(np.arange(-180,180,1.5));YY=np.arange(-.03,.1101,.002)
g=np.stack(np.meshgrid(AN,YY,indexing='ij'),-1).reshape(-1,2);d=np.c_[np.sin(g[:,0]),0*g[:,0],np.cos(g[:,0])];o=np.c_[0*g[:,0],g[:,1],0*g[:,0]-.085]+d*.2
hit,i,_=ray.intersects_location(o,-d,multiple_hits=False)
skin=np.full(len(o),.085);skin[i]=np.linalg.norm(hit[:,[0,2]]-[0,-.085],axis=1);skin=ndimage.gaussian_filter(skin.reshape(len(AN),-1),(2,2),mode=('wrap','nearest'))
def on(a,y,out):   # a from the brow to either side, out from the skin
    a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float));k=((a+np.pi)%(2*np.pi))/np.radians(1.5)
    r=ndimage.map_coordinates(np.vstack([skin,skin[:1]]),[k,(y+.03)/.002],order=1,mode='nearest')+out
    return np.stack([r*np.sin(a),y,-.085+r*np.cos(a)],-1)
def line(a):return .064-.0115*np.abs(a)**1.15   # high on the brow, low above the knot
def leaf(a,up,l,w,lift,side):
    # A laurel leaf points to the brow and up or down from the stem. Its rib stands proud.
    N,M=15,9;u=np.linspace(0,1,N);turn=np.radians(30)*up;V=[]
    for t in u:
        half=w*np.sin(np.pi*t**.8)**.75*(1-.12*t)+.0004;along=l*t;c=np.linspace(-1,1,M)
        s=along*np.cos(turn)-c*half*np.sin(turn);h=along*np.sin(turn)+c*half*np.cos(turn)
        A=a-side*s/.092;y=line(a)+np.sign(up)*.002+h
        out=.0046+.0026*np.sin(np.pi*min(1,t*1.25))+lift*t**2
        V.append(on(A,y,out+.0013*np.exp(-(c/.16)**2)-.0014*np.abs(c)**1.5+.0012*c*np.sign(up)));V.append(on(A[::-1],y[::-1],out-.0066))
    V=np.array(V).reshape(N,2*M,3)
    F=[(i*2*M+k,i*2*M+(k+1)%(2*M),(i+1)*2*M+(k+1)%(2*M)) for i in range(N-1) for k in range(2*M)]+[(i*2*M+k,(i+1)*2*M+(k+1)%(2*M),(i+1)*2*M+k) for i in range(N-1) for k in range(2*M)]
    F+=[(0,k+1,k) for k in range(1,2*M-1)]+[((N-1)*2*M,(N-1)*2*M+k,(N-1)*2*M+k+1) for k in range(1,2*M-1)]
    v=V.reshape(-1,3);f=np.array(F)
    if trimesh.Trimesh(v,f,process=False).volume<0:f=f[:,::-1]
    add(place(v),f)
for s in(-1,1):
    for i in range(13):
        a=.38+.21*i+.05*rng.normal();temple=np.exp(-((a-1.3)/.3)**2);r=rng.random
        leaf(s*a,.75+.6*r(),.040+.012*r(),.0092+.002*r(),.002+.0015*r()+.007*temple,s)
        if i%4!=2:leaf(s*(a+.1),-.45-.6*r(),.034+.01*r(),.008+.002*r(),.001+.0015*r(),s)
# Its stem, one ring round the head.
t=np.linspace(-np.pi,np.pi,181)[:-1];n=len(t)
V=np.stack([on(t,line(t)+.0052*np.sin(x),.0012+.0039*np.cos(x)) for x in np.linspace(0,2*np.pi,12,endpoint=False)],1).reshape(-1,3);F=[]
for i in range(n):
    for j in range(12):p,q=i*12+j,i*12+(j+1)%12;P,Q=((i+1)%n)*12+j,((i+1)%n)*12+(j+1)%12;F+=[(p,q,Q),(p,Q,P)]
F=np.array(F);F=F if trimesh.Trimesh(V,F,process=False).volume>0 else F[:,::-1];add(place(V),F)
# The nape: the neck runs down under the hair into the shoulders in one slope, as in A47960S.
loft([[((.046+.05*u**1.8)*np.cos(t),1.585-.105*u,-.028+.008*u+(.044+.036*u**1.8)*np.sin(t)*(1 if np.sin(t)<0 else .78)) for t in np.linspace(0,2*np.pi,48,endpoint=False)] for u in np.linspace(0,1,24)])
# The shaft below is its own mesh. Both are cut open at one height, where they are the same, so
# no second skin lies under the first: that showed as a line across the shaft.
CUT=1.4
def side(v,f,up):
    m=trimesh.Trimesh(v,f,process=False).slice_plane([0,CUT,0],[0,up,0]);return np.asarray(m.vertices),np.asarray(m.faces)
v,f=shaft[-1];top=one_skin(parts,(v,f),CUT-.045,1.554)
parts=shaft[:-1]+[side(v,f,-1),side(*top,1)]
V=[];F=[];o=0
for v,f in parts:V.append(v);F.append(f+o);o+=len(v)
V=np.vstack(V);F=np.vstack(F);
# pack.py wants z up.
W=np.c_[V[:,0],-V[:,2],V[:,1]];np.savez(sys.argv[1],v=W.astype(np.float32),f=F.astype(np.int32));print(V.min(0),V.max(0))
