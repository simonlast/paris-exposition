"""The herms of Gréber's garden: a tapering shaft and a bowed head in a wreath.
Shaft, shoulders, height, tilt of the head, the bunches of hair beside the cheeks and
the locks on the shoulders are measured in A47177 and A47960S, whose head is 40 pixels
wide. The face is Hiram Powers's Greek Slave (tools/storefront/heads/README.md), CC0.
    python tools/greber/make.py herm.npz
    python tools/sculpture/pack.py herm.npz public/sculpture/greber-herm --height 1.83 --faces 26000 --far 2500 --cells 1300
"""
import sys,numpy as np
from scipy import ndimage
from head import load
from one_skin import one_skin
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
    +[rect(.2605-.1195*t**3.4-.041*t**12+.0173*t*(1-t)**3,.2222-.0862*t**3.4-.04*t**12+.0118*t*(1-t)**3,1.36+.22*t,.003*t**5,.006+.028*t**5)
      for t in np.linspace(.03,1,56)])
S=1.13;bow=np.radians(24);R=np.array([[1,0,0],[0,np.cos(bow),-np.sin(bow)],[0,np.sin(bow),np.cos(bow)]])
piv=np.array([0,-.12,-.1])
def place(v):
    v=np.asarray(v,float);t=np.clip((v[:,1]+.17)/.075,0,1);t=t*t*(3-2*t)
    d=(v-piv);o=np.empty_like(v)
    for i in range(3):o[:,i]=(1-t)*d[:,i]+t*(d@R.T)[:,i]
    # The scan's throat widens to a chest. It keeps to a neck, which ends inside the shoulders.
    o=o*S+np.array([0,1.6,-.012]);y=o[:,1];L=[1.5,1.555,1.585,1.59]
    x=np.interp(y,L,[.04,.047,.054,.5]);o[:,0]=np.clip(o[:,0],-x,x)
    o[:,2]=np.clip(o[:,2],-np.interp(y,L,[.03,.041,.048,.5]),np.interp(y,L,[.03,.046,.054,.5]));return o
shaft=parts[:];del parts[:]
for v,f in load('waved'):add(place(v),f)
# The scan is open below. A lid inside the shoulders shuts it, or its skin comes out pitted.
end=min(v[:,1].min() for v,_ in parts);print('scan ends at',end)
loft([[(.066*np.cos(t),y,-.003+.058*np.sin(t)) for t in np.linspace(0,2*np.pi,48,endpoint=False)] for y in(end-.004,end+.016)])
def hang(v):
    # Hair falls on the shoulders: below the chin it keeps to their slope and ends in them.
    v=np.asarray(v,float);d=(v-piv);t=np.clip((v[:,1]+.2)/.13,0,1)[:,None];t=t*t*(3-2*t)
    o=((1-t)*d+t*(d@R.T))*S+np.array([0,1.6,-.012]);y=o[:,1];L=[1.5,1.53,1.56,1.6,1.66]
    wide=np.interp(y,L,[.122,.112,.103,.108,.2]);back=np.interp(y,L,[.116,.112,.108,.13,.3])
    o[:,0]=np.clip(o[:,0],-wide,wide);o[:,2]=np.maximum(o[:,2],-back);return o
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
def mass(g,t):   # the surface of the whole bunch: g round the nape from ear to ear, t from crown to collar
    a=np.pi/2*g;out=.004+.013*np.sin(np.pi*np.minimum(1,.04+.96*t**1.55))**.8
    return np.sin(a)*(.07+out*1.05),.012-.118*t**1.05-.052*t**2,-.115-np.cos(a)*(.058+out*1.15)+.008*np.cos(a)*t**3
def turned(x,z,t):   # the ends curl in and rest on the shoulders
    k=1-.42*np.clip((t-.76)/.24,0,1)**2;return k*x,-.1+k*(z+.1)
# One closed body up to just under the crowns of the strands: only shallow waves stay open.
core=[]
for t in np.linspace(.0,1,26):
    x,y,z=mass(np.linspace(-1.08,1.08,49),t);x,z=turned(x,z,t);k=.95 if t>.08 else .88
    ring=[(k*a,y,-.112+k*(b+.112)) for a,b in zip(x,z)]
    core.append((ring+[(ring[-1][0]*c,y,-.095+.012*(1-abs(c))) for c in(.6,.2,-.2,-.6)])[::-1])
b0=len(parts);loft(core);v,f=parts[b0];parts[b0]=(hang(v),f)
# It fills the hollow behind each ear.
for s in(-1,1):
    b0=len(parts);loft([[(s*.069+.022*np.sin(p)*np.cos(t),-.05-.05*np.cos(p),-.125+.034*np.sin(p)*np.sin(t)) for t in np.linspace(0,2*np.pi,24,endpoint=False)] for p in np.linspace(.08,3.06,14)]);v,f=parts[b0];parts[b0]=(hang(v),f)
# Waves gather towards the ends into locks, fullest at jaw and nape, and lie on the shoulders.
ends=np.array([-.95,-.72,-.5,-.27,-.06,.17,.4,.63,.88])
for layer,count in((0,54),(1,44)):
    for k in range(count):
        # -1 beside the left ear, 1 beside the right, 0 at the middle of the nape
        q=1.07*(2*(k+.5+.6*(rng.random()-.5))/count-1);t=np.linspace(0,1,n)
        lock=ends[np.argmin(abs(ends-q))];ph=rng.random()*6.3;wave=9+5*rng.random()
        g=q+(lock-q)*.3*t**2.2+.035*np.sin(wave*t+ph)*np.sin(np.pi*t);a=np.pi/2*g
        side,rear=np.sin(a),np.cos(a)
        y=.012-.118*t**1.05-(.046+.012*rng.random()+.004*layer+.006*abs((lock*7)%1-.5))*t**2
        swell=np.sin(np.pi*np.minimum(1,.04+.96*t**1.55))**.8
        out=.002+.013*swell+.002*layer*(1-t**4)+.005*np.sin(wave*.8*t+2*ph)*np.sin(np.pi*t)
        px=side*(.07+out*1.05);pz=-.115-rear*(.058+out*1.15)+.008*rear*t**3
        px,pz=turned(px,pz,t)
        rad=(.0066+.005*rng.random()**1.5-.001*layer)*np.minimum(1,.25+2.5*t)*(1-.65*t**3)
        b0=len(parts);tube(np.c_[px,y,pz],rad,flat=.65);v,f=parts[b0];parts[b0]=(hang(v),f)
# The same hair seen from the front, between neck and cheek.
for s in(-1,1):
    for j in range(7):
        t=np.linspace(0,1,n);w=.047+.0058*j+.002*rng.random();y=-.02-(.129+.008*rng.random())*t
        px=s*(w-.006*t**2+.0025*np.sin(9*t+rng.random()*6.3)*np.sin(np.pi*t))
        pz=np.interp(y,[-.17,-.12,-.07,-.02],[-.119,-.127,-.129,-.131])+np.interp(y,[-.17,-.12,-.07,-.02],[.041,.052,.053,.044])*np.sqrt(np.maximum(0,1-(px/.09)**2))
        b0=len(parts);tube(np.c_[px,y,pz],.0058*np.minimum(1,.4+3*t)*(1-.4*t**4),flat=.8);v,f=parts[b0];parts[b0]=(hang(v),f)
# The nape: the neck runs down under the hair into the shoulders in one slope, as in A47960S.
loft([[((.054+.044*u**1.8)*np.cos(t),1.615-.125*u,-.028+.008*u+(.054+.028*u**1.8)*np.sin(t)*(1 if np.sin(t)<0 else .78)) for t in np.linspace(0,2*np.pi,48,endpoint=False)] for u in np.linspace(0,1,24)])
# The upper shaft goes into that solid. The lower one ends inside it, a hair narrower.
v,f=shaft[-1];low=v.copy();in_=1-.18*np.clip(low[:,1]-1.407,0,.033);low[:,0]*=in_;low[:,2]*=in_;low[:,1]=np.minimum(low[:,1],1.44)
parts=shaft[:-1]+[(low,f),one_skin(parts,(v,f),1.4,1.584)]
V=[];F=[];o=0
for v,f in parts:V.append(v);F.append(f+o);o+=len(v)
V=np.vstack(V);F=np.vstack(F);
# pack.py wants z up.
W=np.c_[V[:,0],-V[:,2],V[:,1]];np.savez(sys.argv[1],v=W.astype(np.float32),f=F.astype(np.int32));print(V.min(0),V.max(0))
