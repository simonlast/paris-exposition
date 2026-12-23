"""thighs.py: the standing leg straightened behind, the bent knee brought in front of it, as in the photograph. h/legs.npz -> h/legs2.npz"""
import sys,numpy as np,trimesh,scipy.sparse as sp,scipy.ndimage as nd
sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/body')
from person import *
from cam import C,FP,HX,HY,S,OX,OY
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator as Pc
z=np.load('h/legs.npz');v=z['v'].astype('f8');f=z['f'];P=np.load('pose.npz');w=Person('woman')
h0=np.load('h/all.npz')['v'];near=cKDTree(P['v']).query(h0)[1];sdL=w.rest[near,0]>0
step=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def px(p):q=p-C;return np.c_[((HX+q[:,0]/-q[:,2]*FP)-OX)/S,((HY-q[:,1]/-q[:,2]*FP)-OY)/S]
def at(u,r,zz):k=C[2]-zz;return np.array([C[0]+(OX+u*S-HX)/FP*k,C[1]-(OY+r*S-HY)/FP*k,zz])
arm=np.load('h/arms.npz');nb=len(arm['R']);j=cKDTree(h0[-nb:]).query(h0[:-nb])[1];arm=np.r_[(arm['R']+arm['L'])[j],arm['R']+arm['L']]>.5
bf=np.load('h/body.npz')['f']+len(v)-nb;E=trimesh.Trimesh(v,np.vstack([f,bf]),process=False).edges_unique;n=len(v);G=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
Y=np.array([.12,.0,-.12,-.20,-.30,-.40,-.50,-.60,-.70,-.80,-.88,-.95,-1.06])
O=v.copy();disp=np.zeros((n,3));newc={}
q_=(arm&(v[:,1]<.15)).astype(float)
for _ in range(4):q_=np.maximum(q_,((G@q_)>.12)*1.)
arm|=q_>0
# which thigh a point belongs to: the sure ones spread over the skin
b=(v[:,1]<.0)&(v[:,1]>-.95);cc=[[] ,[]];g_=np.where(sdL,1.,-1.);nrm=trimesh.Trimesh(v,np.vstack([f,bf]),process=False).vertex_normals
for k,m in((0,~sdL&~arm),(1,sdL&~arm)):
    for y in Y[2:11]:q=v[m&(np.abs(v[:,1]-y)<.008)];cc[k].append(np.median(q,0)[[0,2]])
yy=Y[2:11][::-1];cc=[np.array(c)[::-1] for c in cc];ce=[np.c_[np.interp(v[:,1],yy,c[:,0]),np.interp(v[:,1],yy,c[:,1])] for c in cc]
out=[((v[:,[0,2]]-c)*nrm[:,[0,2]]).sum(1)/np.maximum(np.linalg.norm(v[:,[0,2]]-c,axis=1),1e-6) for c in ce]   # facing away from which bone
ds=[np.linalg.norm(v[:,[0,2]]-c,axis=1) for c in ce];sure=b&(np.abs(ds[0]-ds[1])>.05);g_=np.where(sure,g_,np.where(b,np.clip((out[1]-out[0])*2,-1,1),g_));fix=g_.copy();sure|=~b
for _ in range(60):g_=np.where(sure,fix,.7*(G@g_)+.3*fix)
far=(np.abs(ds[0]-ds[1])>.021)|(v[:,1]<-.43)|(v[:,1]>-.14);trust={'R':b&far&(g_<0)&(out[0]>.05),'L':b&far&(g_>0)&(out[1]>.05)};old_={'R':(b&(ds[1]-ds[0]>.035)&(out[0]>.25)),'L':(b&(ds[0]-ds[1]>.035)&(out[1]>.25))};new=g_>0;print('changed side',((new!=sdL)&b).sum());sdL=new
for s,m in(('R',~sdL),('L',sdL)):
    m=m&~arm;cen=[]
    for y in Y:
        q=v[m&(np.abs(v[:,1]-y)<.008)];cen.append(((q.min(0)+q.max(0))/2)[[0,2]])
    cen=np.array(cen);hj=P['b'][bone[w.joint['hip.'+s]]][[0,2]];cen[0]=cen[1]=hj;cen[1]+=(cen[3]-hj)*.08;cen[2]=hj+(cen[3]-hj)*.6
    cen[1:11]=nd.gaussian_filter1d(cen[1:11],.6,axis=0,mode='nearest');0 and print(np.c_[Y,cen].round(3).tolist())
    yg=np.arange(-1.12,.2,.001);sm=lambda F,sg=26:(lambda a:lambda t:np.interp(t,yg,a))(nd.gaussian_filter1d(F(np.clip(yg,-1.06,.12)),sg,mode='nearest'))
    cx,cz=sm(Pc(Y[::-1],cen[::-1,0])),sm(Pc(Y[::-1],cen[::-1,1]))
    if s=='R':
        kn=at(708,985,.135);y1=kn[1];ym=Pc([-1.1,-.9,-.463,-.05,.2],[-1.1,-.9,y1,-.05,.2])
        nx=Pc([-1.1,-.90,y1,-.25,-.10,.06,.2],[cx(-1.06),cx(-.90),kn[0],(kn[0]+cx(-.02))/2-.005,cx(-.10)*.8+.2*cx(-.02),cx(.06),cx(.12)])
        nz=Pc([-1.1,-.90,-.70,y1,-.25,-.10,.06,.2],[cz(-1.06),cz(-.90),.6*cz(-.90)+.4*.135-.012,.125,.080,.030,cz(.06)-.006,cz(.12)])
    else:
        kn=at(800,930,.275);y1=kn[1];ym=Pc([-1.1,-.92,-.529,-.05,.2],[-1.1,-.92,y1,-.05,.2])
        nx=Pc([-1.1,-.90,y1,-.05,.06,.2],[cx(-1.06),cx(-.90),kn[0],cx(-.05)-.008,cx(.06),cx(.12)])
        nz=Pc([-1.1,-.90,y1,-.20,-.05,.06,.2],[cz(-1.06),cz(-.90),.265,.200,cz(-.05)+.018,cz(.06),cz(.12)])
    ym,nx,nz=[sm(q_) for q_ in(ym,nx,nz)];newc[s]=(nx,nz)
    print(s,'knee',kn.round(3));i=np.where(m&(v[:,1]<.14))[0];p=O[i];y=p[:,1];yn=ym(y);e=6e-3
    so=(cz(y+e)-cz(y-e))/(2*e);sn=(nz(yn+e)-nz(yn-e))/(2*e);kz=np.sqrt((1+sn**2)/(1+so**2));kz=1+(kz-1)*step(-.02,-.18,y)*step(-.95,-.85,y)
    q=np.c_[nx(yn)+(p[:,0]-cx(y)),yn,nz(yn)+(p[:,2]-cz(y))*kz];disp[i]=(q-p)*step(.13,.02,y)[:,None]
# between the legs both moves meet softly
b9=(np.abs(O[:,1]+.02)<.09)&~arm;wb=np.where(b9,step(.09,.0,np.abs(O[:,1]+.02)),0.)
for _ in range(120):disp+=(G@disp-disp)*wb[:,None]
v=O+disp
def rows(v,m,T,lo,hi,tr,half=.5):
    T=np.array(T,float);Q=px(v);y=Q[m,1];X=Q[m,0];r=np.arange(T[0,0]-150,T[-1,0]+150);b=np.round(Q[tr,1]-r[0]).astype(int).clip(0,len(r)-1)
    L=np.full(len(r),np.inf);R=-L;np.minimum.at(L,b,Q[tr,0]);np.maximum.at(R,b,Q[tr,0]);L=np.where(np.isfinite(L),L,np.nan);R=np.where(np.isfinite(R),R,np.nan);ok=np.isfinite(L);L=np.interp(r,r[ok],L[ok]);R=np.interp(r,r[ok],R[ok]);L,R=nd.median_filter(L,9),nd.median_filter(R,9)
    gt=lambda k,E_:(lambda o:0*r if not o.any() else np.interp(r,T[o,0],T[o,k])-E_)(~np.isnan(T[:,k]))
    dl,dr=gt(1,L),gt(2,R);nl,nr=[np.interp(r,T[:,0],np.isnan(T[:,k]).astype(float)) for k in(1,2)]
    dl,dr=dl*(1-nl)+nl*np.where(nr<1,dr*half,0)*(nr<.5),dr*(1-nr)+nr*np.where(nl<1,dl*.5,0)*(nl<.5)
    dl,dr=nd.gaussian_filter1d(dl,24),nd.gaussian_filter1d(dr,24);print('row moves',[(int(t),int(np.interp(t,r,dl)),int(np.interp(t,r,dr))) for t in T[:,0]])
    l,rr=np.interp(y,r,nd.gaussian_filter1d(L,16)),np.interp(y,r,nd.gaussian_filter1d(R,16));t=np.clip((X-l)/(rr-l),0,1);t=t*t*(3-2*t);d=(1-t)*np.interp(y,r,dl)+t*np.interp(y,r,dr)
    d*=step(lo,lo+70,y)*step(hi+30,hi-30,y);e=np.zeros(len(v));e[m]=d
    for _ in range(120):e=G@e
    v[:,0]+=e*S/FP*(C[2]-v[:,2])
N=np.nan;hp=~arm&(O[:,1]<.22)&(O[:,1]>-.16)
leg=lambda s,a:s&~arm&(O[:,1]<a)
rows(v,leg(~sdL,.02),[(640,N,N),(700,661,N),(757,672,N),(800,668,N),(900,663,N),(955,664,745),(985,667,746),(1025,674,747),(1060,674,749),(1100,670,748),(1150,666,746),(1200,663,737),(1230,659,730),(1260,651,729)],650,1275,trust['R']&~sdL&~arm)
rows(v,leg(sdL,-.03),[(690,731,906),(720,724,892),(735,721,886),(770,716,871),(805,N,856),(820,N,849),(850,N,846),(890,N,850),(940,N,858),(1000,N,875),(1240,N,914),(1290,N,932)],680,1290,trust['L']&sdL&~arm)
np.savez('h/legs2.npz',v=v,f=f)
# clean thighs: radius over height and angle from the sure skin, the touching strip filled in smoothly
tubes={};NT,dy=360,.0025;yy=np.arange(-.60,-.085,dy)
for s,m in(('R',~sdL),('L',sdL)):
    t=trust[s]&m&~arm&(v[:,1]<.0)&(v[:,1]>-.66);tm=trimesh.Trimesh(v,bf[t[bf].all(1)],process=False);np.random.seed(1);q=np.asarray(trimesh.sample.sample_surface(tm,1500000,seed=1)[0]);
    c=np.array([(lambda a:np.r_[(a[:,0].min()+a[:,0].max())/2,(a[:,2].min()+a[:,2].max())/2])(q[np.abs(q[:,1]-y)<.006]) for y in yy])
    c=nd.gaussian_filter1d(np.c_[newc[s][0](yy),newc[s][1](yy)]*.0+c,24,axis=0,mode='nearest')
    rr=v[t];i0=(q[:,1]-yy[0])/dy;cx,cz=np.interp(q[:,1],yy,c[:,0]),np.interp(q[:,1],yy,c[:,1]);r=np.hypot(q[:,0]-cx,q[:,2]-cz);a=np.arctan2(q[:,2]-cz,q[:,0]-cx)/(2*np.pi)*NT
    ok=(i0>-.5)&(i0<len(yy)-.5);A=np.zeros((len(yy),NT));Wt=A.copy();ii=(np.round(i0[ok]).astype(int),np.round(a[ok]).astype(int)%NT);np.add.at(A,ii,r[ok]);np.add.at(Wt,ii,1.)
    B=lambda X,sg:nd.gaussian_filter(X,(sg,sg*1.0),mode=('nearest','wrap'))
    F=None;have=nd.binary_closing(np.tile(Wt>0,(1,3)),iterations=2);have=nd.binary_opening(have,iterations=4)[:,NT:2*NT];have=((Wt>0)&have).astype(float);V0=np.where(Wt>0,A/np.maximum(Wt,1),0)
    F=B(V0*have,40)/np.maximum(B(have,40),1e-9)
    for sg in(24,14,8,4,2):   # coarse to fine, only where there is skin
        res=(V0-F)*have;k=B(have,sg);F=F+B(res,sg)/np.maximum(k,.25)*np.clip(k*2,0,1)
    gap=nd.distance_transform_edt(np.tile(1-nd.binary_closing(have>0,iterations=2),(1,3))<.5)[:,NT:2*NT];gap=1-np.clip(gap/8,0,1)
    F=B(F,1.0);k9=lambda y:np.interp(y,yy,np.arange(len(yy)));e_=[]
    for y in(-.165,-.585):
        w9=np.abs(rr[:,1]-y)<.006;a9=np.arctan2(rr[w9,2]-np.interp(rr[w9,1],yy,c[:,1]),rr[w9,0]-np.interp(rr[w9,1],yy,c[:,0]))/(2*np.pi)*NT;r9=np.hypot(rr[w9,2]-np.interp(rr[w9,1],yy,c[:,1]),rr[w9,0]-np.interp(rr[w9,1],yy,c[:,0]));e_.append(np.percentile(np.abs(r9-F[np.round(k9(rr[w9,1])).astype(int),np.round(a9).astype(int)%NT]),[50,95])*1000)
    print(s,'tube against skin at the cuts, mm',np.round(e_,2).tolist());F-=(.0010*np.clip((yy-(-.165))/.02,0,1)+.0010*np.clip((-.585-yy)/.012,0,1))[:,None];th=np.arange(NT)*2*np.pi/NT
    if s=='R':   # the kneecap, towards the foot's direction, with the dip and the small rise below it
        a0=np.arctan2(.78,-.62)/(2*np.pi)*NT;da=((np.arange(NT)-a0+NT/2)%NT-NT/2)/NT*2*np.pi;Yk,Ak=np.meshgrid(yy+.452,da,indexing='ij');Lk=Ak*F;g_=lambda y,l,sy,sl:np.exp(-((Yk-y)/sy)**2-((Lk-l)/sl)**2)
        F+=.0055*g_(0,0,.024,.022)-.0045*(g_(0,.040,.034,.014)+g_(0,-.040,.034,.014))-.0035*g_(-.045,0,.018,.020)+.0022*g_(-.078,0,.020,.016)-.002*g_(.045,0,.02,.03)
    ring=np.stack([c[:,:1]+F*np.cos(th),np.repeat(yy[:,None],NT,1),c[:,1:]+F*np.sin(th)],-1);nn=len(yy)
    VV=np.vstack([ring.reshape(-1,3),[[c[0,0],yy[0],c[0,1]]],[[c[-1,0],yy[-1],c[-1,1]]]]);I,J_=np.meshgrid(np.arange(nn-1),np.arange(NT),indexing='ij');k=lambda i,j:i*NT+j%NT
    FF=np.vstack([np.c_[k(I,J_).ravel(),k(I+1,J_).ravel(),k(I+1,J_+1).ravel()],np.c_[k(I,J_).ravel(),k(I+1,J_+1).ravel(),k(I,J_+1).ravel()]]);j=np.arange(NT)
    FF=np.vstack([FF,np.c_[np.full(NT,nn*NT),k(0,j),k(0,j+1)],np.c_[np.full(NT,nn*NT+1),k(nn-1,j+1),k(nn-1,j)]])
    T_=trimesh.Trimesh(VV,FF,process=False);print(s,'tube',T_.is_watertight,round(T_.volume,5),'gap share',round(gap.mean(),2))
    if T_.volume<0:FF=FF[:,::-1]
    tubes['v'+s]=VV;tubes['g'+s]=ring[gap>.25];tubes['f'+s]=FF
cut=(v[:,1]<-.165)&(v[:,1]>-.585)&~arm;tubes['cut']=cut;print('strip points',cut.sum())
np.savez('h/tubes.npz',**tubes)
from trimesh.util import concatenate as cat
ff=np.vstack([f[(f<len(v)-nb).all(1)],bf]);ff=ff[~cut[ff].any(1)];X=cat([trimesh.Trimesh(v,ff,process=False)]+[trimesh.Trimesh(tubes['v'+s],tubes['f'+s],process=False) for s in 'RL']);np.savez('h/legs2v.npz',v=X.vertices,f=X.faces)
