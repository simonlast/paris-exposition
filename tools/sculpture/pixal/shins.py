"""shins.py her.npz out.npz : her shins and calves lose the flat facets the photo model left; the round of the leg stays, knees and feet are not touched"""
import sys;IN,OUT=sys.argv[1:3];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM,manifold3d as m3;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from skimage.measure import marching_cubes;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];iv=np.linalg.inv(P[:,:3]);C=-iv@P[:,3];nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))

z=np.load(IN);V=z['v'].astype(float);F_=z['f'];h=.0025
pt=np.array([J[a+b] for a in 'lr' for b in('kn','ank')]);print(pt.round(3));lo=pt.min(0)-.10;hi=pt.max(0)+.10;n_=tuple(np.ceil((hi-lo)/h).astype(int));ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);print(n_)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,700000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.007,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D.ravel()

D0=field(V,F_);dl,dr=[np.linalg.norm(g-J[a+'kn']-(((g-J[a+'kn'])@(J[a+'ank']-J[a+'kn'])/((J[a+'ank']-J[a+'kn'])@(J[a+'ank']-J[a+'kn']))).clip(0,1))[:,None]*(J[a+'ank']-J[a+'kn']),axis=1) for a in 'lr'];t=[((g-J[a+'kn'])@(J[a+'ank']-J[a+'kn'])/((J[a+'ank']-J[a+'kn'])@(J[a+'ank']-J[a+'kn']))) for a in 'lr'];t=np.where(dl<dr,t[0],t[1])
w=(sm((t-.03)/.17)*sm((.90-t)/.17)*sm((np.abs(dl-dr)-.004)/.02)).reshape(n_);B=D0.reshape(n_).astype('f4');G=nd.gaussian_filter(B,6);G2=nd.gaussian_filter(G,6);G=G+(G-G2) # the second pass gives back the size the first takes
D=(B*(1-w)+G*w).ravel();ins=np.abs(B)<.003;print('moved mm',np.percentile(np.abs(G-B)[ins&(w>.8)]*1000,[50,90,99]).round(1))
b0=lo+.012;b1=hi-.012
ed=np.minimum(g-b0,b1-g).min(1);W=sm((ed)/.02);D=D0*(1-W)+D*W
S=nd.gaussian_filter(D.reshape(n_).astype('f4'),1.2);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));box=m3.Manifold.cube(tuple(b1-b0)).translate(tuple(b0));him=Mf(V,F_);new=Mf(m.vertices,m.faces);r=((him-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print(him.status(),new.status(),'parts',[round(p.volume()*1e6,1) for p in c_[:6]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
dd=np.minimum(np.abs(y-b0),np.abs(y-b1)).min(1);ww=sm((.010-dd)/.005)*((y>b0-.012)&(y<b1+.012)).all(1)
for i in range(30):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.505))[:,None]
wl=sm((.022-dd)/.014)*((y>b0-.022)&(y<b1+.022)).all(1)
for i in range(40):y=y+(A_@y-y)*(wl*.35)[:,None]
np.savez(OUT,v=y,f=F9);