"""solid.py in.npz out.npz cell[m] wave[m] : one closed figure from the model's shell: its own field on a grid, laid back on the shell, then every bump shorter than a wave taken out"""
import sys,numpy as np,trimesh,scipy.sparse as ss
from scipy.sparse.linalg import cg,LinearOperator
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from scipy import ndimage as nd
def shell(p):
    z=np.load(p);m=trimesh.Trimesh(z['v'].astype(float),z['f'],process=True);return max(m.split(only_watertight=False),key=lambda p:len(p.faces))
DOWN=float(__import__('os').environ.get('DOWN','0'));REACH=int(__import__('os').environ.get('REACH','6'));FLOOR=float(__import__('os').environ.get('FLOOR','.012'))
def outward(m): # which side of every face looks out: the side from which more of the sky is seen, neighbours voting together
    rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);c,n=m.triangles_center,m.face_normals;r=np.random.default_rng(1);s=np.zeros(len(c))
    for _ in range(24):
        d=r.normal(size=c.shape);d/=np.linalg.norm(d,axis=1)[:,None];d*=np.sign((d*n).sum(1))[:,None]
        for g in(1,-1):s+=g*~rt.intersects_any(c+g*n*2e-4,g*d)
    d,j=cKDTree(c).query(c,k=12,workers=-1);same=np.sign((n[j]*n[:,None]).sum(2))
    for _ in range(4):s=(s[j]*same).mean(1)
    f=np.array(m.faces);f[s<0]=f[s<0][:,::-1];return f
def solid(m,h):
    import igl
    V,F=np.asfortranarray(m.vertices,dtype=float),np.asfortranarray(outward(m).astype('i4'));lo=m.bounds[0]-6*h;n=np.ceil((m.bounds[1]-lo)/h).astype(int)+6;near=np.zeros(tuple(n),bool)
    p=np.r_[m.vertices,m.triangles_center];i=np.round((p-lo)/h).astype(int);near[tuple(i.T)]=1;band=nd.binary_dilation(near,np.ones((3,3,3)),iterations=2);fl=int(round((FLOOR-lo[1])/h));band[:,fl-2:fl+3]=1;W=np.zeros(tuple(n),'f4');q=np.argwhere(band);W[band]=igl.fast_winding_number(V,F,np.asfortranarray(lo+q*h))
    # inside: what no path reaches from outside once the gaps in the shell are stopped up, grown back to the shell
    ball=nd.generate_binary_structure(3,1);wall=nd.binary_dilation(near,np.ones((3,3,3)),iterations=REACH);wall[:,:fl+3]=1;l,k=nd.label(~wall);rimmed=np.unique(np.r_[l[0].ravel(),l[-1].ravel(),l[:,-1].ravel(),l[:,:,0].ravel(),l[:,:,-1].ravel()]);I=(l>0)&~np.isin(l,rimmed);I=nd.binary_dilation(I,np.ones((3,3,3)),iterations=REACH+1,mask=~near|I);print('grid',n,'inside, litres',round(I.sum()*h**3*1000,1));W[I]=1
    W=np.clip(W,0,1);
    if DOWN: # the rock goes on to the ground, hidden among leaves in the photograph
        k=int(round((FLOOR-lo[1])/h))+1;g=int(round((DOWN-lo[1])/h));W[:,:k]=W[:,k:k+1]
        if g<0:W=np.concatenate([np.zeros((n[0],3,n[2]),'f4'),np.repeat(W[:,:1],-g,1),W],1);lo=lo.copy();lo[1]-=(-g+3)*h;fl=2
    W[:,:fl+1]=0;b=nd.binary_fill_holes(W>.5);W[b&(W<=.5)]=1;l,k=nd.label(b);W[b&(l!=1+np.argmax(np.bincount(l.ravel())[1:]))]=0
    t=trimesh.Trimesh(*marching_cubes(nd.gaussian_filter(W,1.0),.5,spacing=(h,)*3)[:2]);t.vertices=t.vertices+lo;t=max(t.split(only_watertight=False),key=lambda p:len(p.faces))
    if t.volume<0:t.invert()
    return t
def nearest(m,p):
    d,j=cKDTree(m.triangles_center).query(p,k=8,workers=-1);T=m.triangles[j].reshape(-1,3,3);q=trimesh.triangles.closest_point(T,np.repeat(p,8,0)).reshape(-1,8,3);e=np.linalg.norm(q-p[:,None],axis=2);i=e.argmin(1);r=np.arange(len(p));return q[r,i],e[r,i],j[r,i]
def ring(t):
    E=t.edges_unique;N=len(t.vertices);A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();return ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def lay(t,m,h):
    v=np.array(t.vertices);q,e,j=nearest(m,v);ok=(e<1.8*h)&(np.abs((m.face_normals[j]*t.vertex_normals).sum(1))>.7);D=np.where(ok[:,None],q-v,0);A=ring(t)
    for _ in range(12):D=.5*D+.5*(A@D)
    return v+D
def fair(v,F,l):
    N=len(v);a=v[F];o=[];r=[];c=[]
    for i in range(3):
        p,q,s=a[:,i],a[:,(i+1)%3],a[:,(i+2)%3];w=((q-p)*(s-p)).sum(1)/np.maximum(np.linalg.norm(np.cross(q-p,s-p),axis=1),1e-14);w=np.clip(w,.02,8)/2;j,k=F[:,(i+1)%3],F[:,(i+2)%3];r+=[j,k];c+=[k,j];o+=[w,w]
    W=ss.coo_matrix((np.concatenate(o),(np.concatenate(r),np.concatenate(c))),shape=(N,N)).tocsr();A=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)/6;m=np.bincount(F.ravel(),np.repeat(A,3),N);m=np.maximum(m,np.median(m)*.05);L=ss.diags(np.asarray(W.sum(1)).ravel())-W
    s=(l/(2*np.pi))**2*np.ones(N);B=ss.diags(s/np.sqrt(m))@L;K=(B.T@B+ss.diags(m)).tocsr();d=1/K.diagonal();M=LinearOperator((N,N),lambda x:x*d);return np.stack([cg(K,m*v[:,i],x0=v[:,i],rtol=1e-4,maxiter=900,M=M)[0] for i in range(3)],1)
if __name__=='__main__':
    h,l=map(float,sys.argv[3:5]);m=shell(sys.argv[1]);t=solid(m,h);F=np.array(t.faces);v=lay(t,m,h) if len(sys.argv)>5 else np.array(t.vertices);w=fair(v,F,l);print('vertices',len(w),'moved mm',(np.percentile(np.linalg.norm(w-v,axis=1),[50,95])*1000).round(1));np.savez(sys.argv[2],v=w,f=F)
