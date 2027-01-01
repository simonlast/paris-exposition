"""stone.py in out : the skin of old carved stone. Blotches, dirt in hollows and under edges, chipped slab, and one soft light from above, all in the paleness `t`"""
import sys,numpy as np,trimesh
from scipy import ndimage as nd
import scipy.sparse as ss
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f,t=z['v'].astype(float),z['f'],z['t'].astype(float);rg=np.random.default_rng(5)
def noise(p,step):
    p=p@np.linalg.qr(rg.normal(size=(3,3)))[0];q=(p-p.min(0))/step;n=np.ceil(q.max(0)).astype(int)+3;g=nd.gaussian_filter(rg.normal(size=n),.7);return nd.map_coordinates(g/g.std(),q.T,order=1)
m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);top=float(sys.argv[3]) if len(sys.argv)>3 else .13
low=sm((top+.004-v[:,1])/.008)*(v[:,0]<-1.80);v=v+n*(low*(.0026*noise(v,.05)+.0016*noise(v,.016)-.0010*np.abs(noise(v,.03))**1.5)*sm((v[:,1])/.02))[:,None]
v=v+n*((1-low)*(.00045*noise(v,.022)+.00025*noise(v,.008)))[:,None]
E=m.edges_unique;N=len(v);A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
nn=n
for _ in range(6):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None]
l=np.array([-.62,.70,.35]);l/=np.linalg.norm(l);li=.60+.56*(nn@l*.5+.5)**1.3
runs=noise(v*[1,.16,1],.014);bl=noise(v,.085);md=noise(v,.030);fi=noise(v,.009)
spots=np.clip(noise(v,.012)-1.5,0,2)
k=1+.060*bl+.050*md+.030*fi+.040*runs*sm((np.abs(nn[:,1])<.6)*1.)-.10*spots-.07*sm(-nn[:,1])-.09*low
np.savez(sys.argv[2],v=v,f=f,t=(1.14*t*li*k).clip(.36,1.18).astype('f4'));print('tone',np.percentile(t*li*k,[2,25,50,75,98]).round(2))
