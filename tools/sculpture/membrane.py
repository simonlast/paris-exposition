"""membrane.py in out turn,x,y,reach ...  -- lay a smooth patch (thin plate) where a ray from that side lands. x from centre, y from the foot, in heights."""
import sys,numpy as np,trimesh,scipy.sparse as sp
from scipy.sparse.linalg import spsolve
d=np.load(sys.argv[1]);v=d['v'].astype(float);f=d['f'];lo,hi=v.min(0),v.max(0);c=(lo+hi)/2;h=hi[1]-lo[1]
for s in sys.argv[3:]:
    t,x,y,r=map(float,s.split(','));a=np.radians(t);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
    o=(np.array([x*h,y*h,2*h])@R.T)+[c[0],lo[1],c[2]];dr=np.array([0,0,-1.])@R.T
    m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
    loc,_,_=I.intersects_location([o],[dr],multiple_hits=False);p=loc[0]
    n=len(v);e=m.edges_unique;W=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr()
    near=np.linalg.norm(v-p,axis=1)<r*h
    # the patch joined to the hit only
    k,l=sp.csgraph.connected_components(W[near][:,near]);idx=np.flatnonzero(near);seed=np.argmin(np.linalg.norm(v[idx]-p,axis=1));I_=idx[l==l[seed]]
    ring=W[I_].sum(0).A1>0 if hasattr(W[I_].sum(0),'A1') else np.asarray(W[I_].sum(0)).ravel()>0
    L=sp.diags(np.asarray(W.sum(1)).ravel())-W;B=L[:, :].tocsr();Q=(B[I_]@B).tocsr()
    rest=np.ones(n,bool);rest[I_]=0;v[I_]=np.column_stack([spsolve(Q[:,I_].tocsc(),-(Q[:,rest]@v[rest])[:,j]) for j in range(3)])
    print(s,len(I_),p.round(3))
np.savez(sys.argv[2],v=v.astype('f4'),f=f,up=1)
