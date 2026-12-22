import numpy as np,trimesh,fast_simplification as fs
q=np.load('N.npz');t=trimesh.Trimesh(q['v'],q['f'],process=False);cs=t.split(only_watertight=False);print([(len(c.faces),round(c.volume,5)) for c in sorted(cs,key=lambda c:-len(c.faces))[:6]])
t=max(cs,key=lambda c:len(c.faces));import manifold3d as m3,time
o=m3.Manifold(m3.Mesh(np.asarray(t.vertices,'f4'),np.asarray(t.faces,'u4')))
for e in (.0004,):
    k=time.time();w=o.simplify(e);print(e,w.num_tri(),w.genus(),round(time.time()-k,1))
g=w.to_mesh();v,f=np.asarray(g.vert_properties)[:,:3].astype('f4'),np.asarray(g.tri_verts).astype('i4')
for n,a in ((60000,3),(30000,4),(13500,5),(13500,7)): v,f=fs.simplify(v,f,target_count=n,agg=a);print(n,len(f))
m=trimesh.Trimesh(v,f,process=False);print('euler',m.euler_number,m.bounds.round(3))
np.savez('Ns.npz',v=v,f=f,n=np.asarray(m.vertex_normals),up=1)
