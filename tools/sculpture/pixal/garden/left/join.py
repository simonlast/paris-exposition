"""join.py out.npz : the carved woman, her arms, short hair, the garland behind her and the slab, joined as distances into one stone"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-.345,-.01,-.27]);n=np.ceil((np.array([.345,1.765,.345])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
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
    from fig import *
    X0_=at([(226,1370)])[0,0]
    OFF=float(__import__('os').environ.get('OFF','.05'))
    y0_=np.load('o/carved.npz')['v'][:,1].min();SO=(y0_-.020,y0_+.008);B=su(field('o/carved.npz',sole=SO),field('o/footL.npz',sole=SO)+np.maximum(Y-.245,0)*.45,.030);M=np.load('o/marks.npz');hc=M['hc']
    def rod(a,b,ra,rb):a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((X-a[0])*u[0]+(Y-a[1])*u[1]+(Z-a[2])*u[2])/(u@u),0,1);return (np.sqrt((X-a[0]-t*u[0])**2+(Y-a[1]-t*u[1])**2+(Z-a[2]-t*u[2])**2)-ra-t*(rb-ra)).astype('f4')
    def egg(c,r):c,r=np.array(c),np.array(r);return ((np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2)-1)*r.min()).astype('f4')
    # shoulders, breast muscle and flank close what the marble's arms left
    arms=[];HA=[];C=[(-1,'o/armR.npz',[-.108,1.360,-.005],[-.138,1.063,.000]),(1,'o/armL.npz',[.126,1.368,-.010],[.154,1.080,-.005])]
    for s,p,S,E in C:
        a=field(p)-.005;HA.append(a);a=-su(-a,-(Y-1.375).astype('f4')*np.ones_like(a),.03);S=np.array(S);E=np.array(E)
        q=su(a,rod(S,S+(E-S)*.5,.047,.040),.03);q=su(q,egg(S+[-.004*s,0,0],(.050,.058,.055)),.03);q=su(q,rod([.015+.045*s,1.455,.0],S+[-.02*s,.018,0],.026,.040),.06)
        q=su(q,su(rod(S+[-.03*s,-.02,.02],S+[-.05*s,-.05,.02],.030,.020),rod(S+[-.03*s,-.06,-.02],S+[-.045*s,-.24,-.02],.036,.008),.03),.035);arms.append(q)
    J=su(B,su(arms[0],arms[1],.004),(.010+.030*sm((Y-1.30)/.08)).astype('f4'))
    # one calm back over the joints of the arms
    t=(sm((-Z-.015)/.03)*sm((Y-1.02)/.06)*sm((1.47-Y)/.05)).astype('f4');J=J*(1-t)+(nd.gaussian_filter(J.clip(-.03,.03),(6,7,5))-.002)*t
    # what the photograph shows round the body: hair, bunched cloth, hanging ends. Its depth is the computed one
    r=np.load('o/rel.npz');F=-r['F'][::-1]+OFF;ok=nd.binary_closing(np.pad(np.isfinite(F),4),iterations=3)[4:-4,4:-4];i=nd.distance_transform_edt(~np.isfinite(F),return_distances=False,return_indices=True);F=nd.median_filter(F[tuple(i)],5);F=nd.gaussian_filter(F,1.6)
    import cv2
    ry,rx=r['Y'][::-1][:,0],r['Z'][0];cc=np.stack(np.meshgrid((Y.ravel()-ry[0])/.004,(X.ravel()-rx[0])/.004,indexing='ij'));g=lambda a,o=1:nd.map_coordinates(a.astype('f4'),cc,order=o,mode='nearest').T
    Wf=g(F);sd=(nd.distance_transform_edt(~ok)-nd.distance_transform_edt(ok))*.004;sd=nd.gaussian_filter(sd,(7,1.5));sd=g(sd)
    zz=Z.ravel();yy=Y.ravel()[None];xx=X.ravel()[:,None];IN=J<0;IB=B<0
    # her skin as the photograph shows it: there the cloth lies behind the body
    Q=[(150,40),(300,40),(310,190),(262,235),(345,285),(356,420),(354,520),(332,505),(290,490),(235,520),(228,600),(215,640),(200,700),(190,800),(205,940),(230,978),(348,978),(342,1240),(350,1345),(90,1345),(130,1240),(118,1000),(100,850),(82,700),(76,560),(70,420),(70,330),(110,280),(190,235),(170,205),(145,190)]
    q=at(Q);m_=np.zeros(Wf.shape,'u1');cv2.fillPoly(m_,[np.round(np.c_[(q[:,1]-lo[1])/h,(q[:,0]-lo[0])/h]).astype('i4')],1);m_=nd.gaussian_filter(m_.astype('f4'),2.2)
    has=IN.any(2);fr=np.where(has,zz[len(zz)-1-IN[:,:,::-1].argmax(2)],np.nan);k=nd.distance_transform_edt(~has,return_distances=False,return_indices=True);fr=nd.gaussian_filter(fr[tuple(k)],1.5);fr=nd.minimum_filter(fr,7);Wf=Wf*(1-m_)+np.minimum(Wf,np.where(has,fr-.018,np.maximum(fr-.018,Wf-.045)))*m_;
    def zone(Q,s):q=at(Q);a=np.zeros(Wf.shape,'u1');cv2.fillPoly(a,[np.round(np.c_[(q[:,1]-lo[1])/h,(q[:,0]-lo[0])/h]).astype('i4')],1);return nd.gaussian_filter(a.astype('f4'),s)
    ap=zone([(222,625),(350,590),(372,640),(372,985),(300,1000),(235,985),(208,930),(194,800),(203,700)],3);bs=np.maximum(Wf,nd.gaussian_filter(np.where(has,fr,-.1),3)+.020);bs=nd.gaussian_filter(bs*ap,11)/np.maximum(nd.gaussian_filter(ap,11),.05)
    # folds hang from the hand that gathers the cloth
    a_=np.arctan2(xx-.02,1.16-yy);w_=a_*34+1.1*np.sin(yy*9)+.5*np.sin(yy*23+1);fo=(np.abs(np.sin(w_))**.75+.45*np.sin(w_*2.3+.8)-.6)*.0105*sm((1.02-yy)/.12);Wf=Wf*(1-ap)+(bs+.006+fo)*ap
    bu=zone([(226,520),(290,498),(330,515),(345,600),(300,660),(212,650)],7);Wf=Wf*(1-bu)+np.maximum(Wf,.150)*bu;Wf=nd.gaussian_filter(Wf,.8)
    # the cloth lies over both hands
    HA=np.minimum(*HA)<.006;hf=np.where(HA.any(2),zz[len(zz)-1-HA[:,:,::-1].argmax(2)],-.2);hf=nd.gaussian_filter(nd.maximum_filter(hf,7),4);dy=yy-np.where(xx<-.05,0,.06);up=sm((dy-1.315)/.03)*sm((1.42-dy)/.04);up=up*(1-m_*(np.abs(xx+.045)<.11))
    hf=hf+.012-.075*(1-np.sqrt(1-(1+sd/.045).clip(0,1)**2));t=np.clip(.5+(hf-Wf)/.04,0,1);W2=Wf*(1-t)+hf*t+.02*t*(1-t);Wf=Wf;Wf=nd.gaussian_filter(Wf,1.)
    # between the feet the cloth hangs behind the heels, no thin leaf of stone stands there
    bk=np.where(IB.any(2),zz[IB.argmax(2)],np.nan);k=nd.distance_transform_edt(np.isnan(bk),return_distances=False,return_indices=True);bk=nd.gaussian_filter(bk[tuple(k)],3);lw=m_*sm((.275-yy)/.04);Wf=Wf*(1-lw)+np.minimum(Wf,bk+.015)*lw
    # the cloth behind her: from the shoulders it falls over whatever stands out furthest and on to the slab
    b_=np.where(IB.any(2),zz[IB.argmax(2)],np.nan);b_[:,yy[0]>.98]=np.nan;k=nd.distance_transform_edt(np.isnan(b_),return_distances=False,return_indices=True)
    b_=b_[tuple(k)];b_=np.minimum.accumulate(b_[:,::-1],1)[:,::-1];b_=nd.gaussian_filter(b_,(10,14));b_=np.minimum(b_,-.105)
    s_=lambda f_,p_,w_:np.sin(f_*(xx+w_*np.sin(2.1*yy+p_)*.03)+p_);am=.003+.013*sm((1.35-yy)/.9);fold=am*(1.1*np.abs(s_(33,.4,1))**.7+.7*np.abs(s_(51,2.1,-1.3))**.8+.35*s_(88,1.2,.7)-1.1)
    t=(1+sd/.16).clip(0,1);e=np.sqrt(1-t**2.4);Wb=nd.gaussian_filter(Wf,(4,6))-.040;Wb=Wb*(1-e)+(b_-.016)*e-fold*sm(-sd/.03)
    t=(1+sd/.07).clip(0,1);hb=Wf-.03-.095*np.sqrt(1-t**2);hd=nd.gaussian_filter(np.broadcast_to(sm((yy-1.42)/.10),Wf.shape),3);Wb=Wb*(1-hd)+hb*hd;Wb=Wb+.10*sm((yy-.95)/.05);Wb=nd.gaussian_filter(Wb,(1,2.5))
    R_=np.maximum(np.maximum((Z-Wf[:,:,None])*.8,(Wb[:,:,None]-Z)*.8),sd[:,:,None]).astype('f4')
    from fig import _c,_s;wz_,wx_=_c*X-_s*Z,_s*X+_c*Z;in_=np.maximum(np.abs(wz_-_c*X0_+_s*.03),np.abs(wx_-_s*X0_-_c*.03))-.176;R_=np.maximum(R_,in_).astype('f4')
    np.savez('o/her.npz',d=J[::2,::2,::2].astype('f2'),lo=lo,h=2*h)
    dn=(M['face'][0]-hc)*[1,0,1];dn/=np.linalg.norm(dn);print('looks',dn);fw=(X-hc[0])*dn[0]+(Z-hc[2])*dn[2];sw=(X-hc[0])*dn[2]-(Z-hc[2])*dn[0];hair=(np.sqrt(((fw+.010)/.106)**2+(sw/.089)**2+((Y-hc[1]+.014)/.098)**2)-1)*.089;hair=np.maximum(hair,(fw-.030-.65*np.maximum(Y-hc[1],0)).astype('f4')).astype('f4');hair=-su(-hair,(Y-(hc[1]-.108+.5*np.maximum(fw+.08,0))).astype('f4')*np.ones_like(hair),.02);J=su(J,hair,.018)
    R_=-su(-np.maximum(R_,.11-Y).astype('f4'),-(Y-(.99+.14*sm((X-.0)/.04))).astype('f4')*np.ones_like(R_),.03);J=np.maximum(J,.03-Y).astype('f4');J=su(J,R_,.006)
    # narrow clefts between the legs, round the feet and in the folded arms stay stone, as a carver leaves them
    def close(J,r,w):
        o=J<0;q=np.where(w.max((0,2))>.01)[0];a,b=max(q[0]-14,0),q[-1]+15;s=np.s_[:,a:b];d=nd.distance_transform_edt(~o[s])*h;d=(r-nd.distance_transform_edt(d<r)*h).astype('f4');d=nd.gaussian_filter(d,1.6)+.0015
        K=J.copy();w_=w[s];K[s]=J[s]*(1-w_)+su(J[s],d,.012)*w_;return K
    J=close(J,.030,(sm((.50-Y)/.14)*sm((Y-.225)/.06)*np.ones_like(J)).astype('f4'))
    X0=at([(226,1370)])[0,0];print('X0',X0);top=at([(226,1318)])[0,1];bot=at([(290,1452)])[0,1];xl,xr=at([(140,1400),(450,1400)])[:,0];print('slab',xl,xr,bot,top);from fig import _c,_s;wz,wx=_c*X-_s*Z,_s*X+_c*Z;slab=np.maximum(np.maximum(np.abs(wz-_c*X0+_s*.03)-.182,np.abs(wx-_s*X0-_c*.03)-.182),np.maximum(Y-top,-Y)).astype('f4');J=su(J,slab,.008)
    J=nd.gaussian_filter(J,.7);v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
    z=np.load('o/carved.npz');F=z['f'];e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,c=np.unique(e,axis=0,return_counts=True);rim=z['v'][np.unique(o[c==1])];rim=np.vstack([rim,z['v'][abs(z['v'][:,1]-.225)<.004]]);rim=rim[(rim[:,1]>.215)&(rim[:,1]<1.42)&(rim[:,2]>.0)]
    v=np.array(m.vertices);f=np.array(m.faces);np.savez('o/raw.npz',v=v,f=f);v=even(v,f,rim,.022);v=fair(v,f,.008)
    import scipy.sparse as ss
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);S_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr();S_.data[:]=1;S_=ss.diags(1/np.asarray(S_.sum(1)).ravel())@S_;hd_=np.load('o/her.npz');q_=sm((nd.map_coordinates(hd_['d'].astype('f4'),((v-lo)/(2*h)).T,order=1,mode='nearest')-.004)/.008)*sm((v[:,1]-.14)/.01)
    for _ in range(30):v=v+q_[:,None]*.6*(S_@v-v);v=v-q_[:,None]*.57*(S_@v-v)
    for _ in range(6):v=v+q_[:,None]*.5*(S_@v-v)
    # what the 3 mm grid took from the marble comes back: face, ears, toes
    from snap import snap
    nr=np.linalg.norm;gh=lambda p:sm((nd.map_coordinates(np.minimum(hair,R_),((p-lo)/h).T,order=1,mode='nearest')-.002)/.004)
    for p in('o/carved.npz','o/footL.npz'):z=np.load(p);v,f=snap(v,f,z['v'],z['f'],lambda p:(p[:,1]<y0_+.10)&(p[:,1]>top+.001),lambda p:gh(p)*sm((y0_+.095-p[:,1])/.03))
    z=np.load('o/carved.npz');v,f=snap(v,f,z['v'],z['f'],lambda p:nr(p-hc,axis=1)<.155,lambda p:gh(p)*sm((.150-nr(p-hc,axis=1))/.03)*sm((p[:,1]-hc[1]+.115)/.02))
    v=fair(v,f,.0015);np.savez(sys.argv[1],v=v,f=f);print(len(v),m.volume)
