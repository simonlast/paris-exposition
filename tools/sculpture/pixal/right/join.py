"""join.py out.npz : the carved woman, her arms, short hair, the garland behind her and the slab, joined as distances into one stone"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([4.78,-.01,-.36]);n=np.ceil((np.array([5.46,2.13,.30])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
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
    from garland import AX,Y1
    from scipy.spatial import cKDTree as KD
    SO=(.110,.134);B=su(field('o/carved.npz',sole=SO),field('o/footL.npz',sole=SO)+np.maximum(Y-.265,0)*.25,(.002+.010*sm((Y-.18)/.05)).astype('f4'))
    M=np.load('o/marks.npy');hc,shL,shR=M[0],M[3],M[4]
    def rod(a,b,ra,rb):a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((X-a[0])*u[0]+(Y-a[1])*u[1]+(Z-a[2])*u[2])/(u@u),0,1);return (np.sqrt((X-a[0]-t*u[0])**2+(Y-a[1]-t*u[1])**2+(Z-a[2]-t*u[2])**2)-ra-t*(rb-ra)).astype('f4')
    def egg(c,r):c,r=np.array(c),np.array(r);return ((np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2)-1)*r.min()).astype('f4')
    # short full hair: a little beyond the marble's skull behind and over the ears
    pl=(hc[2]+.030+.55*(Y-hc[1]-.02)*(Y>hc[1]-.02)-.25*np.maximum(hc[1]-.02-Y,0)-Z)*-1.
    hair=egg(hc+[0,-.004,-.004],(.093,.101,.110));hair=-su(-hair,(pl*-.85).astype('f4')*np.ones_like(hair),.03);hair=-su(-hair,(Y-(hc[1]-.085+.5*np.maximum(Z-hc[2]+.08,0))).astype('f4')*np.ones_like(hair),.02);B=su(B,hair,.018);B=su(B,egg(hc+[0,.050,.066],(.062,.026,.036)),.012);np.save('o/hc.npy',hc)
    arms=[]
    for s,p,S,E,W in((-1,'o/armR.npz',[4.950,1.695,-.045],[4.893,1.340,-.068],[4.938,1.030,-.112]),(1,'o/armL.npz',[5.280,1.695,-.065],[5.337,1.340,-.088],[5.292,1.030,-.132])):
        a=field(p);a=-su(-a,-(Y-1.56).astype('f4')*np.ones_like(a),.05)
        q=su(a,rod(S,[S[0]+(E[0]-S[0])*.55,S[1]+(E[1]-S[1])*.55,S[2]+(E[2]-S[2])*.55],.056,.046),.03)
        # deltoid, breast muscle and the broad muscle of the back close the hole that the marble's arm left
        q=su(q,egg([S[0]-.006*s,S[1]+.0,S[2]],(.058,.072,.064)),.03);q=su(q,rod([5.1175+.055*s,1.758 if s<0 else 1.785,-.060 if s<0 else -.085],[S[0]-.02*s,1.712,S[2]],.036,.050),.06)
        q=su(q,su(rod([S[0]-.03*s,1.68,S[2]+.02],[S[0]-.075*s,1.61,S[2]+.050],.045,.034),rod([S[0]-.03*s,1.62,S[2]-.02],[S[0]-.075*s,1.27,S[2]-.02],.055,.012),.03),.04);q=su(q,rod([S[0]-.055*s,1.63,S[2]+.005],[S[0]-.075*s,1.29,S[2]+.02],.060,.030),.04);arms.append(q)
    J=su(B,su(arms[0],arms[1],.004),(.012+.036*sm((Y-1.42)/.1)).astype('f4'))
    np.savez('o/her.npz',d=J[::2,::2,::2].astype('f2'),lo=lo,h=2*h)
    g=np.stack(np.meshgrid(X.ravel(),Z.ravel(),indexing='ij'),-1);dd=KD(AX).query(g.reshape(-1,2))[0].reshape(g.shape[:2])[:,None,:].astype('f4');y=Y
    rg=np.random.default_rng(3);nz=nd.gaussian_filter(rg.normal(size=(40,60)),1.1);nz/=nz.std();u_=((X-4.7)*24+(Z+.4)*30);r=(.056+.010*nd.map_coordinates(nz,np.broadcast_arrays(np.maximum(y,0)*15,u_*np.ones_like(Z)),order=3,mode='wrap')+.008*sm((.32-y)/.2)).astype('f4');top=.955+.055*np.clip(np.abs(X-5.115)/.165,0,1)**2;G=-su(-(dd-r).astype('f4'),-(y-top).astype('f4')*np.ones_like(dd-r),.07);G=np.maximum(G,(.11-y).astype('f4'))
    J=su(J,G,.010)
    slab=np.maximum(np.maximum(np.maximum(4.890-X,X-5.365),np.abs(Z-.03)-.225),np.maximum(Y-.128,.0-Y)).astype('f4');J=su(J,slab,.008)
    J=nd.gaussian_filter(J,.7);v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
    z=np.load('o/carved.npz');F=z['f'];e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,c=np.unique(e,axis=0,return_counts=True);rim=z['v'][np.unique(o[c==1])];rim=rim[(rim[:,1]>.16)&(rim[:,1]<1.80)]
    v=np.array(m.vertices);f=np.array(m.faces);np.savez('o/raw.npz',v=v,f=f);v=even(v,f,rim,.036);v=fair(v,f,.008)
    from snap import snap
    hr_=np.linalg.norm;gh=lambda p:sm((nd.map_coordinates(hair,((p-lo)/h).T,order=1,mode='nearest')-.002)/.004)
    q=np.load('o/footL.npz')
    for z in(np.load('o/carved.npz'),q):v,f=snap(v,f,z['v'],z['f'],lambda p:(p[:,1]<.25)&(p[:,1]>.1275)&(p[:,2]>-.12),lambda p:sm((.245-p[:,1])/.03))
    z=np.load('o/carved.npz');v,f=snap(v,f,z['v'],z['f'],lambda p:hr_(p-hc,axis=1)<.17,lambda p:gh(p)*sm((.165-hr_(p-hc,axis=1))/.03)*sm((p[:,1]-hc[1]+.125)/.02))
    v=fair(v,f,.0015);np.savez(sys.argv[1],v=v,f=f);print(len(v),m.volume)
