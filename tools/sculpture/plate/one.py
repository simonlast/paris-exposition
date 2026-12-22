"""one.py in.npz out.npz [h] : the whole figure read once more as one distance field, so no seam of an earlier weld is left."""
from soften import *
d=np.load(sys.argv[1]);h=float(sys.argv[3]) if len(sys.argv)>3 else .0017;V=d['v'].astype(float);D,X,Y,Z,h=field(V,d['f'],V.min(0),V.max(0),h=h,reach=.008,N=9000000)
D=nd.gaussian_filter(D,.35);v,t,_,_=marching_cubes(np.pad(D,1,constant_values=1.),0.);del D
v=(v-1)*h+[X[0],Y[0],Z[0]];m=max(trimesh.Trimesh(v,t).split(only_watertight=False),key=lambda q:len(q.faces))
if m.volume<0:m.invert()
M=man(m.vertices,m.faces);print(M.status(),M.num_tri(),m.is_watertight);np.savez(sys.argv[2],v=np.asarray(m.vertices).astype('f4'),f=np.asarray(m.faces).astype('i4'),up=1)
