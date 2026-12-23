"""The herms of Gréber's garden: a tapering shaft and a bowed head in a wreath.
Shaft, shoulders, height, tilt of the head, the bunches of hair beside the cheeks and
the locks on the shoulders are measured in A47177 and A47960S, whose head is 40 pixels
wide. The face is Hiram Powers's Greek Slave (tools/storefront/heads/README.md), CC0.
    python tools/greber/make.py herm.npz
    python tools/sculpture/pack.py herm.npz public/sculpture/greber-herm --height 1.852 --faces 26000 --far 2500 --cells 1300
"""
import sys,numpy as np
from head import load
rng=np.random.default_rng(1925)
parts=[]
def add(v,f):parts.append((np.asarray(v,float),np.asarray(f,int)))
def tube(path,rad,sides=10,flat=1.0):
    path=np.asarray(path,float);n=len(path);T=np.gradient(path,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
    ref=np.array([0,0,1.]);V=[];F=[]
    for i in range(n):
        a=np.cross(T[i],ref);a/=np.linalg.norm(a)+1e-9;b=np.cross(T[i],a)
        for k in range(sides):
            t=2*np.pi*k/sides;V.append(path[i]+rad[i]*(np.cos(t)*a+np.sin(t)*b*flat))
    for i in range(n-1):
        for k in range(sides):
            p,q=i*sides+k,i*sides+(k+1)%sides;F+=[(p,q,q+sides),(p,q+sides,p+sides)]
    c0,c1=len(V),len(V)+1;V+=[path[0],path[-1]]
    for k in range(sides):F+=[(c0,(k+1)%sides,k),(c1,(n-1)*sides+k,(n-1)*sides+(k+1)%sides)]
    v=np.array(V);f=np.array(F)
    if np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])).sum()<0:f=f[:,::-1]
    add(v,f)
def loft(rings):
    V=[];F=[];r=len(rings[0])
    for q in rings:V+=q
    for i in range(len(rings)-1):
        for k in range(r):p,q=i*r+k,i*r+(k+1)%r;F+=[(p,q+r,q),(p,p+r,q+r)]
    F+=[(0,k,k+1) for k in range(1,r-1)]+[((len(rings)-1)*r,(len(rings)-1)*r+k+1,(len(rings)-1)*r+k) for k in range(1,r-1)]
    v=np.array(V,float);f=np.array(F)
    if np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()<0:f=f[:,::-1]
    add(v,f)
def rect(w,d,y,z=0,c=.006):
    # A corner cut by c, points along the sides, and a faint unevenness of worked stone.
    x,q=w/2,d/2;k=[(-x+c,-q),(x-c,-q),(x,-q+c),(x,q-c),(x-c,q),(-x+c,q),(-x,q-c),(-x,-q+c)];o=[]
    for i in range(8):
        a,b=np.array(k[i]),np.array(k[(i+1)%8]);m=2 if i%2 else 14
        for t in np.arange(m)/m:
            g=a+(b-a)*t;h=.0007*(np.sin(41*g[0]+63*y+1.3)*np.sin(57*g[1]-38*y)+.6*np.sin(131*(g[0]+g[1])+97*y));g=g*(1+h/np.linalg.norm(g));o.append((g[0],y,g[1]+z))
    return o
def rise(a,b,m):return [rect(*(np.array(a)+(np.array(b)-a)*t)) for t in np.linspace(0,1,m)]
loft(rise((.255,.215,0),(.255,.215,.148),9)+[rect(.245,.205,.155)])
loft(rise((.19,.165,.14),(.195,.17,.2),4)+rise((.196,.171,.22),(.305,.235,1.405),60)+[rect(.31,.24,1.415),rect(.31,.24,1.43)]+rise((.305,.236,1.434,-.0005),(.2,.17,1.515,-.008),6)+rise((.193,.166,1.52,-.0085),(.135,.13,1.555,-.012),4))
S=1.13;bow=np.radians(24);R=np.array([[1,0,0],[0,np.cos(bow),-np.sin(bow)],[0,np.sin(bow),np.cos(bow)]])
piv=np.array([0,-.12,-.1])
def place(v):
    v=np.asarray(v,float);t=np.clip((v[:,1]+.17)/.075,0,1);t=t*t*(3-2*t)
    d=(v-piv);o=np.empty_like(v)
    for i in range(3):o[:,i]=(1-t)*d[:,i]+t*(d@R.T)[:,i]
    o=o*S+np.array([0,1.6,-.012]);low=o[:,1]<1.553   # the neck ends inside the collar
    o[low,0]=np.clip(o[low,0],-.05,.05);o[low,2]=np.clip(o[low,2],-.06,.035);return o
for v,f in load('waved'):add(place(v),f)
def on(a,y,out):   # round the skull, a from the brow to either side
    return np.array([ (.088+out)*np.sin(a), y, -.095+(.1+out)*np.cos(a)])
# wreath: two rows of pointed leaves that stand off the temples
def leaf(a,y,l,w,lift,side):
    c=on(a,y,-.003);t=np.array([np.cos(a),0,-np.sin(a)])*side;o=np.array([np.sin(a),0,np.cos(a)])
    d=t*.72+o*lift+np.array([0,.22,0]);d/=np.linalg.norm(d);s=np.cross(d,o);s/=np.linalg.norm(s);n=np.cross(s,d)
    if n@o<0:n=-n
    V=[];F=[];N=9
    for i in range(N):
        u=i/(N-1);h=w*np.sin(np.pi*min(1,u**.75*.97+.03))**.8+.0008
        p=c+d*l*u+n*(.006*np.sin(np.pi*u))
        V+=[p-s*h,p+n*.0045*(1-u)+n*.0025,p+s*h,p-n*.006]
    for i in range(N-1):
        for k in range(4):p,q=4*i+k,4*i+(k+1)%4;F+=[(p,q,q+4),(p,q+4,p+4)]
    F+=[(0,2,1),(0,3,2),(4*N-4,4*N-3,4*N-2),(4*N-4,4*N-2,4*N-1)]
    v=np.array(V);f=np.array(F);m=v.mean(0)
    if np.einsum('ij,ij->i',v[f[:,0]]-m,np.cross(v[f[:,1]]-m,v[f[:,2]]-m)).sum()<0:f=f[:,::-1]
    add(place(v),f)
for s in(-1,1):
    for i in range(9):
        a=s*(.12+.27*i);leaf(a,.062-.006*i+.004*rng.normal(),.042+.005*rng.random(),.011,.03+.3*np.exp(-((abs(a)-1.35)/.5)**2),s)
        if i<8:leaf(a+.13*s,.047-.006*i+.004*rng.normal(),.036,.0095,.05+.3*np.exp(-((abs(a)-1.35)/.5)**2),s)
band=[on(t,.052-.006*abs(t)/.27*1.0,.002) for t in np.linspace(-3.14,3.14,60)];
b0=len(parts);tube(band,np.full(60,.0045));v,f=parts[b0];parts[b0]=(place(v),f)
# The hair is gathered in a broad loose bunch behind the neck, from ear to ear and down to
# the collar: A47960S has it in profile, A47177 shows its two sides beside the jaw.
n=40
core=[]
for y,wide,deep,back in((-.012,.05,.03,-.13),(-.045,.079,.046,-.135),(-.085,.089,.05,-.135),(-.12,.08,.044,-.125),(-.148,.055,.03,-.115)):
    core.append([(wide*np.cos(t),y,back-deep*np.sin(t)*(1 if np.sin(t)>0 else .5)) for t in np.linspace(0,2*np.pi,40,endpoint=False)])
b0=len(parts);loft(core);v,f=parts[b0];parts[b0]=(place(v),f)
for layer,count in((0,34),(1,23)):
    for k in range(count):
        # -1 beside the left ear, 1 beside the right, 0 at the middle of the nape
        q=2*(k+.5+.5*(rng.random()-.5))/count-1;s=np.sign(q);u=abs(q);t=np.linspace(0,1,n)
        side=np.sin(np.pi/2*u);rear=np.cos(np.pi/2*u)
        x=q*0+s*(.074*side);z0=-.115-.066*rear
        y=.012-.1*t**1.05-(.062+.016*rng.random()+.012*layer)*t**2
        swell=np.sin(np.pi*np.minimum(1,t*1.08))**.8
        out=.004+.022*swell+.006*layer-.016*t**3
        px=x+s*side*out*1.05-s*.02*side*t**2;pz=z0-rear*out*1.15+.012*t**2
        w=.005*np.sin(np.pi*t)**.6;ph=rng.random()*6.3;wave=13+5*rng.random()
        px=px+w*rear*np.sin(wave*t+ph)+.35*w*side*np.cos(wave*t+ph);pz=pz+w*side*np.sin(wave*t+ph)
        rad=(.0115-.002*layer)*np.minimum(1,.35+3.5*t)*(1-.75*t**4)
        b0=len(parts);tube(np.c_[px,y,pz],rad,flat=.8);v,f=parts[b0];parts[b0]=(place(v),f)
V=[];F=[];o=0
for v,f in parts:V.append(v);F.append(f+o);o+=len(v)
V=np.vstack(V);F=np.vstack(F);
# pack.py wants z up.
W=np.c_[V[:,0],-V[:,2],V[:,1]];np.savez(sys.argv[1],v=W.astype(np.float32),f=F.astype(np.int32));print(V.min(0),V.max(0))
