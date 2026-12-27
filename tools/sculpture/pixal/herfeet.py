"""herfeet.py her.npz legA.npz out.npz : her two feet as whole feet (heel, arch, toes) under the skin of the print. The front one is laid on the finer try's foot, the far one, which no photograph shows whole, on the joints measured from four photographs. Feet: Anny, Apache 2.0"""
import sys;H,LEG,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
from skin import *;from scipy.spatial import cKDTree;from skimage import measure;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
h=.003;A=np.load(H);V=A['v'].astype(float);lo=V.min(0)-.05;hi=V.max(0)+.05;n=np.ceil((hi-lo)/h).astype(int);E=nd.distance_transform_edt;G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).reshape(-1,3).astype('f4');X,Y=np.meshgrid(np.arange(n[0]),np.arange(n[1]),indexing='ij');o=np.c_[lo[0]+X.ravel()*h+1e-5,lo[1]+Y.ravel()*h+1e-5,np.full(X.size,-3.)]
def field(v,f):
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);l,r,_=I.intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((X.size,n[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-lo[2])/h).astype(int),0,n[2])),1);b=(np.cumsum(vol,1)[:,:n[2]]%2).astype(bool).reshape(*n)
    D=((E(~b)-E(b))*h).astype('f4');s,i=trimesh.sample.sample_surface(M,900000,seed=1);T=cKDTree(s);k=np.where(np.abs(D.ravel())<h*3)[0];dd,j=T.query(G[k],workers=-1);D.ravel()[k]=dd*np.sign(D.ravel()[k]);return D
D=field(V,A['f']);Z=dict(np.load(LEG));v0,f0=trimesh.remesh.subdivide_loop(Z['v'].astype(float),Z['f'],1);an=Z['ankle'];S1,N1=outward('o/s1.npz',1500000)
def rawfoot(side): # forward, up, across, from the ankle
    q=np.c_[-(v0[:,1]-an[1]),v0[:,2]-an[2],v0[:,0]-an[0]]
    if side=='l':q[:,2]*=-1
    return q
def foot(side,skin=None):
    global D
    q=rawfoot(side);zb=q[:,1].min();lowq=q[:,1]<zb+.05;heel=np.array([q[lowq,0].min()+.02,zb+.02,0]);toe=np.array([q[lowq,0].max()-.03,zb+.012,0]);ja,jh,jt=[J[side+b] for b in ('ank','heel','toe')];kn=J[side+'kn']
    src=np.array([[0,0,0],heel,toe]);dst=np.array([ja,jh,jt]);s=np.linalg.norm(jt-jh)/np.linalg.norm(toe-heel);s=np.clip(s,.88,1.12);R,_=Ro.align_vectors(dst-dst.mean(0),(src-src.mean(0))*s)
    ax_=R.apply((toe-heel)/np.linalg.norm(toe-heel));cr=R.apply([0,0,1.]);up_=np.array([0,1.,0]);lv=np.cross(ax_,up_);lv/=np.linalg.norm(lv);lv*=np.sign(lv@cr);ro=np.arctan2(np.cross(cr,lv)@ax_,cr@lv);print('levelled by',np.degrees(ro).round(1));R=Ro.from_rotvec(ax_*ro*.85)*R;t=dst.mean(0)-R.apply(src.mean(0)*s);x=np.r_[R.as_rotvec(),t,s];print(side,'scale',s,'joints off cm',(np.linalg.norm(R.apply(src*s)+t-dst,axis=1)*100).round(1))
    if skin is not None:
        m=trimesh.Trimesh(q,f0,process=False);sq,fi=trimesh.sample.sample_surface(m,20000,seed=0);sn=m.face_normals[fi]
        if m.volume<0:sn=-sn
        k=sq[:,1]<.02;sq,sn=sq[k],sn[k];Tq=cKDTree(sq);p_,n_=skin;x0=x.copy();off=p_.mean(0)-(Ro.from_rotvec(x[:3]).apply(sq*x[6]).mean(0)+x[3:6]);x[3:6]+=off
        for it in range(25):
            R=Ro.from_rotvec(x[:3]);pl=R.inv().apply(p_-x[3:6])/x[6];dd,j=Tq.query(pl);nl=R.inv().apply(n_);ok=(dd<max(.035,.09-.004*it)/x[6])&((nl*sn[j]).sum(1)>.4)
            fn=lambda y:((Ro.from_rotvec(y[:3]).inv().apply(p_[ok]-y[3:6])/y[6]-sq[j[ok]])*sn[j[ok]]).sum(1)
            x=least_squares(lambda y:np.r_[fn(y),(y[6]-1.04)*np.sqrt(ok.sum())*.05,(y[:3]-x0[:3])*np.sqrt(ok.sum())*.004],x,loss='soft_l1',f_scale=.004).x
        print('laid on the skin, left mm',np.median(np.abs(fn(x)))*1000,'scale',x[6].round(3),'turned',np.degrees((x-x0)[:3]).round(0))
    R=Ro.from_rotvec(x[:3]);W_=R.apply(q*x[6])+x[3:6];aw=x[3:6]
    # above the ankle it turns towards her knee
    up=q[:,1]*x[6];k=np.clip((up+.01)/.06,0,1);k=k*k*(3-2*k);sh=R.apply([[ -(Z['knee'][1]-an[1]),Z['knee'][2]-an[2],(Z['knee'][0]-an[0])*(-1 if side=='l' else 1)]])[0];sh/=np.linalg.norm(sh);to=kn-aw;to/=np.linalg.norm(to);a_=np.cross(sh,to);sn_=np.linalg.norm(a_);a_/=sn_+1e-9;th=(np.arctan2(sn_,sh@to)*k)[:,None];y=W_-aw;W_=aw+y*np.cos(th)+np.cross(a_,y)*np.sin(th)+a_*(y@a_)[:,None]*(1-np.cos(th));print('shin turned',np.degrees(th.max()).round(1))
    m=trimesh.Trimesh(W_,f0,process=True);bd=trimesh.grouping.group_rows(m.edges_sorted,require_count=1);e_=m.edges[bd];ci=len(m.vertices);cc=m.vertices[np.unique(e_)].mean(0);m=trimesh.Trimesh(np.r_[m.vertices,[cc]],np.r_[m.faces,np.c_[e_[:,1],e_[:,0],np.full(len(e_),ci)]],process=False);print('closed',m.is_watertight,'lowest',W_[:,1].min().round(3))
    DF=field(m.vertices,m.faces);al=((G-aw)@to).reshape(*n);oth='l' if side=='r' else 'r';B=lambda s_:[f'{s_}kn-{s_}ank',f'{s_}ank-{s_}toe',f'{s_}ank-{s_}heel',f'{s_}heel-{s_}toe'];near=(d(G,B(side))<d(G,B(oth))).reshape(*n)&(G[:,1]<ja[1]+.16).reshape(*n)
    # the shin keeps its own thickness: the foot is eased onto it
    k=np.clip((al-.005)/.075,0,1);k=k*k*(3-2*k);own=np.where(near,D,9.);new=own*k+np.minimum(DF,9)*(1-k);D=np.where(near,np.minimum(new,9),D).astype('f4')
    w=np.exp(-(np.linalg.norm(G-(aw+to*.045),axis=1)/.055)**4).reshape(*n);D=D*(1-w)+nd.gaussian_filter(np.clip(D,-.05,.05),.007/h)*w
k=(np.minimum(d(S1,['rank-rheel','rank-rtoe','rheel-rtoe']),9)<.07)&(d(S1,W)<d(S1,K))&(S1[:,1]<J['rank'][1]+.0);print('front foot skin',k.sum());i=np.random.default_rng(0).choice(np.where(k)[0],min(k.sum(),8000),replace=False)
foot('l') # the front one is whole in the finer try, sole and all: final.py takes it from there
v,f,_,_=measure.marching_cubes(nd.gaussian_filter(D,.6),0);m=trimesh.Trimesh(v*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda x:len(x.faces));m.invert() if m.volume<0 else None
np.savez(OUT,v=m.vertices,f=m.faces);print(m.volume)
