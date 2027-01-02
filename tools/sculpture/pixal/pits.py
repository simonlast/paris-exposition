"""pits.py mesh.npz out.npz : pinched spots, where neighbouring faces fold over each other after a cut, are let go flat; larger folds (lids, ears, fingers) stay"""
import sys,numpy as np,trimesh,scipy.sparse as ss
from scipy.cluster.hierarchy import fcluster,linkage;from scipy.spatial import cKDTree
z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f']
for turn in range(4):
    m=trimesh.Trimesh(V,F,process=False);e=m.face_adjacency_edges[m.face_adjacency_angles>1.1];p=V[e[:,0]]
    if len(p)<2:break
    c=fcluster(linkage(p,'single'),.005,'distance');n=np.bincount(c);P_=np.array([p[c==k].mean(0) for k in np.unique(c) if n[k]<14]);print('pinched spots',len(P_))
    if not len(P_):break
    u=m.edges_unique;A=ss.coo_matrix((np.ones(len(u)*2),(np.r_[u[:,0],u[:,1]],np.r_[u[:,1],u[:,0]])),shape=(len(V),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    w=np.clip((.009-cKDTree(P_).query(V,workers=-1)[0])/.004,0,1)[:,None]
    for _ in range(40):V=V+(A@V-V)*w*.8
np.savez(sys.argv[2],**{k:z[k] for k in z.files if k!='v'},v=V)
