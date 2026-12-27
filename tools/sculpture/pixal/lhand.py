"""lhand.py her.npz hand.npz out.npz : her left hand. The same adult hand (Anny), mirrored, laid on the 1937 photograph: thumb along the top of his arm, the back of the hand and the fingers behind his fist, all resting on the roll of his arm (/tmp/himaxis.npz from himarm.py)"""
import sys,numpy as np;A_=sys.argv[1:4]
z=dict(np.load(A_[1]));z['v']=z['v']*[-1,1,1];z['h']=z['h']*[-1,1,1];z['t']=z['t']*[-1,1,1];z['arm']=z['arm']*[-1,1,1];z['f']=z['f'][:,::-1];np.savez('/tmp/lh.npz',**z)
SRC=open('hand.py').read();sys.argv=['x',A_[0],A_[0],'/tmp/lh.npz',A_[2]]
SRC=SRC.replace("J['rwr']","J['lwr']").replace("J['rel']","J['lel']").replace("J['khead'],axis=1)<.25","J['lhand'],axis=1)<.001+9").replace("sample_surface(KM,400000","sample_surface(KM,4000")
iA=SRC.index('#            little');iB=SRC.index("h=h0-h0[0]");TAIL=SRC[SRC.index("m0=trimesh"):]
exec(SRC[:iA]+SRC[iB:SRC.index("sc=1.2")])
q=np.load('/tmp/himaxis.npz');AX,AR=q['p'],q['r'];up=np.array([0,1.,0]);vd=nn(J['lwr']-C)
def off(x): # distance to the roll of his arm
    o=np.full(len(x),9.)
    for i in range(len(AX)-1):
        a,b=AX[i],AX[i+1];t=((x-a)@(b-a)/((b-a)@(b-a))).clip(0,1);o=np.minimum(o,np.linalg.norm(x-a-t[:,None]*(b-a),axis=1)-AR[i]-(AR[i+1]-AR[i])*t)
    return o
sc=1.27;E=nn(J['lel']-J['lwr']);W0=lambda x:Ro.from_rotvec(x[:3]).apply(Z['arm'])
# index, middle, ring, little: knuckles, middle joints, tips. The outer edge of the back of her hand is at (1018,798), the finger tips end at (994,849) to (976,866)
KN=np.array([[996,812],[1002,811],[1005,808],[1005,804.]]);PI=np.array([[993,834],[999,836],[1001,832],[1001,827.]]);TI=np.array([[968,858],[974,859],[978,856],[982,848.]])
def res(x):
    W,Rn,On,tip=pose(x);k=W(np.array([On[i] for i in (4,7,10,13)]));p=W(np.array([On[i] for i in (5,8,11,14)]));p2=W(np.array([On[i] for i in (6,9,12,15)]));e=W(tip[1:]);th=W(np.array([On[1],On[2],On[3],tip[0]]));b=x[7:23].reshape(4,4)
    r=[(px(k)-KN)/5,(px(p)-PI)/3.5,(px(e)-TI)/4,(px(th[2:])-[[938,801],[940,821]])/3,(x[3:6]-J['lwr'])/.0025,[(x[6]-sc)/.04],np.maximum(.011-off(np.r_[p,p2,e]),0)/.002,np.maximum(.010-off(th[1:]),0)/.002,np.maximum(.020-off(k),0)/.003,(off(np.r_[e,p2])-.011)/.012,(off(th[2:])-.010)/.006,[np.maximum(np.arccos(np.clip(W0(x)@E,-1,1))-.2,0)/.05],[(off((.35*x[3:6]+.65*k.mean(0))[None])[0]-.028)/.006]]
    r+=[(b[:,0]-.5)/.4,(b[:,1]-.6)/.3,(b[:,2]-.35)/.15,b[:,3]/.06,np.minimum(b[:,:3],0)/.03,np.diff(b[:,0])/.15,np.diff(b[:,1])/.12,np.diff(b[:,2])/.1,[(x[23]-.2)/.25,x[24]/.4]]
    r+=[np.maximum((th[2:]-AX[-1])@vd+.022,0)/.004] # the thumb closes over his fist on our side, as the dark edge of her hand in the print shows
    # the thumb is nearest to us and the little finger farthest
    r+=[[np.minimum((k[3]-k[0])@vd-.03,0)/.006]]
    return np.concatenate([np.ravel(a) for a in r])
best=None;Hd=-E
for ang in np.arange(0,2*np.pi,np.pi/3):
    S=np.stack([fw,nn(ac-fw*(ac@fw)),np.cross(fw,nn(ac-fw*(ac@fw)))]);u=nn(np.cross(Hd,vd));w_=np.cross(Hd,u);T1=np.cos(ang)*u+np.sin(ang)*w_;R0=Ro.align_vectors(np.stack([Hd,T1,np.cross(Hd,T1)]),S)[0]
    x0=np.r_[R0.as_rotvec(),J['lwr'],sc,np.tile([.5,.6,.35,0],4),.2,0];s_=least_squares(res,x0,max_nfev=80);print(round(np.degrees(ang)),round(s_.cost,1));best=s_ if best is None or s_.cost<best.cost else best
x=best.x;W,Rn,On,tip=pose(x);k=np.array([On[i] for i in (4,7,10,13)]);print('scale',x[6].round(3),'wrist off mm',((x[3:6]-J['lwr'])*1000).round(1),'bend at wrist',np.degrees(np.arccos(W0(x)@E)).round());print('bends',np.degrees(x[7:23].reshape(4,4)).round().tolist(),np.degrees(x[23:]).round());print('knuckles',px(W(k)).round().tolist(),'mid',px(W(np.array([On[i] for i in (5,8,11,14)]))).round().tolist(),'tips',px(W(tip[1:])).round().tolist(),'thumb',px(W(np.array([On[2],On[3],tip[0]]))).round().tolist());print('off his arm mm',(off(W(tip))*1000).round(1))
Y=sum(w0[:,[i]]*(Rn[i].apply(v-h[i])+On[i]) for i in range(16));Y=W(Y)
m=trimesh.Trimesh(Y,f0,process=True);e=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[np.unique(e)].mean(0)]],np.r_[m.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False);m.invert() if m.volume<0 else None
vv,ff=trimesh.remesh.subdivide_loop(m.vertices,m.faces,3);Mf=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));hand=Mf(vv,ff)
z=np.load(HER);HV=z['v'].astype(float);HF=z['f'];her=Mf(HV,HF);HM=trimesh.Trimesh(HV,HF,process=False);a=x[3:6];ha=nn(W0(x)) # the way of her forearm in the laid hand
def ring(M_,o,n): # the middle and the mean radius of an arm where a plane cuts it
    s_=M_.section(plane_origin=o,plane_normal=n);c=min(s_.discrete,key=lambda q:np.linalg.norm(q.mean(0)-o));u=nn(np.cross(n,[0,0,1.]));w=np.cross(n,u);p=np.c_[(c-o)@u,(c-o)@w];r=np.roll(p,-1,0);k=p[:,0]*r[:,1]-r[:,0]*p[:,1];A=k.sum()/2;q=((p+r)*k[:,None]).sum(0)/(6*A);return o+u*q[0]+w*q[1],np.sqrt(abs(A)/np.pi)
CU=.150;c0,r0=ring(HM,J['lwr']+E*CU,E);c1,r1=ring(HM,J['lwr']+E*(CU+.03),E);h0_,q0=ring(trimesh.Trimesh(vv,ff,process=False),a+ha*-.006,ha);print('forearm',c0.round(3),r0,'wrist',h0_.round(3),q0)
from scipy import ndimage as nd;from skimage.measure import marching_cubes;from scipy.interpolate import CubicSpline
hh=.0016;pp=np.vstack([vv]+[[c_+.066,c_-.066] for c_ in (c0,c1)]);lo=pp.min(0)-.012;n_=tuple(np.ceil((pp.max(0)+.012-lo)/hh).astype(int));ax=[lo[i]+np.arange(n_[i])*hh for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def fld(v,f):
    t_=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(t_,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-ax[2][0])/hh).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);D=((nd.distance_transform_edt(~b)-nd.distance_transform_edt(b))*hh).astype('f4').ravel()
    k=((v>lo-.02)&(v<lo+np.array(n_)*hh+.02)).all(1);f=f[k[f].all(1)];sp,_=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),500000,seed=1);k=np.where(np.abs(D)<.004)[0];d_,_=cKDTree(sp).query(g[k],workers=-1);D[k]=np.where(d_<.005,d_*np.sign(D[k]),D[k]);return D
D=fld(vv,ff);tr_=W(np.array([On[1]*.6+On[2]*.4,On[2]*.45+On[3]*.55,On[4]*.45+On[5]*.55,(On[4]*.35+On[1]*.65)]));uu=np.linspace(0,1,45);web=np.concatenate([[(1-a_)*((1-b_)*tr_[0]+b_*tr_[1])+a_*((1-b_)*tr_[3]*.3+(1-b_)*tr_[2]*.7+b_*tr_[2]) for a_ in uu] for b_ in uu]);d_,_=cKDTree(web).query(g,workers=-1,distance_upper_bound=.05);wbD=np.minimum(d_,.05)-.0075;h_=np.clip(.5+.5*(D-wbD)/.014,0,1);D=D*(1-h_)+wbD*h_-.014*h_*(1-h_) # the skin between thumb and first finger is stretched over his fist
DO=fld(HV,HF)
D=np.maximum(D,(g-a)@ha-.022) # the laid hand ends just over the wrist, from there one even forearm runs into her own
q=CubicSpline([-.02,0,1,1.35],np.array([c1,c0,h0_,h0_-ha*.03])[[0,1,2,3]],axis=0) if 0 else None
T1=np.linspace(0,1,50)[:,None];H1=(c0-c1)/np.linalg.norm(c0-c1);L=np.linalg.norm(h0_-c0);q=(2*T1**3-3*T1**2+1)*c0+(T1**3-2*T1**2+T1)*L*H1+(-2*T1**3+3*T1**2)*h0_+(T1**3-T1**2)*L*(-ha);q=np.vstack([c1,q]);rr=np.r_[r1,r0+(.0290-r0)*(T1[:,0]**.8)]
A_r=np.full(len(g),9.);_,j=cKDTree(q).query(g,workers=-1)
for dd in(-1,0):
    i=np.clip(j+dd,0,len(q)-2);A1,B1=q[i],q[i+1];t=(((g-A1)*(B1-A1)).sum(1)/((B1-A1)**2).sum(1)).clip(0,1);A_r=np.minimum(A_r,np.linalg.norm(g-A1-t[:,None]*(B1-A1),axis=1)-rr[i]-(rr[i+1]-rr[i])*t)
K=.026;hq=np.clip(.5+.5*(A_r-D)/K,0,1);D=A_r*(1-hq)+D*hq-K*hq*(1-hq);sl=(g-J['lwr'])@E;wb=np.clip((sl-CU+.045)/.06,0,1);wb=wb*wb*(3-2*wb);D=D*(1-wb)+DO*wb;wj=np.clip((.055-np.linalg.norm(g-h0_-ha*.0,axis=1))/.03,0,1);wj=(wj*wj*(3-2*wj)).reshape(n_);bd=D.reshape(n_).astype('f4');D=(bd*(1-wj)+nd.gaussian_filter(bd,6)*wj).ravel();S=nd.gaussian_filter(D.reshape(n_).astype('f4'),.8);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);nm=trimesh.Trimesh((v2-1)*hh+lo,f2,process=False);nm.invert() if nm.volume<0 else None
CU+=.018;new=Mf(nm.vertices,nm.faces).trim_by_plane(tuple(-E),float(-(J['lwr']+E*CU)@E))
u=nn(np.cross(E,[0,0,1.]));w_=np.cross(-E,u);cyl=m3.Manifold.cylinder(.42,.062,.135,64).transform(np.c_[np.stack([u,w_,-E],1),J['lwr']+E*CU]);pp_=(her^cyl).decompose();pc=[np.array(p.to_mesh64().vert_properties)[:,:3] for p in pp_];jj=int(np.argmin([np.linalg.norm(c-J['lwr'],axis=1).min() for c in pc]));print('pieces',[round(p.volume()*1e6,1) for p in pp_],jj)
r=((her-pp_[jj])+new).simplify(2e-5);cs=r.decompose();cs.sort(key=lambda c:-c.volume());print('joined parts',[round(c.volume()*1e6,1) for c in cs[:4]]);o=cs[0].to_mesh64();y=np.array(o.vert_properties)[:,:3];F9=np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
s1=(y-J['lwr'])@E-CU;ww=np.clip((.012-np.abs(s1))/.006,0,1)*(np.linalg.norm(y-c0,axis=1)<.075)
for i in range(120):y=y+(A_@y-y)*(ww*(.5 if i%2==0 else -.503))[:,None]
print('new top',(nm.vertices@E).max()-J['lwr']@E,'cut',CU,'arm',np.linalg.norm(J['lel']-J['lwr']),'box',lo,lo+np.array(n_)*hh,'c0',c0,c1,new.volume(),new.bounding_box());np.savez(OUT,v=y,f=F9)
