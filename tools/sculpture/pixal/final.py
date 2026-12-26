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
her=WHO=='her';base='o/r7-her.npz' if her else 'o/r5-him.npz'
z=np.load(base);M=trimesh.Trimesh(z['v'].astype(float),z['f'],process=False);b,i=trimesh.sample.sample_surface(M,600000,seed=2);nb=M.face_normals[i];T=cKDTree(b)
own=lambda x,m=0.:(d(x,W)<d(x,K)+m) if her else (d(x,K)<d(x,W)+m)
FT=['rank-rheel','rank-rtoe','rheel-rtoe']
def fine(x):
    if her: return (np.linalg.norm(x-J['rhand'],axis=1)<.10)|(d(x,['rwr-rhand'])<.06)|(d(x,['lwr-lhand'])<.075)|((d(x,FT)<.09)&(x[:,1]<J['rank'][1]+.02))
    return (x[:,1]<max(J['klkn'][1],J['krkn'][1])+.0)
def take(path,n,far,dot,f):
    p,m=pts(path,n);s=own(p)&f(p);p,m=p[s],m[s];dd,j=T.query(p,workers=-1);k=(dd<far)&((m*nb[j]).sum(1)>dot);print(path,len(p),'kept',k.sum());return p[k],m[k]
def depth(x): # how far inside the fine part, in metres (0 at its border)
    if her:return np.max([.10-np.linalg.norm(x-J['rhand'],axis=1),.06-d(x,['rwr-rhand']),.075-d(x,['lwr-lhand']),np.minimum(.09-d(x,FT),J['rank'][1]+.02-x[:,1])],0)
    return max(J['klkn'][1],J['krkn'][1])-x[:,1]
P=F.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3]
LB=['lhip-lkn','lkn-lank','lank-lheel','lank-ltoe','lheel-ltoe'];OT=[c for c in W if c not in LB];hc=np.array([-.01,.06,.205])
rest=lambda x:~fine(x)&~((x[:,1]<J['khead'][1]+.125)&(d(x,LB)<=d(x,OT)+.012))&(np.linalg.norm((x-hc)*[1,.8,1],axis=1)>.165) # her far leg and the filled crack stay as they are underneath
if her:P1,N1=take('o/q1-512.npz',1100000,.005,.7,rest)
else:P1,N1=np.zeros((0,3)),np.zeros((0,3))
P2,N2=take('o/s1.npz',1500000,.028 if her else .02,-.2 if her else .4,fine)
if not her:
    q=P2-C;q/=np.linalg.norm(q,axis=1)[:,None];k=-(N2*q).sum(1)>.0;P2,N2=P2[k],N2[k]
# at its border the fine part is moved onto the body, and the shift fades out over 5 cm
dd,j=T.query(P2,workers=-1);off=((b[j]-P2)*N2).sum(1)*((N2*nb[j]).sum(1)>.6);T2=cKDTree(P2);r_=np.random.default_rng(1).choice(len(P2),min(len(P2),30000),replace=False);T3=cKDTree(P2[r_]);dn,jn=T3.query(P2,k=60,workers=-1);wt=np.exp(-(dn/.012)**2)*((N2[r_][jn]*N2[:,None]).sum(2)>.3)+1e-9;off=(off[r_][jn]*wt).sum(1)/wt.sum(1);fade=np.clip(1-depth(P2)/(.05 if her else .06),0,1);fade=fade*fade*(3-2*fade);P2=P2+N2*(off*fade)[:,None]
if HEAD and her:
    # strands: the relief of the hair, not its large form
    pass
p=np.r_[P1,P2];n=np.r_[N1,N2];dd,_=cKDTree(p).query(b,workers=-1);fb=fine(b);keep=np.where(fb,dd>(.03 if her else .015),dd>.005);print('from the clean figure',keep.sum())
al=8.;R,_,_=poisson(np.r_[p,b[keep]],np.r_[n,nb[keep]],np.r_[np.ones(len(p)),np.full(keep.sum(),.8)],h=Hh,al=al,it=40,blur=1.);R=max(R.split(only_watertight=False),key=lambda x:len(x.faces));np.savez(OUT,v=R.vertices,f=R.faces);print(WHO,R.volume,len(R.faces),round(time.time()-t0))
