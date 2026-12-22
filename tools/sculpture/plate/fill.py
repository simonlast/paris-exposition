"""fill.py in.npz out.npz : closes ragged holes. Seen square on, the ragged part of the depth is dropped and grown back from its rim, as a tight skin that keeps the rim's slope."""
import sys;sys.path.insert(0,'/home/user/py')
from rl import *
import cv2,manifold3d as m3,scipy.sparse as sp
from scipy.sparse.linalg import spsolve
from scipy import ndimage as nd
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
def grid(z,m,o,b,deep):
    N=m.shape[0];id_=-np.ones(m.shape,int);k=np.argwhere(m);id_[m]=np.arange(len(k));P=o.reshape(N,N,3)[m];d=z[m]
    A=P+b*d[:,None];B=P+b*(d+deep)[:,None];F=[];q=m[:-1,:-1]&m[1:,:-1]&m[:-1,1:]&m[1:,1:];i,j=np.nonzero(q);a,c,e,g=id_[i,j],id_[i+1,j],id_[i,j+1],id_[i+1,j+1];T=np.r_[np.c_[a,c,e],np.c_[c,g,e]]
    n=len(k);import trimesh
    ed=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]];s=set(map(tuple,ed));bd=np.array([x for x in s if (x[1],x[0]) not in s])
    F=np.r_[T,T[:,::-1]+n,np.c_[bd[:,1],bd[:,0],bd[:,0]+n],np.c_[bd[:,1],bd[:,0]+n,bd[:,1]+n]]
    t=trimesh.Trimesh(np.r_[A,B],F,process=False)
    return man(*( (t.vertices,t.faces) if t.volume>0 else (t.vertices,t.faces[:,::-1])))
def fill(M,az,el,c,h,r,grow=5,deep=.03,N=260,thr=.35,lift=0.,show=None):
    g=M.to_mesh();S=Scan(np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts));o,q,R=ortho(az,el,np.array(c),h,N);t,B,P=S.cast(o,q);z=np.where(t>=0,((P-o)*q).sum(1),np.nan).reshape(N,N);px=2*h/N
    z0=np.where(np.isfinite(z),z,np.nanmax(z));bad=np.zeros((N,N),'u1');cv2.fillPoly(bad,[(np.array(r)*N/500).round().astype(int)],1);bad=nd.binary_dilation(bad>0,iterations=grow)
    D1=sp.diags([1,-2,1],[-1,0,1],shape=(N,N));La=sp.kron(D1,sp.eye(N))+sp.kron(sp.eye(N),D1);K=(La@La).tocsr();u=bad.ravel();zz=z0.ravel().copy()
    zz[u]=spsolve(K[u][:,u].tocsc(),-K[u][:,~u]@zz[~u]);z1=zz.reshape(N,N)
    if lift:   # carry the strands of the rows just below up into the patch
        y1=np.nonzero(bad.any(1))[0].max()+3;row=z0[y1:y1+14].mean(0);hp=row-nd.gaussian_filter1d(row,14);w=nd.distance_transform_edt(bad);z1=z1+hp[None]*np.clip(w/6,0,1)*lift*np.clip((np.arange(N)-N*.12)/(N*.3),0,1)[:,None]
    print('filled px',bad.sum(),'depth',np.ptp(z1[bad]).round(4));m=nd.binary_dilation(bad,iterations=2)
    if show: cv2.imwrite(show,np.hstack([np.uint8(bad)*255,cv2.normalize(z1,None,0,255,cv2.NORM_MINMAX).astype('u1')]))
    # keep the outer face just under the old skin at the rim, so no ledge shows
    e_=np.where(bad,0,px*.4);return (M-grid(z1-.02,bad,o,q[0],.02))+grid(z1+e_,m,o,q[0],deep)
if __name__=='__main__':
    d=np.load(sys.argv[1]);M=man(d['v'],d['f']);print(M.status(),M.num_tri())
    M=fill(M,180,20,(0,.24,0),.08,[(245,45),(330,140),(355,360),(285,415),(230,405),(140,330),(110,240),(115,130)],lift=1.,show='m1.png')
    M=fill(M,175,5,(.14,-.085,0),.11,[(188,255),(290,185),(330,185),(425,270),(400,350),(320,370),(325,435),(240,400),(175,370)],show='m2.png')
    M=fill(M,10,10,(.14,-.07,.1),.06,[(390,165),(455,165),(460,215),(430,245),(385,230)],show='m3.png')
    g=M.to_mesh();np.savez(sys.argv[2],v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts),up=1);print(M.status(),M.num_tri())
