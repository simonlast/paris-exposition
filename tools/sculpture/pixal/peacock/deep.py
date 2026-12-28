"""deep.py in.npz out.npz plate mm x0 y0 x1 y1 lo hi : relief under an overcast sky, where what lies deep is dark. The print's own light and dark between two sizes (pixels), laid on the skin along its normals"""
import sys,numpy as np,cv2,trimesh;from scipy import ndimage as nd
IN,OUT,K=sys.argv[1:4];mm,x0,y0,x1,y1,a,b=map(float,sys.argv[4:11]);z=np.load(IN);v=z['v'].astype(float);F=z['f'];m=trimesh.Trimesh(v,F,process=False);rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);P=np.load('o/cams.npz')[K];O=-np.linalg.inv(P[:,:3])@P[:,3]
im=cv2.imread(__import__('os').environ.get('IM','dl/raw.jpg')).astype('f4').mean(2)/255;M=cv2.GaussianBlur((cv2.imread(f'o/{K}-m.png',0)>127).astype('f4'),(0,0),.8)
l=np.log(im**2.2+.02);g=lambda s:cv2.GaussianBlur(l*M,(0,0),s)/(cv2.GaussianBlur(M,(0,0),s)+1e-3);h=g(a)-g(b);on=M>.6;h=h/np.percentile(np.abs(h[on]),90);h=np.tanh(h);h[~on]=0
q=np.c_[v,np.ones(len(v))]@P.T;x,y=q[:,0]/q[:,2],q[:,1]/q[:,2];n=m.vertex_normals;d=O-v;d/=np.linalg.norm(d,axis=1)[:,None];f=(n*d).sum(1);see=np.clip((f-.1)/.3,0,1);i=np.where(see>0)[0];see[i]*=~rt.intersects_any(v[i]+n[i]*.004+d[i]*.004,d[i])
E=m.edges_unique;c=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)
for _ in range(6):see=.5*see+.5*np.bincount(E.ravel(),see[E[:,::-1]].ravel(),len(v))/c
r=lambda t,p,s:np.clip((t-p)/s,0,1);w=see*r(x,x0,5)*r(-x,-x1,5)*r(y,y0,8)*r(-y,-y1,5)*nd.map_coordinates(cv2.erode(M,np.ones((3,3))),[y,x],order=1)
D=nd.map_coordinates(h,[y,x],order=3)*w
if len(sys.argv)>11: # the far side of the tail, which no photograph shows: the same feathers mirrored in its middle plane (inferred)
    u=np.array([.93,0,-.36]);u/=np.linalg.norm(u);N_=np.array([-u[2],0,u[0]]);T=(y>y0-10)&(v[:,1]>.93)&(v[:,1]<1.98)
    s_=v@N_;t_=v@u;c0=[float(np.median((s_[(np.abs(v[:,1]-a_)<.02)&(see>.5)&(x>x0)&(x<x1)]))) for a_ in(1.1,1.4,1.7)];print('middle',c0)
    mid=np.interp(v[:,1],[1.1,1.4,1.7],MID) if (MID:=eval(sys.argv[11])) else np.interp(v[:,1],[1.1,1.4,1.7],c0)
    p=v-2*((s_-mid)[:,None])*N_;q=np.c_[p,np.ones(len(p))]@P.T;X_,Y_=q[:,0]/q[:,2],q[:,1]/q[:,2];nf=n@N_;far=np.clip((mid-s_)/.03,0,1)*T*np.clip((np.interp(v[:,1],[1.1,1.4,1.7,1.9],[.03,.15,.28,.4])-t_)/.03,0,1)*np.clip(1-see*1.5,0,1)*r(X_,x0,5)*r(-X_,-x1,5)*r(Y_,y0,8)*r(-Y_,-y1,5)*nd.map_coordinates(cv2.erode(M,np.ones((3,3))),[Y_,X_],order=1);D=D+nd.map_coordinates(h,[Y_,X_],order=3)*far;print('far side',int((far>.3).sum()))
np.savez(OUT,v=v+n*(D*mm/1000)[:,None],f=F)
