"""seat.py her.npz seat.npz out.npz : her seat and the backs of her upper thighs. No photograph shows them sharply, so an adult's hips (Anny) are laid on her own hips, waist and thighs and taken over behind only, eased into her own skin over 8 cm. With a fourth word, thighs, both thighs are taken over all round, down to the knees, whose places are read from her own legs"""
import sys;HER,SD,OUT=sys.argv[1:4];TH='thighs' in sys.argv;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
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
def knees(): # the middle of each of her legs a little under the knee
    o=[]
    for y0 in (-.50,-.56):
        sec=M.section(plane_origin=[0,y0,0],plane_normal=[0,1,0]);c=[e[e[:,0]>-9] for e in sec.discrete];c=[e for e in c if np.linalg.norm(np.ptp(e,axis=0))>.06];c=sorted(c,key=lambda e:-np.linalg.norm(np.ptp(e,axis=0)))[:2];m=np.array([(e.max(0)+e.min(0))/2 for e in c]);o.append(m[np.argsort(-m[:,2])]) # her left leg is the one further forward
    return np.array(o)
KN=knees();print('legs at the knee',KN.round(3).tolist())
def shank(x): # points of the laid legs at the same two heights
    p=pose(x);r=[]
    for i in (0,1):
        for q,y0 in enumerate((-.50,-.56)):
            k=(w[:,i]>.9)&(np.abs(p[:,1]-y0)<.02);c=p[k];r.append(((c.max(0)+c.min(0))/2-KN[q][i])[[0,2]] if k.sum()>8 else np.zeros(2))
    return np.concatenate(r)
import fitmask as FM;PM=FM.Z['P_m1937'];EDG=np.array([[902,690],[885,717],[873,760],[862,790],[850,818.]]);EN=np.array([[.86,.5],[.93,.36],[.97,.26],[.96,.29],[.96,.29]]);LT=np.where(w[:,0]>.5)[0]
def side(p): # the outer edge of her front thigh in the 1937 photograph
    q=np.c_[p[LT],np.ones(len(LT))]@PM.T;q=q[:,:2]/q[:,2:];o=[]
    for e_,n_1 in zip(EDG,EN):
        a=(q-e_)@n_1;b=np.abs((q-e_)@[-n_1[1],n_1[0]]);k=b<9;o.append(a[k].max() if k.any() else 0)
    return np.array(o)
def res(x):
    p=pose(x);q=p[use];j=JJ;r=((q-sp[j])*sn[j]).sum(1)*OK
    return np.r_[r/.01/np.sqrt(len(r))*3,(x[6:9]-SC)/.05,np.diff(x[6:9])/.05,(x[:3]-x0[:3])/.12,(x[9:15]-x0[9:])/(.5 if TH else .2),shank(x)/.010 if TH else [],side(p)/2.5 if TH else []]
for it in range(9):
    p=pose(x);m=trimesh.Trimesh(p,f,process=False);n=m.vertex_normals*(1 if m.volume>0 else -1);dd,JJ=KT.query(p[use]);OK=(dd<.09)&((n[use]*sn[JJ]).sum(1)>.3);x=least_squares(res,x,loss='soft_l1',max_nfev=6).x
print('off at the knees mm',(shank(x)*1000).round(1),'edge px',side(pose(x)).round(1));print('scale',x[6:9].round(3),'off median mm',np.median(np.abs(((pose(x)[use]-sp[JJ])*sn[JJ]).sum(1)[OK]))*1000,'turned',np.degrees(x[:3]-x0[:3]).round(),np.degrees(x[9:15]-x0[9:]).round());A=pose(x);np.savez('/tmp/seatlaid.npz',v=A,f=f)
R=Ro.from_rotvec(x[:3]);bk=R.apply([0,0,-1.]);hc=x[3:6];print('behind her is',bk.round(2),np.degrees(np.arctan2(bk[0],bk[2])).round())
h=.003;lo=hc-np.array([.30,.30 if not TH else .64,.30]);n_=(200,200 if not TH else 313,200);ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4')
    if TH:s,_=trimesh.sample.sample_surface(m,900000,seed=1);k=np.where(np.abs(D.ravel())<.007)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.008,d*np.sign(D.ravel()[k]),D.ravel()[k])
    return nd.gaussian_filter(D,1.2)
# closed below the knee and at the waist for counting inside and out
m=trimesh.Trimesh(A,f,process=True);
for lp in trimesh.graph.connected_components(m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)]):
    e=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];e=e[np.isin(e[:,0],lp)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[lp].mean(0)]],np.r_[m.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False)
print('closed',m.is_watertight);DA=field(m.vertices,m.faces);DO=field(V,F_)
q=g-hc;b=q@bk;lat=q@R.apply([1.,0,0]);hi=q@R.apply([0,1.,0]);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));W_=sm((b-.0)/.07)*sm((.22-hi)/.14)*sm((hi+.25)/.12)
if TH: # all of both thighs, cut from the volume; her arms and left hand are kept, her old right hand goes (hand.py makes it anew)
    W_=np.maximum(W_,sm((-.015-hi)/.10)*sm((g[:,1]+.60)/.17)).reshape(n_).astype('f4');D=DO*(1-W_)+DA*W_
    def cap(a,b,r):t=((g-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(g-a-t[:,None]*(b-a),axis=1)-r
    K=np.minimum.reduce([cap(J['lsh'],J['lel'],.09),cap(J['rsh'],J['rel'],.09),cap(J['rel'],J['rwr']+(J['rwr']-J['rel'])*.12,.062),cap(J['lel'],J['lwr'],.066),cap(J['lwr'],J['lhand']+(J['lhand']-J['lwr'])*.6,.07)]).reshape(n_);D=np.minimum(D,np.maximum(DO,K));S=nd.gaussian_filter(D,1.0)
    from skimage.measure import marching_cubes;import manifold3d as m3
    v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
    Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));sz=np.array(n_)*h-.03;b0=lo+.015;box=m3.Manifold.cube(tuple(sz)).translate(tuple(b0));her=Mf(V,F_);new=Mf(m.vertices,m.faces);print(her.status(),new.status())
    r=((her-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print('parts',[round(p.volume()*1e6,1) for p in c_[:6]],[p.bounding_box() for p in c_[1:3]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
    import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
    K_=lambda p:nd.map_coordinates(K,((p-lo)/h).T,order=1,mode='nearest')
    dd_=np.min(np.c_[np.abs(y-b0),np.abs(y-b0-sz)],1);ins=((y>b0-.012)&(y<b0+sz+.012)).all(1);ww=sm((.012-dd_)/.006)*ins
    for i in range(120):y=y+(A_@y-y)*(np.maximum(ww,.3*sm((-.10-y[:,1])/.1)*sm((y[:,1]+.68)/.06)*ins*(K_(y)>.01))*(.5 if i%2==0 else -.505))[:,None]
    np.savez(OUT,v=y,f=F9);sys.exit()
W_*=sm((arm(g)-.072)/.03);W_=W_.reshape(n_).astype('f4');D=DO*(1-W_)+DA*W_;D=D*(1-W_)+nd.gaussian_filter(D,2.2)*W_
G=np.gradient(D,h);y=V.copy();ii=np.where(((V>lo+.01)&(V<lo+np.array(n_)*h-.015)).all(1)&(arm(V)>.055))[0];xx=V[ii].copy();c=lambda A_,p:nd.map_coordinates(A_,((p-lo)/h).T,order=1);wv=c(W_,V[ii])
for _ in range(14):
    s=c(D,xx);gr=np.stack([c(k_,xx) for k_ in G],1);gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-9;xx-=gr*(s*.6*(wv>.002)*np.clip(wv*3,0,1))[:,None]
print('moved mm',np.percentile(np.linalg.norm(xx-V[ii],axis=1)[wv>.5]*1000,[50,90,99]).round(1));y[ii]=xx
# the moved skin is drawn out in the folds: evened along itself, there only
import scipy.sparse as ss
e=trimesh.Trimesh(y,F_,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(A_.sum(1).A1,1))@A_;ww=np.zeros(len(y));ww[ii]=np.clip(wv*3,0,1)
for i in range(24):y+=(A_@y-y)*(ww*(.5 if i%2==0 else -.51))[:,None]
np.savez(OUT,**{k:z[k] for k in z.files if k!='v'},v=y)
