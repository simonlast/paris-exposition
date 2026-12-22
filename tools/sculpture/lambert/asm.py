import sys,numpy as np,trimesh,cv2,time
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from sdf import field
t0=time.time();h=float(sys.argv[2]);TB=-.013;FC=[.1312,-.0478,.0900];WH=.13;KH=.010;AX=[[-.066,.366,-.004],[-.066,.402,-.006],[-.079,.436,.018]];RA=[.036,.0325,.031]
d=np.load('G3.npz');v,f,k=d['v'].astype(float),d['f'],int(d['split']);m,mf=v[:k],f[f[:,0]<k];c,cf=v[k:],f[f[:,0]>=k]-k
low=m[m[:,1]<-.455];(cx,cz),(a,b),ang=cv2.minAreaRect(low[::7][:,[0,2]].astype('f4'));print('slab',cx,cz,a,b,ang)
if a<b:a,b,ang=b,a,ang+90
ang=(ang+90)%180-90;A=np.radians(ang);X=np.array([np.cos(A),0,np.sin(A)]);Z=np.array([-np.sin(A),0,np.cos(A)]);C=np.array([cx,0,cz])
top=float(sys.argv[3]);lowc=np.sort(c[:,1])[40];lift=top-lowc-.002;c=c+[0,lift,0]   # his soles on the base
from scipy.cluster.vq import kmeans2
lw=c[:,1]<top+.03;dc,_l=kmeans2(c[lw][:,[0,2]],2,minit='++',seed=1)
near_=c[:,1]<top+.13;lab=np.full(len(c),-1);lab[near_]=np.linalg.norm(c[near_][:,None,[0,2]]-dc,axis=2).argmin(1);gap=[np.sort(c[(lab==i)&lw][:,1])[25]-top+.002 for i in(0,1)];print('feet above the base',np.round(gap,4))
w1=np.clip(((c[:,[0,2]]-dc[0])@(dc[1]-dc[0]))/((dc[1]-dc[0])**2).sum(),0,1);w1=np.clip((w1-.35)/.3,0,1);t1=np.clip((top+.13-c[:,1])/.10,0,1);c[:,1]-=t1*t1*(3-2*t1)*(gap[0]*(1-w1)+gap[1]*w1)
ft=c[c[:,1]<top+.06];fz=((ft-C)@Z).max();fx=((ft-C)@X).max();mt=m[(m[:,1]>top+.004)&(m[:,1]<top+.05)];print('child lift',top-lowc,'feet front',fz,'side',fx,'her feet',((mt-C)@X).min(),((mt-C)@X).max(),((mt-C)@Z).min(),((mt-C)@Z).max(),'slab',a,b)
x0,x1=-a/2,max(a/2,fx+.012);z0,z1=-b/2,max(b/2,fz+.014);bot=-.5
lo=np.array([m[:,0].min(),-.5,min(m[:,2].min(),-.2)])-6*h;hi=np.maximum(np.maximum(m.max(0),c.max(0)),[-9,np.load('Hc.npz')['v'][:,1].max()+.004,-9]);cn=np.array([C+X*q+Z*r for q in(x0,x1) for r in(z0,z1)]);lo=np.minimum(lo,[cn[:,0].min()-6*h,lo[1],cn[:,2].min()-6*h]);hi=np.maximum(hi,[cn[:,0].max(),-1,cn[:,2].max()]);hi=hi+6*h;n=np.ceil((hi-lo)/h).astype(int)
g=[lo[i]+np.arange(n[i])*h for i in range(3)];print(n,flush=True)
M=field(m,mf,lo,n,h)
H=np.load('Hc.npz');hv=H['v'].astype(float);hs=int((.27-lo[1])/h)   # only the slab of grid the bust lies in
lh=lo+[0,hs*h,0];nh=n.copy();nh[1]=n[1]-hs;U=field(hv,H['f'],lh,nh,h,band=int(.046/h))
yy=g[1][hs:][None,:,None];zz=g[2][None,None,:];S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
xx=g[0][:,None,None];side=(yy-.386)*.8+(zz-.012)*.6;rr=np.sqrt((xx+.066)**2+(yy-.434)**2+(zz-.048)**2)   # along the neck from its root; ball that held the first head
B_=np.maximum(field(m,mf,lh,nh,h,band=int(.046/h)),np.minimum((side-TB)/h,(.105-rr)/h))                              # trunk, up to the root of the neck
a_=np.load('S1u.npz')['v'].astype(float)[::50];b_=np.load('Sh.npz')['v'].astype(float)[::50];A_=np.linalg.lstsq(np.c_[b_,np.ones(len(b_))],a_,rcond=None)[0]
wv=-(A_[:,1]*.766+A_[:,2]*.643);w_=xx*wv[0]+yy*wv[1]+zz*wv[2]+wv[3];U=np.maximum(U,(w_-WH)/np.linalg.norm(wv[:3])/h)   # head, down to the top of its neck
from scipy.spatial import cKDTree
c_=np.array(AX);t_=np.linspace(0,1,120)[:,None];c_=(1-t_)**2*c_[0]+2*t_*(1-t_)*c_[1]+t_*t_*c_[2];r_=np.interp(t_[:,0],[0,.5,1],RA)
box=np.stack(np.broadcast_arrays(xx,yy,zz),-1).reshape(-1,3);on=np.linalg.norm(box-c_[60],axis=1)<.15;dd,ii=cKDTree(c_).query(box[on],workers=4);N_=np.full(len(box),60.,'f4');N_[on]=(dd-r_[ii])/h;N_=N_.reshape(U.shape)
p0,p1=np.array([-.05,.376,.012]),np.array([.012,.349,.034]);e_=p1-p0;tt=np.clip(((xx-p0[0])*e_[0]+(yy-p0[1])*e_[1]+(zz-p0[2])*e_[2])/(e_@e_),0,1);TR=(np.sqrt((xx-p0[0]-tt*e_[0])**2+(yy-p0[1]-tt*e_[1])**2+(zz-p0[2]-tt*e_[2])**2)-.0165)/h;B_=smin(B_,TR,.02/h);del TR,tt
F_=smin(smin(U,N_,KH/h),B_,.036/h);M[:,hs:]=np.clip(np.where(N_<30,F_,np.minimum(U,B_)),-5,5);Fn=M[:,hs:];sw=(S((w_-WH+.05)/.06)*S((.075-abs(N_*h))/.02)*S((yy-.303)/.02)*S((.155-rr)/.03)).astype('f4')
for sg in(.007,.006,.004):Fn=Fn*(1-sw)+nd.gaussian_filter(Fn,sg/h)*sw
sd=(S((.018-np.hypot(yy-.371,zz-.034))/.010)*S((xx+.048)/.012)).astype('f4')
for sg in(.004,.004,.004):Fn=Fn*(1-sd)+nd.gaussian_filter(Fn,sg/h)*sd
M[:,hs:]=Fn;del U,B_,N_,Fn
# old base and its crumbs go; feet stay
y=g[1][None,:,None]
M=np.maximum(M,((top-.003)-y)/h).astype('f4')
from hands import fit_hands
np.save('fM0.npy',M);M=fit_hands(M,g,lo,n,h)
b=np.array([.142,-.048,.08]);i0=((b-.045-lo)/h).astype(int);i1=np.minimum(((b+.045-lo)/h).astype(int),n);sl=tuple(slice(p,q) for p,q in zip(i0,i1));q=M[sl];gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);w8=np.clip((.043-np.linalg.norm(gg-b,axis=-1))/.015,0,1).astype('f4');M[sl]=q*(1-w8)+nd.gaussian_filter(q,.0021/h)*w8   # comb her fingertips
K=field(c,cf,lo,n,h)
from fist import fist
kz=np.load('kZ.npz');kc=np.array([-.0418,-.0656+lift,.1254]);kl=kz['lo']+[0,lift,0];kh=float(kz['h']);i0=np.maximum(((kc-.09-lo)/h).astype(int),0);i1=np.minimum(((kc+.09-lo)/h).astype(int),n);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),0)
Zk=nd.map_coordinates(kz['Z'],[(gg[j]-kl[j])/kh for j in range(3)],order=1,cval=99)*kh/h;rk=np.sqrt(sum((gg[j]-kc[j])**2 for j in range(3)));wk=(S((.080-rk)/.010)*(Zk<90)).astype('f4');K[sl]=np.clip(K[sl]*(1-wk)+np.where(Zk<90,Zk,0)*wk,-5,5)
if FC:
    c0=np.array(FC);A0=np.array([.74,.62,-.26]);i0=((c0-.04-lo)/h).astype(int);i1=np.minimum(((c0+.04-lo)/h).astype(int),n);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1)
    cutk=((gg-c0)@A0+.008)/h;K[sl]=np.clip(smin(np.maximum(K[sl],np.where(np.linalg.norm(gg-c0,axis=-1)<.034,cutk,-9)),fist(gg,c0,A0,np.array([.5,0,-.87]))/h,.006/h),-5,5)
cw=c0-.012*A0/np.linalg.norm(A0);i0=((cw-.03-lo)/h).astype(int);i1=np.minimum(((cw+.03-lo)/h).astype(int),n);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);wc=(S((.020-np.linalg.norm(gg-cw,axis=-1))/.008)*S((.004-(gg-c0)@A0)/.006)).astype('f4')
for _ in(0,1,2):K[sl]=K[sl]*(1-wc)+nd.gaussian_filter(K[sl],.0032/h)*wc
np.save('fK0.npy',K)
# his back and belly in fewer, fuller planes
j0,j1=int((-.375-lo[1])/h),int((-.13-lo[1])/h);yk=g[1][j0:j1][None,:,None];wb=(S((yk+.375)/.05)*S((-.13-yk)/.03)).astype('f4')
for _ in(0,1,2):K[:,j0:j1]=K[:,j0:j1]*(1-wb)+nd.gaussian_filter(K[:,j0:j1],.0060/h)*wb
np.save('fM1.npy',M);np.save('fK1.npy',K)
# all four feet made new (feet.py): his turned out, hers on the ball with the heel raised, as on the bronze
from feet import feet,raised
hisL,hisR=np.array([.006,.064]),np.array([.027,.124]);K=feet(K,g,lo,h,top,[(hisR,(.92,-.30),1),(hisL,(-.80,-.55),-1)],hisL-hisR)
M[:,:int((top+.022-lo[1])/h)]=5;M=raised(M,g,lo,h,top,(.108,0.),(-.68,.73),-1,np.radians(18),peg=False);M=raised(M,g,lo,h,top,(-.045,-.026),(-1,.04),1,np.radians(21),peg=False)
# the edge of the hollow at her throat was a crest, like a collar: soften it to a collarbone, and leave the chin alone
ln=np.array([[-.040,.338,.080],[-.012,.349,.079],[.001,.356,.076],[.011,.362,.066],[.024,.362,.050],[.036,.358,.030]]);i0=((ln.min(0)-.04-lo)/h).astype(int);i1=((ln.max(0)+.04-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);dl=np.full(gg.shape[:3],9.)
for p,q in zip(ln[:-1],ln[1:]):t_=np.clip((gg-p)@(q-p)/((q-p)@(q-p)),0,1);dl=np.minimum(dl,np.linalg.norm(gg-p-t_[...,None]*(q-p),axis=-1))
CHIN=np.array([-.048,.386,.090]);wl=(S((.028-dl)/.018)*S((np.linalg.norm(gg-CHIN,axis=-1)-.020)/.010)).astype('f4');Fc=M[sl]
for _ in range(7):Fc=Fc*(1-wl)+nd.gaussian_filter(Fc,.0055/h)*wl
M[sl]=Fc
# a roll of flesh under her right breast that the bronze does not have: taken down, then smoothed into the ribs
rb=np.array([[-.108,.2600,.006],[-.106,.2625,.022],[-.101,.2665,.033],[-.092,.2715,.037]]);i0=((rb.min(0)-.04-lo)/h).astype(int);i1=((rb.max(0)+.04-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);dl=np.full(gg.shape[:3],9.)
for p,q in zip(rb[:-1],rb[1:]):t_=np.clip((gg-p)@(q-p)/((q-p)@(q-p)),0,1);dl=np.minimum(dl,np.linalg.norm(gg-p-t_[...,None]*(q-p),axis=-1))
lk=np.interp(gg[...,2],rb[:,2],rb[:,1]);arm_=S((gg[...,0]+.119)/.008);wl=(S((.032-dl)/.022)*arm_*S((lk+.016-gg[...,1])/.026)).astype('f4');Fc=M[sl]
Fc=np.clip(Fc+.0050/h*np.exp(-(dl/.014)**2)*arm_*S((lk+.012-gg[...,1])/.022),-5,5).astype('f4')
for _ in range(5):Fc=Fc*(1-wl)+nd.gaussian_filter(Fc,.0055/h)*wl
M[sl]=Fc
# her finger ends thicker and rounder; and where hand meets hand, a small fillet as in a cast, not a ragged slit
def ball(c_,r0,r1):
    i0=np.maximum(((np.array(c_)-r1-lo)/h).astype(int),0);i1=((np.array(c_)+r1-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));d_=np.sqrt(sum((np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij')[j]-c_[j])**2 for j in range(3)));return sl,S((r1-d_)/(r1-r0)).astype('f4')
sl,w_=ball((.127,-.042,.070),.016,.027);q_=M[sl];q_=q_-.0019/h*w_;M[sl]=np.clip(q_*(1-w_)+nd.gaussian_filter(q_,.0014/h)*w_,-5,5)
def fillet(F,M,K):
    for c_,r0,r1 in(((.135,-.045,.085),.030,.045),((-.085,.0,.075),.040,.055)):
        sl,w_=ball(c_,r0,r1);k_=.0034/h;q_=np.clip(k_-abs(M[sl]-K[sl]),0,None)/k_;F[sl]=F[sl]-q_*q_*k_*.25*w_;F[sl]=F[sl]*(1-w_)+nd.gaussian_filter(F[sl],.0009/h)*w_
    return F
gx,gz=np.meshgrid(g[0]-cx,g[2]-cz,indexing='ij');u=(gx*np.cos(A)+gz*np.sin(A)-(x0+x1)/2)[:,None,:];w=(-gx*np.sin(A)+gz*np.cos(A)-(z0+z1)/2)[:,None,:];r=.007
qx=abs(u)-(x1-x0)/2+r;qz=abs(w)-(z1-z0)/2+r;qy=abs(y-(top+bot)/2)-(top-bot)/2+r
B=np.sqrt(np.maximum(qx,0)**2+np.maximum(qz,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(np.maximum(qx,qz),qy),0)-r;B=np.clip(B/h,-5,5).astype('f4')
# hand-dressed faces on the base, not planes
dr=np.random.default_rng(5).normal(size=[max(2,int(q*h/.0045)) for q in B.shape]);dr=nd.zoom(nd.gaussian_filter(dr,1.),[a/b for a,b in zip(B.shape,dr.shape)],order=1);B=B+(dr/dr.std()*.0002/h).astype('f4')*(abs(B)<4.5)
over=(M<-.5)&(K<-.5);print('bodies overlap, cells',over.sum(),'deepest',(np.minimum(-M,-K)[over].max() if over.any() else 0)*h*1.68*1000,'mm at 1.68 m',(np.argwhere(over).mean(0)*h+lo) if over.any() else '')
np.savez('fields.npz',lo=lo,n=n,h=h,top=top);np.save('fM.npy',M);np.save('fK.npy',K);np.save('fB.npy',B)
def skin(F):
    p,q,_,_=marching_cubes(F,0);mm=trimesh.Trimesh(p*h+lo,q[:,::-1],process=False);s=mm.split(only_watertight=False);mm=max(s,key=lambda e:e.area) if len(s)>1 else mm
    if mm.volume<0:mm.invert()
    return mm
F=np.minimum(fillet(np.minimum(M,K),M,K),B);F=nd.gaussian_filter(F,.6);o=skin(F);print(o.is_watertight,len(o.faces),time.time()-t0)
np.savez(sys.argv[1],v=o.vertices.astype('f4'),f=o.faces.astype('i4'),up=1)
