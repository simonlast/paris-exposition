"""foot.py body.npz out.npz : her bare right foot (footdata.py) under the hem, on the place read in A45591S; the hem closed to the ground, the train behind drawn together. Toes are inferred: the print shows the foot's length and slope, and small marks at its tip"""
import sys,numpy as np,trimesh,igl,manifold3d as m3;from scipy import ndimage as nd;from skimage.measure import marching_cubes;from scipy.spatial import cKDTree
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'].astype('i4');Q=np.load('o/foot.npz')
h=.002;lo=np.array([-.46,-.03,-.46]);n=np.array([415,275,425]);ax=[lo[i]+np.arange(n[i])*h for i in range(3)];X,Y,Z=[a.astype('f4') for a in np.meshgrid(*ax,indexing='ij')]
def field(v,f):
    b=np.zeros(n,bool)
    for i in range(0,n[0],52):
        s=np.s_[i:i+52];g=np.stack([X[s],Y[s],Z[s]],-1).reshape(-1,3).astype(float);b[s]=(np.abs(igl.fast_winding_number(np.asfortranarray(v),np.asfortranarray(f),np.asfortranarray(g)))>.5).reshape(X[s].shape)
    D=((nd.distance_transform_edt(~b)-nd.distance_transform_edt(b))*h).astype('f4');k=np.where(np.abs(D.ravel())<.007)[0];d=igl.point_mesh_squared_distance(np.c_[X.ravel()[k],Y.ravel()[k],Z.ravel()[k]].astype(float),np.asfortranarray(v),np.asfortranarray(f.astype('i8')))[0];D.ravel()[k]=np.sqrt(d)*np.sign(D.ravel()[k]);return D
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
import os
G=.016;c='/tmp/foot-'+os.path.basename(sys.argv[1])+'.npy'
if not os.path.exists(c):np.save(c,field(V,F))
D=np.load(c)
# hem and train: what lies closer than a hand is one cloth, down to the ground
def close(D,r): # at half the fineness, the floor carried on below
    d=np.pad(D[::2,::2,::2],((30,30),(60,0),(30,30)),mode='edge');H=2*h;e=(nd.distance_transform_edt(d>0)*H).astype('f4');o=(r-nd.distance_transform_edt(e<r)*H).astype('f4')[30:-30,60:,30:-30];o=np.repeat(np.repeat(np.repeat(o,2,0),2,1),2,2)[:n[0],:n[1],:n[2]];return nd.gaussian_filter(o,1.5)
low=np.concatenate([np.repeat(D[:,[int((G+.012-lo[1])/h)]],int((G+.012-lo[1])/h),1),D[:,int((G+.012-lo[1])/h):]],1);D=low # the hem goes straight down
a=nd.gaussian_filter(close(D,.15),4);w=sm((-X-.02+.25*(Z+.1))/.09)*sm((.36-Y)/.12);a2=nd.gaussian_filter(close(D,.035),1.);D=D*(1-w)+np.minimum(D,a+.002)*w;lw=w*sm((.17-Y)/.08);D=D*(1-lw)+nd.gaussian_filter(D,7)*lw;D=su(D,np.where(Y<.12,a2+.0015,.1)+.05*sm((Y-.06)/.05),.004)
# foot
L=.288;t=np.radians(9);v=Q['v']*L;v=np.c_[v[:,0]*np.cos(t)+v[:,2]*1.2*np.sin(t),v[:,1]*1.35,-v[:,0]*np.sin(t)+v[:,2]*1.2*np.cos(t)] ;v=v+[.291,G,-.098];f=Q['f'].astype('i4')
tm=trimesh.Trimesh(v,f,process=False);cap=v[:,1]>.0;Df=field(v,f)
Df=nd.gaussian_filter(Df,1.6);near=sm((X-.06)/.05)*sm((.05-Z)/.04)*sm((Z+.24)/.03)*sm((.19-Y)/.05)
C=D+.012*sm((X-.06)/.08)*near+.085*sm((X-.155)/.11)*near;C=nd.gaussian_filter(C,3.5);D=D*(1-near)+C*near # the cloth clings to the instep and ends there
D=su(D,np.where(Y<.115,Df,.1)+.02*sm((Y-.085)/.03),.030);D=np.maximum(D,G-Y);D=nd.gaussian_filter(D,.8)
cut=.40;v2,f2,_,_=marching_cubes(np.pad(D,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));new=M(m.vertices,m.faces);her=M(V,F);B=m3.Manifold.cube((3,1,3),True).translate((0,cut-.5,0));print(new.status(),her.status());r=(her-B)+(new^B);o=max(r.decompose(),key=lambda p:p.volume()).to_mesh64();v9,f9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss
e=trimesh.Trimesh(v9,f9,process=False).edges_unique;A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v9),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A;ww=sm((.014-np.abs(v9[:,1]-cut))/.010)[:,None]
for k in range(40):v9=v9+(A@v9-v9)*ww*.6
np.savez(sys.argv[2],v=v9,f=f9);print(len(v9))
