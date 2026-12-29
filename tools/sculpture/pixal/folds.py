"""folds.py : calms the lumps that the shape model leaves in stone and cloth, and keeps folds and edges. On a coarse copy the normals are averaged with neighbours that face almost the same way, mostly along each fold, then the skin follows them; the fine skin takes over that move"""
import numpy as np,scipy.sparse as ss,trimesh,fast_simplification as fs,igl,manifold3d as m3
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));un=lambda n:n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
def clean(V,F): # thin triangles from older joins would fold over
    o=m3.Manifold(m3.Mesh64(np.asarray(V,float),np.asarray(F).astype('u8'))).simplify(6e-6).to_mesh64();return np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
def calm(V,F,w,sig=.15,steps=40,target=90000,across=.12):
    """w = how much each point may move, 0 to 1"""
    v0,f0=fs.simplify(V.astype('f4'),F,target_count=target);v0=v0.astype(float);m=trimesh.Trimesh(v0,f0,process=True);v0=m.vertices.copy();f0=m.faces
    C=v0[f0].mean(1);N=un(m.face_normals);A=m.area_faces;E=m.face_adjacency
    i,j=np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]];d=un(C[j]-C[i]);nf=len(f0);W=ss.csr_matrix((A[j],(i,j)),shape=(nf,)*2);W=ss.diags(1/np.maximum(np.asarray(W.sum(1)).ravel(),1e-12))@W
    S=N.copy()
    for _ in range(6):S=un(S+W@S)
    q=((S[j]-S[i])**2).sum(1);M=np.stack([np.bincount(i,q*d[:,a]*d[:,b],nf) for a in range(3) for b in range(3)],1)
    for _ in range(25):M=.5*M+.5*(W@M)
    T=M.reshape(-1,3,3);T=T+1e3*np.trace(T,axis1=1,axis2=2)[:,None,None]*np.einsum('ni,nj->nij',S,S)+1e-12*np.eye(3);al=np.linalg.eigh(T)[1][:,:,0]
    n=N.copy();base=A[j]*(across+(1-across)*(d*al[i]).sum(1)**2)
    for k in range(steps):
        G=un(n+W@n) if k<steps//2 else n;g=base*np.exp(-((G[i]-G[j])**2).sum(1)/(2*sig**2));n=un(n*A[:,None]*.3+ss.csr_matrix((g,(i,j)),shape=(nf,)*2)@n)
    J=f0.ravel();R=np.repeat(np.arange(nf),3);cnt=np.maximum(np.bincount(J,A[R],len(v0)),1e-12)[:,None];v=v0.copy()
    for k in range(40):
        h=((v[f0].mean(1)[R]-v[J])*n[R]).sum(1)[:,None]*n[R]*A[R][:,None];v+=np.stack([np.bincount(J,h[:,a],len(v0)) for a in range(3)],1)/cnt
    D=v-v0;_,I,Q=igl.point_mesh_squared_distance(V,v0,f0.astype('i8'));b=trimesh.triangles.points_to_barycentric(v0[f0[I]],Q);X=np.nan_to_num((D[f0[I]]*b[...,None]).sum(1))
    r_=np.linalg.norm(X,axis=1);X*=np.minimum(1,.015/np.maximum(r_,1e-9))[:,None]
    e=trimesh.Trimesh(V,F,process=False).edges_unique;K=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();K=ss.diags(1/np.maximum(np.asarray(K.sum(1)).ravel(),1))@K
    u=V+X*w[:,None]
    for k in range(6):
        for l in (.5,-.53):u=u+(K@u-u)*l*w[:,None]
    t=np.linalg.norm(u-V,axis=1);print(len(v0),'moved mm',(np.percentile(t[w>.5],[50,95,100])*1e3).round(1));return u
