import sys,pathlib;sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'italyReliefs/niche'))
from tidy import *
import tidy
def fg(n,lo,N,h):
    d=np.load(n);v=d['v'].astype(float);f=d['f'];m=trimesh.Trimesh(v,f,process=False);nn=np.asarray(m.vertex_normals);t=cKDTree(v)
    occ=np.zeros(N,bool);occ[tuple(np.round((v-lo)/h).astype(int).T)]=1;near=nd.binary_dilation(occ,iterations=4);F=np.full(N,9.,'f4');g=np.argwhere(near)*h+lo
    q,k=t.query(g,k=4,workers=3);w=1/(q+1e-5);s=((g[:,None]-v[k])*nn[k]).sum(-1);s=(s*w).sum(1)/w.sum(1);F[near]=np.clip(s,-4*h,4*h)
    out=~near;lab,c=nd.label(out);F[out]=np.where(lab==lab[0,0,0],4*h,-4*h)[out];return F
h=.0014;lo=np.array([-.21,-.52,-.16]);N=np.ceil((np.array([.18,.53,.20])-lo)/h).astype(int)
# only the feet: crop below y -.24, then a mesh join at the seam is avoided by blending the whole field
A=fg('T10.npz',lo,N,h);B=fg('T9.npz',lo,N,h)
y=lo[1]+h*np.arange(N[1]);w=S((-.335-y)/.05)[None,:,None];F=A*(1-w)+B*w
g=[lo[i]+h*np.arange(N[i]) for i in range(3)];b=(S((.034-np.abs(g[1]+.217))/.02)[None,:,None]*S((g[2]-.045)/.02)[None,None,:]).astype('f4')
j=np.abs(g[1]+.217)<.075;sub=F[:,j];bb=b[:,np.abs(g[1]+.217)<.075] if b.shape[1]==N[1] else b
for _ in range(3):sub=sub*(1-bb)+nd.gaussian_filter(sub,[1.5,7,1.5])*bb
F[:,j]=sub
v,f=mesh(F,lo,h,'T11');np.savez('T11.npz',v=v.astype('f4'),f=f,up=1)
