"""outer.py in.npz out.npz cells soft : one closed surface from everything that can be seen of a shell from outside."""
import sys;sys.path.insert(0,'/home/user/py')
import numpy as np,trimesh
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from rl import Scan,ortho
d=np.load(sys.argv[1]);V,F=d['v'].astype(float),d['f'];cells=int(sys.argv[3]);k=int(sys.argv[4]) if len(sys.argv)>4 else 16
S_=int(sys.argv[5]) if len(sys.argv)>5 else 4;sc=Scan(V,F);lo,hi=V.min(0),V.max(0);c=(lo+hi)/2;h=(hi-lo).max()/cells;half=(hi-lo).max()*.53
n=70;i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);az=np.pi*(1+5**.5)*i;P=[];N=[]
for a,p in zip(az,ph):
    o,q,R=ortho(np.degrees(a),90-np.degrees(p),c,half,int(half*2/h/1.1));t,B,X=sc.cast(o,q);s=t>=0;fn=sc.m.face_normals[t[s]];fn=fn*-np.sign((fn*q[s]).sum(1))[:,None];g=(fn*-q[s]).sum(1)>.25;P.append(X[s][g]);N.append(fn[g])
P=np.vstack(P);N=np.vstack(N);key=np.round(P/(h*.6)).astype(np.int64);_,u=np.unique(key[:,0]*73856093^key[:,1]*19349663^key[:,2]*83492791,return_index=True);P,N=P[u],N[u];print('seen',len(P),flush=True)
g=((hi-lo)/h).astype(int)+20;org=lo-10*h;G=np.zeros(g,bool);G[tuple(((P-org)/h).astype(int).T)]=1
W=nd.binary_dilation(G,nd.generate_binary_structure(3,3),iterations=S_);B_=12;W[:,:B_]=1;L,_=nd.label(~W);out=L==L[0,-1,0];out=nd.binary_dilation(out,nd.generate_binary_structure(3,3),iterations=S_)&~G;occ=~out;occ[:,:11]=0;print('solid',occ.mean().round(3),flush=True)
ins=nd.binary_erosion(occ,iterations=S_+1)[tuple(((P-org)/h).astype(int).T)];P,N=P[~ins],N[~ins];print('kept',len(P));near=nd.binary_dilation(occ,iterations=5)&~nd.binary_erosion(occ,iterations=5);j=np.argwhere(near);q=org+(j+.5)*h;dd,ii=cKDTree(P).query(q,k=k,workers=-1)
r=dd[:,-1:]+1e-9;w=np.exp(-(dd/(r*.7))**2)*np.clip((N[ii]*N[ii[:,:1]]).sum(2),.02,1);sd=(((q[:,None]-P[ii])*N[ii]).sum(2)*w).sum(1)/w.sum(1);far=dd[:,0]>3*h;sd=np.where(far|(np.sign(sd)!=np.where(occ[near],-1,1))&(dd[:,0]>1.8*h),np.where(occ[near],-1,1)*dd[:,0],sd)
D=np.where(occ,-6*h,6*h).astype('f4');D[near]=np.clip(sd,-6*h,6*h);D=nd.gaussian_filter(D,1.1);v,f,nn,_=marching_cubes(D,0.,gradient_direction='ascent');v=org+(v+.5)*h
m=trimesh.Trimesh(v,f,process=False);K=m.split(only_watertight=False);m=max(K,key=lambda q:len(q.faces))
f=m.faces if m.volume>0 else m.faces[:,::-1];m=trimesh.Trimesh(m.vertices,f,process=False)
np.savez(sys.argv[2],v=m.vertices.astype('f4'),f=m.faces,n=np.asarray(m.vertex_normals).astype('f4'),up=1);print('pieces',len(K),len(m.faces),m.is_watertight)
