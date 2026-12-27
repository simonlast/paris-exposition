"""final.py her|him out.npz h [head.npz]: fine skins laid on the clean whole figure. Body and face from q1 (512), hands, front foot and his lower legs from s1 (1024), everything no photograph shows from the clean figure underneath"""
import sys;WHO,OUT,Hh=sys.argv[1],sys.argv[2],float(sys.argv[3]);HEAD=sys.argv[4] if len(sys.argv)>4 else None;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
from skin import *
from scipy.spatial import cKDTree
import os,hashlib
t0=time.time()
def pts(path,n):
    c='/tmp/pts-'+hashlib.md5(f'{path}{n}{os.path.getmtime(path)}'.encode()).hexdigest()+'.npz'
    if not os.path.exists(c):p,m=outward(path,n);np.savez(c,p=p,m=m)
    z=np.load(c);return z['p'],z['m']
her=WHO=='her';base='o/r9-her.npz' if her else 'o/r8-him.npz'
z=np.load(base);M=trimesh.Trimesh(z['v'].astype(float),z['f'],process=False);b,i=trimesh.sample.sample_surface(M,600000,seed=2);nb=M.face_normals[i];T=cKDTree(b)
own=lambda x,m=0.:(d(x,W)<d(x,K)+m) if her else (d(x,K)<d(x,W)+m)
HC=np.array([.040,-.205,.487]);grip=lambda x,r=.088:np.linalg.norm((x-HC)*[1,.92,1],axis=1)<r # her left hand with his wrist inside it: one piece, whoever's skin it is
FT=['rank-rheel','rank-rtoe','rheel-rtoe']
# her right hand and nothing of the thigh behind it: inside the hand's outline in the photograph, and no more than a hand's thickness behind the first skin there
P_=F.Z['P_m1937'];C0_=-np.linalg.inv(P_[:,:3])@P_[:,3];PX0=np.array([630,680]);
def uvz(x):q=np.c_[x,np.ones(len(x))]@P_.T;q=q[:,:2]/q[:,2:];return np.floor((q-PX0)/2).astype(int),np.linalg.norm(x-C0_,axis=1)
def front():
    p,_=pts('o/s1.npz',1500000);p=p[np.linalg.norm(p-J['rhand'],axis=1)<.16];u,z_=uvz(p);Zf=np.full((70,70),99.,'f4');k=((u>=0)&(u<70)).all(1);np.minimum.at(Zf,(u[k,1],u[k,0]),z_[k]);poly=np.array([(746,803),(701,690),(640,690),(658,740),(686,803)],float);m=np.zeros((70,70),'u1');import cv2;cv2.fillPoly(m,[np.round((poly-PX0)/2).astype('i4')],1);Zf=cv2.erode(Zf,np.ones((7,7)));return np.where(m>0,Zf,-99)
ZF=front()
def hs(x):
    u,z_=uvz(x);k=((u>=0)&(u<70)).all(1);o=np.zeros(len(x),bool);o[k]=z_[k]<ZF[u[k,1],u[k,0]]+.042;return o
ff=lambda x:(d(x,FT)<.09)&(x[:,1]<J['rank'][1]+.02)&(d(x,FT)<d(x,LB_))
LB_=['lkn-lank','lank-lheel','lank-ltoe','lheel-ltoe']
def fine(x):
    if her: return grip(x)|((np.linalg.norm(x-J['rhand'],axis=1)<.125)&hs(x)&(np.linalg.norm(x-J['rwr'],axis=1)<.14))|(d(x,['lwr-lhand'])<.075)|(ff(x))
    return x[:,1]>J['kwaist'][1]-.02 # his back, arms and head; his legs come from himfix.py
hn=J['neck'];hx=(J['head']-hn)/np.linalg.norm(J['head']-hn);hd=lambda x:np.maximum(.0,1)*np.minimum((x-hn)@hx+.0,.17-np.minimum(np.linalg.norm(x-J['head'],axis=1),np.linalg.norm(x-J['knot'],axis=1)+.05))
hair=lambda x:hd(x)>0 # the whole head above the neck, from the try whose hair and face stand closest to the print
def take(path,n,far,dot,f):
    p,m=pts(path,n);s=(own(p)|(grip(p) if her and 's1' in path else False))&f(p);p,m=p[s],m[s];dd,j=T.query(p,workers=-1);k=((dd<far)&((m*nb[j]).sum(1)>dot))|((grip(p)|(ff(p)&(d(p,W)<d(p,K)))|((np.linalg.norm(p-J['rhand'],axis=1)<.125)&hs(p))) if her and 's1' in path else False);print(path,len(p),'kept',k.sum());return p[k],m[k]
def depth(x): # how far inside the fine part, in metres (0 at its border)
    if her:return np.max([.088-np.linalg.norm((x-HC)*[1,.92,1],axis=1),np.where(np.linalg.norm(x-J['rhand'],axis=1)<.125,(x-J['rwr'])@((J['rhand']-J['rwr'])/np.linalg.norm(J['rhand']-J['rwr']))+.03,-9),.075-d(x,['lwr-lhand']),np.minimum(.09-d(x,FT),J['rank'][1]+.02-x[:,1])],0)
    return x[:,1]-J['kwaist'][1]+.02
P=F.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3]
LB=['lhip-lkn','lkn-lank','lank-lheel','lank-ltoe','lheel-ltoe'];OT=[c for c in W if c not in LB];hc=np.array([-.01,.06,.205])
rest=lambda x:~fine(x)&~hair(x)&~((d(x,['rhip-rkn','rkn-rank'])<d(x,LB)+.02)&(x[:,1]<.03)&(x[:,1]>J['rkn'][1]-.13))&~((x[:,1]<J['khead'][1]+.24)&(d(x,LB)<=d(x,OT)+.012))&(np.linalg.norm((x-hc)*[1,.8,1],axis=1)>.165) # her far leg and the filled crack stay as they are underneath
if her:P1,N1=take('o/q1-512.npz',1100000,.005,.7,rest)
else:P1,N1=np.zeros((0,3)),np.zeros((0,3))
P2,N2=take('o/s1.npz',1500000,.028 if her else .035,-.2 if her else .3,fine)
if not her:
    q=P2-C;q/=np.linalg.norm(q,axis=1)[:,None];eg=np.load('/tmp/egg.npz');en=np.linalg.norm((P2-eg['HB'])@eg['AX'].T,axis=1);rq=q.mean(0);k=(-(N2*q).sum(1)>.30)&~((((P2-eg['HB'])@rq)>.02)&(en<1.9)&(P2[:,1]>eg['HB'][1]-.08))&~grip(P2,.07)&~((en>1.13)&(P2[:,1]>eg['HB'][1]+.03)&(np.linalg.norm(P2-eg['HB'],axis=1)<.15))&~((en<1.2)&(-(N2*q).sum(1)<.45)&(P2[:,1]>eg['HB'][1]-.09));P2,N2=P2[k],N2[k];RIM=(-(N2*q[k]).sum(1)-.30)*.12
def shift(P2,N2,dep,width):
    dd,j=T.query(P2,workers=-1);off=((b[j]-P2)*N2).sum(1)*((N2*nb[j]).sum(1)>.6)*(dd<(.02 if her else .035));r_=np.random.default_rng(1).choice(len(P2),min(len(P2),30000),replace=False);T3=cKDTree(P2[r_]);dn,jn=T3.query(P2,k=60,workers=-1);wt=np.exp(-(dn/.012)**2)*((N2[r_][jn]*N2[:,None]).sum(2)>.3)+1e-9;off=(off[r_][jn]*wt).sum(1)/wt.sum(1);fade=np.clip(1-dep/width,0,1);fade=fade*fade*(3-2*fade);return P2+N2*(off*fade)[:,None]
if her:
    P3,N3=take('o/n1-512.npz',1100000,.035,-.3,hair);P3=shift(P3,N3,hd(P3),.045)
# at its border the fine part is moved onto the body, and the shift fades out over 5 cm
P2=shift(P2,N2,depth(P2) if her else np.minimum(depth(P2),RIM),.05 if her else .06)
if HEAD and her:
    # strands: the relief of the hair, not its large form
    pass
p=np.r_[P1,P2,P3] if her else np.r_[P1,P2];n=np.r_[N1,N2,N3] if her else np.r_[N1,N2];dd,_=cKDTree(p).query(b,workers=-1);fb=(fine(b)|hair(b)) if her else fine(b);keep=np.where(fb,dd>(.03 if her else .015),dd>.005)&~((grip(b)|((d(b,FT+['rkn-rank'])<d(b,LB_))&(b[:,1]<J['rank'][1]+.01)&own(b))) if her else np.zeros(len(b),bool));print('from the clean figure',keep.sum())
al=8.;R,_,_=poisson(np.r_[p,b[keep]],np.r_[n,nb[keep]],np.r_[np.ones(len(p)),np.full(keep.sum(),.8)],h=Hh,al=al,it=40,blur=1.);R=max(R.split(only_watertight=False),key=lambda x:len(x.faces));np.savez(OUT,v=R.vertices,f=R.faces);print(WHO,R.volume,len(R.faces),round(time.time()-t0))
