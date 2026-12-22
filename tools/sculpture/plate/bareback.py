"""bareback.py closed.npz out.npz : a sound back for a figure whose photograph shows only the front.

Made for Kuna's marble. The shaping model hung a hood behind her head, so the
hood is cut away, the skull and neck are closed, the bare right half of the back
is mirrored about the spine, and a sheet of cloth is laid behind her with folds.
The numbers are places on this one figure: x right, y up, z front, height 1.
Close the raw shape first with solid.py, with a floor plate under it, or the
open base leaks. Everything made here is inferred.
"""
import sys;sys.path.insert(0,'/home/user/py')
import numpy as np,trimesh,manifold3d as m3,scipy.sparse as sp,trimesh.remesh as rm
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from scipy.interpolate import RegularGridInterpolator
from rl import Scan
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
def closed(t):
    if t.volume<0: t.invert()
    return man(t.vertices,t.faces)
ss=lambda x,a,b:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
g=lambda x,c,s:np.exp(-((x-c)/s)**2)
def back(x,y,cloth=1):
    """z of the back: the bare right half is the shaping model's own, the left half mirrors it about the spine, with a cloth over the left shoulder"""
    yk=[-.02,.02,.06,.10,.14,.18,.22,.26,.30,.34,.38,.42];U=[0,.025,.045,.065,.085,.105,.125,.145]
    T=np.array([[-86,-85,-76,-66,-56,-42,-20,0],[-88,-86,-78,-70,-62,-48,-26,-8],[-74,-73,-66,-59,-50,-38,-22,-6],[-62,-61,-55,-48,-38,-26,-14,-2],[-57,-56,-50,-43,-34,-22,-10,2],[-60,-60,-55,-48,-39,-29,-14,0],[-66,-67,-62,-56,-49,-41,-28,-8],[-69,-70,-66,-60,-54,-47,-37,-18],[-69,-70,-66,-61,-55,-48,-38,-20],[-66,-66,-63,-58,-52,-44,-30,-8],[-54,-54,-50,-44,-34,-18,0,10],[-20,-20,-16,-8,0,10,15,15]])/1000.
    f=RegularGridInterpolator((yk,U),T,method='cubic',bounds_error=False,fill_value=None);u=x-.004
    z=f(np.stack([np.clip(y,-.02,.42),np.clip(np.abs(u),0,.145)],-1))
    z=z+.006*g(u,0,.012)*ss(y,.0,.05)*(1-ss(y,.27,.33))
    e=.058+.022*ss(y,.05,.33)-.02*np.clip(-y,0,1);w=ss(x,e,e+.010)*(1-ss(y,.325,.352));p_=(x+.46*(y+.02)+.035*np.sin(y*10))*15+.9*np.sin(x*13)
    fold=.5-.5*np.cos(2*np.pi*p_);fold=(1-fold)**.8
    return z-cloth*w*(.006+.0105*fold)
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];S=Scan(v,f)
X=np.linspace(-.24,.24,241);YL=-.415;Y=np.linspace(YL,.56,488);gx,gy=np.meshgrid(X,Y)
t,B,P=S.cast(np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,.5)],np.tile([0,0,-1.],(gx.size,1)));zfr=np.where(t>=0,P[:,2],-.3).reshape(gx.shape)
t,B,P=S.cast(np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,-.5)],np.tile([0,0,1.],(gx.size,1)));hit=(t>=0).reshape(gx.shape);za=np.where(hit,P[:,2].reshape(gx.shape),.3)
# fill the outside with the nearest edge so that smoothing does not drag it
i=nd.distance_transform_edt(~hit,return_distances=False,return_indices=True);zf=za[tuple(i)];zs=nd.gaussian_filter(zf,3)
bare=back(gx,gy)
# the raised upper arm keeps its own round back
a,b=np.array([.082,.318]),np.array([.142,.195]);q=np.stack([gx,gy],-1)-a;k=np.clip((q@(b-a))/((b-a)@(b-a)),0,1);D=np.linalg.norm(q-k[...,None]*(b-a),axis=-1);r=.037-.005*k
arm=np.where(D<r,-.018+.010*k-np.sqrt(np.maximum(r*r-D*D,0)),9)
z=np.minimum(bare,arm)
# below the seat the cloth is the model's own, with folds cut in
fold=lambda p:.5-.5*np.cos(2*np.pi*p)
low=zs+.0015+.0085*fold((gx+.42*(gy+.02)+.03*np.sin(gy*11))*17+.9*np.sin(gx*13))**1.4*ss(gx,-.075,-.045)*(1-ss(gx,.10,.135))*ss(gy,-.41,-.36)
w=ss(gy,-.012,.03);z=np.where(gy>.03,z,(zs-.05)*(1-w)+z*w)
keep=ss(-gx,.016,.030)*ss(gy,0,.02);z=z-.07*keep
h=ss(gy,.385,.40);z=z*(1-h)+h*.018;z=np.where((gx<-.055)&(gy>.36),-.2,z);z=np.where((gx<-.07)&(gy<.02),-.2,z)
# the shaping model left a box behind the right thigh
z=np.where((gx<-.035)&(gy<-.055)&(gy>-.19),np.maximum(-.004+.25*np.maximum(-.075-gx,0),zf-.3),z)
zb=nd.gaussian_filter(z,1.0)
n,m=gx.shape;P=np.vstack([np.c_[gx.ravel(),gy.ravel(),zb.ravel()],np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,-.4)]]);i=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel();N=n*m
F=[np.c_[i,i+1,i+m+1],np.c_[i,i+m+1,i+m],np.c_[i+N,i+m+1+N,i+1+N],np.c_[i+N,i+m+N,i+m+1+N]]
b=np.r_[np.arange(m),np.arange(1,n)*m+m-1,(n-1)*m+np.arange(m-2,-1,-1),np.arange(n-2,0,-1)*m];c=np.roll(b,-1);F+=[np.c_[b,b+N,c+N],np.c_[b,c+N,c]]
B=man(v,f)-closed(trimesh.Trimesh(P,np.vstack(F),process=False))
B=B+m3.Manifold.sphere(1,96).scale((.056,.057,.062)).rotate((12,0,-16)).translate((.045,.444,.029))
def cone(p,q,ra,rb):
    p,q=np.array(p,float),np.array(q,float);L=np.linalg.norm(q-p);T=trimesh.geometry.align_vectors([0,0,1.],(q-p)/L);T[:3,3]=p;return m3.Manifold.cylinder(L,ra,rb,64).transform(T[:3,:])
for p_a,r_a in(((.094,.293,-.017),.0335),((.105,.272,-.015),.0325),((.115,.251,-.013),.031)): B=B+m3.Manifold.sphere(r_a,64).translate(p_a)
B=B+cone((-.006,.30,-.022),(.038,.435,.018),.047,.037)
# the cloth behind her is laid on as a sheet of its own: a hem from the left elbow across the seat to the right thigh, folds falling to the left foot
k0=ss(gy,-.03,.05);plain=back(gx,gy,cloth=0);body=np.where(gy>.05,plain,zf*(1-k0)+plain*k0);body=np.where(hit,body,np.nan);fill=np.where(np.isfinite(body),body,zf);env=np.minimum(nd.gaussian_filter(fill,9),nd.gaussian_filter(fill,2.5))
edge=-.045+.95*(gx+.085)+.010*np.sin(gx*38);s_=gy-edge
p_=(gx+.46*(gy+.02)+.035*np.sin(gy*10))*15+.9*np.sin(gx*13)
zc=env-.004-.0105*(1-fold(p_))**.8*ss(-s_,-.002,.03)-.007*np.exp(-((s_+.007)/.006)**2)
inr=nd.distance_transform_edt(hit)*(X[1]-X[0]);tp=ss(inr,.006,.024)*ss(gy,-.428,-.395);zc=zc*tp+(np.minimum(zf+.012,.5*(zf+zfr)))*(1-tp);th=np.clip(.6*(nd.minimum_filter(zfr,5)-zc),.002,.03)
zc=zc+.012*ss(s_,-.004,.002);zc=nd.gaussian_filter(zc,.7)
mk=(s_<.004)&(inr>.006)&(gy>-.43)
def sheet(zc,mk,th):
    q=mk[:-1,:-1]&mk[1:,:-1]&mk[:-1,1:]&mk[1:,1:];l,k=nd.label(q);q=l==1+np.argmax(np.bincount(l.ravel())[1:])
    r,c=np.where(q);W=zc.shape[1];i=r*W+c;F=np.vstack([np.c_[i,i+1,i+W+1],np.c_[i,i+W+1,i+W]]);u,inv=np.unique(F,return_inverse=True);F=inv.reshape(F.shape);n=len(u);V=np.c_[gx.ravel()[u],gy.ravel()[u],zc.ravel()[u]];V2=V+np.c_[np.zeros((n,2)),th.ravel()[u]]
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);key=set(map(tuple,E));bd=np.array([e for e in key if (e[1],e[0]) not in key]);t=trimesh.Trimesh(np.vstack([V,V2]),np.vstack([F,F[:,::-1]+n,np.c_[bd[:,1],bd[:,0],bd[:,0]+n],np.c_[bd[:,1],bd[:,0]+n,bd[:,1]+n]]),process=False);return t
try: C_=closed(sheet(zc,mk,th));print('cloth',C_.status(),C_.volume());B=B+C_
except Exception as e: print('cloth failed',e)
B=B.simplify(.00025);G=B.to_mesh();V,T=np.asarray(G.vert_properties)[:,:3].astype(float),np.asarray(G.tri_verts)
k=max(trimesh.Trimesh(V,T,process=False).split(only_watertight=False),key=lambda q:len(q.faces));V,T=rm.subdivide_to_size(k.vertices,k.faces,.004,max_iter=9);t=trimesh.Trimesh(V,T,process=True)
V=np.asarray(t.vertices).copy();E=t.edges_unique;old=cKDTree(v).query(V,workers=-1)[0]<.0022
j=old[E[:,0]]!=old[E[:,1]];seam=np.unique(E[j]);seam=seam[(V[seam,1]>-.01)|(V[seam,2]<.03)&(V[seam,1]>-.44)];ds=cKDTree(V[seam]).query(V,distance_upper_bound=.03,workers=-1)[0]
R=np.where(V[:,1]>.33,.024,np.where(V[:,1]>-.01,.016,.009));wt=np.clip(1-ds/R,0,1)**.7;wt[~np.isfinite(ds)]=0
face=(V[:,2]>.045)&(V[:,1]>.36);wt[face]=0
nn=np.asarray(t.vertex_normals);bk_=(nn[:,2]<-.2)&(V[:,1]>-.02)&(V[:,0]<.03);wt=np.maximum(wt,.35*bk_*(V[:,1]>.0));wt=np.maximum(wt,.8*((V[:,0]<-.045)&(V[:,1]>.14)&(V[:,1]<.35)&(V[:,2]<.03)))
A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(V),)*2).tocsr();A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A;ii=np.where(wt>0)[0];Ai=A[ii]
for _ in range(120): V[ii]+=.6*wt[ii,None]*(Ai@V-V[ii])
# her hair is drawn tight above the braid: calm the dust the model carved into it
cr,sr=np.cos(np.radians(25)),np.sin(np.radians(25));u_=V[:,0]*cr-V[:,2]*sr;hr=ss(V[:,1]-(.452-.26*(u_+.013)),.007,.017);ii=np.where(hr>0)[0];Ai=A[ii]
for _ in range(260): V[ii]+=.7*hr[ii,None]*(Ai@V-V[ii])
# the knot the shaping model left behind her right thigh becomes one soft swell of cloth
bx=ss(-V[:,0],.018,.056)*(1-ss(V[:,2],.045,.075))*ss(V[:,1],-.275,-.215)*(1-ss(V[:,1],-.075,-.045));ii=np.where(bx>0)[0];Ai=A[ii]
for _ in range(900): V[ii]+=.7*bx[ii,None]*(Ai@V-V[ii])
fr=.5+.5*np.sin((V[:,1]*1.0+V[:,2]*.55)*150+.9*np.sin(V[:,2]*55+V[:,1]*21)+.5*np.sin(V[:,1]*47));t=trimesh.Trimesh(V,t.faces,process=False);V=V+np.asarray(t.vertex_normals)*((.0042+.0022*np.sin(V[:,1]*33+V[:,2]*19))*(fr**1.3-.4)*bx)[:,None]
t=trimesh.Trimesh(V,t.faces,process=False);np.savez(sys.argv[2],v=V.astype('f4'),f=np.asarray(t.faces),n=np.asarray(t.vertex_normals).astype('f4'),up=1);print(len(t.faces),t.is_watertight,t.bounds.round(3))
