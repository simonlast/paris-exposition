"""seat.py her.npz seat.npz out.npz : her seat and the backs of her upper thighs. No photograph shows them sharply, so an adult's hips (Anny) are laid on her own hips, waist and thighs and taken over behind only, eased into her own skin over 8 cm"""
import sys;HER,SD,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
z=np.load(HER);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False);Z=np.load(SD);f0=Z['f'];nn=lambda x:x/np.linalg.norm(x)
T=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1) # y up, facing z, her left on +x
v0=T(Z['v']);w0=Z['w'];hp=[T(Z['hipL']),T(Z['hipR'])];kp=[T(Z['kneeL']),T(Z['kneeR'])];c0=(hp[0]+hp[1])/2
v,f=trimesh.remesh.subdivide_loop(np.c_[v0,w0][:,:3],f0,2);w=np.stack([trimesh.remesh.subdivide(np.c_[w0[:,i],w0[:,i]*0,w0[:,i]*0],f0)[0][:,0] for i in(0,1)],1) if 0 else cKDTree(v0).query(v,k=4)[1];w=w0[w].mean(1) if w.ndim==2 else w
def pose(x):
    y=v-c0;o=np.zeros_like(y)
    for i in (0,1):
        h=hp[i]-c0;R=Ro.from_rotvec(x[9+3*i:12+3*i]);o+=w[:,[i]]*(R.apply(y-h)+h)
    o+=(1-w.sum(1))[:,None]*y;return Ro.from_rotvec(x[:3]).apply(o*x[6:9])+x[3:6]
up=np.array([0,1.,0]);left=nn((J['lhip']-J['rhip'])*[1,1,1]);fw=nn(np.cross(left,up));u2=np.cross(fw,left);G0=Ro.from_matrix(np.stack([left,u2,fw],1))
x=np.r_[G0.as_rotvec(),(J['lhip']+J['rhip'])/2,1.2,1.2,1.2,np.zeros(6)]
for i,s in enumerate('lr'): # thighs towards her knees
    a=G0.inv().apply(nn(J[s+'kn']-J[s+'hip']));b=nn(kp[i]-hp[i]);x[9+3*i:12+3*i]=Ro.align_vectors([a],[b])[0].as_rotvec()
sp,si=trimesh.sample.sample_surface(M,500000,seed=0);sn=M.face_normals[si];k=(sp[:,1]<.27)&(sp[:,1]>-.42);
def arm(p):
    o=np.full(len(p),9.)
    for a,b in(('rel','rwr'),('rwr','rhand'),('lel','lwr'),('lwr','lhand'),('lsh','lel'),('rsh','rel')):
        A,B=J[a],J[b];t=((p-A)@(B-A)/((B-A)@(B-A))).clip(0,1);o=np.minimum(o,np.linalg.norm(p-A-t[:,None]*(B-A),axis=1))
    return o
k&=arm(sp)>.07;sp,sn=sp[k],sn[k];KT=cKDTree(sp);use=(v[:,1]<hp[0][1]+.17)&(v[:,1]>kp[0][1]+.12);print('points',use.sum(),len(sp));x0=x.copy()
SC=1.2;X_=v[np.abs(v[:,1]-c0[1]+.02)<.02].mean(0);O_=sp[np.abs(sp[:,1]-x[4]+.02)<.03].mean(0);x[3:6]+=(O_-pose(x)[np.abs(v[:,1]-c0[1]+.02)<.02].mean(0))*[1,0,1];print('hips moved to her volume by',(x[3:6]-x0[3:6]).round(3));x0=x.copy();np.savez('/tmp/seat0.npz',v=pose(x),f=f)
def res(x):
    p=pose(x);q=p[use];j=JJ;r=((q-sp[j])*sn[j]).sum(1)*OK
    return np.r_[r/.01/np.sqrt(len(r))*3,(x[6:9]-SC)/.05,np.diff(x[6:9])/.05,(x[:3]-x0[:3])/.12,(x[9:15]-x0[9:])/.2]
for it in range(12):
    p=pose(x);m=trimesh.Trimesh(p,f,process=False);n=m.vertex_normals*(1 if m.volume>0 else -1);dd,JJ=KT.query(p[use]);OK=(dd<.09)&((n[use]*sn[JJ]).sum(1)>.3);x=least_squares(res,x,loss='soft_l1',max_nfev=6).x
print('scale',x[6:9].round(3),'off median mm',np.median(np.abs(((pose(x)[use]-sp[JJ])*sn[JJ]).sum(1)[OK]))*1000,'turned',np.degrees(x[:3]-x0[:3]).round(),np.degrees(x[9:15]-x0[9:]).round());A=pose(x);np.savez('/tmp/seatlaid.npz',v=A,f=f)
R=Ro.from_rotvec(x[:3]);bk=R.apply([0,0,-1.]);hc=x[3:6];print('behind her is',bk.round(2),np.degrees(np.arctan2(bk[0],bk[2])).round())
h=.003;lo=hc-[.30,.30,.30];n_=(200,200,200);ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;return nd.gaussian_filter(((E(~b)-E(b))*h).astype('f4'),1.2)
# closed below the knee and at the waist for counting inside and out
m=trimesh.Trimesh(A,f,process=True);
for lp in trimesh.graph.connected_components(m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)]):
    e=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];e=e[np.isin(e[:,0],lp)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[lp].mean(0)]],np.r_[m.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False)
print('closed',m.is_watertight);DA=field(m.vertices,m.faces);DO=field(V,F_)
q=g-hc;b=q@bk;lat=q@R.apply([1.,0,0]);hi=q@R.apply([0,1.,0]);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));W_=sm((b-.0)/.07)*sm((.22-hi)/.14)*sm((hi+.25)/.12);W_*=sm((arm(g)-.072)/.03);W_=W_.reshape(n_).astype('f4');D=DO*(1-W_)+DA*W_;D=D*(1-W_)+nd.gaussian_filter(D,2.2)*W_
G=np.gradient(D,h);y=V.copy();ii=np.where(((V>lo+.01)&(V<lo+.585)).all(1)&(arm(V)>.055))[0];xx=V[ii].copy();c=lambda A_,p:nd.map_coordinates(A_,((p-lo)/h).T,order=1);wv=c(W_,V[ii])
for _ in range(14):
    s=c(D,xx);gr=np.stack([c(k_,xx) for k_ in G],1);gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-9;xx-=gr*(s*.6*(wv>.002)*np.clip(wv*3,0,1))[:,None]
print('moved mm',np.percentile(np.linalg.norm(xx-V[ii],axis=1)[wv>.5]*1000,[50,90,99]).round(1));y[ii]=xx
# the moved skin is drawn out in the folds: evened along itself, there only
import scipy.sparse as ss
e=trimesh.Trimesh(y,F_,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(A_.sum(1).A1,1))@A_;ww=np.zeros(len(y));ww[ii]=np.clip(wv*3,0,1)
for i in range(24):y+=(A_@y-y)*(ww*(.5 if i%2==0 else -.51))[:,None]
np.savez(OUT,**{k:z[k] for k in z.files if k!='v'},v=y)
