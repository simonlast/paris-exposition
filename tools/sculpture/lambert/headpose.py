"""headpose.py part.npz out.npz -- turn a head until its own landmarks and skull outline fall on the photograph's (A frame), then into the body's frame at the neck's depth"""
import sys,json,numpy as np,trimesh
from scipy.optimize import least_squares
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,f,process=False),scale_to_box=False)
def pick(t,x,y,h=.36,c=(0,.15,0),N=900):
    a=np.radians(t);X=np.array([np.cos(a),0,-np.sin(a)]);Z=np.array([np.sin(a),0,np.cos(a)]);return I.intersects_location([np.array(c)+X*(x/N*2-1)*h+np.array([0,1,0])*(1-y/N*2)*h+Z*2],[-Z],multiple_hits=False)[0][0]
L=[(485,278,696,133,1),(635,560,713,180,1),(520,560,693,186,1),(505,695,691,213,1.3),(490,795,687,223,1),(478,885,686,241,.5)]
P=np.array([pick(0,a,b) for a,b,*_ in L]);Q=np.array([(c,e) for _,_,c,e,_ in L],float);W=np.array([w[-1] for w in L]);print(P.round(3))
hair=v[(v[:,1]>.02)][::97]
E=lambda k:trimesh.transformations.euler_matrix(*k[:3],'sxyz')[:3,:3]
def proj(p):z=3/(3-p[:,2]);return np.stack([(p[:,0]*z*.92/.5+1)*768,(1-p[:,1]*z*.92/.5)*768],1)
def at(k,p):return p*k[5]@E(k).T+[k[3],k[4],k[6]]
def res(k):
    q=proj(at(k,P));h=proj(at(k,hair));m=h[:,1]<150;s=lambda a,b:np.quantile(a,b) if len(a) else 0.
    return np.r_[((q-Q)*W[:,None]).ravel(),1.2*(s(h[:,1],.001)-43),.9*(s(h[m,0],.002)-597),.9*(s(h[m,0],.998)-761)]
best=None
for rx in(.2,.6,1.):
    for ry in(-.4,0,.4):
        r=least_squares(lambda k:res(np.r_[k,.05]),[rx,ry,0,-.06,.44,.2],loss='soft_l1',f_scale=4,x_scale=[.2,.2,.2,.02,.02,.03])
        if best is None or r.cost<best.cost:best=r
k=np.r_[best.x,.05];print('deg',np.degrees(k[:3]).round(1),'t',k[3:].round(4),'miss',res(k).round(1))
p=at(k,v);mk=json.load(open('al-D.json'))['mother'][1:];Rm=trimesh.transformations.euler_matrix(*np.radians(mk[:3]),'sxyz')[:3,:3];w=(p-[mk[3],mk[4],0])@Rm/mk[5]
# depth: keep the sight line, slide until the skull is as deep as the old head's
eye=(np.array([0,0,3.])-[mk[3],mk[4],0])@Rm/mk[5];o=np.load('Hc0.npz')['v'];oc=o[o[:,1]>.42].mean(0);n=w[w[:,1]>.42].mean(0);u=(n-eye)/np.linalg.norm(n-eye);s=(oc-n)@u;w=w+u*s*np.linalg.norm(w-eye,axis=1)[:,None]/np.linalg.norm(n-eye);print('slide',s,'old skull',oc.round(3),'new',(n+u*s).round(3))
np.savez(sys.argv[2],v=w.astype('f4'),f=f,up=1)
