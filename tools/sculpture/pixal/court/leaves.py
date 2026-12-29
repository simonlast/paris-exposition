"""leaves.py in.npz out.npz : the vine and the bundle in the side photograph's own detail. All in the shade there, so dark lies deep and pale stands out"""
import sys,numpy as np,cv2,trimesh,scipy.sparse as ss
from scipy import ndimage as nd
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f'];m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);C=np.load('o/cams.npz')['A47983'];M=np.linalg.inv(C[:,:3]);O=-M@C[:,3]
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));x,y,w=v.T
im=cv2.GaussianBlur(cv2.imread('dl/A47983.jpg').astype('f4').mean(2),(0,0),1.0);mk=(cv2.erode(cv2.imread('o/A47983-m.png',0),np.ones((5,5)))>127).astype('f4')
g=np.log(im+12);b=lambda s:cv2.GaussianBlur(g*mk,(0,0),s)/np.maximum(cv2.GaussianBlur(mk,(0,0),s),1e-3);d=(g-b(7))*mk;k=mk>0;d=np.tanh(d/(1.6*d[k].std()));g2=cv2.GaussianBlur(g*mk,(0,0),2.2)/np.maximum(cv2.GaussianBlur(mk,(0,0),2.2),1e-3);e2=(g2-b(13))*mk;e2=np.tanh(1.3*e2/e2[k].std());d0=d;d=.45*d+.9*e2 # clusters first, leaves on them
q=np.c_[v,np.ones(len(v))]@C.T;uv=q[:,:2]/q[:,2:];h=nd.map_coordinates(d,[uv[:,1],uv[:,0]],order=1)
h0=nd.map_coordinates(d0,[uv[:,1],uv[:,0]],order=1);e=O-v;e/=np.linalg.norm(e,axis=1)[:,None];c=(n*e).sum(1);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);see=~I.intersects_any(v+n*3e-3+e*3e-3,e)
vine=sm((-x-.165)/.025)*sm((-w-.03)/.03)*sm((1.74-y)/.04)*sm((y-.12)/.02);bun=sm((-x-.07)/.03)*sm((y-1.72)/.04)
H=np.load('o/hand.npz')['v'];from scipy.spatial import cKDTree as KD;far=sm((KD(H).query(v)[0]-.008)/.012);arm=np.sqrt((x+.175)**2+(w-.005)**2);far*=1-sm((.085-arm)/.03)*sm((1.76-y)/.03)*sm((y-1.36)/.03)
W=(vine+bun).clip(0,1)*far*sm((c-.12)/.3)*see
E=m.edges_unique;N=len(v);A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
nn=n.copy()
for _ in range(25):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];t=h*W
for _ in range(3):t=.5*t+.5*(A@t)
v=v+nn*(t*.0145)[:,None]
for _ in range(3):v=v+(A@v-v)*(.5*W)[:,None]
n=np.array(trimesh.Trimesh(v,f,process=False).vertex_normals);u=v.copy();c=0
for k in range(1,241): # hollows darker, crests paler, at a leaf's size and at a finger's
    u=A@u
    if k in(30,240):q=((v-u)*n).sum(1);c=c+np.tanh(q/(2*np.std(q[W>.5])))*.5
t=(1-.10*W+c*.10+.11*h0*W).clip(.45,1.1)
J=np.load('o/laid.npz')['x'];from scipy.spatial.transform import Rotation as Ro;q=Ro.from_rotvec(J[:3]).inv().apply(v-J[3:6])/J[6]+[0,.648,.08];hair=sm((.076+.8*np.maximum(q[:,1]-.70,-.03)+2.2*np.maximum(q[:,1]-.752,0)-q[:,2])/.01)*sm((q[:,1]-.60)/.02)*sm((.12-np.abs(q[:,0]))/.01);t=t-.13*hair+c*.22*hair # hair darker than the face, as in both photographs
for _ in range(2):t=.5*t+.5*(A@t)
np.savez(sys.argv[2],v=v,f=f,t=t.astype('f4'));print('moved',(W>.3).sum())
