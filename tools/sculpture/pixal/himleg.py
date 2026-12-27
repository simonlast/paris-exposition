"""himleg.py him.npz out.npz : both of his legs from the seat to the ankles as plain tapering rounds on their edges of the 1937 photograph, his feet kept"""
import sys;IN,OUT=sys.argv[1:3];BY=.42;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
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
D0=field(V,F_)
RI=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def mid(p,r): # as deep as his own skin there and one radius more
    d=[]
    for a in (-4,0,4):
        for b in (-4,0,4):
            y=nn(iv@np.r_[p[0]+a,p[1]+b,1.]);y=y*np.sign(y@vd);l,_,_=RI.intersects_location(C[None],y[None],multiple_hits=True);
            if len(l):d.append(((l-C)@vd).min())
    return at(p,C+vd*(np.median(d)+r))

# middle and half width in the print, thigh to ankle: his right leg stands nearer to us, his left one on the low block
RL=np.array([[880,1180,47],[878,1212,43],[873,1245,37.5],[866,1278,35.5],[858,1313,29],[852,1340,24],[849,1361,21]]);LL=np.array([[797,1188,38],[801,1222,31],[800,1255,30],[797,1282,29],[793,1311,21.5],[792,1326,20],[794,1340,16]])
def line(L,back):
    q=np.array([mid(l[:2],l[2]*px) for l in L]);d=(q-C)@vd;t=np.arange(len(L));f=np.polyfit(t,d,2);print('depth',d.round(3),'even',np.polyval(f,t).round(3));return np.array([at(l[:2],C+vd*z_) for l,z_ in zip(L,np.polyval(f,t))])
A,B=line(RL,0),line(LL,0);rA,rB=RL[:,2]*px,LL[:,2]*px;legs=np.minimum(roll(A,rA),roll(B,rB))
cut=np.minimum(np.minimum.reduce([cap(A[i],A[i+1],rA[i]+.034,rA[i+1]+.034) for i in(1,2,3,4)]),np.minimum.reduce([cap(B[i],B[i+1],rB[i]+.030,rB[i+1]+.030) for i in(1,2,3,4)]))
yt=np.minimum(A[1][1],B[1][1]);lowA=np.linalg.norm(g-A[-1],axis=1);t_=sm((yt+.015-g[:,1])/.05)*sm((np.minimum(np.linalg.norm(g-A[-1],axis=1)-.030,np.linalg.norm(g-B[-1],axis=1)-.028)+.0)/.012)
low=np.maximum(g[:,1]-A[-1][1],0) # nothing below the ankles goes
gone=np.maximum(D0,-(cut));foot=np.minimum(np.where(np.linalg.norm(g-A[-1],axis=1)<np.linalg.norm(g-B[-1],axis=1),g[:,1]-A[-1][1],g[:,1]-B[-1][1]),9);keep=sm((foot+.002)/.012);D=D0*(1-keep)+gone*keep
bd=D.reshape(n_).astype('f4');w=(sm((.13-np.abs(g[:,1]-yt-.03))/.06)*keep).reshape(n_);D=(bd*(1-w)+nd.gaussian_filter(bd,6)*w).ravel()
D=su(D,legs,.036)
# his belly: a small child's body is nearly as deep as it is wide, so below the ribs his front is drawn out evenly from the back. No photograph shows it, so it stays plain; his back, which the 1937 print shows, does not move
vh=nn(vd*[1,0,1]);ys=np.array([-.50,-.55,-.60,-.65,-.70,-.75]);tb=[]
for y_ in ys:
    c_=max(M.section(plane_origin=[0,y_,0],plane_normal=[0,1.,0]).discrete,key=len);tb.append((c_@vh).min());print('his depth at',y_,'mm',(np.ptp(c_@vh)*1000).round())
tq=np.polyval(np.polyfit(ys,tb,1),g[:,1]);f_=1+BY*sm((-.45-g[:,1])/.11)*sm((g[:,1]+.745)/.16);t=g@vh;t2=np.where(t>tq+.03,tq+.03+(t-tq-.03)/f_,t);D=nd.map_coordinates(D.reshape(n_),((g+vh*(t2-t)[:,None]-lo)/h).T,order=1,mode='nearest')
hip=np.minimum(np.linalg.norm(g-A[0]-[0,-.01,0],axis=1),np.linalg.norm(g-B[0]-[0,-.01,0],axis=1));ank=np.minimum(np.linalg.norm(g-A[-1],axis=1),np.linalg.norm(g-B[-1],axis=1))
for dd,r0,sg in((ank,.046,3.5),(hip,.10,6)): # the joins are evened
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