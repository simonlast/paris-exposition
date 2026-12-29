"""bark.py in.npz out.npz : cuts read by grooves.py laid on the trunk through the plate's camera; the sides the plate hides continue the same cuts (inferred); paleness per point"""
import sys,numpy as np,trimesh,cv2,scipy.sparse as ss
from scipy import ndimage as nd
from scipy.spatial import cKDTree as KD
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
G=np.load('o/grooves.npz');K,X0,Y0=int(G['K']),int(G['X0']),int(G['Y0']);D=G['d']<.1
# the plate's yellow blot hides y 846-879: cuts above and below are joined; the ring of the knot is closed
a,b=int((845-Y0)*K),int((880-Y0)*K);I=D.astype('u1').copy()
xs=lambda r:np.unique(np.round(np.where(D[r-4:r+5].any(0))[0]/12.).astype(int))*12
up,dn=xs(a-6),xs(b+6)
for u in up:
    t=dn[np.argmin(abs(dn-u))]
    pts=np.array([[u+(t-u)*q+5*np.sin(q*7+u),a-8+(b+16-a)*q] for q in np.linspace(0,1,24)]);cv2.polylines(I,[pts.astype('int32')],False,1,1)
cv2.ellipse(I,(int((746.6-X0)*K),int((780.5-Y0)*K)),(int(13.1*K),int(12.2*K)),0,0,360,1,1)
d=nd.gaussian_filter(nd.distance_transform_edt(1-I)/K,1.6)
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f'];c=v[f].mean(1);HF=np.load('o/her.npz');her=lambda p:nd.map_coordinates(HF['d'].astype('f4'),((p-HF['lo'])/HF['h']).T,order=1,mode='nearest');tr=her(c)>.004
v,f=trimesh.remesh.subdivide(v,f,face_index=np.where(tr)[0])[:2];m=trimesh.Trimesh(v,f,process=False);v,f=np.array(m.vertices),np.array(m.faces);n=np.array(m.vertex_normals);N=len(v);x,y,w=v.T
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
P=np.load('o/cams.npz')['A47966S'];q=np.c_[v,np.ones(N)]@P.T;px,py=q[:,0]/q[:,2],q[:,1]/q[:,2];O=-np.linalg.inv(P[:,:3])@P[:,3];see=((O-v)*n).sum(1)/np.linalg.norm(O-v,axis=1)
# arc round the stem, measured on its section at breast height, from the plate's right rim onwards
C=np.array([-1.452,7.462]);th=np.degrees(np.arctan2(w-C[1],x-C[0]));k=(abs(y-1.0)<.05)&(np.hypot(x+1.452,w-7.462)<.2);T=np.arange(-180,181,3.);R=np.array([np.hypot(x[k]-C[0],w[k]-C[1])[abs((th[k]-t+180)%360-180)<4].max(initial=.17) for t in T]);R=nd.gaussian_filter1d(R,1.5)
XY=np.c_[R*np.cos(np.radians(T)),R*np.sin(np.radians(T))];arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(XY,axis=0),axis=1))]
rim=T[(T>40)&(T<130)][np.argmin([abs(np.median(px[k&(abs(th-t)<2)])-761) for t in T[(T>40)&(T<130)]])];s=np.interp(rim,T,arc)-np.interp(th,T,arc);print('rim',rim,'arc to the front',s.max())
side=(px>729)&(px<762.3)&(see>.33)&(w>7.40)&(x>-1.60);pm=np.median(np.diff(np.sort(py)))
mpx=.00475;L=28*mpx;i=np.floor(np.abs(s)/L).astype(int);r=np.abs(s)/L-i
fx=np.where(i%2==0,733+r*28,761-r*28);h=(765-py)+155*np.array([.37,.81,.13,.55,.92,.28,.66,.05,.45,.75])[i%10];h=np.abs((h+155*20)%310-155);fy=765-h
cx_,cy_=fx,fy;fx=np.where(side,px,fx);fy=np.where(side,py,fy)
from skimage.measure import label,regionprops
l_=label(D,connectivity=2);I2=np.zeros_like(I)
for r_ in regionprops(l_):
    if r_.area>=22*K:I2[l_==r_.label]=1
d2=nd.gaussian_filter(nd.distance_transform_edt(1-I2)/K,1.6);dd=np.where(side,nd.map_coordinates(d.astype('f4'),[(fy-Y0)*K,(fx-X0)*K],order=1,mode='nearest'),nd.map_coordinates(d2.astype('f4'),[(fy-Y0)*K,(fx-X0)*K],order=1,mode='nearest'))#('f4'),[(fy-Y0)*K,(fx-X0)*K],order=1,mode='nearest')
dd=np.where(side&(px>743)&(py<585),np.minimum(dd,nd.map_coordinates(d2.astype('f4'),[(cy_-Y0)*K,(cx_-X0)*K],order=1,mode='nearest')),dd)
seam=np.where(side,99,np.minimum(r,1-r)*28+.9*np.sin(y*19+i*2)+.5*np.sin(y*47+i));dd=np.minimum(dd,np.abs(seam))
def region():
    g=sm((her(v)-.004)/.014)                    # everything but her
    g*=sm((y-.0)/.05)*(1-sm((y-1.83)/.06)*.6);return g
g=region()
for _ in range(15):g=.5*g+.5*(A@g)
wd=nd.map_coordinates(nd.gaussian_filter(np.random.default_rng(4).normal(size=(200,40)),(9,2))*8,[(y+.2)*85,s*40+8],order=1,mode='wrap');wd=np.clip(.60+.22*wd,.38,.95)
cut=np.exp(-np.abs(dd/wd)**1.6)*(.55+.6*(wd-.38)/.57);bulge=1-np.exp(-(dd/3.2)**2)
ring=np.hypot((px-746.6)/13.1,(py-780.5)/12.2);kn=np.where(side,np.exp(-((ring-1.13)/.10)**2),0)
hh=(-.0062*cut+.0014*bulge+.003*kn)*g
nn=n.copy()
for _ in range(60):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];v=v+nn*hh[:,None]
for _ in range(1):v=v+(A@v-v)*(.2*g)[:,None]
n=np.array(trimesh.Trimesh(v,f,process=False).vertex_normals);u=v.copy();c=0*x
for i_ in range(1,241):
    u=A@u
    if i_ in(10,60,240):qq=((v-u)*n).sum(1);b_=g<.5;c+=np.where(b_,np.tanh(qq/(2.2*np.std(qq[b_&(y>1.5)]))),np.tanh(qq/(2*np.std(qq[~b_]))))*{10:.4,60:.35,240:.25}[i_]
t=(1+c*(.10-.02*g)-.10*cut*g).clip(.55,1.1)
np.savez(sys.argv[2],v=v,f=f,t=t.astype('f4'));print(N,g.mean())
