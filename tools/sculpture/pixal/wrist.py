"""wrist.py her.npz handonly.npz hand.npz out.npz : her right wrist and forearm drawn as one tapering round into the hand that hand.py laid on his head"""
import sys;IN,HO,HW,OUT=sys.argv[1:5];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM,manifold3d as m3;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from skimage.measure import marching_cubes;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];iv=np.linalg.inv(P[:,:3]);C=-iv@P[:,3];nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))

z=np.load(IN);V=z['v'].astype(float);F_=z['f'];H=np.load(HO);wr=np.load(HW)['wr'];tips=np.load(HW)['tips'];AR=nn(J['rel']-J['rwr']);hd_=nn(tips.mean(0)-wr)
h=.002;pt=np.array([wr,J['rwr'],J['rwr']+AR*.17,wr+hd_*.03]);lo=np.minimum(pt.min(0),H['v'].min(0))-.03;lo=np.maximum(lo,pt.min(0)-.24);hi=np.maximum(pt.max(0)+.06,H['v'].max(0)+.03);n_=tuple(np.ceil((hi-lo)/h).astype(int));ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);print(n_)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,700000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.007,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D.ravel()
def cap(a,b,ra,rb):t=((g-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(g-a-t[:,None]*(b-a),axis=1)-ra-(rb-ra)*t
def roll(p,r): # a smooth round body along a curved line
    from scipy.interpolate import PchipInterpolator as I;p=np.array(p);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],70);q=I(t,p)(u);rr=I(t,r)(u);o=np.full(len(g),9.);k=((g>q.min(0)-.12)&(g<q.max(0)+.12)).all(1);d,j=cKDTree(q).query(g[k],workers=-1);b=np.full(len(d),9.)
    for a in (-1,0):
        i=np.clip(j+a,0,68);A,B=q[i],q[i+1];s=(((g[k]-A)*(B-A)).sum(1)/((B-A)**2).sum(1)).clip(0,1);b=np.minimum(b,np.linalg.norm(g[k]-A-s[:,None]*(B-A),axis=1)-rr[i]-(rr[i+1]-rr[i])*s)
    o[k]=b;return o
su=lambda a,b,k:(lambda h_:b*(1-h_)+a*h_-k*h_*(1-h_))(np.clip(.5+.5*(b-a)/k,0,1))

M=trimesh.Trimesh(V,F_,process=False);q=[];r=[]
for t in(.075,.105,.135):
    o=J['rwr']+AR*t;s_=M.section(plane_origin=o,plane_normal=AR);c=min(s_.discrete,key=lambda c:np.linalg.norm(c.mean(0)-o));e=np.linalg.norm(np.roll(c,-1,0)-c,axis=1);cc=((c+np.roll(c,-1,0))/2*e[:,None]).sum(0)/e.sum();d=c-cc;w,v_=np.linalg.eigh(d.T@d/len(d));ax2=np.sqrt(2*w[1:]);q.append(cc);r.append(np.sqrt(ax2.prod()));print('arm at',t,'half widths mm',(ax2*1000).round(1))
hv=H['v'];nr=hv[np.linalg.norm(hv-wr,axis=1)<.035];s2=trimesh.Trimesh(hv,H['f'],process=False).section(plane_origin=wr+hd_*.018,plane_normal=hd_);c=max(s2.discrete,key=len);cw=(c.max(0)+c.min(0))/2;d=c-c.mean(0);w,v_=np.linalg.eigh(d.T@d/len(d));rw=np.sqrt(2*w[1:]);print('wrist half widths mm',(rw*1000).round(1));rr=np.sqrt(rw.prod())
D=field(V,F_);Hf=np.maximum(field(hv,H['f']),-((g-wr)@nn(hd_-AR*.9))+.016) # her hand from the wrist on
arm=roll([q[2],q[1],q[0],J['rwr']*.0+q[0]*.42+cw*.58,cw],[r[2],r[1],r[0],(r[0]*.4+rr*.6)*.98,rr*.93])
al=(g-J['rwr'])@AR;near=np.minimum(cap(J['rwr']+AR*.095,J['rwr']-AR*.06,.055,.075),9);D1=np.maximum(D,-np.maximum(near,al-.12)) # the old end of the arm goes
N=su(D1,arm,.016);N=su(N,Hf,.012)
wj=sm((.050-np.minimum(np.linalg.norm(g-cw,axis=1),np.linalg.norm(g-q[0],axis=1)-.0))/.03).reshape(n_);bd=N.reshape(n_).astype('f4');N=(bd*(1-wj)+nd.gaussian_filter(bd,5)*wj).ravel()
aw=sm((al-.070)/.05);N=N*(1-aw)+D*aw;aq=sm(1-np.abs(al-.09)/.06).reshape(n_);bd=N.reshape(n_).astype('f4');N=(bd*(1-aq)+nd.gaussian_filter(bd,4)*aq).ravel();D0=D;D=N;b0=lo+.008;b1=hi-.008
ed=np.minimum(g-b0,b1-g).min(1);W=sm((ed)/.012);D=D0*(1-W)+D*W
S=nd.gaussian_filter(D.reshape(n_).astype('f4'),1.3);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));box=m3.Manifold.cube(tuple(b1-b0)).translate(tuple(b0));him=Mf(V,F_);new=Mf(m.vertices,m.faces);r=((him-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print(him.status(),new.status(),'parts',[round(p.volume()*1e6,1) for p in c_[:6]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
dd=np.minimum(np.abs(y-b0),np.abs(y-b1)).min(1);ww=sm((.010-dd)/.005)*((y>b0-.012)&(y<b1+.012)).all(1)
for i in range(30):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.505))[:,None]
wl=sm((.022-dd)/.014)*((y>b0-.022)&(y<b1+.022)).all(1)
for i in range(40):y=y+(A_@y-y)*(wl*.35)[:,None]
np.savez(OUT,v=y,f=F9);