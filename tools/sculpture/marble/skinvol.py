"""skinvol.py: the whole woman as one closed volume at 1 mm. Slits at the armpit and the fork are closed inside the volume, the band round every
join is softened, and everywhere else the skin is put back onto the carved surface. h/vol-in.npz -> vertices, faces"""
import numpy as np,trimesh,scipy.ndimage as nd,sys,subprocess,os,time
from scipy.spatial import cKDTree as KD
from skimage import measure
ST=.001;LO=np.array([-.4705,-1.0755,-.1705]);N=np.array([740,1970,620]);CO=4;SLAB=280;PAD=40
# rough places marked on the last look (mend.py): crown wrist, waist fold, small of the back, slits at the fork and under the right arm
_M=dict(np.load('h/mend.npz'));WRIST=np.array([[.123,-.107,.333]])
fade=lambda d,a,b:(lambda t:t*t*(3-2*t))(np.clip((b-d)/(b-a),0,1))
def zones(z,P):
    kd=lambda q,r:KD(q).query(P,distance_upper_bound=r)[0].clip(0,r);y=P[:,1];cut=float(z['cut'])
    off=1-fade(kd(z['arm'],.03),.006,.016);web=fade(kd(z['web'],.08),.026,.06);fk=fade(kd(z['fk'],.07),.022,.05)
    w=np.max([fade(np.abs(y+.165),.018,.05)*off,fade(np.abs(y+.585),.012,.04),fade(kd(z['fill'],.05),.006,.04)*off,fade(kd(z['gp'],.06),.008,.045)*off,web,fk*off,.8*fade(kd(z['lz'],.06),.02,.05),fade(np.abs(y-cut-.006),.011,.034),fade(kd(_M['sharp'],.04),.010,.035),fade(kd(_M['back'],.07),.022,.06),.75*fade(kd(_M['waist'],.05),.012,.045),fade(kd(_M['wrist'],.075),.03,.07),fade(kd(WRIST,.06),.018,.05)],0)
    return w,np.maximum(web,fk*off)
def slab(k):
    from trimesh.ray.ray_pyembree import RayMeshIntersector as R
    z=dict(np.load('h/vol-in.npz'));V,F=z['v'],z['f'];y0=k*SLAB;y1=min(y0+SLAB+1,N[1]);a=max(0,y0-PAD);a-=a%CO;b=min(N[1],y1+PAD);b=a+((b-a)//CO)*CO;ny=b-a
    x=LO[0]+(np.arange(N[0])+.5)*ST+1.3e-6;y=LO[1]+(np.arange(a,b)+.5)*ST+1.7e-6;keep=(V[F][:,:,1].max(1)>y[0]-.002)&(V[F][:,:,1].min(1)<y[-1]+.002);F=F[keep]
    if not len(F):return
    I=R(trimesh.Trimesh(V,F,process=False),scale_to_box=False);X,Y=np.meshgrid(x,y,indexing='ij');o=np.c_[X.ravel(),Y.ravel(),np.full(X.size,1.)]
    def cast(o):   # hits, their direction, and the rays whose count does not close
        loc,ir,it=I.intersects_location(o,np.tile([0,0,-1.],(len(o),1)),multiple_hits=True);n=np.cross(V[F[it,1]]-V[F[it,0]],V[F[it,2]]-V[F[it,0]])[:,2];sg=np.sign(n)
        od=np.lexsort((loc[:,2],ir));a_,so=ir[od],sg[od];st=np.r_[0,np.flatnonzero(np.diff(a_))+1];cs=np.cumsum(so);first=np.repeat(cs[st]-so[st],np.diff(np.r_[st,len(a_)]));lv=-(cs-first);bad=np.zeros(len(o),bool);bad[a_[lv<-.5]]=True;return loc,ir,sg,bad|(np.abs(np.bincount(ir,sg,len(o)))>.5)
    loc,ir,sg,bad=cast(o);n0=bad.sum();rg=np.random.default_rng(1)
    for _ in range(12):   # a ray that slips through an edge is sent again a hair beside it
        j=np.flatnonzero(bad)
        if not len(j):break
        o2=o[j]+np.c_[rg.uniform(-.45,.45,(len(j),2))*ST,np.zeros(len(j))];l2,i2,s2,b2=cast(o2);kk=~bad[ir];good=~b2[i2];loc=np.vstack([loc[kk],l2[good]]);ir=np.r_[ir[kk],j[i2[good]]];sg=np.r_[sg[kk],s2[good]];bad[j[~b2]]=False
    kk=~bad[ir];loc,ir,sg=loc[kk],ir[kk],sg[kk];print('rays sent again',n0,'left',bad.sum());bad=bad.reshape(N[0],ny)
    zc=np.clip((loc[:,2]-LO[2])/ST,0,N[2]-1e-3);c=zc.astype(int);fr=zc-c;df=np.zeros((len(o),N[2]+1),'f4');np.add.at(df,(ir,c),-sg*(1-fr));np.add.at(df,(ir,c+1),-sg*fr);np.cumsum(df,1,out=df);occ=df[:,:-1].reshape(N[0],ny,N[2]).clip(0,1);del df
    ii=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);occ=occ[ii[0],ii[1]]
    cg=occ.reshape(N[0]//CO,CO,ny//CO,CO,N[2]//CO,CO).mean((1,3,5));g=[LO[i]+[0,a*ST,0][i]+(np.arange(cg.shape[i])+.5)*CO*ST for i in range(3)];P=np.stack(np.meshgrid(*g,indexing='ij'),-1).reshape(-1,3);near=nd.binary_dilation((cg>.02)&(cg<.98),iterations=4).ravel();w=np.zeros(len(P));cl=w.copy();w[near],cl[near]=zones(z,P[near]);w=w.reshape(cg.shape);cl=cl.reshape(cg.shape)
    if cl.max()>0:
        r=3;bl=np.stack(np.meshgrid(*[np.arange(-r,r+1)]*3,indexing='ij'),-1);bl=(bl**2).sum(-1)<=r*r+.5;cc=nd.gaussian_filter(nd.binary_closing(np.pad(cg>.5,r+1),bl)[r+1:-r-1,r+1:-r-1,r+1:-r-1].astype('f4'),.8);cg=np.maximum(cg,cc*cl)
    f1=nd.gaussian_filter(cg,.0062/ST/CO);w2=np.zeros(len(P));w2[near]=fade(KD(_M['wrist']).query(P[near],distance_upper_bound=.075)[0].clip(0,.075),.024,.065);f1=f1+(nd.gaussian_filter(cg,.0115/ST/CO)-f1)*w2.reshape(cg.shape);up=lambda q:nd.uniform_filter(nd.uniform_filter(nd.zoom(q.astype('f4'),CO,order=1,grid_mode=True,mode='nearest'),5),3);W=up(w);f=nd.gaussian_filter(occ,1.25,truncate=3);f+=(up(f1)-f)*W;del occ
    s0=y0-a;s1=y1-a;f=f[:,s0:s1];f[0]=f[-1]=0;f[:,:,0]=f[:,:,-1]=0
    if y0==0:f[:,0]=0
    if y1==N[1]:f[:,-1]=0
    if f.max()<.5:return
    v,t,_,_=measure.marching_cubes(f,.5);v=v+[0,y0,0];np.savez(f'/tmp/vol/{k}.npz',v=v,f=t);print('slab',k,len(t),'bad rays',bad.sum(),flush=True)
def run(keep=False,only=None):
    os.makedirs('/tmp/vol',exist_ok=True);keep or [os.remove('/tmp/vol/'+q) for q in os.listdir('/tmp/vol')];t0=time.time();n=int(np.ceil(N[1]/SLAB));q=list(only or []) if keep else list(range(n));pr=[]
    env=dict(os.environ,OMP_NUM_THREADS='2',OPENBLAS_NUM_THREADS='2')
    while q or pr:
        while q and len(pr)<2:pr.append(subprocess.Popen([sys.executable,'skinvol.py',str(q.pop(0))],env=env))
        time.sleep(.5);assert not any(p.poll() for p in pr if p.poll() is not None);pr=[p for p in pr if p.poll() is None]
    VV,FF,k=[],[],0
    for i in range(n):
        if os.path.exists(f'/tmp/vol/{i}.npz'):d=np.load(f'/tmp/vol/{i}.npz');VV.append(d['v']);FF.append(d['f']+k);k+=len(d['v'])
    V=np.vstack(VV);F=np.vstack(FF);to=np.arange(len(V));off=np.r_[0,np.cumsum([len(q) for q in VV])]
    for i in range(len(VV)-1):   # neighbouring slabs share one plane of points
        y=VV[i][:,1].max();A=off[i]+np.flatnonzero(VV[i][:,1]>y-1e-4);B=off[i+1]+np.flatnonzero(VV[i+1][:,1]<y+1e-4);d,j=KD(V[A]).query(V[B]);to[B]=A[j]
        if len(A)!=len(B) or d.max()>.05 or len(np.unique(j))!=len(j):print('plane',i,len(A),len(B),'worst',d.max().round(3),flush=True)
    F=to[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])];V=V.astype('f8')
    V=LO+(V+.5)*ST;m=trimesh.Trimesh(V,F,process=False)
    if m.volume<0:F=F[:,::-1];m=trimesh.Trimesh(V,F,process=False)
    cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(F)),min_len=1);big=max(cc,key=len);F=F[np.sort(big)];u,iv=np.unique(F,return_inverse=True);V=V[u];F=iv.reshape(-1,3);m=trimesh.Trimesh(V,F,process=False);print('volume skin',round(time.time()-t0),'s',len(F),'closed',m.is_watertight,'loose parts dropped',len(cc)-1,'handles',1-m.euler_number//2,flush=True)
    # back onto the carved surface wherever nothing was softened
    z=dict(np.load('h/vol-in.npz'));OV,OF=z['v'],z['f'];om=trimesh.Trimesh(OV,OF,process=False);on=om.vertex_normals;w,_=zones(z,V);d,j=KD(OV).query(V,k=4,workers=4);u=1/(d+2e-4)**2;u/=u.sum(1,keepdims=True);h=(((V[:,None]-OV[j])*on[j]).sum(-1)*u).sum(1);nn=(on[j]*u[...,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);g=(np.abs(h)<.002)&((nn*m.vertex_normals).sum(1)>.6)
    V=V-nn*(np.clip(h,-.002,.002)*g*(1-np.clip(w*1.15,0,1)))[:,None];print('put back mm',np.percentile(np.abs(h[g&(w<.1)]),[50,95]).round(5)*1000)
    # the finest ripple of the grid goes, by smoothing that keeps volume (features under 3 mm only), stronger where the skin is new
    import scipy.sparse as sp
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E),'f4'),(E[:,0],E[:,1])),(len(V),len(V))).tocsr();dg=np.asarray(A.sum(1)).ravel();A=sp.diags((1/dg).astype('f4'))@A;k=(.35+.65*np.clip(w*1.5,0,1))[:,None];V1=V.copy()
    for i in range(12):V=V+(A@V-V)*.55*k;V=V-(A@V-V)*.57*k
    print('ripple taken off mm',(np.percentile(np.linalg.norm(V-V1,axis=1),[50,95,99.9])*1000).round(3))
    return V,F
if __name__=='__main__':slab(int(sys.argv[1]))
