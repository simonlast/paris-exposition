import sys,numpy as np;sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture');sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/lambert')
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from field import field
from hand import seg,hand
import os
t=np.load('gtwo.npz');l2,h=t['lo'],float(t['h']);F0=np.load('F0.npy')
d=np.load('Vs.npz');v=d['v'].astype(float)
k=np.ceil((l2-(v.min(0)-np.array([.02,.066,.02])))/h).astype(int);lo=l2-k*h;n=np.ceil((np.maximum(v.max(0),l2+np.array(F0.shape)*h)+.02-lo)/h).astype(int);print(n)
if not os.path.exists('Wh2.npy'):np.save('Wh2.npy',field(v,d['f'],lo,n,h,8))
F=np.load('Wh2.npy')*h
sl=tuple(slice(a,a+b) for a,b in zip(k,F0.shape));F[sl]=np.clip(F0,-8*h,8*h)
g=[lo[i]+np.arange(n[i])*h for i in range(3)]
def box(a,b):s=tuple(slice(max(int((p-l)/h),0),int((q-l)/h)) for p,q,l in zip(a,b,lo));return s,np.stack(np.meshgrid(*[g[i][s[i]] for i in range(3)],indexing='ij'),-1)
smax=lambda a,b,k:-smin(-a,-b,k)
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
# the upper arm on her left, from the shoulder down to the bent elbow
s,G=box((.03,.09,-.07),(.225,.39,.09));f=F[s];up=seg(G,[.094,.318,.000],[.170,.172,.022],.037,.0285);F[s]=smin(f,up,.022)
# her lowered hand, back of the hand to the front, finger tips resting on the garland
s,G=box((-.20,-.11,-.0),(-.105,.075,.115));f=F[s];Y=G[...,1]
old=np.minimum(seg(G,[-.150,.03,.066],[-.152,-.03,.062],.030,.028),seg(G,[-.152,-.03,.062],[-.152,-.074,.056],.028,.020));face=.0435+.10*np.clip(-.045-Y,0,1)*3
old=np.maximum(np.maximum(old,face-G[...,2]),-.056-Y)
fore=seg(G,[-.150,.090,.0605],[-.1505,.006,.0625],.0192,.0152);t=S((.062-Y)/.040);near=(seg(G,[-.150,.10,.0605],[-.1505,.0,.0625],.030,.030)<0)&(G[...,2]>.043)
f=np.where(near&(Y<.058)&(Y>=.010),f*(1-t)+fore*t,np.where(Y<.010,np.maximum(f,-old),f))
row=[[-.1345,-.0335,.0640],[-.1450,-.0370,.0680],[-.1555,-.0360,.0680],[-.1655,-.0310,.0645]];L=((.0215,.0135,.0110),(.0235,.0150,.0115),(.0220,.0140,.0110),(.0175,.0110,.0095));fg=[]
for p,l,a in zip(row,L,((8,20,30),(4,16,26),(6,20,30),(10,26,38))):
    p=np.array(p);q=[]
    for u,w in zip(l,np.radians(a)):p=p+u*np.array([.02,-np.cos(w),-np.sin(w)*.6]);q.append(p)
    fg.append(q)
hd=hand(G,[-.150,.040,.0612],[-.1505,.006,.0625],row,fg,((.0064,.0049),(.0066,.0050),(.0064,.0049),(.0056,.0043)),[[-.1330,-.012,.0580],[-.1255,-.028,.0600],[-.1235,-.041,.0605],[-.1240,-.052,.0590]],(.0120,.0076,.0138))
hd=np.maximum(hd,Y-.032)
F[s]=smin(f,hd,.004)
# stone left standing between the knees and calves, as carvers leave it
s,G=box((-.045,-.515,-.05),(.045,-.10,.075));F[s]=smin(F[s],seg(G,[.0,-.150,.018],[-.004,-.52,.000],.010,.024),.022)
# the back: the garland falls behind her in one full, slightly rounded sheet; nobody photographed it
j=int((-.045-lo[2])/h);A=F[:,:,j]<0;X=g[0]
yy=g[1];x0=np.array([X[a].min() if a.any() else np.nan for a in A.T]);x1=np.array([X[a].max() if a.any() else np.nan for a in A.T]);zb=np.array([g[2][(F[:,q,:]<0).any(0)].min() if a.any() else np.nan for q,a in enumerate(A.T)])
ok=np.isfinite(x0);fx=lambda q:nd.gaussian_filter1d(np.interp(yy,yy[ok],q[ok]),7);x0,x1,zb=fx(x0),fx(x1),fx(zb);yt=yy[ok].max()-.03
Xg,Yg=X[:,None],yy[None];c=(x0+x1)/2;w=(x1-x0)/2*.975;u=np.clip(abs(Xg-c[None])/w[None],0,1.2)
# every swag is full in its middle and its ties sag a little, so the back is no slab
sag=Yg+.020*(1-np.clip(u,0,1)**2);T=[-.52,-.395,-.067,.157,.42];full=np.zeros_like(sag)
for p,q in zip(T[:-1],T[1:]):r=np.clip((sag-p)/(q-p),0,1);full+=np.where((sag>=p)&(sag<q),(4*r*(1-r))**.45,0)
zc=np.interp(yy,[-.52,.42],[-.075,-.071]);back=(zc[None]-.012*full+.006)+.052*np.clip(u,0,1)**9;zz=g[2][None,None]
sheet=np.maximum(back[...,None]-zz,zz+.020);sheet=np.maximum(sheet,((u-1.0)*w[None])[...,None]);sheet=np.maximum(sheet,(Yg-yt)[...,None]);sheet=np.maximum(sheet,-(Yg+.5)[...,None])
F=smin(F,np.clip(nd.gaussian_filter(sheet,2),-30*h,30*h).astype('f4'),.030)
# the low slab under her feet and the far garland, and the near garland running down past it to the plinth
s,G=box((-.30,-.560,-.10),(.30,-.470,.15));X,Y,Z=G[...,0],G[...,1],G[...,2];f=F[s];j0=int((-.488-lo[1])/h)
foot=np.repeat(F[s[0],j0:j0+1,s[2]],f.shape[1],1);near=np.maximum(foot,np.maximum(Y+.484,-.5450-Y));near=np.maximum(near,.098-X)
def slab(x0,x1,y0,y1,z0,z1,r):
    q=np.stack([abs(X-(x0+x1)/2)-(x1-x0)/2+r,abs(Y-(y0+y1)/2)-(y1-y0)/2+r,abs(Z-(z0+z1)/2)-(z1-z0)/2+r],-1);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
f=np.minimum(np.minimum(f,near),slab(-.272,.097,-.545,-.4985,-.066,.117,.003));F[s]=np.clip(f,-8*h,8*h)
# --- shoulders, garland over them, back of the head and raised hand: built for the sides nobody photographed
s,G=box((-.215,.255,-.135),(.232,.525,.095));X,Y,Z=G[...,0],G[...,1],G[...,2];f=F[s].copy();
def tube(p,r,k=.012):
    q=None
    for a,b,c,e in zip(p[:-1],p[1:],r[:-1],r[1:]):t=seg(G,a,b,c,e);q=t if q is None else np.minimum(q,t)
    return q
cx=np.array([-.0138,.449,.0349]);D=(G-cx)/np.array([.0530,.0530,.0555]);R=(np.linalg.norm(D,axis=-1)-1)*.053
hold=np.maximum(R-.012,-(Z-.018))                                                # the restored face and front hair stay
# her left shoulder slopes to the arm like the other, and the garland lies behind it
line=np.interp(X[:,0,0],[.02,.045,.075,.105,.135,.17],[.396,.379,.365,.350,.325,.30])[:,None,None]
zl=np.interp(X[:,0,0],[.02,.05,.10,.125,.150],[-.014,-.012,.000,.012,.060])[:,None,None]
gap=smax(smax(line-Y,zl-Z,.014),.022-X,.010);gap=smax(gap,-(np.linalg.norm(D,axis=-1)-1.12)*.053,.006);f=smax(f,-gap,.014)
cap=(np.linalg.norm((G-np.array([.092,.313,.001]))/np.array([.040,.043,.036]),axis=-1)-1)*.036;f=smin(f,cap,.030)
# collarbone and the muscle from the neck run out to the point of each shoulder, so neither arm sits in front like a ball
yoke=smin(seg(G,[.000,.368,-.006],[.088,.333,-.002],.026,.0255),seg(G,[-.012,.368,-.006],[-.118,.323,.004],.026,.0235),.02);f=smin(f,yoke,.030)
bone=smin(seg(G,[.004,.348,.022],[.082,.343,.014],.0060,.0065),seg(G,[-.018,.348,.022],[-.104,.337,.018],.0060,.0065),.008);f=smin(f,bone,.020)
# the garland comes over both shoulders and round the nape in one full roll
from scipy.interpolate import PchipInterpolator as pc
P_=np.array([[-.165,.300,-.040],[-.125,.345,-.048],[-.070,.374,-.057],[.0,.384,-.060],[.070,.374,-.055],[.125,.348,-.042],[.160,.305,-.030]]);t_=np.linspace(0,6,31)
roll=tube(nd.gaussian_filter1d(pc(range(7),P_)(t_),2,axis=0,mode='nearest'),pc(range(7),[.040,.037,.034,.032,.034,.037,.040])(t_))
f=smin(f,roll,.016)
# hair: drawn back from the brow to a knot low on the neck
kn=np.array([.003,.422,-.0315]);out=kn-cx;out/=np.linalg.norm(out);U=np.cross(out,[0,1,0.]);U/=np.linalg.norm(U);W=np.cross(out,U)
c=D@out;th=np.arccos(np.clip(c/(np.linalg.norm(D,axis=-1)+1e-6),-1,1));ph=np.arctan2(D@W,D@U)
wave=lambda p:1-np.abs(np.sin(p))**.8*1.0
strand=wave(11*ph+.85*np.sin(5.2*th))*.7+.3*wave(27*ph+2.0*np.sin(5.2*th))
edge=-.002-1.0*np.clip(cx[1]-.012-Y,0,1)+.25*np.clip(Y-cx[1]-.01,0,1)-(Z-cx[2])                 # how far behind the hairline
hair=smax(R-.0040*S((edge+.002)/.016)+.0030*strand*S((th-.32)/.2)*S((2.3-th)/.4)*S(edge/.014),-edge-.002,.002);hair=smax(hair,(cx[1]-.042)-Y,.006)
E=(G-kn)/np.array([.0245,.0205,.0190]);bun=(np.linalg.norm(E,axis=-1)-1)*.0195;a_=np.arctan2(E[...,1],E[...,0]);rr=np.linalg.norm(E[...,:2],axis=-1)
bun=bun+.0021*wave(2*a_+7.5*rr)*S((rr-.10)/.15)*(Z<kn[2]+.01)
f=smin(f,hair,.004);f=smin(f,bun,.003)
# the raised hand: a fist closed over the garland's edge
tail=seg(G,[.152,.315,-.030],[.152,.366,-.016],.030,.0215);f=smin(f,tail,.014)
row=[[.1395,.3860,.0215],[.1490,.3885,.0165],[.1575,.3845,.0105],[.1640,.3765,.0045]];n=np.array([.16,0,-.99]);fg=[]
for p,l,a in zip(row,((.0215,.0145,.0115),(.0230,.0155,.0120),(.0215,.0145,.0115),(.0175,.0115,.0100)),((74,128,172),(80,132,176),(86,136,180),(92,140,184))):
    p=np.array(p);q=[]
    for u,b in zip(l,np.radians(a)):p=p+u*(np.array([0,np.cos(b),0])+np.sin(b)*n);q.append(p)
    fg.append(q)
fist=hand(G,[.1575,.290,.0290],[.1495,.350,.0265],row,fg,((.0060,.0050),(.0062,.0051),(.0060,.0049),(.0053,.0043)),[[.1360,.3630,.0215],[.1290,.3745,.0125],[.1290,.3790,.0010],[.1320,.3800,-.0090]],(.0125,.0082,.0155))
f=smin(f,fist,.0035)
w=S(np.minimum.reduce([X+.215,.232-X,Y-.255,.525-Y,.095-Z])/.012);F[s]=np.clip(f*w+F[s]*(1-w),-8*h,8*h)
# the shaping model left a knob and a pit between the knees: smooth them into the web
s,G=box((-.04,-.33,-.01),(.05,-.14,.085));f=F[s].copy()
q=np.linalg.norm((G-np.array([.0035,-.238,.036]))/np.array([.0125,.050,.022]),axis=-1);k_=S((1.25-q)/.5);t_=f
for _ in range(4):t_=t_*(1-k_)+nd.gaussian_filter(t_,4)*k_
F[s]=t_
# --- toes: the photograph shows them only as a soft edge, so ten single ones, and soles that rest on the slab
s,G=box((-.075,-.502,.015),(.075,-.440,.105));X,Y,Z=G[...,0],G[...,1],G[...,2];f=F[s].copy();top=-.4985
xs=X[:,0,0];root=np.where(xs>-.0095,np.interp(xs,[-.010,.02,.055],[.066,.064,.046]),np.interp(xs,[-.064,-.057,-.052,-.035,-.010],[.095,.060,.036,.043,.046]))[:,None,None]
own=np.where(xs>-.0095,1,0)*(xs<.068)+(xs<=-.0095)*(xs>-.062)
cut=np.where((own>0)[:,None,None],smax(f,Z-root,.006),f)
toes=None
for tx,tip,r,rz in((-.0010,.0925,.0086,.060),(.0135,.0930,.0066,.060),(.0252,.0885,.0062,.056),(.0360,.0820,.0058,.051),(.0458,.0735,.0054,.044),(-.0180,.0715,.0074,.041),(-.0296,.0710,.0058,.040),(-.0394,.0675,.0054,.038),(-.0482,.0620,.0050,.034),(-.0555,.0555,.0046,.029)):
    fx=.06 if tx>-.009 else -.05
    q=[[tx-(tip-rz)*fx,-.4760-(.004 if tx>.03 or tx<-.04 else 0),rz-.006],[tx-(tip-rz)*fx*.45,top+r*1.75,rz+(tip-rz)*.50],[tx,top+r*.93,tip-r]]
    t=smin(seg(G,q[0],q[1],r*1.02,r*.90),seg(G,q[1],q[2],r*.88,r*.98),.0025);toes=t if toes is None else smin(toes,t,.0010)
g2=smin(cut,toes,.0060)
j=int((-.488-lo[1])/h)-s[1].start;g2[:,:j]=np.minimum(g2[:,:j],np.where((own>0)[:,None,None],np.maximum(np.maximum(g2[:,j:j+1],top-.004-Y[:,:j]),Z[:,:j]-root+.004),.02))
gs=nd.gaussian_filter(g2,3.5);k_=S((-.0585-X)/.003);g2=g2*(1-k_)+gs*k_
e=S(np.minimum.reduce([X+.075,.075-X,Z-.015,.105-Z,-.440-Y])/.006);F[s]=np.clip(g2*e+f*(1-e),-8*h,8*h)
# the slab once more under her toes, and the block it stands on, so slab and garland end on one level
s,G=box((-.31,-.62,-.14),(.32,-.47,.15));X,Y,Z=G[...,0],G[...,1],G[...,2]
F[s]=np.minimum.reduce([F[s],slab(-.272,.097,-.545,-.4985,-.066,.117,.003),slab(-.2902,.3024,-.563,-.5445,-.118,.070,.0015),slab(-.280,.104,-.563,-.5445,.0,.124,.0015)])
F[:,:,:]=nd.gaussian_filter(F,.6)
a,b,_,_=marching_cubes(F.astype('f4'),0);import trimesh
m=trimesh.Trimesh(a*h+lo,b,process=False);m=max(m.split(only_watertight=False),key=lambda e:len(e.faces));print(m.is_watertight,len(m.faces),m.volume)
np.savez('Wo.npz',v=m.vertices.astype('f4'),f=m.faces.astype('i4'),up=1)
