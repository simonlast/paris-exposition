"""Four photographs of the bronze, each re-aimed at the figure and cut out, with one set of axes: straight in front of the 1937 camera."""
import json,cv2,numpy as np,sys
E='/mnt/project-files/sculpture/guenot-evidence/';C=json.load(open(E+'cameras.json'));N=1536
B='--block' in sys.argv;cen=np.array([-.135,-.215 if B else -.16,.29]);L=2.36 if B else 2.24  # middle and size of the box
def unit(a):return a/np.linalg.norm(a)
def view(name,gain):
    c=C[name];K,R,t=(np.array(c[k],float) for k in 'KRt');im=cv2.imread(E+c['image'],0).astype('f4')/255;m=cv2.imread('/home/user/w/new/pixal/mask37.png' if name=='m1937' else E+c['mask'],0);fine=None
    if name!='m1937':
        s_=max(1.5,.012*c['K'][0][0]/np.linalg.norm(cen-(-np.array(c['R'],float).T@np.array(c['t'],float))));m=np.where((cv2.GaussianBlur((m==255).astype('f4'),(0,0),s_)>.5)&(m!=128),255,np.where(m==128,128,0)).astype('u1')
    if name=='m1937' and '--block' in sys.argv: a=cv2.imread('/home/user/w/m/A.png',-1)[...,3];bl=np.zeros_like(m);bl[1340:]=1;m=np.where((bl>0)&(a>128),255,m) # her block, so that the feet have a floor
    if c['mirrored']: # turn the mirror picture round again
        W=im.shape[1];im,m=im[:,::-1].copy(),m[:,::-1].copy();S=np.diag([-1,1,1.]);R,t=S@R,S@t;K=K.copy();K[0,2]=W-1-K[0,2]
    o=-R.T@t;assert np.linalg.det(R)>0
    f=unit(cen-o);r=unit(np.cross(f,[0,1,0]));u=np.cross(r,f)
    if name=='m1937': f=unit(f*[1,0,1]);r=unit(np.cross(f,[0,1,0]));u=np.array([0,1.,0])
    Q=np.stack([r,-u,f]);d=(cen-o)@f;F=N/L*d;p=Q@(cen-o);k=np.array([[F,0,N/2-F*p[0]/p[2]],[0,F,N/2-F*p[1]/p[2]],[0,0,1]])
    G=k@Q@R.T@np.linalg.inv(K);w=lambda a,b,i=cv2.INTER_CUBIC:cv2.warpPerspective(a,G,(N,N),flags=i,borderValue=b)
    on=cv2.GaussianBlur(w((m==255).astype('f4'),0,cv2.INTER_LINEAR),(0,0),1.2);un=w((m==128).astype('f4'),1,cv2.INTER_LINEAR)>.3
    g=w(im,0).clip(0,1);
    if gain: # dark modern pictures: bring them to the tone of the 1937 print
        s=g[on>.9];lo,hi=np.percentile(s,[1,99]);g=((g-lo)/(hi-lo)).clip(0,1);g=cv2.GaussianBlur(g,(0,0),gain)
    g=g if name=='m1937' else .02+.9*g**1.2;g*=np.clip(on*1.0,0,1);P=k@Q@np.hstack([np.eye(3),-o[:,None]])
    print(name,'dist',round(d,2),'az',np.degrees(np.arctan2(-f[0],-f[2])).round(1),'down',np.degrees(-np.arcsin(f[1])).round(1));return (g*255).round().astype('u1'),~un,P,np.stack([r,u,-f])
def fill(v,mesh):
    """what the photograph hides, taken from the shape of the round before, so that no view shows half a figure"""
    import fitmask as F;z=np.load(mesh);f=z['f'];f=f[:,::-1].copy() if F.trimesh.Trimesh(z['v'],f,process=False).volume<0 else f;g,h=F.clay(z['v'].astype(float),f,v[2],(0,0,N,N),.5);g=cv2.resize(np.where(h,g,0).astype('u1'),(N,N),interpolation=cv2.INTER_CUBIC);h=cv2.resize(h.astype('u1'),(N,N))>0
    un=~v[1];s=v[0][(v[0]>8)&~un];b=g[h];g=((g.astype(float)-b.mean())/b.std()*s.std()+s.mean()).clip(20,255)*h;a=v[0].copy();a[un]=np.where(h,g,0)[un].astype('u1');return a,v[1],v[2],v[3]
names=sys.argv[2].split(',');V=[view(n,{'m1937':0,'side':1.5,'front':2,'back':3}[n]) for n in names]
if len(sys.argv)>3 and sys.argv[3][0]!='-': V=[fill(v,sys.argv[3]) for v in V]
A=V[0][3];w=[{'m1937':1,'side':1,'front':1,'back':.5}[n] for n in names]
np.savez(sys.argv[1],im=np.stack([np.repeat(v[0][...,None],3,-1) for v in V]),ok=np.stack([v[1] for v in V]),P=np.stack([v[2] for v in V]),A=A,centre=cen,side=L,w=np.array(w,float))
z=np.load(E+'volumes/k1.npz');q=z['v'][::60];o=[]
for v in V:
    a=cv2.cvtColor(v[0],8);a[~v[1],0]=np.minimum(255,a[~v[1],0].astype(int)+60);p=np.c_[q,np.ones(len(q))]@v[2].T;p=p[:,:2]/p[:,2:]
    for x,y in p:cv2.circle(a,(int(x),int(y)),1,(0,0,255),-1)
    o.append(cv2.resize(a,(768,768)))
cv2.imwrite('/tmp/views.jpg',np.hstack(o))
