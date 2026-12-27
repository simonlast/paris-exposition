"""torso.py her.npz chest.npz out.npz : her breasts and waist, as volumes. A woman's chest (Anny) is laid on her own ribs and collar, turned so that both nipples fall where the 1937 photograph shows them, and taken over round the breasts; the pinch at her waist is filled to a soft curve"""
import sys;HER,CD,OUT=sys.argv[1:4];WL,WR=.85,.9;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];z=np.load(HER);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False);Z=np.load(CD);nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));px=lambda x:(lambda q:q[:,:2]/q[:,2:])(np.c_[x,np.ones(len(x))]@P.T)
v,f=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);sh=Z['sh'];nip=Z['nip'];O=sh.mean(0)-[0,.08,0];PX=np.array([[738,381],[601,372.]]) # her left, her right
X=lambda x,p:Ro.from_rotvec(x[:3]).apply((p-O)*x[6:9])+x[3:6]
l=nn(J['lsh']-J['rsh']);up=nn(J['neck']-J['waist']);up=nn(up-l*(up@l));fw=np.cross(l,up);x0=np.r_[Ro.from_matrix(np.stack([l,up,fw],1)).as_rotvec(),(J['lsh']+J['rsh'])/2-up*.09,1.2,1.2,1.2]
sp,si=trimesh.sample.sample_surface(M,500000,seed=0);sn=M.face_normals[si];c0=(J['neck']+J['waist'])/2;k=(sp[:,1]>J['waist'][1])&(sp[:,1]<J['neck'][1]+.02);sp,sn=sp[k],sn[k];T=cKDTree(sp)
use=(np.abs(v[:,0])<.12)&(v[:,1]<sh[0,1]-.0)&(v[:,1]>sh[0,1]-.28)&(np.min([np.linalg.norm(v-n,axis=1) for n in nip],0)>.075);use&=trimesh.Trimesh(v,f,process=False).vertex_normals[:,2]>.2 if trimesh.Trimesh(v,f,process=False).vertex_normals[v[:,2].argmax(),2]>0 else True
def res(x):
    q=X(x,v[use]);r=((q-sp[jj])*sn[jj]).sum(1)*ok;return np.r_[r/.008/np.sqrt(len(r))*4,((px(X(x,nip))-PX)/2.5).ravel(),(x[6:9]-1.2)/.05,(x[:3]-x0[:3])/.3]
x=x0.copy()
for it in range(12):
    q=X(x,v[use]);d,jj=T.query(q);ok=d<.07;x=least_squares(res,x,loss='soft_l1',max_nfev=8).x
print('scale',x[6:9].round(3),'nipples off px',(px(X(x,nip))-PX).round(1).tolist(),'ribs off mm',(np.median(np.abs(((X(x,v[use])-sp[jj])*sn[jj]).sum(1)[ok]))*1000).round(1),'turned',np.degrees(x[:3]-x0[:3]).round());A=X(x,v);np.savez('/tmp/chestlaid.npz',v=A,f=f)
R=Ro.from_rotvec(x[:3]);h=.002;c=X(x,(nip.mean(0)-[0,0,.03])[None])[0];n=(170,130,170);lo=c-np.array(n)*h/2;ax=[lo[i]+np.arange(n[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def near(v,f):
    m=trimesh.Trimesh(v,f,process=False);s,i=trimesh.sample.sample_surface(m,400000,seed=1);k=((s>lo-.03)&(s<lo+np.array(n)*h+.03)).all(1);s,nr=s[k],m.face_normals[i][k];d,j=cKDTree(s).query(g,k=1,workers=-1,distance_upper_bound=.03);o=np.full(len(g),.03,'f4');k=j<len(s);r=g[k]-s[j[k]];o[k]=d[k]*np.sign((r*nr[j[k]]).sum(1));return o.reshape(n)
DO=near(V,F_);fwd=R.apply([0,0,1.])
rg=[(lambda e:(e>.85)&(e<1.15)&(v[:,2]>.02))(np.sqrt(((v[:,0]-a[0])/.074)**2+((v[:,1]-a[1]-.012)/.082)**2)) for a in nip];of=[]
for k_ in rg: # each breast is set on her own chest, not in front of it
    p=A[k_];of.append(np.median(nd.map_coordinates(DO,((p-lo)/h).T,order=1,mode='nearest')))
print('set back mm',np.round(np.array(of)*1000,1));t_=sm((v[:,0]+.03)/.06)[:,None];A=A-fwd*((of[0]-.004)*t_+(of[1]-.004)*(1-t_));
from skimage.measure import marching_cubes;import manifold3d as m3;h=.0025;lo=np.array([-.48,-.02,-.16]);hi=np.array([.16,.52,.62]);n_=tuple(np.ceil((hi-lo)/h).astype(int));ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);print(n_)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,700000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.007,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D.ravel()
su=lambda a,b,k:(lambda h_:b*(1-h_)+a*h_-k*h_*(1-h_))(np.clip(.5+.5*(b-a)/k,0,1))
def seg(x,a,b):ab=b-a;t=np.clip((x-a)@ab/(ab@ab),0,1);return np.linalg.norm(x-a-t[:,None]*ab,axis=1)
D0=field(V,F_);D=D0.copy();ar=np.min([seg(g,J[s_+'sh'],J[s_+'el']) for s_ in 'lr']+[seg(g,J[s_+'el'],J[s_+'wr']) for s_ in 'lr'],0)
DO=nd.gaussian_filter(D0.reshape(n_),1.0);DA=np.full(len(g),.03,'f4');s,i=trimesh.sample.sample_surface(trimesh.Trimesh(A,f,process=False),600000,seed=1);nr_=trimesh.Trimesh(A,f,process=False).face_normals[i];d,j=cKDTree(s).query(g,workers=-1,distance_upper_bound=.03);k=j<len(s);r=g[k]-s[j[k]];DA[k]=d[k]*np.sign((r*nr_[j[k]]).sum(1));k=~k;DA[k]=np.sign(D0[k])*.03
q=R.inv().apply(g-x[3:6])/x[6:9]+O;w=np.zeros(len(g))
for a in nip:
    cen=a-[np.sign(a[0])*-.004,-.012,0];w=np.maximum(w,(WL if a[0]>0 else WR)*sm((1-np.sqrt(((q[:,0]-cen[0])/.080)**2+((q[:,1]-cen[1])/.088)**2))/.45))
w=w*sm((q[:,2]-.02)/.03)*sm((ar-.052)/.026);w=nd.gaussian_filter(w.reshape(n_),3).ravel();D=D*(1-w)+DA*w
wc=w.reshape(n_);w3=np.clip(wc*3,0,1);bd=D.reshape(n_).astype('f4');D=(bd*(1-w3)+nd.gaussian_filter(bd,2.2)*w3)
# the waist
wb=(sm((g[:,1]-.03)/.06)*sm((.34-g[:,1])/.08)*sm((ar-.058)/.03)).reshape(n_)
for _ in range(3):D=D*(1-wb)+np.minimum(D,nd.gaussian_filter(D,9)-.0005)*wb
D=(D*(1-wb)+nd.gaussian_filter(D,4)*wb).ravel()
ys=sm((.46-g[:,1])/.04).reshape(n_);D3=D.reshape(n_).astype('f4');D=(D3*(1-ys)+np.maximum(D3,nd.gaussian_filter(D3,3)-.0012)*ys).ravel() # loose slivers go
b0=lo+.01;b1=hi-.012;b1[1]=hi[1]-.012
ed=np.minimum(g-b0,b1-g).min(1);W=sm((ed)/.04);D=D0*(1-W)+D*W
wq=W.reshape(n_);D_=D.reshape(n_).astype('f4');S=nd.gaussian_filter(D_,1.3)*wq+nd.gaussian_filter(D_,.5)*(1-wq);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));box=m3.Manifold.cube(tuple(b1-b0)).translate(tuple(b0));him=Mf(V,F_);new=Mf(m.vertices,m.faces);r=((him-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print(him.status(),new.status(),'parts',[round(p.volume()*1e6,1) for p in c_[:6]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
dd=np.minimum(np.abs(y-b0),np.abs(y-b1)).min(1);ww=np.maximum(sm((.010-dd)/.005),.5*sm((.44-y[:,1])/.04))*((y>b0-.012)&(y<b1+.012)).all(1)
for i in range(90):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.505))[:,None]
wl=sm((.034-dd)/.018)*((y>b0-.034)&(y<b1+.034)).all(1)*np.where(y[:,1]>.3,1,.12)
for i in range(60):y=y+(A_@y-y)*(wl*.6)[:,None] # no line where the new part begins
np.savez(OUT,v=y,f=F9);