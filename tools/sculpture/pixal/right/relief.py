"""relief.py in out : strands in her short hair, the roses of her companion's garland on the bundle behind her, and the paleness of every point"""
import sys,numpy as np,trimesh,scipy.sparse as ss
from scipy import ndimage as nd
from scipy.spatial import cKDTree as KD
from garland import AX,outline
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f'];hc=np.load('o/hc.npy');HF=np.load('o/her.npz')
her=lambda p:nd.map_coordinates(HF['d'].astype('f4'),((p-HF['lo'])/HF['h']).T,order=1,mode='nearest')
c=v[f].mean(1);v,f=trimesh.remesh.subdivide(v,f,face_index=np.where((her(c)>.003)&(c[:,1]>.12)&(c[:,1]<1.05)|(c[:,1]>1.80))[0])[:2];m=trimesh.Trimesh(v,f,process=False);v,f=np.array(m.vertices),np.array(m.faces);n=np.array(m.vertex_normals);x,y,w=v.T;N=len(v)
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
# garland: the relief of court-garland, a millimetre map unrolled, laid round the outline of the bundle and over its top
H=np.load('../garland/o/flowers.npy');p,s=outline();i=KD(p).query(np.c_[x,w])[1];top=.955+.055*np.clip(np.abs(x-5.115)/.165,0,1)**2
over=np.clip(n[:,1],0,1)*np.clip(y-top+.10,0,.1);S=(s[i]*1000/1.12+260)%1700;hh=nd.map_coordinates(H,[(1.6-(y+over)/1.12-.12)*1000,S],order=1,mode='nearest')
g=sm((her(v)-.003)/.010)*sm((y-.128)/.012)*(y<1.12)
for _ in range(6):g=.5*g+.5*(A@g)
# hair
q=(v-hc-[0,-.004,-.004])/[.093,.101,.110];r=np.linalg.norm(q,axis=1);k=sm((.10-np.abs(r-1.03))/.04)*sm((-(w-hc[2]-.036-.9*np.maximum(y-hc[1],0)))/.02)*sm((y-hc[1]+.088)/.012)
for _ in range(6):k=.5*k+.5*(A@k)
P=np.array([.0,.9,.15]);P/=np.linalg.norm(P);e1=np.array([1.,0,0]);e2=np.cross(P,e1);u=q/r[:,None];ph=np.arctan2(u@e2,u@e1);th=np.arccos(np.clip(u@P,-1,1))
rg=np.random.default_rng(8);nz=nd.gaussian_filter(rg.normal(size=(24,64)),(1.6,1.4),mode='wrap');nz/=nz.std();ns=lambda a,b:nd.map_coordinates(nz,[a*8,(b%(2*np.pi))/(2*np.pi)*64],order=3,mode='wrap')
wa=ph+.16*np.sin(th*7+ph*2)+.03*ns(th,ph);lock=np.abs(np.sin(wa*6.5+.3*ns(th*.6+1,ph)));fine=np.sin(wa*36+.9*ns(th*.8,ph));hr=(2.6*lock**.6-1.3+.75*fine+1.0*ns(th*1.5,ph+1))*np.sin(np.clip(th,0,np.pi/2))**.5
nn=n.copy()
for _ in range(40):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];v=v+nn*(hh*g*.0021+hr*k*.0021)[:,None];v=v+(A@v-v)*(.15*g+.2*k)[:,None]
n=np.array(trimesh.Trimesh(v,f,process=False).vertex_normals);u=v.copy();c=0*x;b=(g<.5)
for i_ in range(1,241):
    u=A@u
    if i_ in(10,60,240):qq=((v-u)*n).sum(1);c+=np.where(b,np.tanh(qq/(2.2*np.std(qq[(y>1.5)&b]))),np.tanh(qq/(2*np.std(qq[~b]))))*{10:.4,60:.35,240:.25}[i_]
np.savez(sys.argv[2],v=v,f=f,t=(1.0-.06*g+c*.09).clip(.55,1.1).astype('f4'));print(N,g.mean(),k.mean())
