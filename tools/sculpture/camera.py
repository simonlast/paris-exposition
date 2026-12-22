"""camera.py solid.npz cut.png camera.npy -- where the photographer stood, in the mesh's own frame.

Turns, tips and scales the shape until its outline covers the cut-out it was made from.
"""
import sys,numpy as np,cv2
from scipy.optimize import minimize
import trimesh
d=np.load(sys.argv[1]);v=d['v'].astype(float);f=d['f'];v=np.array(trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),250000,seed=0)[0])
A=cv2.imread(sys.argv[2],-1)[...,3]>127;S=256/1536;M=cv2.resize(A.astype('u1'),(256,256),interpolation=cv2.INTER_AREA)>0
ed=cv2.distanceTransform((~M).astype('u1'),2,5)-cv2.distanceTransform(M.astype('u1'),2,5)
def proj(p,v):
    y,t,D,s,cx,cy=p;c,q=np.cos(y),np.sin(y);x=v[:,0]*c-v[:,2]*q;z=v[:,0]*q+v[:,2]*c;Y=v[:,1]*np.cos(t)-z*np.sin(t);z=v[:,1]*np.sin(t)+z*np.cos(t);w=s*D/(D-z);return cx+x*w,cy-Y*w,z
def cost(p):
    x,y,_=proj(p,v);i=np.round(x).astype(int);j=np.round(y).astype(int);ok=(i>=0)&(i<256)&(j>=0)&(j<256);m=np.zeros((256,256),'u1');m[j[ok],i[ok]]=1;m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3)))>0
    return (m^M).sum()/M.sum()+(~ok).mean()
if __name__=='__main__':
    ys,xs=np.nonzero(M);H=np.ptp(v[:,1]);s=np.ptp(ys)/H;best=[]
    for y in np.radians(np.arange(-180,180,10)):
        p=[y,.03,4.,s,(xs.min()+xs.max())/2,(ys.min()+ys.max())/2+(v[:,1].max()+v[:,1].min())/2*s]
        x,_,_=proj(p,v);p[4]+=(xs.min()+xs.max())/2-(x.min()+x.max())/2;best.append((cost(p),p))
    best.sort(key=lambda q:q[0]);print([(round(c,3),round(np.degrees(p[0]))) for c,p in best[:5]])
    R=[]
    for c,p in best[:3]:
        r=minimize(cost,p,method='Nelder-Mead',options=dict(initial_simplex=np.array([p]+[np.array(p)+np.eye(6)[k]*[.15,.06,1.,3,3,3][k] for k in range(6)]),maxiter=300));R.append((r.fun,r.x))
    R.sort(key=lambda q:q[0]);print(R[0][0],R[0][1].round(4),np.degrees(R[0][1][0]));np.save(sys.argv[3],R[0][1])
