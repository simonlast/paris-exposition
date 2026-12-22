"""Welds solids into one surface: a signed distance field at 2.5 mm, softened only along the joins, no stair-steps."""
import numpy as np,trimesh,manifold3d as m3
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
ss=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
band=lambda y,c,h,s:ss((h+s-abs(y-c))/s)
def field(V,F,LO,HI,h=.0025,reach=.012,N=2400000):
    m=trimesh.Trimesh(V,F,process=False);c=V[F];k=((c.max(1)>LO-.04)&(c.min(1)<HI+.04)).all(1);c=c[k];fn=m.face_normals[k];ar=m.area_faces[k]
    rng=np.random.default_rng(1);i=rng.choice(len(c),N,p=ar/ar.sum());a=rng.random((len(i),2));a[a.sum(1)>1]=1-a[a.sum(1)>1];P=c[i,0]+a[:,:1]*(c[i,1]-c[i,0])+a[:,1:]*(c[i,2]-c[i,0]);Nn=fn[i]
    X,Y,Z=[np.arange(p-.025,q+.025,h) for p,q in zip(LO,HI)];I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);gx,gy=np.meshgrid(X,Y,indexing='ij')
    o=np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,.6)]+1e-5;p,r,t=I.intersects_location(o,np.tile([0,0,-1.],(gx.size,1)),multiple_hits=True);s=np.where(m.face_normals[t][:,2]>0,1,-1)
    K=np.zeros((gx.size,len(Z)+1),np.int16);np.add.at(K,(r,np.clip(np.ceil((p[:,2]-Z[0])/h),0,len(Z)).astype(int)),s);occ=(np.cumsum(K[:,::-1],1)[:,::-1][:,1:]>0).reshape(len(X),len(Y),len(Z))
    D=np.where(occ,-reach,reach).astype('f4');b=ball=nd.generate_binary_structure(3,3);near=nd.binary_dilation(occ,b,iterations=5)&~nd.binary_erosion(occ,b,iterations=5);j=np.argwhere(near);q=np.c_[X[j[:,0]],Y[j[:,1]],Z[j[:,2]]]
    d,i=cKDTree(P,balanced_tree=False,compact_nodes=False).query(q,k=5,workers=-1,distance_upper_bound=.02);i=np.minimum(i,len(P)-1);d=np.minimum(d,.02);sd=((q[:,None]-P[i])*Nn[i]).sum(2);sd=np.median(sd,1);sg=np.where(occ[near],-1,1);val=np.where(d[:,0]>.004,sg*d[:,0],sd);D[near]=np.clip(val,-reach,reach);return D,X,Y,Z,h
def weld(M,LO,HI,weight,sig=4.5):
    g=M.to_mesh();D,X,Y,Z,h=field(np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts),LO,HI)
    x,y,z=np.meshgrid(X.astype('f4'),Y.astype('f4'),Z.astype('f4'),indexing='ij');w=weight(x,y,z).astype('f4');a=nd.gaussian_filter(D,.7);b=nd.gaussian_filter(D,sig);G=a+(b-a)*w
    v,t,_,_=marching_cubes(np.pad(G,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];m=trimesh.Trimesh(v,t);B=m3.Manifold()
    for q in m.split(only_watertight=True):
        if len(q.faces)<3000: continue
        if q.volume<0: q.invert()
        B=B+m3.Manifold(m3.Mesh(q.vertices.astype('f4'),q.faces.astype('u4')))
    box=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());print('weld',B.status(),B.num_tri(),flush=True);return (M-box)+(B^big)
