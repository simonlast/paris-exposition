import numpy as np,trimesh
from scipy import ndimage as nd
from scipy.spatial import cKDTree
def field(v,f,lo,n,h,band=5):
    """signed distance in cells, negative inside, of a closed skin on the grid lo + index*h"""
    I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,f,process=False),scale_to_box=False)
    def solid(ax):
        o=[k for k in range(3) if k!=ax];a,b=np.meshgrid(np.arange(n[o[0]]),np.arange(n[o[1]]),indexing='ij');O=np.zeros((a.size,3))
        O[:,ax]=min(lo[ax],v[:,ax].min())-.1;O[:,o[0]]=lo[o[0]]+a.ravel()*h+1.3e-6;O[:,o[1]]=lo[o[1]]+b.ravel()*h+1.7e-6
        D=np.zeros(3);D[ax]=1;loc,ri,_=I.intersects_location(O,np.tile(D,(len(O),1)),multiple_hits=True)
        c=np.zeros((n[ax]+1,a.size),np.int16);np.add.at(c,(np.ceil((loc[:,ax]-lo[ax])/h).astype(int).clip(0,n[ax]),ri),1)
        return np.moveaxis((np.cumsum(c[:-1],0)%2==1).reshape(n[ax],n[o[0]],n[o[1]]),0,ax)
    B=solid(0).astype(np.int8)+solid(1)+solid(2)>=2
    st=np.ones((3,3,3),bool);bd=np.argwhere(nd.binary_dilation(B,st,iterations=band)&~nd.binary_erosion(B,st,iterations=band));pt=bd*h+lo
    tm=trimesh.Trimesh(v,f,process=False);vn=np.asarray(tm.vertex_normals)*(1 if tm.volume>0 else -1);T=cKDTree(v);F=np.where(B,-band,band).astype('f4')
    for s in range(0,len(pt),2_000_000):
        p=pt[s:s+2_000_000];dd,ii=T.query(p,k=4,workers=4,distance_upper_bound=(band+2)*h);no=ii>=len(v);dd=np.where(no,(band+2)*h,dd);ii=np.where(no,np.minimum(ii[:,:1],len(v)-1),ii);w=1/(dd+.15*h)**2;w/=w.sum(1,keepdims=True)
        sd=(((p[:,None]-v[ii])*vn[ii]).sum(2)*w).sum(1)/h;b=B[tuple(bd[s:s+2_000_000].T)]
        far=dd[:,0]/h;sd=np.where(far>2,np.where(b,-far,far),sd);sd=np.where(b,np.minimum(sd,.6),np.maximum(sd,-.6));F[tuple(bd[s:s+2_000_000].T)]=np.clip(sd,-band,band)
    return F
