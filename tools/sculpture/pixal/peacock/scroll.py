"""scroll.py in.npz out.npz : the two scrolls of the print, one under the basin and one at the lip of the pillar. Places, sizes and turn are read from its pixels, the number of turns inside is plain"""
import sys,numpy as np,trimesh;from skimage.measure import marching_cubes;from scipy import ndimage as nd;from solid import fair
P=np.load('o/cams.npz')['a'];iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];z=np.load(sys.argv[1]);v=z['v'].astype(float);F=z['f']
q=np.c_[v,np.ones(len(v))]@P.T;x,y=q[:,0]/q[:,2],q[:,1]/q[:,2]
body=np.clip((y-645)/6,0,1)*np.clip((700-y)/6,0,1)*np.clip((x-240)/20,0,1)*(v[:,1]>1.88);crook=np.exp(-(((x-333)/9)**2+((y-649)/6)**2)**2)*(v[:,1]>1.88);knob=np.exp(-(((x-238)/13)**2+((y-782)/11)**2)**2)
for _ in range(3):v=fair(v,F,.004+.12*knob)
v=fair(v,F,.01+np.maximum(.035*body,.03*crook))
def roll(R,L,both,h=.0024,turns=2.1):
    g=[np.arange(-a-.012,a+.012,h) for a in(R,R,L/2)];X,Y,Z=np.meshgrid(*g,indexing='ij');r=np.hypot(X,Y);th=np.arctan2(Y,X)
    p=.80*R/turns;k=(.93*R-r)/p-(th/(2*np.pi));c=np.abs(k-np.round(k))*p # distance to the spiral
    dome=.010*np.clip(1-(r/R)**2,0,1);s=np.maximum(r-R,np.abs(Z)-(L/2-.012+dome));gr=np.clip(1-c/(.24*p),0,1)*(r<.93*R)*(r>.2*R);cut=.016*np.sqrt(gr);side=(Z>0)|both;s=np.where(side,np.maximum(s,np.abs(Z)+cut-(L/2-.012+dome)),s)
    r_=np.random.default_rng(3);s=s+.0022*nd.zoom(r_.normal(size=(9,9,9)),[a/9 for a in s.shape],order=3)[:s.shape[0],:s.shape[1],:s.shape[2]]
    s=nd.gaussian_filter(s,1.3);m=trimesh.Trimesh(*marching_cubes(-s,0,spacing=(h,)*3)[:2]);m.vertices+=[a[0] for a in g]
    if m.volume<0:m.invert()
    return m
def put(m,c,a,up=(0,1,0)):
    a=np.array(a,float);a/=np.linalg.norm(a);X=np.cross(up,a);X/=np.linalg.norm(X);Y=np.cross(a,X);T=np.eye(4);T[:3,:3]=np.c_[X,Y,a];T[:3,3]=c;m=m.copy();m.apply_transform(T);return m
def at(x,y,z):d=iM@np.array([x,y,1.]);return O+d*(z-O[2])/d[2]
# the back of the pillar, which nobody photographed: calm, without the ledge where it was filled (inferred)
d=v-O;d/=np.linalg.norm(d,axis=1)[:,None];N0=np.array(trimesh.Trimesh(v,F,process=False).vertex_normals);bk=np.clip((N0*d).sum(1)*4,0,1)*np.clip((v[:,1]-.62)/.1,0,1)*np.clip((1.5-v[:,1])/.12,0,1)*((v@np.array([.93,0,-.36]))>.12);E=trimesh.Trimesh(v,F,process=False).edges_unique
for _ in range(30):bk=.5*bk+.5*np.bincount(E.ravel(),bk[E[:,::-1]].ravel(),len(v))/np.bincount(E.ravel(),minlength=len(v))
import scipy.sparse as ss
A=ss.coo_matrix((np.ones(2*len(E)),(E.ravel(),E[:,::-1].ravel())),shape=(len(v),)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
for _ in range(700):v=v+(.9*bk)[:,None]*(A@v-v)
m=trimesh.Trimesh(v,F,process=False);S=[]
a=np.array([.70,.0,.71]);f=at(168.5,957,.975);S.append(put(roll(.088,.115,False),f-a*.0455,a))
S.append(put(roll(.066,.27,True,turns=1.6),at(333.5,751,-.178)-np.array([.36,0,.93])*.03,[.36,0,.93]))
i=np.where((np.hypot(x-238,y-782)<9)&(v[:,2]>0))[0];e=np.where((np.hypot(x-238,y-782)>14)&(np.hypot(x-238,y-782)<24)&(v[:,2]>0)&(v[:,1]>1.2))[0]
c=v[e].mean(0);n=np.linalg.svd(v[e]-c)[2][2];n*=np.sign(n@(O-c));print('knob stands out',((v[i]-c)@n).max().round(3));k=trimesh.creation.icosphere(4,.11);k.apply_translation(c+n*(.012-.11));S.append(k);cut=trimesh.creation.cylinder(.062,.10,sections=64);cut.apply_transform(trimesh.geometry.align_vectors([0,0,1],n));cut.apply_translation(c+n*(.010+.05));m=trimesh.boolean.difference([m,cut],engine='manifold') # cuts off and buries a knob that the shape model left on the train
for s in S:print(s.is_watertight,s.volume*1e3,s.bounds.round(2).tolist())
u=trimesh.boolean.union([m]+S,engine='manifold');u=max(u.split(only_watertight=False),key=lambda t:len(t.faces));print('closed',u.is_watertight,len(u.vertices));np.savez(sys.argv[2],v=u.vertices,f=u.faces)
