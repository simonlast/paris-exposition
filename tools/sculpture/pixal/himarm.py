"""himarm.py him.npz hand.npz out.npz her.npz : the child's head and arms as plain as the photographs show them (guenot-evidence/child-facts.md): a round ball, one straight tapering roll up to her left hand, and the other forearm upright beside his head, each on its traced edges of 1937. The old lumps there are taken away. His upright hand is an adult's (Anny) at a child's size."""
import sys;IN,HD,OUT,HER=sys.argv[1:5];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM,manifold3d as m3;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from skimage.measure import marching_cubes;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];iv=np.linalg.inv(P[:,:3]);C=-iv@P[:,3];nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
vd=nn(J['khead']-C)
def at(p,like,push=0):r=nn(iv@np.r_[p,1.]);r=r*np.sign(r@vd);return C+r*(((like-C)@vd+push)/(r@vd))
mm=lambda x:1/np.linalg.norm(np.diff((lambda q:q[:,:2]/q[:,2:])(np.c_[np.array([x,x+[0,.01,0]]),[1,1]]@P.T),axis=0))*.01 # length of a pixel there
z=np.load(IN);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False);px=mm(J['khead']);print('a pixel is mm',px*1000)
h=.0025;pts=[at(p,J['khead']) for p in((640,740),(1000,740),(640,1000),(1000,1000))];c0=J['khead']
lo=np.array([-.41,-.80,.05]);hi=np.array([.13,-.09,.66]);n_=tuple(np.ceil((hi-lo)/h).astype(int));ax=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);print(n_)
def field(v,f):
    m=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4');s,_=trimesh.sample.sample_surface(m,700000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=-1);D.ravel()[k]=np.where(d<.007,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D.ravel()
def cap(a,b,ra,rb):t=((g-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(g-a-t[:,None]*(b-a),axis=1)-ra-(rb-ra)*t
def roll(p,r): # a smooth round body along a curved line
    from scipy.interpolate import PchipInterpolator as I;p=np.array(p);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],70);q=I(t,p)(u);rr=I(t,r)(u);o=np.full(len(g),9.);k=((g>q.min(0)-.12)&(g<q.max(0)+.12)).all(1);d,j=cKDTree(q).query(g[k],workers=-1);b=np.full(len(d),9.)
    for a in (-1,0):
        i=np.clip(j+a,0,68);A,B=q[i],q[i+1];s=(((g[k]-A)*(B-A)).sum(1)/((B-A)**2).sum(1)).clip(0,1);b=np.minimum(b,np.linalg.norm(g[k]-A-s[:,None]*(B-A),axis=1)-rr[i]-(rr[i+1]-rr[i])*s)
    o[k]=b;return o
su=lambda a,b,k:(lambda h_:b*(1-h_)+a*h_-k*h_*(1-h_))(np.clip(.5+.5*(b-a)/k,0,1))
D0=field(V,F_);D=D0.copy();R=67*px
RI=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def mid(p,r): # as deep as his own skin there and one radius more
    d=[]
    for a in (-4,0,4):
        for b in (-4,0,4):
            y=nn(iv@np.r_[p[0]+a,p[1]+b,1.]);y=y*np.sign(y@vd);l,_,_=RI.intersects_location(C[None],y[None],multiple_hits=True);
            if len(l):d.append(((l-C)@vd).min())
    return at(p,C+vd*(np.median(d)+r))
from scipy.optimize import least_squares
cs=[mid((759+a,863+b),0) for a,b in((-35,-35),(0,-40),(30,-30),(-40,0),(-20,-10),(0,0),(20,-10),(40,0),(-10,20),(15,20))];HC=at((759,863),J['khead']);q_=np.array(cs)-HC;q_=q_;tt=np.arange(0,.12,.001)+(q_@vd).min();k_=tt[np.argmin([np.median(np.abs(np.linalg.norm(q_-vd*t,axis=1)-R)) for t in tt+0]+[])];HC=at((759,863),HC+vd*k_);print('head deeper by',k_,(q_@vd).round(3));print('head',HC.round(3),'radius',R)
# what goes: everything round the head and along the arms outside the shoulders
sR,sL=mid((840,932),27*px),mid((722,940),25*px)
w3=at((959,835),J['klwr']);eR=at((900,902),sR*.5+w3*.5);eL=mid((674,912),19*px);wL=mid((680,822),11*px)
hz=np.load(HER);hM=trimesh.Trimesh(hz['v'].astype(float),hz['f'],process=False);y_=nn(iv@np.r_[682,800,1.]);y_*=np.sign(y_@vd);l_,_,_=trimesh.ray.ray_pyembree.RayMeshIntersector(hM,scale_to_box=False).intersects_location(C[None],y_[None],multiple_hits=True);td=((l_-C)@vd);td=td[td>(HC-C)@vd-.05].min();print('her thigh behind his hand, m past his wrist',td-(wL-C)@vd);wL=at((680,822),C+vd*(td-.024));print('arm px width',px);
body=np.maximum.reduce([D,-(np.linalg.norm(g-HC,axis=1)-R-.022),-cap(sR+(eR-sR)*.45,w3+(w3-eR)*.8,.066,.10),-cap(eR,J['klel'],.05,.055),-cap(sL+(eL-sL)*.45,eL,.055,.05),-cap(eL,wL+(wL-eL)*.9,.045,.05)])
mS=(sR+sL)/2;ac_=nn(sR-sL);dp=nn(vd-np.array([0,vd[1],0]));smax=lambda a,b,k:-su(-a,-b,k);body=smax(body,g[:,1]+.375+1.1*np.maximum(np.abs((g-mS)@ac_)-.05,0)**1.0*.6+.75*np.maximum((g-mS)@dp-.0,0),.05) # nothing of the old stands over the shoulders
bd=body.reshape(n_).astype('f4');lw=sm((g[:,1]+.72)/.10).reshape(n_);body=(bd*(1-lw)+nd.gaussian_filter(bd,5)*lw).ravel() # his back is one full calm slope
fc=vd-np.array([0,vd[1],0])+[0,-.25,0];fc=nn(fc);t_=(g-HC)@fc;pr=np.linalg.norm(g-HC-t_[:,None]*fc-np.outer(np.zeros(len(g)),fc),axis=1);yy=(g-HC)[:,1];head=np.sqrt((pr/.985)**2+(t_/1.09)**2)-R*(1-.05*sm((-yy-.02)/.08)) # a skull is a little longer than wide and narrower at the nape
print('shoulders',sR.round(3),sL.round(3),'elbow',eL.round(3),'wrist',wL.round(3),J['krwr'],'fist',w3.round(3));nk=mid((780,955),.055);nk=nk+(HC-nk)*.25;neck=cap(nk,HC,.056,.05)
armR=roll([sR*.6+sL*.4,sR,at((868,920),sR*.75+w3*.25),eR,at((930,875),sR*.2+w3*.8),at((944,856),w3)],np.array([27,28,27,25.5,22,17])*px)
armL=np.minimum(roll([sL,at((702,936),sL*.5+eL*.5),eL],np.array([26,22,19])*px),roll([eL,at((675,868),eL*.5+wL*.5),wL],np.array([19,16.5,11])*px))
D=su(body,neck,.03);D=su(D,armR,.050);D=su(D,armL,.034);D=su(D,head,.006)
# the short curls along the lower right edge of his hair, and a few beside her fingertips
q=(lambda q:q[:,:2]/q[:,2:])(np.c_[g,np.ones(len(g))]@P.T)
N_=nd.gaussian_filter(np.random.default_rng(8).normal(size=n_).astype('f4'),13);N_/=N_.std();N2=nd.gaussian_filter(np.random.default_rng(9).normal(size=n_).astype('f4'),5);N2/=N2.std();D=np.where(np.abs(head)<.02,D+(.0017*N_+.00035*N2).ravel()*sm((.02-np.abs(head))/.006),D) # modelled by hand, never a perfect ball
# short soft locks, as the photograph shows them along the lower right edge of his hair; led on round the nape and thinning out to the smooth crown (inferred)
hu=nn(np.array([0,1.,0])-fc*fc[1]);hs=np.cross(hu,fc);k=np.where(np.abs(head)<.012)[0];gg=g[k]-HC;la=np.arcsin(np.clip(gg@hu/R,-1,1));lo_=np.arctan2(gg@hs,-(gg@fc)) # 0 at the back of his head
nz=lambda s_,a_:(lambda A_:A_/A_.std())(nd.gaussian_filter(np.random.default_rng(s_).normal(size=n_).astype('f4'),a_)).ravel()[k]
wv=nz(21,9);ph=15*lo_+2.6*np.sin(5.5*la+1.2*wv)+1.5*wv;lk=np.sin(ph)*.6+.4*np.sin(2.3*ph+2*nz(22,6))
band=sm((.05-la)/.55)*sm((la+1.25)/.2);rel=(lk*.0021*band+lk*.0003)*sm((.012-np.abs(head[k]))/.004)*sm((1.9-np.abs(lo_))/.5);D[k]-=rel
hem=np.zeros(len(g));D=D
# his upright hand
Z=np.load(HD);v0=Z['v'].astype(float)*[-1,1,1];h0=Z['h']*[-1,1,1];t0=Z['t']*[-1,1,1];w0=Z['w'];f0=Z['f'][:,::-1];h1,t1,v1=h0-h0[0],t0-h0[0],v0-h0[0];fw=nn(h1[[4,7,10,13]].mean(0));ac=nn(h1[4]-h1[13]);pn=nn(np.cross(fw,ac));pn*=np.sign(((t1[[6,9,12,15]]-h1[[4,7,10,13]])@pn).mean())
def bent(bf,bt,sp=0.): # the hand with its fingers bent
    Rn=[Ro.identity()]+[None]*15;On=[np.zeros(3)]+[None]*15
    for fi in range(5):
        i=1+3*fi;d_=nn(t1[i+2]-h1[i]);a_=nn(np.cross(d_,pn));b=bf if fi else bt;p=h1[i];r=Ro.identity() if fi else Ro.from_rotvec(-nn(np.cross(d_,fw))*sp)
        for q_ in range(3):
            r=r*Ro.from_rotvec(a_*b[q_]);Rn[i+q_]=r;On[i+q_]=p
            if q_<2:p=p+r.apply(h1[i+q_+1]-h1[i+q_])
    return sum(w0[:,[i]]*(Rn[i].apply(v1-h1[i])+On[i]) for i in range(16))
def lay(Y,fwd,palm,s_,o):
    H=Ro.align_vectors([fwd,palm],[fw,pn])[0].apply(Y)*s_+o;hm=trimesh.Trimesh(H,f0,process=True);e=hm.edges[trimesh.grouping.group_rows(hm.edges_sorted,require_count=1)];ci=len(hm.vertices);hm=trimesh.Trimesh(np.r_[hm.vertices,[hm.vertices[np.unique(e)].mean(0)]],np.r_[hm.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False);o=trimesh.remesh.subdivide_loop(hm.vertices,hm.faces,2);q=np.c_[o[0],np.ones(len(o[0]))]@P.T;q=q[:,:2]/q[:,2:];print('hand px',q.min(0).round(),q.max(0).round());return o
up=nn(wL-eL);top=at((682,790),wL,.006);fwd=nn(top-wL);toher=nn(np.array([J['rkn'][0],0,J['rkn'][2]])*.5+np.array([J['lkn'][0],0,J['lkn'][2]])*.5-np.array([wL[0],0,wL[2]]));toher=nn(toher-fwd*(toher@fwd)) # palm towards her thighs
vv,ff=lay(bent((.40,.45,.30),(.35,.25,.25),-.15),fwd,toher,.62,wL-up*.004);D=su(D,field(vv,ff),.006)
# his other hand is closed in hers: a small fist, its smooth back to us as in 1937
f0=f0[:,::-1];v1,h1,t1=[a_*[-1,1,1] for a_ in (v1,h1,t1)];fw=nn(h1[[4,7,10,13]].mean(0));ac=nn(h1[4]-h1[13]);pn=nn(np.cross(fw,ac));pn*=np.sign(((t1[[6,9,12,15]]-h1[[4,7,10,13]])@pn).mean())
fd=nn(w3-at((932,872),sR*.2+w3*.8));pl=nn(vd-fd*(vd@fd));vv,ff=lay(bent((1.35,1.55,.9),(.75,.7,.6),-.25),fd,pl,.80,w3-fd*.036);D=su(D,field(vv,ff),.006)

b0=lo+.01;b1=lo+(np.array(n_)-1)*h-.01
ed=np.minimum(g-b0,b1-g).min(1);W=sm((ed)/.04);D=D0*(1-W)+D*W
S=nd.gaussian_filter(D.reshape(n_).astype('f4'),.8);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(v.astype(float),f.astype('u8')));box=m3.Manifold.cube(tuple(b1-b0)).translate(tuple(b0));him=Mf(V,F_);new=Mf(m.vertices,m.faces);r=((him-box)+(new^box)).simplify(2e-5);c_=r.decompose();c_.sort(key=lambda p:-p.volume());print(him.status(),new.status(),'parts',[round(p.volume()*1e6,1) for p in c_[:6]]);o=c_[0].to_mesh64();y,F9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
dd=np.minimum(np.abs(y-b0),np.abs(y-b1)).min(1);ww=sm((.010-dd)/.005)*((y>b0-.012)&(y<b1+.012)).all(1)
for i in range(30):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.505))[:,None]
np.savez(OUT,v=y,f=F9);np.savez('/tmp/himaxis.npz',p=np.array([eR,at((932,872),sR*.2+w3*.8),w3]),r=np.array([25.5,23.5,20])*px)
