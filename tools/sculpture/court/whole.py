"""5. The lowered hand, the stone between the calves and the back, on the whole figure."""
import sys,numpy as np;H=__import__('pathlib').Path(__file__).resolve().parents[1];sys.path[:0]=[str(H),str(H/'lambert')]
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from field import field
from hand import seg,hand
import os
t=np.load('two.npz');l2,h=t['lo'],float(t['h']);F0=np.load('F0.npy')
d=np.load('Vs.npz');v=d['v'].astype(float)
k=np.ceil((l2-(v.min(0)-np.array([.02,.066,.02])))/h).astype(int);lo=l2-k*h;n=np.ceil((np.maximum(v.max(0),l2+np.array(F0.shape)*h)+.02-lo)/h).astype(int);print(n)
if not os.path.exists('Wh2.npy'):np.save('Wh2.npy',field(v,d['f'],lo,n,h,8))
F=np.load('Wh2.npy')*h
sl=tuple(slice(a,a+b) for a,b in zip(k,F0.shape));F[sl]=np.clip(F0,-8*h,8*h)
g=[lo[i]+np.arange(n[i])*h for i in range(3)]
def box(a,b):s=tuple(slice(int((p-l)/h),int((q-l)/h)) for p,q,l in zip(a,b,lo));return s,np.stack(np.meshgrid(*[g[i][s[i]] for i in range(3)],indexing='ij'),-1)
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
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
F=smin(F,np.clip(nd.gaussian_filter(sheet,2),-8*h,8*h).astype('f4'),.010)
# the low slab under her feet and the far garland, and the near garland running down past it to the plinth
s,G=box((-.30,-.560,-.10),(.30,-.470,.15));X,Y,Z=G[...,0],G[...,1],G[...,2];f=F[s];j0=int((-.488-lo[1])/h)
foot=np.repeat(F[s[0],j0:j0+1,s[2]],f.shape[1],1);near=np.maximum(foot,np.maximum(Y+.484,-.5450-Y));near=np.maximum(near,.098-X)
def slab(x0,x1,y0,y1,z0,z1,r):
    q=np.stack([abs(X-(x0+x1)/2)-(x1-x0)/2+r,abs(Y-(y0+y1)/2)-(y1-y0)/2+r,abs(Z-(z0+z1)/2)-(z1-z0)/2+r],-1);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
f=np.minimum(np.minimum(f,near),slab(-.272,.097,-.545,-.4985,-.066,.117,.003));F[s]=np.clip(f,-8*h,8*h)
F[:,:,:]=nd.gaussian_filter(F,.6)
a,b,_,_=marching_cubes(F.astype('f4'),0);import trimesh
m=trimesh.Trimesh(a*h+lo,b,process=False);m=max(m.split(only_watertight=False),key=lambda e:len(e.faces));print(m.is_watertight,len(m.faces),m.volume)
np.savez('Wo.npz',v=m.vertices.astype('f4'),f=m.faces.astype('i4'),up=1)
