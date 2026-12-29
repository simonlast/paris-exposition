"""hair.py in out : strands in her short hair, from the crown down"""
import sys,numpy as np,trimesh,scipy.sparse as ss
from scipy import ndimage as nd
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f,t=z['v'].astype(float),z['f'],z['t'].astype(float);H=np.load('o/hair.npz');S=np.load('o/skin.npz');B=np.load('o/her.npz')
F=lambda Q,p:nd.map_coordinates(Q['d'].astype('f4'),((p-Q['lo'])/Q['h']).T,order=1,mode='nearest')
m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);N=len(v);E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
l=(v-H['c'])@H['R'];k=sm((F(B,v)-.0006)/.0022)*(F(S,v)<.004)*(np.linalg.norm(l,axis=1)<.24)
kc=sm((l[:,1]-.026-.10*np.maximum(.10-l[:,2],0))/.022)*(F(S,v)<.004)*(np.linalg.norm(l,axis=1)<.24)*(l[:,2]>-.02);k=np.maximum(k,.75*kc) # the crown, seen from the front
for _ in range(8):k=.5*k+.5*(A@k)
P=np.array([0,.86,.28]);P/=np.linalg.norm(P);e1=np.cross([0,0,1.],P);e1/=np.linalg.norm(e1);e2=np.cross(P,e1);u=l/np.linalg.norm(l,axis=1)[:,None];ph=np.arctan2(u@e2,u@e1);th=np.arccos(np.clip(u@P,-1,1));R=np.linalg.norm(l,axis=1)
rg=np.random.default_rng(3);nz=nd.gaussian_filter(rg.normal(size=(24,64)),(1.6,1.4),mode='wrap');nz/=nz.std();ns=lambda a,b:nd.map_coordinates(nz,[a*8,(b%(2*np.pi))/(2*np.pi)*64],order=3,mode='wrap')
wa=ph+.10*np.sin(R*34+ph*2+th)+.03*ns(th,ph);lock=np.abs(np.sin(wa*7.5+.3*ns(th*.6+1,ph)));fine=np.sin(wa*44+.8*ns(th*.8,ph));hr=(2.4*lock**.6-1.3+.6*fine+.6*ns(th*1.5,ph+1))*np.sin(np.clip(th,0,np.pi/2))**.5
nn=n
for _ in range(30):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];v=v+nn*(hr*k*.0022)[:,None];v=v+(A@v-v)*(.3*k)[:,None];np.savez(sys.argv[2],v=v,f=f,t=(t*(1+k*(.05*hr-.06))).astype('f4'));print('hair',k.mean())
