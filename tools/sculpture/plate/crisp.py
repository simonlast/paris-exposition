"""crisp.py shape.npz raw.npz out.npz : bring back the fine carving that closing the shape rounded off, read as a height over it."""
import sys,numpy as np,trimesh,scipy.sparse as sp,trimesh.remesh as rm
from scipy.spatial import cKDTree
q=np.load(sys.argv[1]);r=np.load(sys.argv[2]);R=r['v'].astype(float);E=.0024
v,f=rm.subdivide_to_size(q['v'].astype(float),q['f'],E,max_iter=9);t=trimesh.Trimesh(v,f,process=True);v,f=np.asarray(t.vertices).copy(),np.asarray(t.faces);n=np.asarray(t.vertex_normals)
d,i=cKDTree(R).query(v,k=16,workers=-1,distance_upper_bound=.005);ok=np.isfinite(d);i=np.where(ok,i,0);D=R[i]-v[:,None];h=(D*n[:,None]).sum(2);lat=np.sqrt(np.maximum((D*D).sum(2)-h*h,0));ok&=(lat<.0022)&(abs(h)<.0038)
h=np.where(ok,h,np.nan);cnt=ok.sum(1)
with np.errstate(all='ignore'):
    import warnings;warnings.simplefilter('ignore');H=np.nanpercentile(h,75,axis=1)
g=(cnt>=3);H=np.where(g,H,0);e=t.edges_unique;A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr();A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
w=g.astype(float)
sm=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1));ball=lambda c,r:1-sm(r*.75,r,np.linalg.norm(v-c,axis=1))
u_=v[:,0]*.9063-v[:,2]*.4226;b_=v[:,1]-(.452-.26*(u_+.013))
w=w*np.max([(1-sm(.14,.18,v[:,1]))*sm(-.01,.02,v[:,2]),(1-sm(.004,.009,b_))*sm(-.036,-.028,b_)*sm(.01,.03,v[:,2])*(v[:,1]>.385)*sm(.036,.043,np.linalg.norm(v-[.0493,.395,.073],axis=1))],axis=0)
if len(sys.argv)>4:   # keep out of everything rebuilt since this shape
    import trimesh;from scipy.spatial import cKDTree
    o_=np.load(sys.argv[4]);P_,_=trimesh.sample.sample_surface(trimesh.Trimesh(o_['v'],o_['f'],process=False),1500000,seed=1);w=w*(1-sm(.0011,.0022,cKDTree(P_,balanced_tree=False,compact_nodes=False).query(v,workers=-1)[0]))
for _ in range(4): w=np.minimum(w,A@w)
H=H*w
for _ in range(3): H=.4*H+.6*(A@H)
v=v+n*H[:,None]
for _ in range(2): v=v+.35*(A@v-v)
print(len(f),'moved',np.percentile(abs(H[g]),[50,90,99]).round(5),g.mean().round(2));np.savez(sys.argv[3],v=v.astype('f4'),f=f)
