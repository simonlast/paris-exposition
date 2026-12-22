"""plug.py part.npz out(z-up).npz ax,ay,az cut -- stop the open end of an arm, so that packing finds a solid and not a glove"""
import sys,numpy as np,trimesh
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];a=np.array([float(q) for q in sys.argv[3].split(',')]);a/=np.linalg.norm(a)
for _ in range(4):   # the arm's own axis, from its upper part
    t=v@a;u=v[t>np.quantile(t,.55)];e=np.linalg.svd(u-u.mean(0),full_matrices=False)[2][0];a=e*np.sign(e@a)
t=v@a;c=t.max()-float(sys.argv[4]);keep=(t[f]<c+.004).all(1);f=f[keep];r=v[(t>c-.001)&(t<c+.004)];h=trimesh.convex.convex_hull(np.vstack([r,r-a*.004]));k=len(v);V=np.vstack([v,h.vertices]);F=np.vstack([f,h.faces+k])
m=trimesh.Trimesh(V,F,process=False);m.remove_unreferenced_vertices();v=m.vertices;np.savez(sys.argv[2],v=np.stack([v[:,0],-v[:,2],v[:,1]],1).astype('f4'),f=m.faces);print('axis',a.round(2),len(r),'rim points, left',np.ptp(v@a))
