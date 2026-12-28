"""himleg.py him.npz leg.npz out.npz : both of his legs from the seat to the ankles as plain tapering rounds on their edges of the 1937 photograph, and a small child's feet (Anny, Apache 2.0) set where the print shows heel and toes"""
import sys;IN,LEG,OUT=sys.argv[1:4];YL=float(sys.argv[4]) if len(sys.argv)>4 else 70.;BY=.42;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM,manifold3d as m3;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from skimage.measure import marching_cubes;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];iv=np.linalg.inv(P[:,:3]);C=-iv@P[:,3];nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
vd=nn(J['khead']-C)
def at(p,like,push=0):r=nn(iv@np.r_[p,1.]);r=r*np.sign(r@vd);return C+r*(((like-C)@vd+push)/(r@vd))
mm=lambda x:1/np.linalg.norm(np.diff((lambda q:q[:,:2]/q[:,2:])(np.c_[np.array([x,x+[0,.01,0]]),[1,1]]@P.T),axis=0))*.01 # length of a pixel there
z=np.load(IN);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False);px=mm(J['khead']);print('a pixel is mm',px*1000)
h=.0025;pts=[at(p,J['khead']) for p in((640,740),(1000,740),(640,1000),(1000,1000))];c0=J['khead']
lo=np.array([-.36,-1.10,.05]);hi=np.array([.13,-.45,.66]);n_=tuple(np.ceil((hi-lo)/h).astype(int));ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);print(n_)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,700000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.007,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D.ravel()
def cap(a,b,ra,rb):t=((g-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(g-a-t[:,None]*(b-a),axis=1)-ra-(rb-ra)*t
def roll(p,r): # a smooth round body along a curved line
    from scipy.interpolate import PchipInterpolator as I;p=np.array(p);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],70);q=I(t,p)(u);rr=I(t,r)(u);o=np.full(len(g),9.);k=((g>q.min(0)-.12)&(g<q.max(0)+.12)).all(1);d,j=cKDTree(q).query(g[k],workers=-1);b=np.full(len(d),9.)
    for a in (-1,0):
        i=np.clip(j+a,0,68);A,B=q[i],q[i+1];s=(((g[k]-A)*(B-A)).sum(1)/((B-A)**2).sum(1)).clip(0,1);b=np.minimum(b,np.linalg.norm(g[k]-A-s[:,None]*(B-A),axis=1)-rr[i]-(rr[i+1]-rr[i])*s)
    o[k]=b;return o
su=lambda a,b,k:(lambda h_:b*(1-h_)+a*h_-k*h_*(1-h_))(np.clip(.5+.5*(b-a)/k,0,1))
D0=field(V,F_);w=sm((np.abs(D0)-.004)/.004);D0=D0*(1-w)+nd.gaussian_filter(D0.reshape(n_),2.2).ravel()*w # away from the skin the distances are only as fine as the grid
RI=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def mid(p,r): # as deep as his own skin there and one radius more
    d=[]
    for a in (-4,0,4):
        for b in (-4,0,4):
            y=nn(iv@np.r_[p[0]+a,p[1]+b,1.]);y=y*np.sign(y@vd);l,_,_=RI.intersects_location(C[None],y[None],multiple_hits=True);
            if len(l):d.append(((l-C)@vd).min())
    return at(p,C+vd*(np.median(d)+r))

# middle and half width in the print, thigh to ankle, read from both edges: his left knee is bent, so the calf comes out behind the thigh
RL=np.array([[876,1190,46],[875.5,1212,45],[876,1235,41],[873.5,1256,36.5],[866,1279,36],[858,1299,35.5],[854.5,1322,31],[853,1340,26.5],[850.5,1357,23]]);LL=np.array([[806,1190,27],[806,1212,25],[803.5,1235,30],[803,1256,34],[798.5,1275,32],[795,1299,27.5],[794,1312,25],[792,1325,21.5]])
# where his feet stand follows from the print and the height of the plinth and of the low block under his left foot
FLOOR,BLOCK=-1.0445,-1.0005
def gr(p,y):r=iv@np.r_[p,1.];return C+r*(y-C[1])/r[1]
Z=np.load(LEG);fv,ff=trimesh.remesh.subdivide_loop(Z['v'].astype(float),Z['f'],2);an=Z['ankle'];zb=fv[fv[:,1]<-.06][:,2].min();yh=fv[fv[:,2]<zb+.03][:,1].max();L_=yh-fv[:,1].min()
def foot(heel,ang,length,side,wide=1.28,down=0.,high=1.2): # heel on the ground, ang: turn of the toes from +x to +z
    s=length/L_;q=np.c_[-(fv[:,1]-yh),fv[:,2]-zb,fv[:,0]-an[0]]*[s,s*high,s*wide];a=np.array([yh-an[1],(an[2]-zb)*high,0])*s
    f0_=np.array([np.cos(ang),0,np.sin(ang)]);u0=np.array([0,1.,0]);f=f0_*np.cos(down)-u0*np.sin(down);u=u0*np.cos(down)+f0_*np.sin(down);c=np.cross(f,u)*(1 if side=='r' else -1);B_=np.stack([f,u,c]);X=heel+q@B_;m=trimesh.Trimesh(X,ff,process=True);k=X[:,1]<heel[1]+a[1]+.055
    e_=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[np.unique(e_)].mean(0)]],np.r_[m.faces,np.c_[e_[:,1],e_[:,0],np.full(len(e_),ci)]],process=False);m.invert() if m.volume<0 else None
    an_=heel+a@B_;top=q[(q[:,1]>a[1]+.045)&(q[:,1]<a[1]+.055)].mean(0);t_=heel+top@B_;D=field(m.vertices,m.faces);D=np.maximum(D,g[:,1]-(an_[1]+.022));print('foot',side,'ankle',an_.round(3),'toe',(heel+f*length).round(3),m.is_watertight);return D,an_
HR=gr((824,1386),FLOOR);TR=gr((912,1397.5),FLOOR);wR=TR-HR;HL=gr((776,1346),BLOCK);print('right foot',np.linalg.norm(wR),HR,'left heel',HL)
LEN=.140;FR,aR=foot(HR,np.arctan2(wR[2],wR[0]),LEN,'r');FL_,aL=foot(HL,np.radians(YL),LEN,'l',down=np.radians(12)) # his left heel is on the slab, his toes come down over its front edge
def line(L,ank,bend): # depth: his own skin at the thigh, the foot at the ankle, an even curve between
    q=np.array([mid(l[:2],l[2]*px) for l in L[:3]]);d=((q-C)@vd).mean();e=(ank-C)@vd;y=(L[:,1]-L[1,1])/(L[-1,1]-L[1,1]);dd=d+(e-d)*sm(y)+bend*np.sin(np.pi*y.clip(0,1));print('depth thigh',round(d,3),'ankle',round(e,3));return np.array([at(l[:2],C+vd*z_) for l,z_ in zip(L,dd)])
A,B=line(RL,aR,-.012),line(LL,aL,.034);print('ankle by the print',A[-1].round(3),'by the foot',aR.round(3),'|',B[-1].round(3),aL.round(3));rA,rB=RL[:,2]*px,LL[:,2]*px
legs=np.minimum(su(roll(A,rA),FR,.014),su(roll(B,rB),FL_,.014))
yA=at((870,1222),A[2])[1];yB=at((806,1212),B[1])[1];nr=((g-A[1])@nn(np.cross(vd,[0,1.,0])));nl=((B[1]-A[1])@nn(np.cross(vd,[0,1.,0])));yt=yA+(yB-yA)*sm(nr/nl);yt_=yt
D=np.maximum(D0,yt-g[:,1])
bd=D.reshape(n_).astype('f4');w=sm((.05-np.abs(g[:,1]-yt-.012))/.03).reshape(n_);D=(bd*(1-w)+nd.gaussian_filter(bd,4)*w).ravel()
# the open wedge between her leg and him: his left side keeps to its edge in the print
uv=np.c_[g,np.ones(len(g))]@P.T;uv=uv[:,:2]/uv[:,2:];ye=[1090,1110,1135,1158,1179,1198,1212,1226];xe=np.interp(uv[:,1],ye,[744,745,748,753.6,761,773,785,785]);wd=(xe-uv[:,0])*px*.93
wd=np.where(uv[:,1]<1090,wd-(1090-uv[:,1])*px*1.2,wd);D=-su(-D,-wd+.006,.03)
D=su(D,legs,.02)
# his belly: a small child's body is nearly as deep as it is wide, so below the ribs his front is drawn out evenly from the back. No photograph shows it, so it stays plain; his back, which the 1937 print shows, does not move
vh=nn(vd*[1,0,1]);ys=np.array([-.50,-.55,-.60,-.65,-.70,-.75]);tb=[]
for y_ in ys:
    c_=max(M.section(plane_origin=[0,y_,0],plane_normal=[0,1.,0]).discrete,key=len);tb.append((c_@vh).min());print('his depth at',y_,'mm',(np.ptp(c_@vh)*1000).round())
tq=np.polyval(np.polyfit(ys,tb,1),g[:,1]);f_=1+BY*sm((-.45-g[:,1])/.11)*sm((g[:,1]+.745)/.16);t=g@vh;t2=np.where(t>tq+.03,tq+.03+(t-tq-.03)/f_,t);D=nd.map_coordinates(D.reshape(n_),((g+vh*(t2-t)[:,None]-lo)/h).T,order=1,mode='nearest')
hip=np.minimum(np.linalg.norm(g-A[0]-[0,-.01,0],axis=1),np.linalg.norm(g-B[0]-[0,-.01,0],axis=1));ank=np.minimum(np.linalg.norm(g-A[-1]-[0,.012,0],axis=1),np.linalg.norm(g-B[-1]-[0,.012,0],axis=1))
for dd,r0,sg in((ank,.036,2.5),(hip,.075,3.5),(np.linalg.norm(g-A[2],axis=1),.085,6)): # the joins are evened
    w=sm((r0-dd)/(r0*.5)).reshape(n_);bd=D.reshape(n_).astype('f4');D=(bd*(1-w)+nd.gaussian_filter(bd,sg)*w).ravel()
b0=lo+.01;b1=lo+(np.array(n_)-1)*h-.01
ed=np.minimum(g-b0,b1-g).min(1);W=sm((ed)/.04);D=D0*(1-W)+D*W
S=nd.gaussian_filter(D.reshape(n_).astype('f4'),.8);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));box=m3.Manifold.cube(tuple(b1-b0)).translate(tuple(b0));him=Mf(V,F_);new=Mf(m.vertices,m.faces);r=((him-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print(him.status(),new.status(),'parts',[round(p.volume()*1e6,1) for p in c_[:6]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
dd=np.minimum(np.abs(y-b0),np.abs(y-b1)).min(1);ww=sm((.010-dd)/.005)*((y>b0-.012)&(y<b1+.012)).all(1)
for i in range(30):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.505))[:,None]
# his back is one calm surface
wl=sm((-.405-y[:,1])/.03)*sm((y[:,1]+.86)/.05)*sm((.10-np.abs((y-J['krsh']*.5-J['klsh']*.5)@nn(np.cross(vd,[0,1.,0]))))/.03)
for i in range(50):y=y+(A_@y-y)*(wl*.5)[:,None]
np.savez(OUT,v=y,f=F9);