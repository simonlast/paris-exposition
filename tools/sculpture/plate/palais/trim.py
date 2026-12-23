import sys;sys.path.insert(0,'/home/user/w/co')
import numpy as np,manifold3d as m3
d=np.load('fit/r.npz');M=m3.Manifold(m3.Mesh(d['v'].astype('f4'),d['f'].astype('u4')))
v=d['v'];w=v[(v[:,2]<-.2)&(v[:,1]>.05)];print(np.percentile(w[:,2],[0,1,5]),w[w[:,2]<-.224][:,:2].round(2)[::50].tolist()[:8])
M=M-m3.Manifold.cube([1,.6,.2]).translate([-.5,.1,-.4235]);g=M.to_mesh();np.savez('fit/r.npz',v=np.asarray(g.vert_properties)[:,:3].astype('f4'),f=np.asarray(g.tri_verts).astype('i4'),up=1);print(M.status(),M.num_tri())
