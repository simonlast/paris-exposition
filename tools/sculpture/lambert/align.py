"""Child cut-out and mother cut-out in one frame (A.png, 1536), then pose of each mesh in the shared photograph."""
import cv2,numpy as np,trimesh,json,sys
from scipy.optimize import minimize
M=np.load('M.npy')  # bl1 -> A
chk=cv2.imread('kidcut-check.png');W=chk.shape[1]//2;r=chk[:,W:];mk=~((r[...,0]>240)&(r[...,1]<16)&(r[...,2]>240));mk=cv2.morphologyEx(mk.astype('u1'),cv2.MORPH_OPEN,np.ones((3,3)))
y,x=np.where(mk>0);x0,x1,y0,y1=x.min(),x.max()+1,y.min(),y.max()+1;s=1536*.92/max(x1-x0,y1-y0)
K=np.array([[s,0,768-s*(x0+x1)/2],[0,s,768-s*(y0+y1)/2],[0,0,1]])   # kid crop -> C
B=np.array([[1,0,480],[0,1,1361],[0,0,1.]])                           # kid crop -> bs
H=np.diag([.5,.5,1]);T=np.vstack([M,[0,0,1]])@H@B@np.linalg.inv(K);print('C->A',T.round(3))
ca=cv2.warpAffine(cv2.imread('C.png',-1)[...,3],T[:2],(1536,1536),flags=cv2.INTER_AREA)
ma=cv2.imread('B.png',-1)[...,3]
N=384;sm=lambda a:cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA)/255.
D=float(sys.argv[4]) if len(sys.argv)>4 else 4.5
u,w=np.meshgrid((np.arange(N)+.5)/N*2-1,1-(np.arange(N)+.5)/N*2)
def fit(path,mask,start):
    d=np.load(path);v=d['v'].astype(float);
    if 'up' not in d:v=np.stack([v[:,0],v[:,2],-v[:,1]],1)
    c=(v.min(0)+v.max(0))/2;v=(v-c)/np.ptp(v[:,1]);I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,d['f'],process=False),scale_to_box=False)
    t=sm(mask);g=1/ (1/.92) # frame half height
    ray=np.stack([u.ravel()*.5/.92/D,w.ravel()*.5/.92/D,-np.ones(N*N)],1)
    def sil(k):
        R=trimesh.transformations.euler_matrix(*np.radians(k[:3]),'sxyz')[:3,:3];o=(np.array([0,0,D])-[k[3],k[4],0])/k[5]@R;q=ray@R
        return I.intersects_any(np.tile(o,(len(q),1)),q/np.linalg.norm(q,axis=1,keepdims=True)).reshape(N,N).astype(float)
    t2=cv2.GaussianBlur(t,(0,0),2)
    def cost(k):a=cv2.GaussianBlur(sil(k),(0,0),2);return abs(a-t2).sum()/t2.sum()+1e-5*np.sum(np.square(k[:3]))
    k=np.array(start,float)
    for _ in range(2):
        S=np.vstack([k,k+np.diag([6,8,4,.03,.03,.04])]);k=minimize(cost,k,method='Nelder-Mead',options=dict(initial_simplex=S,maxiter=260,xatol=1e-3,fatol=1e-5)).x
    a=sil(k)>.5;b=t>.5;print(path,k.round(3),'overlap',round((a&b).sum()/(a|b).sum(),4),flush=True);return k,a,b
o={}
for n,p,m in(('child',sys.argv[2],ca),('mother',sys.argv[1],ma)):
    if p=='-':continue
    y,x=np.where(m>127);hh=(y.max()-y.min())/1536/.92;cx=((x.max()+x.min())/2/768-1)*.5/.92;cy=(1-(y.max()+y.min())/2/768)*.5/.92
    turn=180 if n=='child' else 0;turn=0
    k,a,b=fit(p,m,[0,float(sys.argv[3]) if n=='child' else 0,0,cx,cy,hh]);o[n]=[p,*k.tolist()];cv2.imwrite(n+'-fit.png',np.dstack([a*255,b*0,b*255]).astype('u1'))
json.dump(o,open(f'align-{D}.json','w'))
