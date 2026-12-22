"""spin.py part.npz cut.png out.npz sheet.jpg [n] -- which way round is it? try every rotation against the cut-out's own outline, keep the best few, and compare the shading too"""
import sys,cv2,numpy as np,trimesh
from scipy.spatial.transform import Rotation as Ro
from scipy.optimize import minimize
part,cut,out,sheet=sys.argv[1:5];pick=int(sys.argv[5]) if len(sys.argv)>5 else 0
d=np.load(part);v=d['v'].astype(float);v=np.stack([v[:,0],v[:,2],-v[:,1]],1) if 'up' not in d else v;f=d['f'];v=v-(v.min(0)+v.max(0))/2;v/=np.linalg.norm(v,axis=1).max()*2
m=trimesh.Trimesh(v,f,process=False);fn=m.face_normals;I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
c=cv2.imread(cut,-1);N=96;A=lambda a,n:cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)
def shot(R,k,n):
    # orthographic: image centre k[0:2], half-size k[2]
    y,x=np.mgrid[:n,:n];x=((x+.5)/n*2-1)*k[2]+k[0];y=(1-(y+.5)/n*2)*k[2]+k[1];o=np.stack([x.ravel(),y.ravel(),np.full(n*n,3.)],1);M=R.as_matrix();loc,ri,ti=I.intersects_location(o@M,np.tile(np.array([0,0,-1.])@M,(n*n,1)),multiple_hits=False)
    s=np.zeros(n*n);g=np.zeros(n*n);s[ri]=1;nn=fn[ti]@M.T;nn*=np.sign(nn[:,2:]);g[ri]=.35+.65*np.clip(nn@np.array([-.45,.6,.66]),0,1);return s.reshape(n,n),g.reshape(n,n)
t=A(c[...,3],N)/255.;im=A(c[...,0],N)/255.*t;yy,xx=np.where(t>.5);bw=np.ptp(xx)+1;bh=np.ptp(yy)+1
vs=v[::max(1,len(v)//4000)]
def frame(R):
    q=R.apply(vs);lo,hi=q.min(0),q.max(0);sc=max((hi[0]-lo[0])/bw,(hi[1]-lo[1])/bh)*N/2;cx=(lo[0]+hi[0])/2-((xx.min()+xx.max()+1)/N-1)*sc;cy=(lo[1]+hi[1])/2-(1-(yy.min()+yy.max()+1)/N)*sc;return [cx,cy,sc]
def score(R,k=None,n=N):
    k=frame(R) if k is None else k;s,g=shot(R,k,N);iou=1-np.minimum(s,t).sum()/np.maximum(s,t).sum();b=(s>.5)&(t>.5)
    hp=lambda a:a-cv2.GaussianBlur(a,(0,0),6);cc=np.corrcoef(hp(g)[b],hp(im)[b])[0,1] if b.sum()>50 else 0;return iou-.25*cc,iou,cc
Rs=Ro.random(700,random_state=1);sc=np.array([score(R)[0] for R in Rs]);o=np.argsort(sc)[:10];res=[]
for i in o:
    q0=Rs[i];x=minimize(lambda z:score(Ro.from_rotvec(z)*q0)[0],np.zeros(3),method='Nelder-Mead',options=dict(initial_simplex=np.vstack([np.zeros(3),np.eye(3)*.25]),maxiter=70)).x;R=Ro.from_rotvec(x)*q0;res.append((score(R),R))
res.sort(key=lambda r:r[0][0]);un=[]
for r in res:
    if all((r[1]*u[1].inv()).magnitude()>.35 for u in un):un.append(r)
tiles=[cv2.resize((c[...,:3]*(c[...,3:]/255.)).astype('u1'),(380,380))]
for r in un[:5]:
    s,g=shot(r[1],frame(r[1]),380);tiles.append(cv2.cvtColor((g*255).astype('u1'),8));print([round(float(z),3) for z in r[0]])
cv2.imwrite(sheet,np.hstack(tiles));R=un[pick][1];np.savez(out,v=R.apply(v).astype('f4'),f=f,up=1,frame=frame(R),half=c.shape[0]/2)
