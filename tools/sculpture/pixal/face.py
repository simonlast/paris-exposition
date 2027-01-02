"""face.py her.npz head.npz out.npz : her face. A woman's head with lowered lids (Anny) is laid on the eyes, nose, mouth and jaw read in the 1937 photograph and takes over inside the hairline; hair, knot and neck stay as they are"""
import sys;HER,HD,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM;from scipy import ndimage as nd;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3];Z=np.load(HD);z=np.load(HER);V=z['v'].astype(float);F_=z['f'];nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
px=lambda x:(lambda q:q[:,:2]/q[:,2:])(np.c_[x,np.ones(len(x))]@P.T);zat=lambda y:np.interp(y,Z['ys'],np.nan_to_num(Z['z'],nan=.13))
O=np.array([0,.66,.08]);LM=np.array([[.0305,.683,.146],[-.0305,.683,.146],[0,.6474,.1722],[0,.6135,.159],[0,.585,zat(.585)],[0,.742,zat(.742)],[0,.812,.055]]);PX=np.array([[708,184],[652,184],[681,212],[680,225],[680,245.],[688,138],[668,43.]]);SG=np.array([2,3,2,2,3.,4,6])
fw=nn(J['nose']-J['head']);X=lambda x,p:Ro.from_rotvec(x[:3]).apply((p-O)*x[6])+x[3:6]
def res(x):q=px(X(x,LM));return np.r_[((q-PX)/SG[:,None]).ravel(),(x[6]-1.2)/.04,(X(x,LM[[2]])[0]-J['nose'])/.03]
b=None
for yaw in (-60,-25,0):
    for pit in (15,35,55):
        x0=np.r_[(Ro.from_euler('y',yaw,degrees=True)*Ro.from_euler('x',pit,degrees=True)).as_rotvec(),J['nose']-[0,-.03,.08],1.2];s=least_squares(res,x0);b=s if b is None or s.cost<b.cost else b
x=b.x;R=Ro.from_rotvec(x[:3]);print('cost',b.cost.round(2),'scale',x[6].round(3),'px off',(px(X(x,LM))-PX).round(1).tolist(),'nose, chin off mm',((X(x,LM[[2]])[0]-J['nose'])*1000).round(),((X(x,LM[[4]])[0]-J['chin'])*1000).round());f=R.apply([0,0,1.]);print('faces',np.degrees(np.arctan2(f[0],f[2])).round(),'bowed',np.degrees(np.arcsin(-f[1])).round())
hv,hf=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);A=X(x,hv);np.savez('/tmp/headlaid.npz',v=A,f=hf);np.savez('/tmp/facefit.npz',x=x)
h=.002;c=X(x,np.array([[0,.66,.10]]))[0];n_=(212,212,212);lo=c-.212;ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
from scipy.spatial import cKDTree
def field(v,f,close=False):
    m=trimesh.Trimesh(v,f,process=False);a,b_,c_=(0,2,1) if close else (0,1,2) # the laid head is open at the neck, so it is counted from the crown down
    o=np.stack(np.meshgrid(ax[a],ax[b_],indexing='ij'),-1).reshape(-1,2);p=np.zeros((len(o),3));p[:,a]=o[:,0]+1e-5;p[:,b_]=o[:,1]+1e-5;p[:,c_]=3 if close else -3;dr=np.zeros(3);dr[c_]=-1 if close else 1
    l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(p,np.tile(dr,(len(p),1)),multiple_hits=True);t=(l[:,c_]-ax[c_][0])/h;t=np.ceil(t if not close else n_[0]-1-t).astype(int);vol=np.zeros((len(o),n_[0]+1),'i4');np.add.at(vol,(r,np.clip(t,0,n_[0])),1);b=(np.cumsum(vol,1)[:,:n_[0]]%2).astype(bool).reshape(n_)
    if close:
        b=b[:,:,::-1].transpose(0,2,1);d_=nd.binary_closing(b,iterations=3);d_[:,0]=1;d_=nd.binary_fill_holes(d_);d_[:,0]=b[:,0];b=b|nd.binary_erosion(d_,iterations=3) # only a shallow line is left between the lips
    E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,600000,seed=1);k=np.where(np.abs(D.ravel())<.005)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.006,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D
DA=field(A,hf,True);DO=field(V,F_)
q=R.inv().apply(g-x[3:6])/x[6]+O;X_,Y_,Z_=q.T;hl=.7435-7.5*X_**2
side=np.abs(X_);hl=np.where(Z_>.075,hl,np.maximum(hl-(.075-Z_)*2.2,.652));jaw=.572+(.150-Z_)*.42 # over the ears the hair comes down and leaves the lobes
DA=np.maximum(DA,((side-.081)*x[6]).reshape(n_)).astype('f4')
W_=sm((hl-Y_)/.012+.5)*sm((Z_-.028)/.040)*sm((Y_-jaw+.016)/.022);W_=(W_*sm((.158-np.linalg.norm(g-c,axis=1))/.02)).reshape(n_)
# her hair rises from the brow instead of standing over it like a cap, and the old chin under the new one goes back into the neck
rim=sm((.190-np.linalg.norm(g-c,axis=1))/.035);rise=.0006+.20*np.maximum(Y_-hl,0)*x[6]+np.maximum(.062-Z_,0)*1.0+(1-rim)*.05;ab=((Y_>hl-.012)&(Z_>-.02)).reshape(n_);DO=np.where(ab,np.maximum(DO,DA-rise.reshape(n_)),DO)
DO=DO+(.024*sm((Z_-.045)/.045)*sm((Y_-jaw+.060)/.045)*(Y_<jaw+.03)*rim).reshape(n_);RM=rim.reshape(n_);DO=DO*(1-RM)+nd.gaussian_filter(DO,1.2)*RM
NK=np.clip(1-np.abs(Y_-jaw+.02)/.05,0,1).reshape(n_)*(Z_<.13).reshape(n_)*RM;DO=DO*(1-NK)+nd.gaussian_filter(DO,4)*NK
D=DO*(1-W_)+DA*W_
S=nd.gaussian_filter(D,1.0);G=np.gradient(S,h);i=np.where(((V>lo+.01)&(V<lo+.412)).all(1))[0];xx=V[i].copy();cc=lambda A_,p:nd.map_coordinates(A_,((p-lo)/h).T,order=1);wv=nd.map_coordinates(nd.maximum_filter(W_,9),((V[i]-lo)/h).T,order=1)
from skimage.measure import marching_cubes
# the new skin is cut from the volume and set into hers: outside the box and away from the face nothing moves
import manifold3d as m3
v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
M=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));new=M(m.vertices,m.faces);her=M(V,F_);ball=m3.Manifold.sphere(.200,96).translate(tuple(c));print(new.status(),her.status())
r=((her-ball)+(new^ball)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print([round(p.volume()*1e6,1) for p in c_[:4]]);o=c_[0].to_mesh64();v9,f9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss # the seam of the ball is evened
e=trimesh.Trimesh(v9,f9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v9),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_;ww=sm((.009-np.abs(np.linalg.norm(v9-c,axis=1)-.200))/.004)
for k in range(90):v9=v9+(A_@v9-v9)*(ww*(.5 if k%2==0 else -.505))[:,None]
wl=sm((.026-np.abs(np.linalg.norm(v9-c,axis=1)-.200))/.018)
for k in range(50):v9=v9+(A_@v9-v9)*(wl*.6)[:,None]
np.savez(OUT,v=v9,f=f9)
