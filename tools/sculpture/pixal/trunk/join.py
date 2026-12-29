"""join.py out.npz : the carved woman, her raised arms, and trunk and foot from the computed shape, joined as distances into one stone"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-1.90,-.14,6.98]);n=np.ceil((np.array([-1.14,1.96,7.86])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
def field(p,BW=.03,at=.5,sole=None):
    z=np.load(p);v,f=np.asfortranarray(z['v'].astype(float)),np.asfortranarray(z['f'].astype('i4'));near=np.zeros(tuple(n),bool);s=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),400000,seed=1)[0];i=np.round((np.vstack([v,s])-lo)/h).astype(int);i=i[((i>=0)&(i<n)).all(1)];near[tuple(i.T)]=1
    near=nd.binary_dilation(near,iterations=int(BW/h));k=np.zeros(tuple(n),bool)
    # inside or outside by winding on a grid four times coarser, exact beside the skin: holes close by themselves
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(0,n[i],3)*h for i in range(3)],indexing='ij'),-1);c=igl.fast_winding_number(v,f,np.asfortranarray(g.reshape(-1,3))).reshape(g.shape[:3]).astype('f4');W=nd.zoom(c,[n[i]/c.shape[i] for i in range(3)],order=1)[:n[0],:n[1],:n[2]] if False else nd.map_coordinates(c,np.stack(np.meshgrid(*[np.arange(n[i])/3 for i in range(3)],indexing='ij')).astype('f4'),order=1,mode='nearest')
    q=np.argwhere(near);p_=np.asfortranarray(lo+q*h);w=igl.fast_winding_number(v,f,p_);W[near]=w;ins=np.abs(W)>(at if sole is None else np.where(Y<sole[1]+.045,.36,at))
    if sole is not None: # the marble's feet are open below: each toe goes straight down from where it is whole
        a,b=[int(round((y-lo[1])/h)) for y in sole];ins[:,a:b]|=ins[:,b:b+1]
    d=np.sqrt(igl.point_mesh_squared_distance(p_,v,f.astype('i8'))[0]);D=np.full(tuple(n),BW,'f4');D[near]=d.clip(0,BW);D=np.where(ins,-D,D)
    # where the skin has a hole the distance jumps; even it out from both sides
    e=ins!=nd.binary_erosion(ins);e|=~ins&nd.binary_dilation(ins);far=e&(np.abs(D)>2.2*h)
    if far.any():
        z_=nd.binary_dilation(far,iterations=5);D2=nd.gaussian_filter((nd.distance_transform_edt(~ins)-nd.distance_transform_edt(ins)).astype('f4')*h,2.5).clip(-BW,BW);t=nd.gaussian_filter(z_.astype('f4'),2);D=D*(1-t)+D2*t
    return D
def even(v,f,rim,r=.026):
    import scipy.sparse as ss;from scipy.sparse.linalg import spsolve;from scipy.spatial import cKDTree as KD
    # the band round each rim becomes the calmest surface that meets the rest without a crease
    v=v.copy();a=KD(rim).query(v)[0]<r;N=len(v);e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.unique(np.sort(e,1),axis=0);A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N)).tocsr();L=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A-ss.eye(N);Q=(L.T@L).tocsr();u,k=np.where(a)[0],np.where(~a)[0]
    x=spsolve((Q[u][:,u]+1e-7*ss.eye(len(u))).tocsc(),-(Q[u][:,k]@v[k])+1e-7*v[u]);v[u]=x;print('evened',len(u));return v
if __name__=='__main__':
    v_=np.load('o/bodyw.npz')['v'];A=field('o/s1.npz');B=field('o/bodyw.npz',sole=(-.058,-.033));M_=np.load('o/marks.npz');Q=np.load('o/armM.npz');SL,EL,SR,ER,neck=Q['SL'],Q['EL'],Q['SR'],Q['ER'],M_['neck']
    # each foot alone: together the open skins fill the gap between them
    z=np.load('o/bodyw.npz');q=z['v'][z['f']].mean(1);ft=[]
    for m in sorted(trimesh.Trimesh(z['v'],z['f'][q[:,1]<.13],process=False).split(only_watertight=False),key=lambda p:-len(p.faces))[:2]:
        V,F_=np.array(m.vertices),np.array(m.faces)
        # closed below and above by a fan over each rim
        e=np.vstack([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]);S_=set(map(tuple,e));op=np.array([x for x in e if (x[1],x[0]) not in S_]);lab=trimesh.graph.connected_component_labels(op,node_count=len(V))
        for l_ in np.unique(lab[op[:,0]]):o_=op[lab[op[:,0]]==l_];V=np.vstack([V,V[np.unique(o_)].mean(0)]);F_=np.vstack([F_,np.c_[o_[:,::-1],np.full(len(o_),len(V)-1)]])
        print('foot',len(op),trimesh.Trimesh(V,F_,process=False).is_watertight);np.savez('/tmp/foot1.npz',v=V,f=F_);ft.append(field('/tmp/foot1.npz'))
    t=sm((.10-Y)/.04);B=B*(1-t)+np.maximum(np.minimum(*ft),(.0016-abs(ft[0]-ft[1])).astype('f4'))*t
    T=nd.gaussian_filter(A,5);T=-su(-T,-(7.165+.10*np.maximum(np.abs(X+1.50)-.05,0)-Z).astype('f4')*np.ones_like(T),.09)   # no beak on the unseen side
    # above her head the computed shape stays, coming forward over her hands
    fr=-1.655+.55*np.maximum(np.abs(Z-7.42)-.06,0)**1.6
    T=-su(-T,-(fr-X).astype('f4'),.03);T=su(T,(1.66-Y).astype('f4')*np.ones_like(T)+0,.0001) if False else -su(-T,(Y-1.655).astype('f4')*np.ones_like(T),.05)
    # below it a round stem as wide as the block it stands on and as the plate shows it, one hand behind her back, widening into the crown and the foot
    from scipy.interpolate import interp1d
    y=Y.ravel();r=.153+.006*np.sin(y*5.1+1)+.004*np.sin(y*12.7)+.032*sm((.13-y)/.17)**1.3+.030*sm((y-1.50)/.2)
    d_=.16*np.linspace(0,1,1);cx=-1.452-.02*sm((y-1.5)/.2)-.045*sm((.12-y)/.15);cz=7.462-.02*sm((y-1.45)/.2)-.01*sm((.12-y)/.15);r,cx,cz=[q[None,:,None] for q in(r,cx,cz)]
    a_=np.arctan2(Z-cz,X-cx);el=1+.55*sm((Y-1.42)/.26)*np.sin(a_)**2*(1-sm((np.sin(a_)*.4+np.cos(a_)*.916)/.6)*.8)     # the widening goes sideways, not beyond the outline in the plate
    st=((np.hypot(X-cx,Z-cz)-r*el*(1+.03*np.sin(3*a_+Y*2)+.02*np.sin(5*a_-Y*3)))*.9).astype('f4');st=-su(-st,-(Y-1.70).astype('f4')*np.ones_like(st),.10);T=su(T,st,.09)
    # the slab under her feet, in the outline of the two blocks
    def blk(x0,x1,z0,z1,k=.012):
        c_,s_=np.cos(np.radians(-7.75)),np.sin(np.radians(-7.75));dx,dz=X+1.792,Z-7.5745;p=dx*c_+dz*s_;q=-dx*s_+dz*c_   # along the front faces, and out of them
        return np.maximum(np.maximum(x0-p,p-x1),np.maximum(z0-q,q-z1)).astype('f4')
    q=np.minimum(blk(-.062,.52,-.40,-.008),blk(.135,.42,-.42,.125));T=su(T,np.maximum(np.maximum(q,Y+.036),-.112-Y).astype('f4'),.012)
    L,R=[nd.gaussian_filter(field(p),1.8)-.009 for p in('o/armL.npz','o/armR.npz')]
    def rod(a,b,ra,rb):a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((X-a[0])*u[0]+(Y-a[1])*u[1]+(Z-a[2])*u[2])/(u@u),0,1);return (np.sqrt((X-a[0]-t*u[0])**2+(Y-a[1]-t*u[1])**2+(Z-a[2]-t*u[2])**2)-ra-t*(rb-ra)).astype('f4')
    # shoulder and the muscle that runs from the raised arm down to the ribs
    M=np.full(tuple(n),.05,'f4');d=np.array
    for S,E,s in((SL,EL,1),(SR,ER,-1)):
        up=(E-S)/np.linalg.norm(E-S);rib=d([neck[0]+.03,1.14,neck[2]+s*.115]);chest=d([S[0]*.4+neck[0]*.6-.045,1.36,neck[2]+s*.085])
        M=su(su(M,rod(S-up*.01,S+up*.17,.064,.054),.03),su(rod(S,rib,.050,.026),rod(S,chest,.050,.040),.03),.03);M=su(M,rod(neck+[0,-.02,0],S,.040,.046),.05);M=su(M,rod(S,d([neck[0]-.030,1.31,neck[2]+s*.118]),.055,.056),.04);c=S+d([-.014,-.17,-s*.062]);M=su(M,((np.sqrt(((X-c[0])/.105)**2+((Y-c[1])/.20)**2+((Z-c[2])/.080)**2)-1)*.082).astype('f4'),.04)
    far_=lambda W:(np.sqrt((X-W[0])**2+(Y-W[1])**2+(Z-W[2])**2)-.105).astype('f4')
    I=lambda a,b,k:-su(-a,-b.astype('f4')*np.ones_like(a),k)   # the fingers end inside the crown
    L,R=[I(I(q,np.minimum(far_(W),(W[2]-Z)*s),.02),S[1]+.055-Y,.05) for q,S,W,s in((L,SL,Q['WL'],1),(R,SR,Q['WR'],-1))]
    q=v_[v_[:,1]>v_[:,1].max()-.20];hc=(q.min(0)+q.max(0))/2;hr=np.sqrt((X-hc[0])**2+(Y-hc[1])**2+(Z-hc[2])**2);ar=su(su(L,R,.004),M,.060)
    kh=(.004+.046*np.maximum(sm((hr-.150)/.05),sm((hc[1]-.10-Y)/.05))).astype('f4');J=su(B,ar,kh);J=np.maximum(J,(.006-np.hypot(B,ar)-.02*sm((hr-.145)/.03)-.02*sm((hc[1]-.10-Y)/.03)).astype('f4'))   # her head lies against the arm, each its own form
    J=su(J,rod(neck+[0,-.03,0],neck+[-.02,.09,.0],.060,.056),.03)
    # one block: the stone goes on from the trunk to the back of her legs and hips, no light between
    k=np.radians(12);u=(X+1.452)*np.cos(k)-(Z-7.455)*np.sin(k);w=(X+1.452)*np.sin(k)+(Z-7.455)*np.cos(k);web=np.maximum.reduce(np.broadcast_arrays(np.abs(w)-.085-.030*sm((Y-.85)/.15),u-.0,-.112-.05*sm((Y-.7)/.2)+.20*np.maximum(Y-1.12,0)-u,(Y-1.42)*.6)).astype('f4');T=su(T,web,.07)
    # the plate sees her near leg whole: whatever trunk would stand before it, left of its back edge, is taken away
    from fig import P0,O as O_,R0;w_=P0[2,0]*X+P0[2,1]*Y+P0[2,2]*Z+P0[2,3];qx=(P0[0,0]*X+P0[0,1]*Y+P0[0,2]*Z+P0[0,3])/w_;zf=(X-O_[0])*R0[0,2]+(Z-O_[2])*R0[2,2]
    cut=np.maximum((qx-709.5+2.5*sm((.35-Y)/.35)+5*sm((.10-Y)/.12))*.0047,(-.005-.040*sm((.55-Y)/.2)-zf)*.9);cut=np.maximum(cut,Y-.95).astype('f4');cut=np.maximum(cut,-.032-Y);T=-su(-T,cut,.045)
    np.savez('o/her.npz',d=J[::2,::2,::2].astype('f2'),lo=lo,h=2*h);J_=J;J=su(T,J,.012)
    J=np.maximum(J,-.112-Y)
    # a furrow where she lies against the trunk
    fu=(np.maximum(np.abs(J_),np.abs(T))-.0).astype('f4');J=np.maximum(J,(.0065-fu)*1.0*sm((1.45-Y)/.05)*sm((Y-.05)/.05)-.0005) if False else np.maximum(J,.0035-np.hypot(J_,T).astype('f4')-(1-sm((1.62-Y)/.05)*sm((Y-.0)/.05))*.02)
    J=nd.gaussian_filter(J,.7)
    v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
    # every rim of the carved skin, where an arm or the cloth was taken off, is evened on the finished stone
    z=np.load('o/bodyw.npz');F=z['f'];e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,c=np.unique(e,axis=0,return_counts=True);rim=z['v'][np.unique(o[c==1])];rim=rim[rim[:,1]>.02]
    v=np.array(m.vertices);np.savez('o/raw.npz',v=v,f=m.faces);v=even(v,np.array(m.faces),rim)
    m=trimesh.Trimesh(v,m.faces,process=False)
    f=np.array(m.faces);v=fair(np.array(m.vertices),f,.010)
    from snap import snap
    z=np.load('o/bodyw.npz');v,f=snap(v,f,z['v'],z['f'],lambda p:(p[:,1]<.10)&(p[:,1]>-.040)&(p[:,0]<-1.49)&(p[:,2]>7.23)&(p[:,2]<7.46)|(np.linalg.norm(p-hc,axis=1)<.17),lambda p:np.where(p[:,1]<1,sm((.095-p[:,1])/.03),sm((.160-np.linalg.norm(p-hc,axis=1))/.03)*sm((p[:,1]-hc[1]+.105)/.02)))
    v=fair(v,f,.0015);np.savez(sys.argv[1],v=v,f=f);print(len(v),m.volume)
