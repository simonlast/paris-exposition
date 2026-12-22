import numpy as np,trimesh,fast_simplification as fs
from scipy import ndimage as nd
from skimage.measure import marching_cubes
def far(V,F,n=4800,h=.007):
    m=trimesh.Trimesh(V,F,process=False);lo=V.min(0)-.04;hi=V.max(0)+.04;X,Y,Z=[np.arange(a,b,h) for a,b in zip(lo,hi)];gx,gy=np.meshgrid(X,Y,indexing='ij')
    o=np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,2.)]+1e-5;I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);p,r,t=I.intersects_location(o,np.tile([0,0,-1.],(gx.size,1)),multiple_hits=True)
    s=np.where(m.face_normals[t][:,2]>0,1,-1);K=np.zeros((gx.size,len(Z)+1),np.int16);np.add.at(K,(r,np.clip(np.ceil((p[:,2]-Z[0])/h),0,len(Z)).astype(int)),s);occ=(np.cumsum(K[:,::-1],1)[:,::-1][:,1:]>0).reshape(len(X),len(Y),len(Z))
    occ=nd.binary_closing(np.pad(occ,4),iterations=2)[4:-4,4:-4,4:-4];G=nd.gaussian_filter(occ.astype('f4'),.8);v,f,_,_=marching_cubes(G,.5);v=v*h+lo+[0,0,h/2];k=max(trimesh.Trimesh(v,f).split(only_watertight=False),key=lambda c:len(c.faces))
    if k.volume<0: k.invert()
    v,f=k.vertices.astype('f4'),k.faces.astype('i4')
    for q,a in((60000,4),(15000,5),(n,6)): v,f=fs.simplify(v,f,target_count=q,agg=a)
    print('far',len(f),V.min(0).round(3),v.min(0).round(3),v.max(0).round(3));return v,f
