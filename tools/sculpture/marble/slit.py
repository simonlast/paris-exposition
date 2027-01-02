"""the fold behind her left collarbone: a fair surface instead, spanned from the sound skin round it"""
import numpy as np,trimesh,scipy.sparse as sp,scipy.sparse.linalg as sl
b=np.load('h/body-in.npz');v=b['v'];f=b['f'];n=len(v)
y0=np.load('field.npz')['y0'];c=np.load('c/frame.npz')
m=trimesh.Trimesh(v,f,process=False);m0=trimesh.Trimesh(y0,f,process=False)
e=m.edges_unique;W=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();P=sp.diags(1/np.asarray(W.sum(1)).ravel())@W
N=m.vertex_normals;I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
near=(y0[:,1]>1.31)&(y0[:,1]<1.50)&(np.abs(y0[:,0])<.2)
l,r,t=I.intersects_location(v[near]+N[near]*4e-4,N[near],multiple_hits=False);d=np.full(n,9.);ix=np.where(near)[0];d[ix[r]]=np.linalg.norm(l-v[ix[r]],axis=1)
# only folds, not the hollow under the chin
rough=np.linalg.norm(P@N-N,axis=1)
bad=((d<.03)&near)|((rough>.06)&near);print('fold points',bad.sum());b_=bad.astype(float)
for _ in range(14):b_=np.maximum(b_,P@b_>.2)
for _ in range(5):b_=np.minimum(b_,~(P@(1-b_)>.35))
b_=b_>.5;nc,lab=sp.csgraph.connected_components(W[b_][:,b_]);cnt=np.bincount(lab);w=np.where(b_)[0];keep=cnt[lab]>150
for k,q in enumerate(cnt):
    if q>150:print(q,v[w[lab==k]].mean(0).round(3),y0[w[lab==k]].mean(0).round(3))
np.savez('h/fold.npz',ix=w[keep]);fr=np.zeros(n,bool);fr[w[keep]]=1
el=1/np.maximum(np.linalg.norm(y0[e[:,0]]-y0[e[:,1]],axis=1),1e-4);Wc=sp.coo_matrix((np.r_[el,el],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();L=sp.identity(n)-sp.diags(1/np.asarray(Wc.sum(1)).ravel())@Wc;Q=(L.T@L).tocsr()
v[fr]=sl.spsolve(Q[fr][:,fr].tocsc(),-(Q[fr][:,~fr]@v[~fr]));np.savez('h/body.npz',v=v,f=f)
