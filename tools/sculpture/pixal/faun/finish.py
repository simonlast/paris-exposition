"""finish.py in.npz out.npz : one closed figure, flat underneath, its skin calmed, set on its slab, in metres"""
import sys,numpy as np,trimesh,scipy.sparse as ss,manifold3d as m3
from scipy.sparse.linalg import cg,LinearOperator
from scipy.spatial import cKDTree
IN,OUT,HEAD=sys.argv[1:4];H=.58;z=np.load(IN);m=trimesh.Trimesh(z['v'].astype(float),z['f'],process=True)
if m.volume<0:m.invert()
m=max(m.split(only_watertight=False),key=lambda p:len(p.faces))
# a closed skin again, from its own distance field
from skimage.measure import marching_cubes;from scipy import ndimage as nd
h=1.15/380;lo=m.bounds[0]-6*h;n=np.ceil((m.bounds[1]-lo)/h).astype(int)+6;rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
S=np.zeros(tuple(n),'f4');ax=[lo[i]+np.arange(n[i])*h+1e-5 for i in range(3)]
def fill(a): # inside or not, along one axis, by counting what a line crosses
    b,c=[i for i in range(3) if i!=a];g=np.stack(np.meshgrid(ax[b],ax[c],indexing='ij'),-1).reshape(-1,2);o=np.zeros((len(g),3));o[:,b],o[:,c]=g.T;o[:,a]=lo[a]-.1;d=np.zeros_like(o);d[:,a]=1;q,j,_=rt.intersects_location(o,d,multiple_hits=True);V=np.zeros((len(g),n[a]+1),'i4');np.add.at(V,(j,np.clip(np.ceil((q[:,a]-ax[a][0])/h).astype(int),0,n[a])),1);return np.moveaxis((np.cumsum(V,1)[:,:n[a]]%2).reshape(n[b],n[c],n[a]),2,a)
b=(fill(0).astype(int)+fill(1)+fill(2))>=2;b=nd.binary_opening(b,iterations=1)|(b&(ax[1][None,:,None]>.55));l,k=nd.label(b);b=l==1+np.argmax(np.bincount(l.ravel())[1:]);b=~nd.binary_fill_holes(~b) if 0 else nd.binary_fill_holes(b);print('grid',n,'pieces',k)
t=trimesh.Trimesh(*marching_cubes(nd.gaussian_filter(b.astype('f4'),.9),.5,spacing=(h,)*3)[:2]);t.vertices=t.vertices+lo
if t.volume<0:t.invert()
def load(p):
    z=np.load(p);a=trimesh.Trimesh(z['v'].astype(float),z['f'],process=True);return max(a.split(only_watertight=False),key=lambda p:len(p.faces))
hd=load(HEAD);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
# back onto the finest skin where it lies near
c=trimesh.triangles
def nearest(m,p):
    kd=cKDTree(m.triangles_center);d,j=kd.query(p,k=8,workers=-1);T=m.triangles[j].reshape(-1,3,3);q=c.closest_point(T,np.repeat(p,8,0)).reshape(-1,8,3);e=np.linalg.norm(q-p[:,None],axis=2);i=e.argmin(1);r=np.arange(len(p));return q[r,i],e[r,i],j[r,i]
v=np.array(t.vertices);F=np.array(t.faces);vn=np.array(t.vertex_normals)
def onto(m,far):
    q,e,j=nearest(m,v);ok=(e<far)&(np.abs((m.face_normals[j]*vn).sum(1))>.35);return np.where(ok[:,None],q-v,0),ok
D,ok=onto(m,2.2*h)
# his face from the head that was computed on its own
wf=sm((v[:,2]-.075)/.05)*sm((v[:,1]-.66)/.05)*sm((.945-v[:,1])/.03)*sm((.118-np.abs(v[:,0]))/.022);k=np.where(wf>0)[0];v_,vn_=v,vn;v,vn=v[k],vn[k];Dh,oh=onto(hd,.03);v,vn=v_,vn_;D[k]=D[k]*(1-wf[k,None])+np.where(oh[:,None],Dh,D[k])*wf[k,None];print('face, share found',oh.mean().round(2),'moved',np.percentile(np.linalg.norm(Dh,axis=1),[50,95]).round(4))
E=t.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
for _ in range(3):D=.5*D+.5*(A@D)
Y=v+D;print('vertices',len(Y),'on the fine skin',ok.mean().round(3))
Y[:,1]-=.006;top=Y[:,1].max();Y/=top;N=len(Y);y0=Y.copy();sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def lap(v):
    a=v[F];o=[];r=[];c_=[]
    for i in range(3):
        p,q,s=a[:,i],a[:,(i+1)%3],a[:,(i+2)%3];w=((q-p)*(s-p)).sum(1)/np.maximum(np.linalg.norm(np.cross(q-p,s-p),axis=1),1e-14);w=np.clip(w,.02,8)/2;j,k=F[:,(i+1)%3],F[:,(i+2)%3];r+=[j,k];c_+=[k,j];o+=[w,w]
    W=ss.coo_matrix((np.concatenate(o),(np.concatenate(r),np.concatenate(c_))),shape=(N,N)).tocsr();A=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)/6;m=np.bincount(F.ravel(),np.repeat(A,3),N);m=np.maximum(m,np.median(m)*.05);return ss.diags(np.asarray(W.sum(1)).ravel())-W,m
def fair(v,l):
    L,m=lap(v);s=(l/(2*np.pi))**2;B=ss.diags(s/np.sqrt(m))@L;K=(B.T@B+ss.diags(m)).tocsr();d=1/K.diagonal();M=LinearOperator((N,N),lambda x:x*d);return np.stack([cg(K,m*v[:,i],x0=v[:,i],rtol=1e-6,maxiter=2500,M=M)[0] for i in range(3)],1)
exec(open('parts.py').read()) # how long a wave is taken out, part by part
Y=fair(Y,l);print('moved, thousandths of his height',(np.percentile(np.linalg.norm(Y-y0,axis=1),[50,90,99])*1000).round(1))
# his own floor, his size, his slab
T=(-.0,0,0);Y=Y*H;M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));fig=M(Y,F);print(fig.status());fig=fig.trim_by_plane((0,1,0),.012*H).translate((0,-.012*H,0))
back=Y[Y[:,1]<.05,2].min();W,TH,L=.413,.045,.78;x0=float(np.mean([Y[:,0].min(),Y[:,0].max()]));o=max(fig.decompose(),key=lambda p:p.volume()).to_mesh64();v=np.array(o.vert_properties)[:,:3];v-=[x0,0,back-.205+L/2] # the slab itself is drawn with the garden
# the 1925 photograph shows his back: the hair closes round the nape, and a small tail stands at the foot of the back
y=v[:,1]/H;w=sm((.775-y)/.075)*sm((y-.655)/.02)*sm((.045-v[:,2]-.0)/.05);v[:,0]*=1-.15*w*sm((np.abs(v[:,0])-.046)/.016)
e=(v[:,0]-.007)/.0085;u=(v[:,1]-.068)/.0125;b=np.clip(1-e**2-u**2,0,None)**.6*(v[:,2]<np.percentile(v[:,2],1)+.05);b*=1+.10*np.sin(e*7+u*1.5);v[:,2]-=.0125*b;v[:,1]+=.004*b
np.savez(OUT,scale=H/top,shift=np.array([-x0,-(.012*H+.006*H/top),-(back-.205+L/2)]),v=v,f=np.array(o.tri_verts).astype('i4'));print('slab from the back',.205,'figure front to slab front',(back-.205+L-Y[:,2].max()).round(3),'size',np.ptp(v,axis=0).round(3))
