"""chest.py body.npz out.npz : the outline of her chest pulled onto the edge read in A45591S (full below, a tight crease), dents beside it calmed"""
import sys,numpy as np,trimesh,scipy.sparse as ss
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'];C=np.load('o/cams.npz')['A45591S'];T=trimesh.Trimesh(V,F,process=False);N=T.vertex_normals
o=-np.linalg.inv(C[:,:3])@C[:,3];q=np.c_[V,np.ones(len(V))]@C.T;u,w=q[:,0]/q[:,2],q[:,1]/q[:,2]
ed=T.edges_unique;M=ss.coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(V),)*2).tocsr();M=ss.diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M
X=lambda x:1680+x/7.5;Y=lambda y:790+y/7.5
ys=np.array([430,460,500,540,580,610,630,660,700]);xs=np.array([108,92,80,86,104,124,139,152,160])  # her edge in the print, page pixels
def edge(V):
    q=np.c_[V,np.ones(len(V))]@C.T;u,w=q[:,0]/q[:,2],q[:,1]/q[:,2];r=[]
    for y in ys:
        k=np.where((np.abs(w-Y(y))<.25)&(V[:,1]>1.2)&(u>1685)&(u<X(300)))[0];i=k[u[k].argmin()];r.append((u[i],i))
    return np.array([a for a,_ in r]),np.array([i for _,i in r])
c0=V[edge(V)[1][3]];d3=np.linalg.norm(V-c0,axis=1);k=sm((.115-d3)/.06)[:,None]*.6
for _ in range(25):V=V+(M@V-V)*k
for t in range(4):
    e,i=edge(V);D=(X(xs)-e);print('off the print, pixels',D.round(2))
    q=np.c_[V,np.ones(len(V))]@C.T;w=q[:,1]/q[:,2];r=C[0,:3]/np.linalg.norm(C[0,:3]);a=V[i[3]]-o;a/=np.linalg.norm(a);r=r-(r@a)*a;r/=np.linalg.norm(r);mm=np.linalg.norm(c0-o)/np.linalg.norm(C[0,:3]/np.linalg.norm(C[2,:3]))
    s=np.interp(w,Y(ys),D);off=(V-V[i[3]])@a;lat=np.abs((V-V[i[3]])@r);g=np.exp(-(off/.055)**2)*sm((.10-lat)/.08)*sm((w-Y(400))/4)*sm((Y(740)-w)/14)
    V=V+(s*mm*.8*g)[:,None]*r
k=sm((.115-d3)/.06)[:,None]*.5
for _ in range(6):V=V+(M@V-V)*k
print('at the end',(X(xs)-edge(V)[0]).round(2));np.savez(sys.argv[2],v=V,f=F)
