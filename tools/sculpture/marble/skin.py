"""carry the Slave's carved surface onto a pose: Anny (subdivided) laid on the scan, offsets turned with the bones"""
import scipy.sparse.csgraph
import sys,json,numpy as np,torch,trimesh,scipy.sparse as sp,scipy.sparse.linalg as sl
sys.argv=['x'];import pose as Q
from person import *
who=Q.who
def mats(p,scale,place):
    """per vertex 3x3 of the bend"""
    r=turn(p['pose']);t={bone[n]:r[i] for i,n in enumerate(BENDS)};x=[None]*NB
    for j in range(NB):
        q=who.parent[j];x[j]=t.get(j,torch.eye(3)) if q<0 else (x[q]@t[j] if j in t else x[q])
    g=torch.stack([x[j]@who.set[j] for j in range(NB)]);A=torch.einsum('vk,vkab->vab',who.w,g[who.i])
    U=T([[1,0,0],[0,0,1],[0,-1,0]]);A=U@A@U.T
    return (turn(p['turn'][None])[0]@A).numpy()
R=torch.load('reg.pt');P=torch.load('pose.pt')
with torch.no_grad():
    y0=turn(R['turn'][None])[0]*torch.exp(R['scale']);r=turn(R['pose']);v,b=who.pose({bone[n]:r[i] for i,n in enumerate(BENDS)},R['build'].clamp(0,1))
    ofh=Q.ofh;c=b[bone['neck03']];v=v+(v-c)*ofh[:,None]*(torch.exp(R['head'])-1);x0=((v-b[bone['root']])@y0.T+R['place']).numpy()
    x1,b1=Q.body(P);x1=x1.numpy();A0,A1=mats(R,1,0),mats(P,1,0);hs=(1+ofh*(torch.exp(P['head']-R['head'])-1)).numpy()
    # the Slave's head is fitted at scale R.head, the mother's at P.head
f=who.faces;f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f
m=trimesh.Trimesh(x0,f,process=False);cc=trimesh.graph.connected_components(m.edges,nodes=np.arange(len(x0)));cc=sorted(cc,key=len,reverse=True);print([len(c) for c in cc[:8]],'open edges',len(trimesh.grouping.group_rows(m.edges_sorted,require_count=1)))
keep=np.isin(np.arange(len(x0)),cc[0]);re=np.cumsum(keep)-1;f=re[f[keep[f].all(1)]]
hand=np.isin(np.arange(len(x0)),who.part('finger','metac','wrist','toe'))
att=np.concatenate([x0,x1,A0.reshape(-1,9),A1.reshape(-1,9),np.c_[hs,hand,np.isin(np.arange(len(x0)),who.part('head','eye','neck03','tongue','jaw'))]],1)[keep]
for k in range(int(json.load(open('marks.json')).get('sub',2))):
    out=[]
    for c in range(0,att.shape[1],3):
        o,g=trimesh.remesh.subdivide_loop(att[:,c:c+3],f,iterations=1);out.append(o)
    att=np.concatenate(out,1);f=g
x0,x1,A0,A1,hs,hd=att[:,:3],att[:,3:6],att[:,6:15].reshape(-1,3,3),att[:,15:24].reshape(-1,3,3),att[:,24],att[:,25]
print('points',len(x0),'faces',len(f))
d=np.load('slave.npz');M=trimesh.Trimesh(d['v'],d['f'],process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);FN=M.face_normals
n=len(x0);e=trimesh.Trimesh(x0,f,process=False).edges_unique;W=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();L=sp.diags(np.asarray(W.sum(1)).ravel())-W
D=np.zeros((n,3));Wm=sp.diags(1/np.asarray(W.sum(1)).ravel())@W
A=trimesh.Trimesh(x0,f,process=False);IA=trimesh.ray.ray_pyembree.RayMeshIntersector(A,scale_to_box=False)
l,ri,ti=IA.intersects_location(x0+A.vertex_normals*3e-4,A.vertex_normals,multiple_hits=False);ins=np.zeros(n);ins[ri[np.linalg.norm(l-x0[ri],axis=1)<.03]]=1
headv=att[:,26]>.5
for _ in range(6):ins=np.maximum(ins,(Wm@ins>.15))
def unit(v):return v/np.linalg.norm(v,axis=1,keepdims=True).clip(1e-12)
def vn(x,k=3):
    N=trimesh.Trimesh(x,f,process=False).vertex_normals.copy()
    for _ in range(k):N=Wm@N
    return unit(N)
for reach,lam in((.03,6.),(.012,.8),(.007,.1)):
    x=x0+D;N=vn(x);best=np.full(n,9.);tgt=np.zeros((n,3))
    for sg in(1,-1):
        l,ri,ti=I.intersects_location(x-sg*N*1e-4,sg*N,multiple_hits=False);dd=np.linalg.norm(l-x[ri],axis=1);ok=(dd<reach)&((FN[ti]*N[ri]).sum(1)>.55)&(dd<best[ri]);best[ri[ok]]=dd[ok];tgt[ri[ok]]=l[ok]
    g=(best<9)&(hd<.3)&(ins<.5);w=g.astype(float);dn=((tgt-x)*N).sum(1)*g
    y,inf=sl.cg(sp.diags(w+2e-4)+lam*L*.2,w*dn,rtol=1e-4,maxiter=600);D=D+N*y[:,None];print(reach,'laid',g.mean().round(3),'left mm',(np.abs(dn-y)[g].mean()*1000).round(3),'of able',(g.sum()/((hd<.3)&(ins<.5)).sum()).round(3),flush=True)
y0=x0+D;R3=np.einsum('vab,vbc->vac',A1,np.linalg.inv(A0))
# delta mush: the bend is smoothed wide, the carving is put back on it in the turned frame
lbs=x1+np.einsum('vab,vb->va',R3,D)*hs[:,None]
area=trimesh.Trimesh(x0,f,process=False).area_faces;el=np.linalg.norm(x0[e[:,0]]-x0[e[:,1]],axis=1);ww=el**1.0
Wc=sp.coo_matrix((np.r_[ww,ww],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();Wc=sp.diags(1/np.asarray(Wc.sum(1)).ravel())@Wc
def mush(x,k):
    x=x.copy();s=(hd<.5)[:,None]*.9
    for _ in range(k):x=x+s*(Wc@x-x)
    return x
K=int(json.load(open('marks.json')).get('mush',160));s0,s1=mush(y0,K),mush(lbs,K)
nb=np.array([W.indices[W.indptr[i]] for i in range(n)])
def frame(s,al):
    N=vn(s,2);t=al-(al*N).sum(1,keepdims=True)*N;t=unit(t);return np.stack([N,t,np.cross(N,t)],2)
al0=np.tile([0,1.,0],(n,1));al0=np.where(np.abs(vn(s0,2)[:,1:2])>.9,[[1.,0,0]],al0);al1=unit(np.einsum('vab,vb->va',R3,al0))
F0,F1=frame(s0,al0),frame(s1,al1);Rm=np.einsum('vab,vcb->vac',F1,F0);out=s1+np.einsum('vab,vb->va',Rm,y0-s0)*hs[:,None]
# torn folds: a fair surface spanned from the sound skin around them
A1m=trimesh.Trimesh(lbs,f,process=False);I1=trimesh.ray.ray_pyembree.RayMeshIntersector(A1m,scale_to_box=False)
sm=mush(out,3);NN=trimesh.Trimesh(out,f,process=False).vertex_normals;rough=np.linalg.norm(Wm@NN-NN,axis=1)>.12;stretch=np.abs(np.log(((np.linalg.norm(out[e[:,0]]-out[e[:,1]],axis=1)+1e-6)/(el+1e-6))));st=np.zeros(n);np.maximum.at(st,e[:,0],stretch);np.maximum.at(st,e[:,1],stretch)
bad=((ins>.5)|(st>1.0)|rough)&(hd<.3)&~headv;bad=bad.astype(float)
for _ in range(5):bad=np.maximum(bad,Wm@bad>.2)
for _ in range(4):bad=np.minimum(bad,~(Wm@(1-bad)>.35))
b_=bad>.5;nc,lab=sp.csgraph.connected_components(W[b_][:,b_]);cnt=np.bincount(lab);ok=cnt[lab]>60;ix=np.where(b_)[0][ok];print('fair patches',[(int(c),out[np.where(b_)[0][lab==k]].mean(0).round(2).tolist()) for k,c in enumerate(cnt) if c>60])
Lc=sp.identity(n)-Wc;Q2=(Lc.T@Lc).tocsr();fr=np.zeros(n,bool);fr[ix]=1
K_=Q2[fr][:,fr].tocsc();rhs=-(Q2[fr][:,~fr]@out[~fr]);out[fr]=sl.spsolve(K_,rhs)
np.savez('bad.npz',bad=fr);np.savez('slaveA.npz',v=y0,f=f);np.savez('slave-body.npz',v=out,f=f)
# the scan itself, moved along: head, hair and neck keep every stroke
from scipy.spatial import cKDTree
V=d['v'];tr=cKDTree(y0);dd,ii=tr.query(V,k=24);w=1/(dd+.002)**2;w/=w.sum(1,keepdims=True)
RR=np.einsum('vk,vkab->vab',w,Rm[ii]);u,_,vt=np.linalg.svd(RR);RR=u@vt
c0=(w[...,None]*y0[ii]).sum(1);c1=(w[...,None]*out[ii]).sum(1);h=(w*hs[ii]).sum(1)
VV=c1+np.einsum('vab,vb->va',RR,V-c0)*h[:,None];np.savez('slave-scan.npz',v=VV,f=d['f'],near=dd[:,0])

np.savez('field.npz',y0=y0,out=out,Rm=Rm,hs=hs)
