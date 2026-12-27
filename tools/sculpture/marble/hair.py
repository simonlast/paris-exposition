"""Guenot's hair on the scanned head: broad bands from a parting, rolled over the ears to a low knot"""
import sys,numpy as np,scipy.ndimage as nd
from skimage import measure
z=np.load('h/F0.npz');F=z['F'];lo=z['lo'];H=float(z['h']);st=2 if '--draft' in sys.argv else 1
h=H*st;lo=lo+(st-1)*H/2*0
# the plaster pins (1 mm points for the marble cutter) and the grain go, the carving stays
def pins(F,h):
    a=nd.gaussian_filter(F,.10/h);b=nd.gaussian_filter(F,.33/h);d=(b-a);m=(d>.007)&(np.abs(F)<.35);L,n=nd.label(m,np.ones((3,3,3)));sz=np.bincount(L.ravel());o=nd.find_objects(L);k=np.zeros(n+1,bool)
    for i,s_ in enumerate(o,1):
        e=[(q.stop-q.start)*h for q in s_];k[i]=max(e)<.62 and min(e)>.12
    k[0]=0;w=nd.gaussian_filter(nd.binary_dilation(k[L],iterations=int(.12/h)+1).astype('f4'),.06/h);w=np.clip(w*1.6,0,1);return a*(1-w)+b*w
import os
if not os.path.exists('h/F1.npy') or os.path.getmtime('h/F1.npy')<os.path.getmtime('h/F0.npz'):np.save('h/F1.npy',pins(np.clip(F,-3,3),H).astype('f4'))
F=np.load('h/F1.npy')[::st,::st,::st]
X,Y,Z=[a.astype('f4') for a in np.meshgrid(*[lo[i]+(np.arange(F.shape[i])*st+.5)*H for i in range(3)],indexing='ij')]
ax=np.abs(X)
def smin(a,b,k):t=np.clip(k-np.abs(a-b),0,None)/k;return np.minimum(a,b)-t*t*k/4
def smax(a,b,k):return -smin(-a,-b,k)
def ell(c,r):
    q=[(X-c[0])/r[0],(Y-c[1])/r[1],(Z-c[2])/r[2]];k0=np.sqrt(q[0]**2+q[1]**2+q[2]**2);k1=np.sqrt((q[0]/r[0])**2+(q[1]/r[1])**2+(q[2]/r[2])**2);return (k0*(k0-1)/np.maximum(k1,1e-6)).astype('f4')
def step(a,b,t):t=np.clip((t-a)/(b-a),0,1);return t*t*(3-2*t)
# 1 the skull without strands: her own hair volume, smoothed, the knot cut away
S=np.clip(F,-2.5,2.5)
cap=smax(S,-(Z+8.1),.6)                       # cut the old knot
cap=nd.gaussian_filter(cap,.75/h)
# 2 hairline: height of its lower edge round the head
ph=np.degrees(np.arctan2(ax,Z+1.0))
line=np.interp(ph,[0,8,20,32,45,56,66,76,90,110,140,180],[9.35,9.15,8.5,7.5,5.7,3.5,1.0,-1.2,-2.6,-2.9,-3.4,-4.0]).astype('f4')
line=nd.gaussian_filter(line,.25/h)
edge=(line-Y)                                 # below the line: positive
slope=np.interp(ph,[0,30,60,90,180],[.95,.8,.72,.9,.95]).astype('f4');edge=edge*slope
# 3 the roll over the ears and the low knot
roll=np.minimum(ell((5.55,1.3,-.2),(3.35,4.4,4.6)),ell((-5.55,1.3,-.2),(3.35,4.4,4.6)))
knot=ell((0,-.4,-7.6),(4.3,3.3,3.3))
thick=.05+.09*np.exp(-np.clip(Y-line,0,9)/1.6)*step(2,6,Z)
vol=smin(smin(cap-thick,roll,1.6),knot,1.2)
# 4 strands: planes through the axis of the ears, a gentle wave in them
cy,cz=-.5,-7.4                                # they gather at the knot
th=np.degrees(np.arctan2(Y-cy,Z-cz))          # 0 forward, 90 up, 180 back
r_=np.sqrt((Y-cy)**2+(Z-cz)**2)
wave=.9*np.sin(ax*.55+.5+X*.04)*step(.3,3,ax)
wave2=2.6*np.sin(ax*.42+.9+th*.021)*step(.3,3.5,ax)
u=(th+wave+wave2+.22*ax**1.45)/10.5+.30+.22*np.sin(th*.055+X*.09)+.10*np.sin(ax*.8+th*.05)
b=.5+.5*np.cos(2*np.pi*u);b=b**.8            # a few broad waves of uneven width and depth
big=.72+.28*np.sin(u*2.1+1.3+ax*.35);b=.5+(b-.5)*big
fine=.5+.5*np.cos(2*np.pi*(u*3.0+.10*np.sin(ax*1.1)))
amp=step(2.6,6.5,r_)*step(.05,1.1,ax)*(1.25-.25*step(20,90,th))
rho=np.sqrt((X*.85)**2+(Y+.2)**2);ko=step(-6.6,-7.6,Z)*step(.45,.15,np.abs(knot));uk=rho/1.15+np.degrees(np.arctan2(Y+.2,X))/360;bk=np.abs(np.sin(np.pi*uk))**.6
relk=.16*(bk-.62)+.03*(np.abs(np.sin(np.pi*uk*3))-.6)
rel=.17*(b-.5)*amp+.012*(fine-.5)*amp*step(4,8,r_)
rel=rel*(1-ko)+relk*ko
part_=np.exp(-(X/.30)**2)*(1-step(75,105,th))*step(5,25,th)*(1-ko)*.022
hair=smax(vol-rel+part_,edge*1.0,1.25)       # the lower edge turns in softly
# 5 the face and neck below the hair: the scan itself, ears and loose strands taken away
lim=np.interp(Y,[-9,-5,-3,-1,1,4],[4.9,5.6,6.1,6.35,6.6,7.2]).astype('f4')
ear=step(4.6,2.2,Z)*step(-5.5,-2.6,Y)*step(-5,-3,Z)
soft=nd.gaussian_filter(S,.45/h)
noear=smax(soft,(ax-lim),.8)
face=S*(1-ear)+noear*ear
# strands that hang before and behind the ears, and the knot
w=step(7.0,4.0,Z)*(1-ear)*step(-7,-3.5,Y)*step(4.8,6.2,ax+(3.5-Z)*.3);face=face*(1-w)+soft*w
nap=step(.5,-2.5,Z)*step(-10.5,-7.5,Y)*step(-1,-3,Y);sm2=nd.gaussian_filter(S,.95/h);face=face*(1-nap)+(sm2-.05)*nap
face=smax(face,-(Z+6.6-.25*np.clip(-Y-2,0,4)+8*step(-5.2,-8.5,Y)),1.)
face=face+1.2*step(1.4,3.2,Y-line)*(Z>-9)
G=nd.gaussian_filter(smin(face,hair,.95),.05/h)
np.save('h/G.npy',G.astype('f4'))
G=np.pad(G,1,constant_values=.05);v,f,_,_=measure.marching_cubes(G,0);v=(v-1)*h+lo+.5*H
import trimesh
m=trimesh.Trimesh(v,f,process=False);c=max(m.split(only_watertight=False),key=lambda q:len(q.faces)) if st==1 else m
p=np.array(c.vertices);g=lambda t,w:np.exp(-(t/w)**2)
import scipy.sparse as sp
E=trimesh.Trimesh(p,c.faces,process=False).edges_unique;n=len(p);Q=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();Q=sp.diags(1/np.maximum(np.asarray(Q.sum(1)).ravel(),1))@Q
# the nose shorter, broader and round at the tip; fuller lips, corners a little up
fr=p[:,2]>6;w=g(np.linalg.norm(p-[0,.0,12.75],axis=1),.75)*fr
for _ in range(int(60/st)):p+=(Q@p-p)*(w*.8)[:,None]
x,y,z=p.T.copy();nz=step(10.2,11.5,z)*g(x,2.0)*fr
p[:,1]+=.50*nz*g(y+.35,1.5);p[:,2]-=nz*(.36*g(y-.1,1.7)+.10*g(y-2.5,1.6))
p[:,0]+=x*.17*g(y+.25,1.5)*step(10.0,10.9,z)*g(x,2.6)*fr+x*.10*g(y-2.5,1.8)*step(10.6,11.3,z)*g(x,1.6)*fr
y0=-2.32;lp=g(x,2.3)*g(y-y0,1.15)*step(8.2,9.6,z)*fr
p[:,1]+=lp*((y-y0)*.30+.14);p[:,2]+=lp*.20*g(y-y0,1.0);p[:,0]+=x*.07*lp
w=(g(np.abs(x)-1.05,.75)*g(p[:,1]+.75,.65)*step(9.6,10.6,p[:,2])*fr).clip(0,1)
for _ in range(int(110/st/st)):p+=(Q@p-p)*(w*.8)[:,None]
w=np.zeros(n)
for a_,b_ in [(4,5.6),(-3.3,5.9),(-.1,-5.4),(-5.2,.4),(1.2,-.35),(-1.2,-.35)]:w=np.maximum(w,g(np.hypot(p[:,0]-a_,p[:,1]-b_),.42)*(p[:,2]>5))
w=(w*1.4).clip(0,1)
for _ in range(int(260/st/st)):p+=(Q@p-p)*(w*.9)[:,None]
s_=p.copy()
for _ in range(int(90/st/st)):s_=Q@s_
nn=trimesh.Trimesh(s_,c.faces,process=False).vertex_normals;hh=((p-s_)*nn).sum(1)
skin=(p[:,2]>0)&(p[:,1]<np.interp(np.degrees(np.arctan2(np.abs(p[:,0]),p[:,2]+1)),[0,20,45,66,90],[8.6,7.8,5.0,.4,-3.2]))
ex=((np.abs(y-2.6)<1.35)&(np.abs(x)>.6)&(np.abs(x)<4.6))|((np.abs(x)<2.1)&(y>-1.9)&(y<1.6))|((np.abs(x)<3.1)&(y>-3.9)&(y<-1.2))
pin=skin&~ex&(hh>.005);e_=E[pin[E].all(1)];lb=sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(e_)),(e_[:,0],e_[:,1])),(n,n)),directed=False)[1]
ii=np.where(pin)[0];ul,iv,ct=np.unique(lb[ii],return_inverse=True,return_counts=True);big=np.zeros(len(ul))
for k_ in range(3):
    mx=np.full(len(ul),-1e9);mn=-mx.copy();np.maximum.at(mx,iv,p[ii,k_]);np.minimum.at(mn,iv,p[ii,k_]);big=np.maximum(big,mx-mn)
ok=(big<.75)&(ct>4/st/st);pin[:]=False;pin[ii[ok[iv]]]=True;print('plaster points',ok.sum(),[(np.round(p[ii[iv==t]].mean(0),1).tolist(),round(big[t],2)) for t in np.where(ok)[0]][:40]);m_=pin.astype(float)
for _ in range(int(10/st)):m_=np.maximum(m_,(Q@m_)*1.6).clip(0,1)
for _ in range(3):m_=Q@m_
s_=p.copy()
for _ in range(int(200/st/st)):s_=s_+(Q@s_-s_)*np.minimum(m_*1.3,1)[:,None]
p=s_
p[:,1]+=.16*g(np.abs(x)-2.25,.75)*g(y+2.75,.75)*fr
np.savez('h/head.npz',v=p/100,f=c.faces);print(len(c.faces))
