"""whole.py: mother, child, plinth, post and block fused into one closed solid -> h/whole.npz"""
import numpy as np,trimesh,sys,json
from manifold3d import Manifold,Mesh
from stand import stand,C,FP,HX,HY
S,OX,OY=json.load(open('crop.json'))
z=np.load('h/hands.npz');v=z['v'].astype('f8');f=z['f'];nb=len(np.load('h/body.npz')['v']);n0=len(v)-nb;FL=-1.06
def px(p):q=p-C;return np.c_[((HX+q[:,0]/-q[:,2]*FP)-OX)/S,((HY-q[:,1]/-q[:,2]*FP)-OY)/S]
def close(v,f,name):
    u,i=np.unique(f,return_inverse=True);v=v[u];f=i.reshape(-1,3);m=trimesh.Trimesh(v,f,process=False)
    cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(f)),min_len=1);f=f[np.sort(np.concatenate([c for c in cc if len(c)>3000]))]
    for _ in range(6):   # drop ears so that every rim point has one way round
        e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);q,c=np.unique(e,axis=0,return_counts=True);r=q[c==1];d=np.bincount(r.ravel(),minlength=len(v));bad=d>2
        if not bad.any():break
        f=f[~bad[f].any(1)]
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);key=lambda a:a[:,0]*len(v)+a[:,1];rim=e[~np.isin(key(e),key(e[:,::-1]))];nx=dict(rim.tolist());V=[v];F=[f];k=len(v);loops=0
    while nx:
        a,b=nx.popitem();L=[a,b]
        while L[-1] in nx:L.append(nx.pop(L[-1]))
        L=np.array(L[:-1]);V.append(v[L].mean(0)[None]);F.append(np.c_[np.roll(L,-1),L,np.full(len(L),k)]);k+=1;loops+=1
    v,f=np.vstack(V),np.vstack(F);t=trimesh.Trimesh(v,f,process=False);print(name,'loops',loops,'closed',t.is_watertight,'volume',round(t.volume,4),flush=True)
    M=Manifold(Mesh(vert_properties=v.astype('f4'),tri_verts=f.astype('u4')));print('  ',M.status(),M.num_tri());return M
top=(f<n0).all(1)
# toes that dip below the floor are pressed flat onto it
low=v[:,1]<FL+.03;t=(v[low,1]-FL)/.03;v[low,1]=FL+.03*np.where(t>0,np.maximum(t,.0)**1.0,0)-.0015
y0=np.load('h/all.npz')['v'][:,1];CUT=.53;bf=np.load('h/body.npz')['f']+n0
fa=f[top];fa=fa[(y0[fa]>CUT).all(1)];fb=bf[(y0[bf]<CUT+.012).any(1)];TB=np.load('h/tubes.npz');fb=fb[~TB['cut'][fb].any(1)]
# the fine piece glides onto the body's own skin towards the cut
from scipy.spatial import cKDTree
m_=trimesh.Trimesh(v,bf,process=False);E=m_.edges_unique
import scipy.sparse as sp
Q=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(v),len(v))).tocsr();Q=sp.diags(1/np.maximum(np.asarray(Q.sum(1)).ravel(),1))@Q
qx=px(v)
for c_ in((601,371),):
    a=np.where((np.arange(len(v))>=n0)&(np.linalg.norm(qx-c_,axis=1)<9)&(v[:,2]>.0))[0];w=np.zeros(len(v));w[a]=np.exp(-((qx[a]-c_)**2).sum(1)/18)
    for _ in range(5):v+=(Q@v-v)*(w*.8)[:,None]
u_,i_=np.unique(fb,return_inverse=True);sv,sf=trimesh.remesh.subdivide_loop(v[u_],i_.reshape(-1,3),iterations=1);
sn=trimesh.Trimesh(sv,sf,process=False).vertex_normals;i=np.where((np.arange(len(v))<n0)&(y0>CUT-.003)&(y0<CUT+.05))[0]
u=np.where((sv[:,1]>v[i,1].min()-.02)&(sv[:,1]<v[i,1].max()+.02))[0];d,k=cKDTree(sv[u]).query(v[i],k=6);w=1/(d+4e-4)**3;w/=w.sum(1,keepdims=True);h=(((v[i][:,None]-sv[u][k])*sn[u][k]).sum(-1)*w).sum(1);nn=(sn[u][k]*w[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
t=np.clip((y0[i]-CUT-.002)/.012,0,1);t=1-t*t*(3-2*t);g=(np.abs(h)<.004)&(d[:,0]<.003);print('step at the cut mm',np.percentile(np.abs(h[y0[i]<CUT+.003]),[50,95,99]).round(5)*1000,(~g).sum());v[i[g]]-=nn[g]*(h*t)[g,None]
A=close(v,fa,'head');B=close(sv,sf,'body')
c=np.load('h/child.npz');cv=c['v'].astype('f8');cf=c['f'];M=trimesh.Trimesh(cv,cf,process=False);P=[close(cv,M.faces[k],'child') if len(k)>3000 else None for k in trimesh.graph.connected_components(M.face_adjacency,min_len=50)]
G=A+B
for s_ in 'RL':
    q_=Manifold(Mesh(vert_properties=TB['v'+s_].astype('f4'),tri_verts=TB['f'+s_].astype('u4')));print('thigh',s_,q_.status(),round(q_.volume(),4));G=G+q_
KID=[p for p in P if p is not None]
# her left armpit: arm and chest stay joined down to the photograph's fork
def ball(p,r):
    t=trimesh.creation.icosphere(subdivisions=2,radius=r).vertices;return t+p
AL=np.load('h/arms.npz')['L']>.5;AR=np.load('h/arms.npz')['R']>.5;w0=v[n0:];pw=px(w0);web=[];WEB=[]
for r in range(332,404,6):
    k=(r-332)/72;rad=.015*(1-k)+.012*k;b_=np.abs(pw[:,1]-r)<4;i_=np.where(b_&AL)[0];j_=np.where(b_&~AL&~AR&(pw[:,0]>740)&(pw[:,0]<900))[0]
    j_=j_[pw[j_,0]>pw[j_,0].max()-26];i_=i_[pw[i_,0]<pw[i_,0].min()+22];dd_,kk_=cKDTree(w0[j_]).query(w0[i_]);n_=np.argsort(dd_)[:25];p=w0[i_[n_]].mean(0);q=w0[j_[kk_[n_]]].mean(0);sh=(C-p)/np.linalg.norm(C-p)*.012*(1-k);p=p+sh;q=q+sh;d_=p-q;l_=max(np.linalg.norm(d_),1e-4);web.append((p+d_/l_*rad*1.1,q-d_/l_*rad*1.1,rad));WEB+=[p,q,(p+q)/2]
print('armpit gap cm',[round(float(np.linalg.norm(a_-b_)*100),1) for a_,b_,_ in web])
for (a1,b1,r1),(a2,b2,r2) in zip(web[:-1],web[1:]):G=G+Manifold.hull_points(np.vstack([ball(a1,r1),ball(b1,r1),ball(a2,r2),ball(b2,r2)]).astype('f4'))
WEB=np.array(WEB)
m_=G.to_mesh();np.savez('h/pre.npz',v=np.array(m_.vert_properties)[:,:3],f=np.array(m_.tri_verts).astype('i8'),web=WEB,w0=w0[AL|AR])
import reskin
G=reskin.run(G,TB,WEB,w0,AL,AR,px,CUT)
for p in KID:G=G+p
def box(a,b,bev=.004):
    a,b=np.array(a,float),np.array(b,float);q=[]
    for sx in(0,1):
        for sy in(0,1):
            for sz in(0,1):
                s=np.array([sx,sy,sz]);p=a+(b-a)*s
                for k in range(3):o=p.copy();j=[i for i in range(3) if i!=k];o[j]+=np.where(s[j]>0,-bev,bev);q.append(o)
    return Manifold.hull_points(np.array(q,'f4'))
q=px(v);h=(v[:,1]<-.9)&(np.abs(q[:,0]-930)<7)&(v[:,0]>.05);hb=v[h][v[h][:,1].argmin()];print('heel over the post',hb.round(3),px(hb[None]).round())
G=G+box([hb[0]-.011,FL-.01,hb[2]-.012],[hb[0]+.011,hb[1]+.012,hb[2]+.012],.002)
L=cv[(cv[:,1]<-.985)&(cv[:,0]<cv[(cv[:,1]<-1.04),0].min()-.0+.03)&(cv[:,2]<.36)];l=cv[(cv[:,1]<-1.018)&(cv[:,2]<.36)];print('low block under',l.min(0).round(3),l.max(0).round(3))
G=G+box([l[:,0].min()-.012,FL-.01,l[:,2].min()-.012],[l[:,0].max()+.012,l[:,1].min()+.004,l[:,2].max()+.012],.002)
a=np.vstack([v[v[:,1]<FL+.03],cv[cv[:,1]<FL+.05],hb[None]]);x0,x1,z0,z1=a[:,0].min()-.035,a[:,0].max()+.035,a[:,2].min()-.035,a[:,2].max()+.02;print('plinth',np.round([x0,x1,z0,z1],3))
G=G+box([x0,FL-.055,z0],[x1,FL,z1],.004)
m=G.to_mesh();V=np.array(m.vert_properties)[:,:3].astype('f8');F=np.array(m.tri_verts).astype('i8');
import slide;V=slide.on(V);t=trimesh.Trimesh(V,F,process=False);print('whole',t.is_watertight,len(F),'pieces',len(G.decompose()),'mass centre',t.center_mass.round(3))
np.savez('h/whole.npz',v=V.astype('f4'),f=F)
