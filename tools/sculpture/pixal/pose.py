"""pose.py in out [its]: joints found in the figure's own middle, carried to the measured joints, then moved until all four outlines close (linear least squares, soft weights per bone)"""
import sys;I_,O_=sys.argv[1:3];IT=int(sys.argv[3]) if len(sys.argv)>3 else 20;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import trimesh,cv2,fast_simplification as fs_,scipy.sparse as sp
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import fitmask as F
z=np.load(I_);v,f=z['v'].astype(float),z['f'];h=.006;lo=v.min(0)-.06;n=np.ceil((np.ptp(v,0)+.12)/h).astype(int);p,_=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),1500000,seed=1);B=np.zeros(n,bool);B[tuple(((p-lo)/h).astype(int).T)]=1;S=nd.binary_fill_holes(nd.binary_dilation(B));D=nd.gaussian_filter(nd.distance_transform_edt(S)*h,1.)
names=sorted(J);Je=np.array([J[k] for k in names]);ix={k:i for i,k in enumerate(names)};P0=F.Z['P_m1937'];C=-np.linalg.inv(P0[:,:3])@P0[:,3]
# own middle: climb in depth only (the 1937 outline is right already)
limb=dict(lsh=.05,lel=.11,lwr=.11,lhand=.11,rsh=.05,rel=.07,rwr=.07,rhand=.07,lkn=.09,lank=.24,lheel=.24,ltoe=.0,rkn=.07,rank=.07,rheel=.07,rtoe=.05,klank=.05,krank=.05,klkn=.05,krkn=.05,krel=.05,krwr=.05,klel=.05,klwr=.05,khead=.05)
Jy=Je.copy();DEEP=('lkn','lank','lheel')
for k,r in limb.items():
    if not r: continue
    q=Je[ix[k]];u=(q-C)/np.linalg.norm(q-C);t=np.arange(-r,r+.001,.004);s=nd.map_coordinates(D,((q+t[:,None]*u-lo)/h-.5).T,order=1)
    m=[i for i in range(1,len(t)-1) if s[i]>=s[i-1] and s[i]>=s[i+1] and s[i]>.012];b=(max(m) if k in DEEP else min(m,key=lambda i:abs(t[i]))) if m else len(t)//2;Jy[ix[k]]=q+t[b]*u;print(k,round(t[b]*100,1),end=' ')
if limb['lank']:Jy[ix['ltoe']]=Je[ix['ltoe']]+Jy[ix['lank']]-Je[ix['lank']]
print()
BN=[tuple(s.split('-')) for s in W+K];bn=np.array([[ix[a],ix[b]] for a,b in BN]);kidb=np.array([len(BN)-len(K)<=i for i in range(len(BN))])
rad=np.array([.09 if 'khead' in s else .1 if s in('head-chin','head-neck') else .1 if 'hip' in s or s=='neck-waist' else .035 if 'wr' in s or 'el' in s else .045 for s in W+K])
def weights(q,sig=.018):
    d_=np.zeros((len(q),len(BN)));t_=d_.copy()
    for i,(a,b) in enumerate(bn):
        A,E=Jy[a],Jy[b];t=((q-A)@(E-A)/((E-A)@(E-A))).clip(0,1);d_[:,i]=np.linalg.norm(q-A-t[:,None]*(E-A),axis=1)-rad[i];t_[:,i]=t
    w=np.exp(-(d_-d_.min(1,keepdims=True))/sig);k=w*kidb;her=(w*~kidb);isk=k.max(1)>her.max(1);w=np.where(isk[:,None],k,her);w/=w.sum(1,keepdims=True)
    M=np.zeros((len(q),len(names)))
    for i,(a,b) in enumerate(bn):M[:,a]+=w[:,i]*(1-t_[:,i]);M[:,b]+=w[:,i]*t_[:,i]
    return M
a,b=fs_.simplify(v.astype('f4'),f.astype('i4'),target_count=60000);a=a.astype(float);M=weights(a)
def graph(f,n):
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
G=graph(b,len(a))
for _ in range(12):M=.4*M+.6*(G@M)
T0=np.where(np.isin(names,list(limb)+['ltoe'])[:,None],Je-Jy,0);T=T0.copy();nj=len(names)
E_={}
for n_ in F.NM:
    bx=F.crop(n_);k=700/(bx[3]-bx[1]);m=cv2.resize(F.Z['mask_'+n_][bx[1]:bx[3],bx[0]:bx[2]],None,fx=k,fy=k,interpolation=cv2.INTER_NEAREST);E_[n_]=(bx,k,m)
Ld=np.zeros((nj,nj))
for i,j in bn:Ld[i,i]+=1;Ld[j,j]+=1;Ld[i,j]-=1;Ld[j,i]-=1
free=~np.isin(names,list(limb)+['ltoe'])
for it in range(IT):
    x=a+M@T;R=np.zeros((3*nj,3*nj));r=np.zeros(3*nj);msg=[]
    for n_,W_ in zip(F.NM,(1,1,.7,.25)):
        bx,k,m=E_[n_];P=F.Z['P_'+n_];q=np.c_[x,np.ones(len(x))]@P.T;w=q[:,2:];uv=((q[:,:2]/w)-[bx[0],bx[1]])*k;H,Wd=m.shape
        cov=np.zeros((H,Wd),'u1');tri=np.rint(uv[b]*4).astype(np.int32)
        for t in tri:cv2.fillConvexPoly(cov,t,1,shift=2)
        kn=m!=128;on=m==255;msg.append(round(100*(cov.astype(bool)&on).sum()/((cov>0)|on)[kn].sum(),1))
        # rim points of the figure
        ds=cv2.distanceTransform(cov,2,3);ui=np.rint(uv).astype(int);ins=(ui>1).all(1)&(ui[:,0]<Wd-2)&(ui[:,1]<H-2);rim=np.where(ins)[0];rim=rim[ds[ui[rim,1],ui[rim,0]]<2.5]
        cr=cv2.findContours(cov,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)[0];cr=np.concatenate([c[:,0] for c in cr if len(c)>25]).astype(float)
        mo=on.astype('u1');ce=cv2.morphologyEx(mo,cv2.MORPH_GRADIENT,np.ones((3,3)))&mo;ce&=(cv2.dilate((m==128).astype('u1'),np.ones((7,7)))==0);ey,ex=np.where(ce);ed=np.c_[ex,ey].astype(float);TR=cKDTree(uv[rim])
        # figure rim -> photo edge
        te=cKDTree(ed);dd,j=te.query(uv[rim]);okr=(dd<60)&(m[ui[rim,1],ui[rim,0]]!=128);prs=[(rim[okr],ed[j[okr]])]
        # photo edge -> figure rim
        dd,j=TR.query(ed);g=dd<60;prs.append((rim[j[g]],ed[g]))
        # bronze the figure leaves empty (holes the photograph does not show)
        yy,xx=np.where(on&(cov==0));s=slice(None,None,5);
        if len(yy[s]):
            pt=np.c_[xx,yy].astype(float)[s];dd,j=TR.query(pt);prs.append((rim[j],pt))
        for i,tg in prs:
            if not len(i): continue
            e=tg-uv[i];l_=np.linalg.norm(e,axis=1);ww=W_/len(i)*60000/(1+(l_/12)**2)
            for c in(0,1):
                Jc=(P[c,:3][None]-(q[i,c]/w[i,0])[:,None]*P[2,:3][None])/w[i]*k   # d uv / d x
                X=(M[i][:,:,None]*Jc[:,None,:]).reshape(len(i),-1);R+=(X*ww[:,None]).T@X;r+=(X*ww[:,None]).T@e[:,c]
    lam=R.trace()/len(R)
    Lr=np.kron(Ld,np.eye(3))*lam*.35+np.kron(np.diag(np.where(free,.05,.25)),np.eye(3))*lam
    dT=np.linalg.solve(R+Lr,r-Lr@(T-T0).ravel()).reshape(-1,3);T=T+.6*dT;print(it,msg,'move cm',(np.linalg.norm(T,axis=1).max()*100).round(1),flush=True)
for k in ('lsh','lel','lwr','rsh','neck','waist','lhip','head','lank','klkn'):print(k,(T[ix[k]]*100).round(1),end=' ')
Mv=weights(v);G=graph(f,len(v))
for _ in range(60):Mv=.4*Mv+.6*(G@Mv)
np.savez(O_,v=v+Mv@T,f=f)
