"""cut.py in out : strands in her long hair, gathers where the hands hold the cloth, the paleness of every point"""
import sys,numpy as np,trimesh,scipy.sparse as ss
from scipy import ndimage as nd
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f'];hc=np.load('o/marks.npz')['hc'];HF=np.load('o/her.npz')
her=lambda p:nd.map_coordinates(HF['d'].astype('f4'),((p-HF['lo'])/HF['h']).T,order=1,mode='nearest')
c=v[f].mean(1);v,f=trimesh.remesh.subdivide(v,f,face_index=np.where((c[:,1]>1.30)&((her(c)>.002)|(c[:,2]<hc[2]+.06)))[0])[:2];m=trimesh.Trimesh(v,f,process=False);v,f=np.array(m.vertices),np.array(m.faces);n=np.array(m.vertex_normals);x,y,w=v.T;N=len(v)
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
q=v-hc;out=sm((her(v)-.0025)/.004);rd=np.abs(x-hc[0]);low=1.47-.10*sm((-.02-w)/.05)*(np.abs(x-.02)<.10)
k=out*sm((y-low+.35*np.maximum(rd-.10,0)*0)/.03)*sm((.20-rd)/.05)*np.where(x>hc[0],sm((y-1.56)/.04)+sm((-.02-w)/.03)*(np.abs(x-.02)<.10),1).clip(0,1)
skull=sm((.012-np.abs(np.linalg.norm(q/[.88,.93,1.0],axis=1)-.105)*.5)/.01);hr_=sm((y-1.31-.25*np.abs(x-.017))/.03)*sm((-.045-w)/.02)*sm((.10-np.abs(x-.017))/.02);k=np.maximum(k,out*np.maximum(sm((y-hc[1]+.02)/.03),hr_))
for _ in range(8):k=.5*k+.5*(A@k)
P=np.array([-.05,.86,.35]);P/=np.linalg.norm(P);e1=np.cross([0,0,1.],P);e1/=np.linalg.norm(e1);e2=np.cross(P,e1);u=q/np.linalg.norm(q,axis=1)[:,None];ph=np.arctan2(u@e2,u@e1);th=np.arccos(np.clip(u@P,-1,1));R=np.linalg.norm(q,axis=1)
rg=np.random.default_rng(8);nz=nd.gaussian_filter(rg.normal(size=(24,64)),(1.6,1.4),mode='wrap');nz/=nz.std();ns=lambda a,b:nd.map_coordinates(nz,[a*8,(b%(2*np.pi))/(2*np.pi)*64],order=3,mode='wrap')
wa=ph+.10*np.sin(R*34+ph*2+th)+.03*ns(th,ph);lock=np.abs(np.sin(wa*7.5+.3*ns(th*.6+1,ph)));fine=np.sin(wa*44+.8*ns(th*.8,ph));hr=(2.8*lock**.6-1.5+.7*fine+.6*ns(th*1.5,ph+1))*np.sin(np.clip(th,0,np.pi/2))**.5
g=0*x
for s,c_ in((-1,(-.150,1.375)),(1,(.150,1.375))):
    dx,dy=x-c_[0],y-c_[1];a=np.arctan2(dy,dx*s);r=np.hypot(dx,dy);i_=int(s+2);wo=a*5.2+.6*np.sin(r*18+i_)+i_*1.3;fo=1.2*np.abs(np.sin(wo))**.7+.45*np.sin(wo*2.7+1)-.9
    g+=fo*np.exp(-(r/.16)**4)*sm((r-.012)/.05)*out*sm((y-1.345)/.02)*(np.sign(x-.0)==s)*sm((w+.045)/.04)
g*=1-k
nn=n.copy()
for _ in range(40):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];v=v+nn*(hr*k*.0026+g*.0042)[:,None];s_=np.maximum(k,out*(y>1.33));v=v+(A@v-v)*(.35*s_)[:,None]
n=np.array(trimesh.Trimesh(v,f,process=False).vertex_normals);u=v.copy();c=0*x
for i_ in range(1,241):
    u=A@u
    if i_ in(10,60,240):qq=((v-u)*n).sum(1);c+=np.tanh(qq/(2.2*np.std(qq)))*{10:.4,60:.35,240:.25}[i_]
np.savez(sys.argv[2],v=v,f=f,t=(1.0+c*.10).clip(.55,1.1).astype('f4'));print(N,g.std(),k.mean())
