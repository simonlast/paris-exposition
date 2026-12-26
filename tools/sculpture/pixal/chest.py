"""chest.py her.npz chest.npz out.npz : her breasts. A woman's chest (Anny) is laid on her own ribs and collar, turned so that both nipples fall where the 1937 photograph shows them, and taken over round the breasts only"""
import sys;HER,CD,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,fitmask as FM;from scipy import ndimage as nd;from scipy.spatial import cKDTree;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro
P=FM.Z['P_m1937'];z=np.load(HER);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False);Z=np.load(CD);nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));px=lambda x:(lambda q:q[:,:2]/q[:,2:])(np.c_[x,np.ones(len(x))]@P.T)
v,f=trimesh.remesh.subdivide_loop(Z['v'],Z['f'],2);sh=Z['sh'];nip=Z['nip'];O=sh.mean(0)-[0,.08,0];PX=np.array([[738,381],[601,372.]]) # her left, her right
X=lambda x,p:Ro.from_rotvec(x[:3]).apply((p-O)*x[6:9])+x[3:6]
l=nn(J['lsh']-J['rsh']);up=nn(J['neck']-J['waist']);up=nn(up-l*(up@l));fw=np.cross(l,up);x0=np.r_[Ro.from_matrix(np.stack([l,up,fw],1)).as_rotvec(),(J['lsh']+J['rsh'])/2-up*.09,1.2,1.2,1.2]
sp,si=trimesh.sample.sample_surface(M,500000,seed=0);sn=M.face_normals[si];c0=(J['neck']+J['waist'])/2;k=(sp[:,1]>J['waist'][1])&(sp[:,1]<J['neck'][1]+.02);sp,sn=sp[k],sn[k];T=cKDTree(sp)
use=(np.abs(v[:,0])<.12)&(v[:,1]<sh[0,1]-.0)&(v[:,1]>sh[0,1]-.28)&(np.min([np.linalg.norm(v-n,axis=1) for n in nip],0)>.075);use&=trimesh.Trimesh(v,f,process=False).vertex_normals[:,2]>.2 if trimesh.Trimesh(v,f,process=False).vertex_normals[v[:,2].argmax(),2]>0 else True
def res(x):
    q=X(x,v[use]);r=((q-sp[jj])*sn[jj]).sum(1)*ok;return np.r_[r/.008/np.sqrt(len(r))*4,((px(X(x,nip))-PX)/2.5).ravel(),(x[6:9]-1.2)/.05,(x[:3]-x0[:3])/.3]
x=x0.copy()
for it in range(12):
    q=X(x,v[use]);d,jj=T.query(q);ok=d<.07;x=least_squares(res,x,loss='soft_l1',max_nfev=8).x
print('scale',x[6:9].round(3),'nipples off px',(px(X(x,nip))-PX).round(1).tolist(),'ribs off mm',(np.median(np.abs(((X(x,v[use])-sp[jj])*sn[jj]).sum(1)[ok]))*1000).round(1),'turned',np.degrees(x[:3]-x0[:3]).round());A=X(x,v);np.savez('/tmp/chestlaid.npz',v=A,f=f)
R=Ro.from_rotvec(x[:3]);h=.002;c=X(x,(nip.mean(0)-[0,0,.03])[None])[0];n=(170,130,170);lo=c-np.array(n)*h/2;ax=[lo[i]+np.arange(n[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def near(v,f):
    m=trimesh.Trimesh(v,f,process=False);s,i=trimesh.sample.sample_surface(m,400000,seed=1);k=((s>lo-.03)&(s<lo+np.array(n)*h+.03)).all(1);s,nr=s[k],m.face_normals[i][k];d,j=cKDTree(s).query(g,k=1,workers=-1,distance_upper_bound=.03);o=np.full(len(g),.03,'f4');k=j<len(s);r=g[k]-s[j[k]];o[k]=d[k]*np.sign((r*nr[j[k]]).sum(1));return o.reshape(n)
DO=near(V,F_);fwd=R.apply([0,0,1.])
rg=[(lambda e:(e>.85)&(e<1.15)&(v[:,2]>.02))(np.sqrt(((v[:,0]-a[0])/.074)**2+((v[:,1]-a[1]-.012)/.082)**2)) for a in nip];of=[]
for k_ in rg: # each breast is set on her own chest, not in front of it
    p=A[k_];of.append(np.median(nd.map_coordinates(DO,((p-lo)/h).T,order=1,mode='nearest')))
print('set back mm',np.round(np.array(of)*1000,1));t_=sm((v[:,0]+.03)/.06)[:,None];A=A-fwd*(of[0]*t_+of[1]*(1-t_));DA=near(A,f);q=R.inv().apply(g-x[3:6])/x[6:9]+O;w=np.zeros(len(g))
for a in nip:
    cen=a-[np.sign(a[0])*-.004,-.012,0];w=np.maximum(w,(.45 if a[0]>0 else .55)*sm((1-np.sqrt(((q[:,0]-cen[0])/.074)**2+((q[:,1]-cen[1])/.082)**2))/.42))
def seg(x,a,b):ab=b-a;t=np.clip((x-a)@ab/(ab@ab),0,1);return np.linalg.norm(x-a-t[:,None]*ab,axis=1)
ar=np.min([seg(g,J[s_+'sh'],J[s_+'el']) for s_ in 'lr']+[seg(g,J[s_+'el'],J[s_+'wr']) for s_ in 'lr'],0);w=(w*sm((q[:,2]-.02)/.03)*sm((ar-.056)/.022)).reshape(n);D=DO*(1-w)+DA*w;wf=np.clip(w*2.2,0,1);S=nd.gaussian_filter(D,1.3)*(1-wf)+nd.gaussian_filter(D,3.2)*wf;G=np.gradient(S,h);i=np.where(((V>lo+.006)&(V<lo+np.array(n)*h-.008)).all(1))[0];cc=lambda A_,p:nd.map_coordinates(A_,((p-lo)/h).T,order=1);wv=cc(w,V[i]);on=wv>.003;i=i[on];wv=np.clip(wv[on]*6,0,1);y=V[i].copy()
nr=M.vertex_normals[i];kk=np.abs(cc(DO,V[i]))<.004
for _ in range(16):
    s=cc(S,y);gr=np.stack([cc(a,y) for a in G],1);gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-9;y-=gr*(s*.6*wv)[:,None]
print('moved mm',np.percentile(np.linalg.norm(y-V[i],axis=1)*1000,[50,90,99]).round(1));V2=V.copy();V2[i]=y
import scipy.sparse as ss
e=trimesh.Trimesh(V2,F_,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V2),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_;ww=np.zeros(len(V2));ww[i]=wv
for k in range(40):V2=V2+(A_@V2-V2)*(ww*(.5 if k%2==0 else -.505))[:,None]
np.savez(OUT,**{a:z[a] for a in z.files if a!='v'},v=V2)
