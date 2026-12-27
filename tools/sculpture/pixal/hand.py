"""hand.py her.npz him.npz hand.npz out.npz : her right hand. An adult hand (Anny) is laid on the 1937 photograph: knuckles, middle joints and tips of the four fingers on their pixels, the wrist where four photographs put it, the tips resting on his head"""
import sys;HER,HIM,HD,OUT=sys.argv[1:5];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,manifold3d as m3,fitmask as FM;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3];Z=np.load(HD);v0,f0,w0,h0,t0=[Z[k].astype(float) if k!='f' else Z[k] for k in 'vfwht'];nn=lambda x:x/np.linalg.norm(x)
k=np.load(HIM);KM=trimesh.Trimesh(k['v'].astype(float),k['f'],process=False);from trimesh.proximity import ProximityQuery;from scipy.spatial import cKDTree
ks,ki=trimesh.sample.sample_surface(KM,400000,seed=1);kk=np.linalg.norm(ks-J['khead'],axis=1)<.25;ks,ki=ks[kk],ki[kk];kn=KM.face_normals[ki];kt=cKDTree(ks)
def out(x):_,j=kt.query(x,k=6);return ((x[:,None]-ks[j])*kn[j]).sum(2).mean(1)
px=lambda x:(lambda q:q[:,:2]/q[:,2:])(np.c_[x,np.ones(len(x))]@P.T)
#            little     ring       middle     index   (joints 5,4,3,2)
MC=np.array([[682,738],[697,735],[709,734],[717,730.]])[::-1];PI=np.array([[691,766],[706,767],[721,765],[735,764.]])[::-1];TI=np.array([[694,797],[711,798],[726,795],[741,793.]])[::-1]
h=h0-h0[0];t=t0-h0[0];v=v0-h0[0];A0=nn(h[4]-h[13]);sq=lambda y:y-A0*(y@A0)[:,None]*.20;h,t,v=sq(h),sq(t),sq(v);
for i_ in(4,7,10,13): # long slim fingers, as the print shows them: a sixth to a fifth thinner than the model's
    ch=np.array([h[i_],h[i_+1],h[i_+2],t[i_+2]]);bd_=np.full(len(v),9.);bp=v.copy();bt=np.zeros(len(v))
    for q_ in range(3):
        ab=ch[q_+1]-ch[q_];tt_=((v-ch[q_])@ab/(ab@ab)).clip(0,1);pp=ch[q_]+tt_[:,None]*ab;dd_=np.linalg.norm(v-pp,axis=1);k_=dd_<bd_;bd_[k_]=dd_[k_];bp[k_]=pp[k_];bt[k_]=q_+tt_[k_]
    wf=w0[:,i_:i_+3].sum(1)*np.clip((bt-.25)/.5,0,1);v=v+(bp-v)*(wf*.06)[:,None]
ml=h[[4,7,10,13]];fw=nn(ml.mean(0));ac=nn(ml[0]-ml[3]);pn=nn(np.cross(fw,ac)) # palm normal, sign set below
fl=((t[[6,9,12,15]]-h[[4,7,10,13]])@pn).mean();print('fingers at rest lean along the normal',fl.round(4));pn=pn*np.sign(fl) # towards the palm
def pose(x):
    """x: rotation 3, shift 3, scale, 4 fingers of (bend 1, bend 2, bend 3, spread), thumb (bend, across)"""
    G=Ro.from_rotvec(x[:3]);R=[Ro.identity()];O=[np.zeros(3)];Rn=[None]*16;On=[None]*16;Rn[0]=Ro.identity();On[0]=np.zeros(3);tip=np.zeros((5,3))
    for fi in range(5):
        i=1+fi*3;d_=nn(t[i+2]-h[i]);ax=nn(np.cross(d_,pn)) # turning about it carries the finger to the palm
        b=x[7+4*(fi-1):11+4*(fi-1)] if fi else np.r_[x[23],x[23]*.6,x[23]*.6,x[24]]
        r=Ro.from_rotvec(pn*b[3])*Ro.from_rotvec(ax*b[0]);p=h[i]
        Rn[i]=r;On[i]=p;p2=p+r.apply(h[i+1]-h[i]);r2=r*Ro.from_rotvec(ax*b[1]);Rn[i+1]=r2;On[i+1]=p2;p3=p2+r2.apply(h[i+2]-h[i+1]);r3=r2*Ro.from_rotvec(ax*b[2]);Rn[i+2]=r3;On[i+2]=p3;tip[fi]=p3+r3.apply(t[i+2]-h[i+2])
    W=lambda y:G.apply(y*x[6])+x[3:6];return W,Rn,On,tip
sc=1.2 # figure units to a metre: she is 1.24 times a metre-scale woman, her hand a little smaller
D=C-J['rwr'];D/=np.linalg.norm(D)
def ray(p):q=np.linalg.inv(P[:,:3])@np.r_[p,1];q=nn(q);return q*np.sign(q@(J['rwr']-C))
def at(p,z):r=ray(p);return C+r*z/(r@-D)
zw=(J['rwr']-C)@-D;Hd=nn(at((MC.mean(0)),zw-.075)-J['rwr']);acr=nn(at(MC[0],zw-.075)-at(MC[3],zw-.075));print('wrist pixel',px(J['rwr'][None]).round(),'elbow',px(J['rel'][None]).round());acr=nn(acr-Hd*(acr@Hd));nr=np.cross(Hd,acr)*np.sign(np.cross(fw,ac)@pn);S=np.stack([fw,nn(ac-fw*(ac@fw)),pn]);T_=np.stack([Hd,acr,nr]);G0=Ro.align_vectors(T_,S)[0];print('palm faces the camera' if nr@D>0 else 'back of the hand faces the camera')
W0=lambda x:Ro.from_rotvec(x[:3]).apply(Z['arm'])
AR=nn(J['rel']-J['rwr'])
def wo(x):q=x[3:6]-J['rwr'];l=q@AR;return np.r_[(q-l*AR)/.003,(l-.012)/.008]
def res(x):
    W,Rn,On,tip=pose(x);p=W(np.array([On[i] for i in (5,8,11,14)]));e=W(tip[1:]);e0=W(tip[:1])[0];k0=W(np.array([On[i] for i in (4,7,10,13)]));m=k0+.4*(p-k0);b=x[7:23].reshape(4,4)
    r=[(px(m)-MC).ravel()/2,(px(p)-PI).ravel()/3,(px(e)-TI).ravel()/3,wo(x),(out(e)+.0005)/.0012,(np.minimum(out(p)-.012,0))/.004,[(x[6]-sc)/.03],[np.maximum(np.arccos(np.clip(W0(x)@nn(J['rel']-J['rwr']),-1,1))-.30,0)/.06]]
    r+=[(b[:,0]-.45)/.18,(b[:,1]-.42)/.12,(b[:,2]-.22)/.08,b[:,3]/.035,np.minimum(b[:,:3],0).ravel()/.03,np.diff(b[:,0])/.2,np.diff(b[:,1])/.15,np.diff(b[:,2])/.1,[(x[23]-.35)/.25,x[24]/.35],np.minimum(np.linalg.norm(np.diff(p,axis=0),axis=1)-.0158,0)/.0025,np.minimum(np.linalg.norm(np.diff(W(np.array([On[i] for i in (6,9,12,15)])),axis=0),axis=1)-.0155,0)/.0025,np.minimum(np.linalg.norm(np.diff(e,axis=0),axis=1)-.0152,0)/.0025,(px(e0[None])-[738,737]).ravel()/12,(out(e0[None])-.004)/.004,np.maximum(out(p)-.018,0)/.004,np.maximum(.045-np.linalg.norm(e0-p[0]),0)/.004,np.maximum(.045-np.linalg.norm(e0-k0[0]),0)/.004,np.maximum(.03+(e0-k0[0])@nn(k0[0]-C)*-1,0)/.004];return np.concatenate([np.ravel(a) for a in r])
best=None
for tilt in (-.3,.4):
    for ro in (-.4,.4):
        x0=np.r_[(Ro.from_rotvec(acr*tilt)*Ro.from_rotvec(Hd*ro)*G0).as_rotvec(),J['rwr'],sc,np.tile([.35,.3,.2,0],4),.25,0];s=least_squares(res,x0,max_nfev=60);print(tilt,ro,round(s.cost,2));best=s if best is None or s.cost<best.cost else best
x=best.x;W,Rn,On,tip=pose(x);print('bent at the wrist',np.degrees(np.arccos(W0(x)@nn(J['rel']-J['rwr']))).round());print('scale',x[6].round(3),'wrist off mm',((x[3:6]-J['rwr'])*1000).round(1));print('bends',np.degrees(x[7:23].reshape(4,4)).round());print('px off tips',(px(W(tip[1:]))-TI).round(1).tolist(),'mid',(px(W(np.array([On[i] for i in (5,8,11,14)])))-PI).round(1).tolist(),'over his head mm',(out(W(tip[1:]))*1000).round(1))
m0=trimesh.Trimesh(v,f0,process=False);vs=v;ws=w0
va,fa=trimesh.remesh.subdivide_loop(np.c_[v][:, :],f0,2) if 0 else (v,f0)
Y=sum(ws[:,[i]]*(Rn[i].apply(v-h[i])+On[i]) for i in range(16));Y=W(Y)
m=trimesh.Trimesh(Y,f0,process=True);e=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[np.unique(e)].mean(0)]],np.r_[m.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False);m.invert() if m.volume<0 else None
vv,ff=trimesh.remesh.subdivide_loop(m.vertices,m.faces,3);hand=m3.Manifold(m3.Mesh64(vv,ff.astype('u8')));print('hand',hand.status(),hand.volume())
z=np.load(HER);her=m3.Manifold(m3.Mesh64(z['v'].astype(float),z['f'].astype('u8')));a=x[3:6];ar=nn(J['rel']-J['rwr']);print('her',her.status())
# her old hand goes, from just past the wrist; nothing else of hers is inside that short round block
q=np.eye(4);u=nn(np.cross(ar,[0,0,1.]));w_=np.cross(-ar,u);cyl=m3.Manifold.cylinder(.19,.060,.085,48);Rm=np.stack([u,w_,-ar],1);cyl=cyl.transform(np.c_[Rm,a-ar*.004]);
pp=(her^cyl).decompose();pc=[np.array(p.to_mesh64().vert_properties)[:,:3] for p in pp];jj=int(np.argmin([np.linalg.norm(c-J['rwr'],axis=1).min() for c in pc]));print('pieces in the block',[round(p.volume()*1e6,1) for p in pp],'hand is',jj);old=pp[jj].to_mesh64();ov=np.array(old.vert_properties)[:,:3];cut=her-pp[jj];cs=cut.decompose();cs.sort(key=lambda c:-c.volume());print('cut parts',[round(c.volume()*1e6,1) for c in cs[:4]]);r=cs[0]+hand;cs=r.decompose();cs.sort(key=lambda c:-c.volume());print('joined parts',[round(c.volume()*1e6,1) for c in cs[:4]]);g=cs[0].to_mesh64();np.savez(OUT,v=np.array(g.vert_properties)[:,:3],f=np.array(g.tri_verts).astype('i4'),wr=a,tips=W(tip[1:]));np.savez('o/handonly.npz',v=vv,f=ff)
