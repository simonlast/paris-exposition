import sys;sys.path.insert(0,'.')
import numpy as np,trimesh,manifold3d as m3
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from weldn import field
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
def soften(M,c,r,sig,h=.0016,k=.4):
    """calms the surface inside a ball, fading to nothing at its edge"""
    c=np.array(c,float);LO,HI=c-r-.01,c+r+.01;A=M.to_mesh();D,X,Y,Z,h=field(np.asarray(A.vert_properties)[:,:3].astype(float),np.asarray(A.tri_verts),LO,HI,h=h,reach=.012,N=900000)
    G=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1);w=np.clip((r-np.linalg.norm(G-c,axis=-1))/(r*k),0,1);w=w*w*(3-2*w);F=D+(nd.gaussian_filter(D,sig)-D)*w
    v,t,_,_=marching_cubes(np.pad(F,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];B=m3.Manifold()
    for q in trimesh.Trimesh(v,t).split(only_watertight=True):
        if len(q.faces)<1500: continue
        if q.volume<0:q.invert()
        B=B+man(q.vertices,q.faces)
    box=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());return (M-box)+(B^big)
