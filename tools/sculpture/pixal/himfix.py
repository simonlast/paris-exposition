"""himfix.py him.npz leg.npz out.npz : the child: slivers off, a round head with one soft fold at the neck, both feet as the 1937 photograph shows them (in profile, toes to the picture's right, his left heel lifted). The feet are a measured toddler's (Anny, Apache 2.0), placed by the photograph's pixels"""
import sys;H,LEG,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
from skin import *;from scipy.spatial import cKDTree;from skimage import measure;from scipy.interpolate import PchipInterpolator as PCH
P=F.Z['P_m1937'];iv=np.linalg.inv(P[:,:3]);C=-iv@P[:,3]
def px(x,y,z):r=iv@np.array([x,y,1.]);return C+r*(z-C[2])/r[2]
h=.003;A=np.load(H);V=A['v'].astype(float);lo=np.array([-.36,-1.08,.05]);hi=np.maximum(V.max(0)+.04,[.15,-.05,.66]);lo=np.minimum(lo,V.min(0)-.04);n=np.ceil((hi-lo)/h).astype(int);E=nd.distance_transform_edt
G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).reshape(-1,3).astype('f4');X,Y=np.meshgrid(np.arange(n[0]),np.arange(n[1]),indexing='ij');o=np.c_[lo[0]+X.ravel()*h+1e-5,lo[1]+Y.ravel()*h+1e-5,np.full(X.size,-3.)]
def field(v,f): # signed distance, exact to the surface near it so that no steps show
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);l,r,_=I.intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((X.size,n[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-lo[2])/h).astype(int),0,n[2])),1);b=(np.cumsum(vol,1)[:,:n[2]]%2).astype(bool).reshape(*n)
    D=((E(~b)-E(b))*h).astype('f4');s,i=trimesh.sample.sample_surface(M,400000,seed=1);T=cKDTree(s);k=np.where(np.abs(D.ravel())<h*3)[0];dd,j=T.query(G[k],workers=-1);D.ravel()[k]=dd*np.sign(D.ravel()[k]);return b,D
b,D=field(V,A['f'])
R=.012;e=E(E(b)*h<=R)*h<=R+.004;g=G;safe=((d(g,['krank-krtoe','klank-kltoe'])<.05)|(d(g,['krel-krwr','klel-klwr'])<.06)|(np.linalg.norm(g-J['klwr'],axis=1)<.09)|(np.linalg.norm(g-J['krwr'],axis=1)<.09)).reshape(*n);bad=b&~(e|safe);print('slivers cm3',bad.sum()*h**3*1e6,flush=True)
D=np.where(E(~bad)*h<.006,np.maximum(D,(E(~(e|safe))-E(e|safe)).astype('f4')*h),D) if bad.any() else D
r=np.linalg.norm(g-J['khead'],axis=1);hand=np.minimum(d(g,['krel-krwr']),np.linalg.norm(g-J['krwr'],axis=1)-.05)
w=(np.clip((.15-r)/.03,0,1)*np.clip(hand/.02,0,1)).reshape(*n);S=nd.gaussian_filter(np.clip(D,-.05,.03),.014/h);D=D*(1-w)+(S-.0006)*w
# his head is a plain ball in every photograph: the model's ridge and points go, the soft fold at the shoulders stays
# In 1937 its outline is an egg, highest under her fingertips and sloping to the picture's right; how far from us it lies follows from the fingertips that rest on it
S1p,S1n=outward('o/s1.npz',600000);C_=S1p-C;C_/=np.linalg.norm(C_,axis=1)[:,None];uv=np.c_[S1p,np.ones(len(S1p))]@P.T;uv=uv[:,:2]/uv[:,2:];hs=S1p[((S1n*C_).sum(1)<-.35)&(uv[:,0]>705)&(uv[:,0]<815)&(uv[:,1]>812)&(uv[:,1]<905)&(S1p[:,2]>.2)];ry=(px(762,861,.3)-C);ry/=np.linalg.norm(ry);dp=(hs-C)@ry;hs=hs[dp<np.percentile(dp,2)+.12];print('head skin',len(hs),hs.mean(0).round(3))
ry=px(762,861,J['khead'][2])-C;ry/=np.linalg.norm(ry);e1=iv@np.array([1,0,0.]);e1-=ry*(e1@ry);e1/=np.linalg.norm(e1);e2=np.cross(ry,e1);e2*=-np.sign(e2[1]);ti=np.radians(26);a1=e1*np.cos(ti)+e2*np.sin(ti);a2=-e1*np.sin(ti)+e2*np.cos(ti) # e2 points down
AX=np.stack([a1/.104,a2/.091,ry/.097])
def egg(x,c):q=np.abs((x-c)@AX.T);q=np.sqrt((q[:,0]**2.6+q[:,1]**2.6)**(2/2.6)+q[:,2]**2);return (q-1)*.095
B0=px(762,861,J['khead'][2]);zz=np.linspace(-.08,.12,201);er=[np.median(np.abs(egg(hs,B0-ry*q_))) for q_ in zz];q_=zz[int(np.argmin(er))];HB=B0-ry*q_;print('head centre',HB.round(3),'nearer by',q_,'median gap',min(er),flush=True)
EGG=lambda:np.savez('/tmp/egg.npz',HB=HB,AX=AX,arm=np.array([J['klsh'],J['klel'],J['klwr'],J['krsh'],J['krel'],J['krwr']]),peg=px(734,797,HB[2]+.01));ball=egg(g,HB).reshape(*n).astype('f4');r=np.linalg.norm(g-HB,axis=1);arms=np.minimum(d(g,['klel-klwr','krel-krwr']),d(g,['klsh-klel','krsh-krel'])+.0)
# where his arms lie follows from the finer skin: each a pair of tapering rolls, fitted to what the camera sees of them
from scipy.optimize import least_squares
def cd_(x,a,b_,ra,rb):ab=b_-a;t=np.clip((x-a)@ab/(ab@ab),0,1);return np.linalg.norm(x-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
vis=(S1n*C_).sum(1)<-.15
for sd,(r0,r1,r2) in dict(l=(.040,.036,.031),r=(.039,.030,.023)).items():
    A0=np.array([J[f'k{sd}sh'],J[f'k{sd}el'],J[f'k{sd}wr']]);A0=A0+np.array(dict(l=[[-5.9,5.8,-1.7],[-3.1,-5.4,-5.3],[9.6,7.6,-.8]],r=[[-1.7,.8,6.9],[-.5,-.8,-.3],[3.8,2.1,-6.5]])[sd])/100;seg=lambda x,A_:np.minimum(cd_(x,A_[0],A_[1],r0,r1),cd_(x,A_[1],A_[2],r1,r2));A_=A0.copy()
    for it,lim in enumerate([.02,.016,.016]):
        t0_=(S1p-A_[0])@(A_[2]-A_[0])/((A_[2]-A_[0])**2).sum();q=S1p[vis&(np.abs(seg(S1p,A_))<lim)&(egg(S1p,HB)>.012)&(d(S1p,K)<d(S1p,W)+.01)&((np.linalg.norm(S1p-A_[0],axis=1)>.03))];q=q[np.random.default_rng(0).choice(len(q),min(len(q),4000),replace=False)]
        s_=least_squares(lambda x:np.r_[seg(q,x.reshape(3,3)),(x-A0.ravel())*4.],A_.ravel(),loss='soft_l1',f_scale=.004);A_=s_.x.reshape(3,3)
    print('arm',sd,len(q),'moved cm',((A_-A0)*100).round(1).tolist(),'left mm',(np.median(np.abs(seg(q,A_)))*1000).round(1),flush=True)
    if sd=='l':u_=(A_[2]-A_[1])/np.linalg.norm(A_[2]-A_[1]);A_[2]=A_[1]+u_*max((np.array([.040,-.205,.487])-A_[1])@u_-.012,.03) # it ends inside her hand
    J[f'k{sd}sh'],J[f'k{sd}el'],J[f'k{sd}wr']=A_
EGG()
# above the shoulders: plain arms as thick as measured, with the finer skin laid on them later
def cone(a,b_,ra,rb):
    ab=b_-a;t=np.clip((g-a)@ab/(ab@ab),0,1);return (np.linalg.norm(g-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)).reshape(*n).astype('f4')
top_=(g[:,1]-(np.minimum(J['klsh'][1],J['krsh'][1])+(np.clip((g-J['krsh'])@(J['klsh']-J['krsh'])/((J['klsh']-J['krsh'])**2).sum(),0,1))*(J['klsh'][1]-J['krsh'][1])+.02)).reshape(*n);side=np.maximum(np.linalg.norm((g-J['kwaist'])[:,[0,2]],axis=1)-.16,-9).reshape(*n);D=np.maximum(D,np.maximum(top_,-9));t_=(g[:,1]<J['krsh'][1]-.10).reshape(*n);D=np.where(t_,D,np.maximum(D,side))
sh_=(J['klsh']+J['krsh'])/2;ab=sh_-HB;tt=np.clip((g-HB)@ab/(ab@ab),0,1);nk=(np.linalg.norm(g-HB-tt[:,None]*ab,axis=1)-.058).reshape(*n)
def sm0(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
for a_ in [cone(J['klsh'],J['klel'],.040,.037),cone(J['krsh'],J['krel'],.039,.031)]:D=sm0(D,a_,.03)
D=sm0(D,cone(J['klel'],J['klwr'],.037,.031),.02);D=sm0(D,cone(J['krel'],J['krwr'],.030,.023),.02);wh=J['krwr']-J['krel'];wh/=np.linalg.norm(wh);D=sm0(D,cone(J['krwr'],J['krwr']+wh*.035,.023,.017),.02)
D=sm0(sm0(D,nk,.03),ball,.012);near=((g[:,1]>J['krsh'][1]-.14)&(egg(g,HB)>.004)).reshape(*n);D=np.where(near,nd.gaussian_filter(np.clip(D,-.05,.05),.004/h),D)
# feet
Z=dict(np.load(LEG));Z['v'],Z['f']=trimesh.remesh.subdivide_loop(Z['v'].astype(float),Z['f'],2);v=Z['v'].astype(float);an=Z['ankle'];zb=v[:,2].min();yh=v[v[:,2]<zb+.03][:,1].max();yt=v[:,1].min();L=yh-yt;print('donor length',L)
def sm(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
def foot(side,heel,yaw,pitch,length,knee,thick): # heel: where the back of the sole is; yaw from the picture's right, away from us; pitch: heel up
    global D
    s=length/L;HS=s*.90;q=v.copy();q=np.c_[-(q[:,1]-yh),q[:,2]-zb,(q[:,0]-an[0])]*[s,HS,s*1.28] # forward, up, across
    if side=='l':q[:,2]*=-1
    a=np.array([yh-an[1],an[2]-zb,0])*[s,HS,s]
    rgt=iv@np.array([1,0,0.]);rgt[1]=0;rgt/=np.linalg.norm(rgt);aw=np.array([rgt[2],0,-rgt[0]]);aw*=np.sign(aw@(J['khead']-C));f=rgt*np.cos(yaw)+aw*np.sin(yaw);u=np.array([0,1.,0]);ff=f*np.cos(pitch)-u*np.sin(pitch);uu=u*np.cos(pitch)+f*np.sin(pitch);c=np.cross(ff,uu)
    # toes bend back at the ball so that they lie on the ground
    B=np.stack([ff,uu,c]);ball=length*.70
    if pitch>0:
        t=q[:,0]-ball;k=np.clip((t+.012)/.024,0,1);k=k*k*(3-2*k)*pitch;x,yy=t.copy(),q[:,1].copy();q[:,0]=ball+np.cos(k)*x-np.sin(k)*yy*.6;q[:,1]=np.sin(k)*x+np.cos(k)*yy
    X_=heel+q@B;aw_=heel+a@B
    # the shin above the ankle turns to his knee, as long as his and as thick as measured in the photograph
    zk=Z['knee'][2]-an[2];t=(v[:,2]-an[2])/zk;sh=(Z['knee']-an)*[1,1,1];mid=an+t[:,None]*(Z['knee']-an);kl=np.linalg.norm(knee-aw_);to=(knee-aw_)/kl;ax2=f-to*(f@to);ax2/=np.linalg.norm(ax2);ax3=np.cross(ax2,to);ax3*=np.sign(ax3@c)
    dx=-(v[:,1]-mid[:,1]);dz=(v[:,0]-mid[:,0])*(-1 if side=='l' else 1);bins=np.linspace(0,1.3,14);wd=np.array([max(np.ptp(dx[np.abs(t-b_)<.07]),1e-3) for b_ in bins]);wz=np.array([max(np.ptp(dz[np.abs(t-b_)<.07]),1e-3) for b_ in bins]);cx_=np.array([(dx[np.abs(t-b_)<.07].max()+dx[np.abs(t-b_)<.07].min())/2 for b_ in bins]);cz_=np.array([(dz[np.abs(t-b_)<.07].max()+dz[np.abs(t-b_)<.07].min())/2 for b_ in bins])
    ok=(bins>.17)&(bins<1.25);it=lambda a_:np.polyval(np.polyfit(bins[ok],a_[ok],4),np.clip(t,.2,1.22))
    Xs=aw_+to*(t*kl)[:,None]+ax2*((dx-it(cx_))*PCH([0,.12,.3,.55,.95,1.4],thick)(np.clip(t,0,1.4))/it(wd)+it(cx_)*s*.8)[:,None]+ax3*((dz-it(cz_))*PCH([0,.12,.3,.55,.95,1.4],thick)(np.clip(t,0,1.4))*.96/it(wz))[:,None]
    k=np.clip((t-.0)/.30,0,1);k=k*k*(3-2*k);X_=X_*(1-k[:,None])+Xs*k[:,None]
    m=trimesh.Trimesh(X_,Z['f'],process=True);m.fill_holes();trimesh.repair.fix_normals(m)
    bd=trimesh.grouping.group_rows(m.edges_sorted,require_count=1)
    if len(bd): # close the cut below the knee
        e_=m.edges[bd];ci=len(m.vertices);cc=m.vertices[np.unique(e_)].mean(0);m=trimesh.Trimesh(np.r_[m.vertices,[cc]],np.r_[m.faces,np.c_[e_[:,1],e_[:,0],np.full(len(e_),ci)]],process=False)
    print(side,'ankle',aw_.round(3),'lowest',X_[:,1].min().round(3),'toe',(X_[np.argmin(v[:,1])]).round(3),m.is_watertight,flush=True)
    _,DF=field(m.vertices,m.faces);al=((G-aw_)@to).reshape(*n);cut=kl+.012;DF=np.maximum(DF,al-cut-.03)
    oth='l' if side=='r' else 'r';near=((d(G,[f'k{side}kn-k{side}ank',f'k{side}ank-k{side}toe'])<d(G,[f'k{oth}kn-k{oth}ank',f'k{oth}ank-k{oth}toe']))).reshape(*n);k=np.clip((al-cut+.045)/.085,0,1);k=k*k*(3-2*k);y=G[:,1].reshape(*n);low=y<knee[1]+.10
    own=np.where(near&low,D,9.);other=np.where(near&low,9.,D);new=own*k+np.minimum(DF,9)*(1-k);D=np.where(near&low,np.minimum(new,9),D).astype('f4');return DF
foot('l',px(829,1390,.452)*[1,0,1]+[0,-1.036,0],np.radians(-4),0.,.110,J['klkn'],[.060,.064,.078,.098,.100,.108])
foot('r',px(777,1335,.29),np.radians(16),np.radians(28),.110,J['krkn'],[.052,.055,.067,.088,.096,.108])
# the two joints are evened, the foot stays
lk=np.exp(-(np.minimum(np.linalg.norm(G-J['klkn'],axis=1),np.linalg.norm(G-J['krkn'],axis=1))/.055)**4).reshape(*n);an_=np.exp(-(np.minimum(np.linalg.norm(G-[-.105,-.985,.45],axis=1),np.linalg.norm(G-[-.093,-.938,.283],axis=1))/.034)**4).reshape(*n)
DC=np.clip(D,-.05,.03);D=D*(1-lk)+nd.gaussian_filter(DC,.011/h)*lk;D=D*(1-an_)+nd.gaussian_filter(np.clip(D,-.05,.03),.007/h)*an_
D=nd.gaussian_filter(D,.7)
vv,f,_,_=measure.marching_cubes(D,0);m=trimesh.Trimesh(vv*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda x:len(x.faces));m.invert() if m.volume<0 else None
np.savez(OUT,v=m.vertices,f=m.faces);print(m.volume,m.vertices[:,1].min())
