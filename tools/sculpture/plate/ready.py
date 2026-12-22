"""fin.py calmed.npz height : U.npz for thinning and J.npz with fine points for the maps, standing on y 0, middle of the base at 0"""
import sys,numpy as np,trimesh,manifold3d as m3
sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__file__),'..'));import pack
import trimesh.remesh as rm
d=np.load(sys.argv[1]);n=sys.argv[1][:-4];v=d['v'].astype(float);lo=v.min(0);s=float(sys.argv[2])/np.ptp(v[:,1]);b=v[v[:,1]<lo[1]+.02];c=(b.min(0)+b.max(0))/2;v=(v-[c[0],lo[1],c[2]])*s
o=m3.Manifold(m3.Mesh(v.astype('f4'),d['f'].astype('u4'))).simplify(.0007).to_mesh();np.savez(n+'-U.npz',v=np.asarray(o.vert_properties)[:,:3],f=np.asarray(o.tri_verts))
F=d['f'];v,F=rm.subdivide_to_size(v,F,.013,max_iter=12);t=trimesh.Trimesh(v,F,process=True);v,F=np.asarray(t.vertices),np.asarray(t.faces)
np.savez(n+'-J.npz',v=v.astype('f4'),f=F.astype('i4'),n=np.asarray(pack.normals(v,F)).astype('f4'),up=1);print(len(d['f']),v.min(0),v.max(0),len(o.tri_verts),'base',b.min(0),b.max(0),c,s)
