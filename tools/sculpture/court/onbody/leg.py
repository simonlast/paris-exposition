"""both legs and the lap from the fitted body, sunk into the stone behind"""
from scipy.spatial import cKDTree as KT_
z_=np.load('f0.npz');V_=new(z_['v']);f_=z_['f']
f_=np.vstack([f_[:,[0,1,2]],f_[:,[0,2,3]]]) if f_.shape[1]==4 else f_
j_=np.load('skip.npy');lw=np.load('legs_ix.npy')
f_=f_[lw[f_].all(1)];m_=trimesh.Trimesh(V_,f_,process=False);m_.remove_unreferenced_vertices();m_.merge_vertices()
c_=max(m_.split(only_watertight=False),key=lambda e:len(e.faces))
s_=trimesh.Trimesh(*trimesh.remesh.subdivide_loop(c_.vertices,c_.faces,iterations=3),process=False)
pv,pn=np.asarray(s_.vertices),np.asarray(s_.vertex_normals);print('leg points',len(pv))
Y0,Y1=sole+.03,.13
sl,G=box((-.16,Y0,-.10),(.16,Y1,.17));k_=2;Gc=G[::k_,::k_,::k_]
dd,ii=KT_(pv).query(Gc.reshape(-1,3),k=4,distance_upper_bound=.07,workers=4)
ok=np.isfinite(dd[:,3]);q_=Gc.reshape(-1,3)[ok];wt=1/(dd[ok]+.0008);wt/=wt.sum(1,keepdims=True)
pd_=(((q_[:,None]-pv[ii[ok]])*pn[ii[ok]]).sum(-1)*wt).sum(1);sg_=np.sign(pd_);r_=dd[ok,0]
val=np.full(len(ok),.07);val[ok]=np.where(r_<.004,pd_,sg_*r_)
# deep inside there is no nearest skin within reach: fill by the sign of the neighbours
Dc=val.reshape(Gc.shape[:3]);ins=nd.binary_fill_holes(Dc<0);Dc=np.where(ins&(Dc>0),-.07,Dc)
D_=nd.map_coordinates(nd.gaussian_filter(Dc.astype('f4'),.8),np.stack(np.meshgrid(*[np.arange(n)/k_ for n in G.shape[:3]],indexing='ij')),order=1,mode='nearest')
X,Y,Z=G[...,0],G[...,1],G[...,2]
kn=[(J('upperleg01.'+s),J('lowerleg01.'+s),J('foot.'+s)) for s in'LR']
zc=np.min([np.interp(Y,[q[2][1],q[1][1],q[0][1]],[q[2][2],q[1][2],q[0][2]]) for q in kn],0)
el=np.linalg.norm((G-TH)/np.array([.032,.062,.036]),axis=-1)
f=F[sl];hand_=np.maximum(f,(el-1)*.032);armh=np.maximum(f,seg(G,list(J('lowerarm01.R')),list(RH([-.150,-.004,.0625])),.026,.020))
top=S((.070-Y)/.09)*S((Y-Y0-.004)/.045)
lim=.014+.028*S((X+.085)/.025);w=top*S((lim-D_)/(.008+.010*S((X+.085)/.025)))*S((Z-zc+.030)/.022)
bk=nd.gaussian_filter(f,3);n_=f*(1-w)+np.clip(smin(D_,bk+.05*S((Z-zc+.02)/.03),.012),-8*h,8*h)*w
F[sl]=np.minimum(np.minimum(n_,hand_),armh)
for q_ in range(2):
    f=F[sl];u=S((w*(1-w)*4-.15)/.4)*S((el-1)/.15);F[sl]=f*(1-u)+nd.gaussian_filter(f,3)*u
# the stone behind the legs is plain; the lap keeps the carver's simple planes
f=F[sl];u=S((zc-.012-Z)/.02)*S((D_-.004)/.01)*S((X+.075)/.02)*S((.10-X)/.02)*S((.02-Y)/.05)*S((Y-Y0-.004)/.03);b_=nd.gaussian_filter(f,6);f=f*(1-u)+b_*u
pu=J('upperleg01.L')*.5+J('upperleg01.R')*.5;fr=np.array([pu[0],pu[1]-.035,Z.max()]);u=S((.05-np.hypot(X-fr[0],Y-fr[1]))/.025)*S((Z-pu[2]-.02)/.02)
for _ in range(3):f=f*(1-u)+nd.gaussian_filter(f,4)*u
F[sl]=f
