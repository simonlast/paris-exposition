"""back.py body.npz out.npz : the shape model left a flat panel with a shelf across her back, which no photograph shows. The skin is carried across it from the sound edges, with a shallow furrow for the spine (inferred, plain)"""
import sys,numpy as np,cv2,trimesh,scipy.sparse as ss,scipy.sparse.linalg as sl
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'];N=trimesh.Trimesh(V,F,process=False).vertex_normals
a=np.radians(222);D=np.array([np.sin(a),0,-np.cos(a)]);R=np.array([-D[2],0,D[0]]);u,w,d=V@R,V[:,1],V@D;h=.004;u0,y0=u.min(),1.20;W,H=int(np.ptp(u)/h)+2,int(.75/h)
k=(w>y0)&(w<y0+H*h-h)&(N@D>.15);I=np.full((H,W),-9.);i,j=((w[k]-y0)/h).astype(int),((u[k]-u0)/h).astype(int);np.maximum.at(I,(i,j),d[k]);ok=I>-9;g0=lambda a:cv2.GaussianBlur(a.astype('f8'),(0,0),2.);I=np.where(ok,g0(np.where(ok,I,0))/np.maximum(g0(ok),1e-6),I)
if len(sys.argv)>3:
    J=np.where(ok,I,np.nan);J=(J-np.nanmin(J))/(np.nanmax(J)-np.nanmin(J));gy,gx=np.gradient(np.where(ok,I,0)/h);S=np.clip(140+90*(gx*.5+gy*.8),0,255)*ok;S=cv2.resize(np.flipud(S).astype('u1').copy(),None,fx=5,fy=5)
    for q in np.arange(-.3,.31,.1):cv2.putText(S,f'{q:.1f}',(int((q-u0)/h*5),12),0,.4,255)
    for q in np.arange(1.2,1.95,.05):cv2.putText(S,f'{q:.2f}',(0,int((H-(q-y0)/h)*5)),0,.4,255)
    cv2.imwrite(sys.argv[3],S)
poly=np.array(eval(open('back.txt').read()));m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.round((poly-[u0,y0])/h).astype('i4')],1);m=(m>0)|~ok&(cv2.dilate(m,np.ones((3,3)))>0)
n=H*W;id_=np.arange(n).reshape(H,W);e=np.concatenate([np.c_[id_[:,1:].ravel(),id_[:,:-1].ravel()],np.c_[id_[1:].ravel(),id_[:-1].ravel()]]);A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();L=ss.diags(np.asarray(A.sum(1)).ravel())-A
B=(L@L+.002*L).tocsr();f=m.ravel();G=np.where(ok,I,0).ravel();x=G.copy();x[f]=sl.spsolve(B[f][:,f].tocsc(),-B[f][:,~f]@G[~f]);T=x.reshape(H,W)
U,Y=np.meshgrid(u0+(np.arange(W)+.5)*h,y0+(np.arange(H)+.5)*h);soft=np.clip(cv2.distanceTransform(m.astype('u1'),2,5)*h/.05,0,1);us=float(open('spine.txt').read()) if __import__('os').path.exists('spine.txt') else poly[:,0].mean()
T=T-.006*np.exp(-((U-us)/.026)**2)*soft
from scipy.ndimage import map_coordinates as mc;at=[(w-y0)/h-.5,(u-u0)/h-.5];q=mc(T,at,order=1,mode='nearest');s=mc(cv2.GaussianBlur(m.astype('f4'),(0,0),3.),at,order=1,mode='nearest')
g=(w>y0)&(w<y0+H*h-h)&(N@D>-.3)&(s>0)&(np.abs(q-d)<.09);V[g]+=((q-d)*s)[g][:,None]*D
ed=trimesh.Trimesh(V,F,process=False).edges_unique;M=ss.coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(V),)*2).tocsr();M=ss.diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M;c=np.where(g|((N@D>0)&(s>0)),sm(s*(1-s)*4),0)[:,None];c=np.maximum(c,np.where(g,sm(s*2),0)[:,None]*.5)
for _ in range(60):V=V+(M@V-V)*c*.6
np.savez(sys.argv[2],v=V,f=F);print('moved',g.sum(),'by at most cm',np.abs((q-d)*s)[g].max()*100)
