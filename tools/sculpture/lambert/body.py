"""body.py in.npz out.npz -- the sculptor's own forms, read from both photographs, cut into the distance grid of the built body:
flat belly under an overhanging rib cage with one sharp crease, wide-set half-sphere breasts with a crisp lower edge, simple limbs"""
import sys,numpy as np,trimesh
from scipy.ndimage import gaussian_filter as G
from scipy.interpolate import splprep,splev
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from sdf import field
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];v=(v-(v.min(0)+v.max(0))/2)/np.ptp(v[:,1])
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1));h=.002;B=9
lo=v.min(0)-12*h;n=np.ceil((v.max(0)+12*h-lo)/h).astype(int);F=field(v,f,lo,n,h,band=B)*h
g=[(lo[i]+np.arange(n[i])*h).astype('f4').reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)];Y=g[1]
ball=lambda c,r,e:S((r-np.sqrt(sum((g[i]-c[i])**2 for i in range(3))))/e).astype('f4')
# simple limbs and planes: hands, feet and neck keep their own detail
w=(S((.40-Y)/.03)*S((Y+.38)/.04)).astype('f4')
for c in((-.062,.03,.05),(.135,-.03,.09)):w=w*(1-ball(c,.10,.04))
s=G(F,.0042/h);F=F*(1-w)+s*w
# the front of the trunk, broad planes only
t=np.maximum(ball((-.045,.20,.05),.105,.035)*S((Y-.075)/.03),ball((-.03,.11,.03),.06,.03)).astype('f4');s=G(F,.0065/h);F=F*(1-t)+s*t
# waist crease
am=np.load('am6.npz');px=lambda x,y:am['p'][int(y/2),int(x/2)].astype(float);o,Rv=am['o'],am['R']
P=np.array([px(685,518),px(735,516),px(775,509),px(800,503),px(825,503)]);q=np.array(splev(np.linspace(0,1,300),splprep(P.T,s=0)[0])).T
a=np.argwhere((abs(F)<.018)&(ball((-.01,.18,.03),.11,.01)>0));p=a*h+lo;dd,ii=cKDTree(q).query(p);r=p-q[ii];y=r[:,1];side=np.sqrt(np.maximum(dd**2-y**2,0));u=ii/299
e=S(u/.22)*S((1-u)/.40)*S((.03-side)/.012)*(1-.55*np.exp(-((u-.42)/.22)**2))
F[tuple(a.T)]+=(.0066*np.exp(-np.abs(y)/np.where(y>0,.022,.013))*e).astype('f4')
def smin(a,b,k):m=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-m*m*k*.25
nn=np.array([-.48,-.20,.85])@Rv;nn/=np.linalg.norm(nn);C0=px(690,365);R=.0252
for x,y_,k0 in((752,370,-.33),(624,360,-.08)):
    ray=px(x,y_)-o;ray/=np.linalg.norm(ray);c=o+ray*(((C0-o)@nn+k0*R)/(ray@nn));print('centre',c.round(4))
    m=np.sqrt(sum((g[i]-c[i])**2 for i in range(3)))-R;K=.0045+.024*S((Y-c[1]+.014)/.026)
    near=ball(c,.05,.012);F=np.where(near>0,F*(1-near)+smin(F,m,K)*near,F).astype('f4')
    tip=c+nn*R*.955;m=np.sqrt(sum((g[i]-tip[i])**2 for i in range(3)))-.0026;F=smin(F,m.astype("f4"),.005)
p,q_,_,_=marching_cubes(F,0);m=trimesh.Trimesh(p*h+lo,q_[:,::-1],process=False);m=max(m.split(only_watertight=False),key=lambda s:s.area)
if m.volume<0:m.invert()
np.savez(sys.argv[2],v=np.asarray(m.vertices).astype('f4'),f=m.faces.astype('i4'),up=1);print(m.is_watertight,len(m.faces))
