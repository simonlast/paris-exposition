"""plumes.py in.npz out.npz : the train as separate feathers, each a thin leaf that lifts off the body towards its tip. A tip sits where the print goes from light to dark down the train; where no photograph sees, the spacing is the same and the place is inferred. Along both edges they fan outwards, as in the print"""
import sys,numpy as np,trimesh,cv2,manifold3d as m3;from scipy.spatial import cKDTree;from scipy import ndimage as nd;from solid import fair
sm=lambda a:(lambda a:a*a*(3-2*a))(np.clip(a,0,1));z=np.load(sys.argv[1]);v=z['v'].astype(float);F=z['f'];P=np.load('o/cams.npz')['a'];O=-np.linalg.inv(P[:,:3])@P[:,3]
u=np.array([.93,0,-.36]);u/=np.linalg.norm(u);t=v@u;y=v[:,1];lim=np.interp(y,[1.0,1.1,1.4,1.7,1.9,2.0],[.0,.03,.15,.28,.40,.46])
T=sm((lim-t)/.012)*sm((y-.935)/.03)*sm((1.885-y+.5*(t-.3))/.06)
q_=fair(v,F,.0035+.012*T);d_=np.linalg.norm(q_-v,axis=1);thin=sm((d_-.0012)/.0015)*(1-sm(T*4))*(v[:,1]>1.68)*(v[:,1]<1.96);v=v+(q_-v)*(1-thin)[:,None];m=trimesh.Trimesh(v,F,process=False);n=np.array(m.vertex_normals)
i=T>.8;c=np.array([v[i&(abs(y-a)<.02)].mean(0) for a in np.arange(1.0,1.8,.05)]);o=c.mean(0);g=np.linalg.svd(c-o)[2][0];g*=-np.sign(g[1])
s=(v-o)@g;s0,s1=s[i].min(),s[i].max();apex=o+g*(s0-.75);rng=np.random.default_rng(5);torn=0;w=np.where(T>.02)[0]
v=v-n*(.010*T)[:,None];bw=sm((y-.70)/.05)*sm((1.02-y)/.03)*(1-T);v=v+(fair(v,F,.012+0*T)-v)*bw[:,None];V=v[w];Nn=n[w];tree=cKDTree(V)
co=1.
for _ in range(5):
    Nn=Nn[tree.query(V,k=40,workers=3)[1]].mean(1);q_=np.linalg.norm(Nn,axis=1);co=co*q_;Nn/=q_[:,None]
VA=np.where((tree.query(v,workers=3)[0]<.2))[0];VA_,NA=v[VA],n[VA];tA=cKDTree(VA_)
for _ in range(4):NA=NA[tA.query(VA_,k=30,workers=3)[1]].mean(1);NA/=np.linalg.norm(NA,axis=1)[:,None]
f_=np.clip((s[w]-s0)/(s1-s0),0,1);A=O-o;B=np.cross(g,A);B/=np.linalg.norm(B);b=(V-o)@B;bins=np.clip((f_*20).astype(int),0,19)
lo,hi=[nd.gaussian_filter1d(np.array([np.percentile(b[bins==k],q) if (bins==k).any() else 0 for k in range(20)]),1.2,mode='nearest') for q in(3,97)];x_=np.linspace(.025,.975,20);e=2*(b-np.interp(f_,x_,lo))/(np.interp(f_,x_,hi)-np.interp(f_,x_,lo))-1
flow=V-apex;flow/=np.linalg.norm(flow,axis=1)[:,None];flow=flow+B*(1.0*np.sign(e)*np.abs(e).clip(0,1)**3)[:,None];flow-=(flow*Nn).sum(1)[:,None]*Nn;flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-9
# the print: light above the tip, dark past it
im=cv2.imread('dl/raw.jpg').astype('f4').mean(2);l=np.log((im/255)**2.2+.02);l=cv2.GaussianBlur(l,(0,0),.9)-cv2.GaussianBlur(l,(0,0),9)
px=lambda p:(lambda q:np.stack([q[:,1]/q[:,2],q[:,0]/q[:,2]]))(np.c_[p,np.ones(len(p))]@P.T);at=lambda d:nd.map_coordinates(l,px(V+flow*d),order=1)
rt=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,F,process=False),scale_to_box=False);d=O-V;d/=np.linalg.norm(d,axis=1)[:,None];see=((Nn*d).sum(1)>.15)&~rt.intersects_any(V+n[w]*.006,d)
score=np.where(see,(at(-.022)+at(-.012))/2-(at(.010)+at(.018))/2,0)+rng.random(len(V))*np.where(see,.05,1e-3);print('seen',see.mean().round(2),'feathers wanted from',len(V))
m_=trimesh.Trimesh(v,F,process=False);E_=m_.edges_unique;on=T>.45;E_=E_[on[E_].all(1)];import scipy.sparse as ss;lab=ss.csgraph.connected_components(ss.coo_matrix((np.ones(len(E_)),E_.T),shape=(len(v),)*2))[1];main=lab==np.bincount(lab[on]).argmax()
free=main[w]&(np.abs(Nn@g)<.55)&(f_>.035)&(co>.45)&((flow@g)>.45)&~((V[:,1]>1.62)&(Nn[:,1]<-.25))&((lim-t)[w]>.02+.05*(V[:,1]>1.6));print('kept',free.mean().round(2));tips=[]
for c in np.argsort(-score):
    if not free[c]:continue
    k=.8+.5*f_[c];g_=rng.uniform(.75,1.2);j=np.array(tree.query_ball_point(V[c],.085*k));a=(V[j]-V[c])@flow[c];q=(V[j]-V[c])@np.cross(Nn[c],flow[c]);ok=(Nn[j]@Nn[c]>0);free[j[ok&((a/(.047*k*g_))**2+(q/(.029*k*g_))**2<1)]]=False;tips.append(c)
print('feathers',len(tips));S=[]
R,Q=27,9;p=np.linspace(0,1,R)[:,None]*np.ones(Q);q=np.linspace(-1,1,Q)[None]*np.ones((R,1));I=np.arange(R*Q).reshape(R,Q);quad=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4);top=np.r_[quad[:,[0,1,2]],quad[:,[0,2,3]]];K=R*Q
rim=np.r_[I[:,0],I[-1,1:],I[::-1,-1][1:],I[0,::-1][1:]];rim=rim[:-1] if rim[0]==rim[-1] else rim;nx=np.roll(rim,-1)
def solid(a_,b_):
    ff=np.r_[top,top[:,::-1]+K,np.c_[rim,rim+K,nx],np.c_[nx,rim+K,nx+K]];tm=trimesh.Trimesh(np.r_[a_,b_],ff,process=False)
    if tm.volume<0:tm.invert()
    S.append(m3.Manifold(m3.Mesh64(np.array(tm.vertices),np.array(tm.faces).astype('u8'))))
def leaf(W,L,bend,k,tight=.62):
    wd=np.minimum(1,(p/.35+.10))**.7*np.where(p>tight,np.sqrt(np.maximum(1-((p-tight)/(1.005-tight))**2,.004)),1);xx=q*W*wd*(1-.16*(np.abs(q)>.95)*(np.arange(R)[:,None]%3==2));aa=(p-1)*L-.30*np.abs(xx)
    barb=.0011*np.cos(2*np.pi*((p*L-.9*np.abs(xx))/.0105))*np.clip(np.abs(q)*3,0,1)*np.clip((1-np.abs(q))*4,0,1) # the vanes: slanting grooves on both sides of the rib
    return xx,aa,barb
for c in tips:
    f=f_[c];k=.8+.5*f;L0=.165*k*rng.uniform(.8,1.3)*(.4+.6*sm(f/.22));W0=min(.0285*k*rng.uniform(.75,1.2),.034);r_=rng.normal()*.17;D=flow[c]*np.cos(r_)+np.cross(Nn[c],flow[c])*np.sin(r_);X=np.cross(Nn[c],D);bend=rng.normal()*.35;lift=rng.uniform(.022,.050)*k;tight=rng.uniform(.45,.65)
    for h_ in(1,.65,.42):
        L=L0*h_;W=W0*h_**.4;xx,aa,barb=leaf(W,L,bend,k,tight);G=V[c]+D*aa[...,None]+X*(xx+bend*(p-.5)**2*L)[...,None]
        dd,j=tA.query(G.reshape(-1,3),k=8);ww=1/(dd+.004);ww/=ww.sum(1)[:,None];N_=(NA[j]*ww[...,None]).sum(1);N_/=np.linalg.norm(N_,axis=1)[:,None];C_=(VA_[j]*ww[...,None]).sum(1);G=G.reshape(-1,3);G=G-(((G-C_)*N_).sum(1))[:,None]*N_
        G_=G.reshape(R,Q,3);long=max(np.linalg.norm(np.diff(G_,axis=0),axis=2).max()*(R-1)/L,np.linalg.norm(np.diff(G_,axis=1),axis=2).max()*(Q-1)/(2*W))
        if long<=2.6:break
    if long>2.6:torn+=1;continue # it would span a gap to another part
    up=(-.004+lift*h_*p**2*(1-.25*e[c]**2)*(.25+.75*sm(f/.22))-.0065*q**2*np.sqrt(p)+.0022*np.exp(-(xx/.0022)**2)+barb).ravel();free_=sm((p.ravel()-.62)/.38);dn=np.minimum(up-.005,(-.012)*(1-free_)+(up-.0085+.003*np.abs(q.ravel()))*free_);solid(G+N_*up[:,None],G+N_*dn[:,None]) # stone left under each feather, only its tip stands free
# the fringe: along both edges of the train, as the print sees it, narrow feathers stand out side by side
Y,Xp=px(V);kn=main[w]&(T[w]>.5)&(f_>.10);ah=A/np.linalg.norm(A);nf=0
for side,ang,step in((1,.62,.026),(-1,.42,.040)):
    e0=np.cross(ah,g);e0*=side*np.sign(np.diff(px(np.array([o,o+e0*.05]))[1])[0])
    for sc in np.arange(s[w][kn].min()+.02,s[w][kn].max()-.02,step):
        i_=np.where(kn&(np.abs(s[w]-sc)<.008)&see)[0]
        if len(i_)<5:continue
        c=i_[(Xp[i_]*side).argmax()];k=.8+.5*f_[c];L=(.135 if side>0 else .085)*k*rng.uniform(.8,1.25);W=.0140*k*rng.uniform(.8,1.25);an=ang+rng.normal()*.12;D=flow[c]-(flow[c]@ah)*ah;D/=np.linalg.norm(D);D=D*np.cos(an)+(e0-(e0@D)*D)*np.sin(an);D/=np.linalg.norm(D);X=np.cross(ah,D);xx,aa,barb=leaf(W,L,0,k,.35)
        G=(V[c]-Nn[c]*.012+ah*(.012*side*(side>0)+.004*rng.normal())+D*(aa+L*(.42 if side>0 else .62))[...,None]+X*(xx+.12*side*(p-.4)**2*L)[...,None]).reshape(-1,3);up=(.0045-.004*q**2+.0016*np.exp(-(xx/.0018)**2)+barb*.7).ravel();solid(G+ah*up[:,None],G+ah*(up-.0115+.004*np.abs(q.ravel()))[:,None]);nf+=1
print('fringe',nf)
print('torn',torn,'bad',sum(s.status()!=m3.Error.NoError for s in S));S=[s for s in S if s.status()==m3.Error.NoError]
body=m3.Manifold(m3.Mesh64(v,F.astype('u8')));print(body.status());r=m3.Manifold.batch_boolean([body]+S,m3.OpType.Add);o_=max(r.decompose(),key=lambda a:a.volume()).to_mesh64();a=np.array(o_.vert_properties)[:,:3];np.savez(sys.argv[2],v=a,f=np.array(o_.tri_verts).astype('i4'));print('done',len(a))
