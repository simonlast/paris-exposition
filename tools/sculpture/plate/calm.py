"""calm.py in out joints.json : skin round the named bones is calmed, keeping forms larger than a limit; everything else only loses its pocks."""
import sys,json;sys.path.insert(0,__import__('os').path.dirname(__file__))
from soften import *
from weldn import ss
d=np.load(sys.argv[1]);J=json.load(open(sys.argv[3]));V=d['v'].astype(float);H=np.ptp(V[:,1]);D,X,Y,Z,h=field(V,d['f'],V.min(0),V.max(0),h=.0015*H,reach=.022*H,N=7000000);D=D.astype('f4')
def pas(D,sig,t):
    G=nd.gaussian_filter(D,sig)
    if t is None:return G
    e=nd.gaussian_filter(np.abs(D-G),1.5);return D+(G-D)*(1-ss((e-t)/t))
G=np.stack(np.meshgrid(X.astype('f4'),Y.astype('f4'),Z.astype('f4'),indexing='ij'),-1)
def cap(a,b,r,ov=1.6):
    a,b=np.float32(a),np.float32(b);u=b-a;t=np.clip(((G-a)@u)/max(u@u,1e-9),0,1);q=G-a;q-=t[...,None]*u;return ss((ov*r-np.linalg.norm(q,axis=-1))/((ov-1.2)*r))
w=np.zeros(D.shape,'f4')
for a,b,r in J['skin']:w=np.maximum(w,cap(a,b,r))
for a,b,r in J.get('not',[]):w=w*(1-cap(a,b,r))
L=pas(D,1.2,.0007*H);k_=J.get("strong",1);S=pas(pas(D,2.2*k_,.0012*H*k_),3.4*k_,.0011*H*k_);F=L+(S-L)*w
for c,r in J.get('keep',[]):k=cap(c,c,r);F=F+(nd.gaussian_filter(D,.8)*1.7-nd.gaussian_filter(D,4.)*.7-F)*k   # faces and hands: as shaped, a little deeper
R_=np.random.default_rng(4).standard_normal(D.shape).astype('f4');rock=sum(a*(lambda n:n/n.std())(np.abs(nd.gaussian_filter(R_,s_))) for s_,a in((9,.006*H),(4,.0022*H),(2,.0008*H)));del R_
for c,r in J.get('fill',[]):q=(G-np.float32(c))/np.float32(r);F=np.minimum(F,(np.linalg.norm(q,axis=-1)-1)*min(r)+rock)
for c,r,s in J.get('sand',[]):k=cap(c,c,r);F=F+(nd.gaussian_filter(F,s)-F)*k
if 'rough' in J:
    z0,amp,ytop=(J['rough']+[9])[:3];r_=np.random.default_rng(7);N_=0
    for s_,a in((15,1.),(7,.6),(2.6,.16)):
        n_=nd.gaussian_filter(r_.standard_normal(D.shape).astype('f4'),s_);n_/=n_.std();N_=N_+a*(1-np.abs(n_))
    k=ss((ytop-G[...,1])/.03)*ss((z0-G[...,2])/(.012*H))*np.maximum(1-w,ss((-.072-G[...,2])/.008))*ss((G[...,1]-V[:,1].min()-.085*H)/(.02*H));F=F-N_*amp*k   # leaf-sized lumps on the back of the garland
v,t,_,_=marching_cubes(np.pad(F,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];m=max(trimesh.Trimesh(v,t).split(only_watertight=False),key=lambda q:len(q.faces))
if m.volume<0:m.invert()
print(m.is_watertight,len(m.faces),m.volume);np.savez(sys.argv[2],v=np.asarray(m.vertices).astype('f4'),f=np.asarray(m.faces).astype('i4'),up=1)
