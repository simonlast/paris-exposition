"""head.py body.npz out.npz : her head on her neck. The laid head (headfit.py), hair that rises from the hairline to the outlines of all three prints, the neck of the computed figure; one field, one skin"""
import sys,numpy as np,trimesh,cv2,igl;from scipy import ndimage as nd;from scipy.spatial.transform import Rotation as Ro;from skimage.measure import marching_cubes;import manifold3d as m3
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'];L=np.load('o/laid.npz');Z=np.load('o/rest.npz');x=L['x'];O=np.array([0,.66,.08]);R=Ro.from_rotvec(x[:3]);C=np.load('o/cams.npz')
h=.0018;c=x[3:6]+[0,.0,.035];n=np.array([260,236,300]);lo=c-n*h/2;ax=[lo[i]+np.arange(n[i])*h for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
def sd(v,f):
    f=np.asarray(f);r=igl.fast_winding_number(np.asfortranarray(v),np.asfortranarray(f.astype('i4')),np.asfortranarray(g));b=(np.abs(r)>.5).reshape(n);E=nd.distance_transform_edt;b=nd.gaussian_filter(b.astype('f4'),.8)>.5;return ((E(~b)-E(b))*h-0*h).astype('f4')
from scipy.spatial import cKDTree
def fine(D,v,f):
    s,_=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),900000,seed=1);k=np.where(np.abs(D.ravel())<.006)[0];d,_=cKDTree(s).query(g[k],workers=3);D.ravel()[k]=np.where(d<.006,d*np.sign(D.ravel()[k]),D.ravel()[k]);return D
lv,lf=L['v'],L['f']
# eyeballs and the neck's open end closed
e=Z['extra'].reshape(-1,3);X=lambda p:R.apply((p-O)*x[6])+x[3:6];ev=X(e);ef=np.arange(len(e)).reshape(-1,3)
b=[np.asarray(p) for p in(trimesh.Trimesh(lv,lf).outline().discrete if 0 else [])]
Dh=fine(sd(lv,lf),lv,lf);De=sd(ev,ef) if len(e) else Dh;Dh=np.minimum(Dh,De+.0004);DO=fine(sd(V,F),V,F)
q=R.inv().apply(g-x[3:6])/x[6]+O;X_,Y_,Z_=[a.reshape(n) for a in q.T];s_=x[6];side=np.abs(X_)
narrow=.12*sm((.672-Y_)/.06)*sm((Y_-.545)/.03)*sm((Z_-.02)/.05)+.05*sm((.75-Y_)/.05)*sm((Z_-.02)/.05)
ii=np.stack(np.meshgrid(*[np.arange(k,dtype='f4') for k in n],indexing='ij'));ex=R.apply([1.,0,0])*x[6]/h;Dh=nd.map_coordinates(Dh,[ii[k]+(X_*narrow*ex[k]).astype('f4') for k in range(3)],order=1,mode='nearest');del ii
Dh=np.maximum(Dh,(side-.0630-.8*np.maximum(Z_-.094,0)-.6*np.maximum(Y_-.715,0)-.25*np.maximum(.06-Z_,0))*s_) # no ears: the hair covers them
Dh=nd.gaussian_filter(Dh,.6);Dh=np.maximum(Dh+.055*sm((.578-Y_)/.040)*sm((.122-Z_)/.03),(.545-Y_)*s_)
# outlines
hull=np.full(n,-1.,'f4')
for k in('A45591S','A46336S','A46195S'):
    m=cv2.resize(cv2.imread(f'o/{k}-m.png',0),None,fx=2,fy=2,interpolation=2)>127;P=C[k];S=np.array([cv2.distanceTransform((~m).astype('u1'),2,5)-cv2.distanceTransform(m.astype('u1'),2,5)])[0]/2;p=np.c_[g,np.ones(len(g))]@P.T;u,w=p[:,0]/p[:,2],p[:,1]/p[:,2];o=-np.linalg.inv(P[:,:3])@P[:,3];mm=np.linalg.norm(c-o)/np.sqrt(np.abs(np.linalg.det(P[:,:2].T@P[:,:2])))**1 if 0 else np.linalg.norm(c-o)/np.linalg.norm(P[0,:3]-P[2,:3]*(P[0,:3]@P[2,:3])/(P[2,:3]@P[2,:3]))*np.linalg.norm(P[2,:3])
    hull=np.maximum(hull,(nd.map_coordinates(S,[(w+.5)*2-.5,(u+.5)*2-.5],order=1,mode='nearest')*mm).reshape(n).astype('f4'));print(k,'one pixel mm',mm*1000)
# hair
# hairline read in A45591S: a peak at the brow, waves down over the temples to the height of the eyes
hf=.746-(15+9*sm(X_/.03))*np.minimum(side,.062)**2;hz=1.8*np.maximum(.120-Z_,0);hf=hf+.0035*np.sin(X_*95+1.)+.002*np.sin(X_*210);bt=.624+.006*np.sin(Z_*70+.5);hl=bt+.012*np.logaddexp(0,(hf-hz-bt)/.012);fl=hf-hz>.628
over=(Y_-hl)*s_/np.sqrt(1+np.where(fl,(30*np.minimum(side,.062))**2+3.2*(Z_<.120),0))
thick=.030+.016*sm((.10-Z_)/.06)*sm((side-.03)/.04)+.012*sm((.05-Z_)/.06)
OUT=np.maximum(Dh-thick*sm((Y_-.600)/.05),hull+.001);OUT=nd.gaussian_filter(OUT,.012/h) # the mass of the hair, calm between the outlines

EL=((np.abs((X_-.006)/.097)**2.2+np.abs((Y_-.69)/np.where(Y_>.69,.119,.17))**2.2+np.abs((Z_-.040)/.118)**2.2)**(1/2.2)-1)*.10*s_;t_=np.clip(.5+.5*(EL-OUT)/.02,0,1);OUT=OUT*(1-t_)+EL*t_+.02*t_*(1-t_) # a rounded crown (inferred where no outline sees it)
over=nd.gaussian_filter(over,3.5);u_=np.clip(over/.040,0,1);roll=.0008+.0185*(1+.75*sm((X_-.012)/.035)*sm((Z_-.04)/.04))*np.sqrt(1-(1-u_)**2)*sm(over/.018)+np.maximum(over-.020,0)*.8
H=np.maximum(OUT,Dh-roll);H=np.maximum(H,-(over+.001))
# combed back from the brow to the nape: strands run front to back, wavy, closer together at the knot
ph_=np.arctan2(X_,Y_-.665)+.085*np.sin(Z_*62+2.2*np.sin(X_*30))+.03*np.sin(Z_*27+1.3);rg=np.random.default_rng(3);st=np.zeros(n,'f4')
for N_,a_ in((5,1.),(9,.9),(17,.6),(31,.35),(57,.2)):st+=(a_*(1-2*np.abs(np.sin(ph_*N_/2+rg.uniform(0,6)+.35*np.sin(Z_*18+N_)))**.8)).astype('f4')
H=H-.0017*nd.gaussian_filter(st,1.)*sm((over-.002)/.01)*(Y_>.60)
zb=float(Z_[(OUT<0)&(np.abs(X_)<.01)&(np.abs(Y_-.668)<.01)].min());kx,ky,kz=X_/.043,(Y_-.668)/.037,(Z_-zb-.004)/.030;kr=np.sqrt(kx**2+ky**2);kn=(np.sqrt(kx**2+ky**2+kz**2)-1)*.034*s_-.0022*(1-2*np.abs(np.sin(1.5*np.arctan2(ky,kx)+kr*5.2)))*sm(kr/.3)*sm((zb+.012-Z_)/.02) # a coiled knot at the nape (inferred)
print('knot at',zb)
t_=np.clip(.5+.5*(kn-H)/.004,0,1);H=kn*(1-t_)+H*t_-.004*t_*(1-t_);H=nd.gaussian_filter(H,.8)
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
jaw=.568+(.150-Z_)*.42
back=jaw+(.700-jaw)*sm((.045-Z_)/.045)*sm((.060-side)/.02)+(.640-jaw)*sm((.045-Z_)/.045)*(1-sm((.060-side)/.02));DO=np.maximum(DO,(Y_-back+.004)*s_)
DO=DO+.026*sm((Y_-.596)/.05)*sm((.07-Z_)/.05);DO=nd.gaussian_filter(DO,3)
D=su(DO,Dh,.030);nk=sm((.600+.25*(.10-Z_).clip(0,.2)-Y_)/.02)*sm((.15-np.sqrt(X_**2+(Z_-.03)**2))/.04);nk=nk*sm((g[:,1].reshape(n)-1.814)/.02);D=D*(1-nk)+nd.gaussian_filter(D,.009/h)*nk;D=su(D,H,.007)
rim=sm((.195-np.linalg.norm(g-c,axis=1).reshape(n))/.02)
S=nd.gaussian_filter(D,.7)
v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));cut=1.80;new=M(m.vertices,m.faces);her=M(V,F);box=m3.Manifold.cube((n[0]*h-.012,1,n[2]*h-.012),True).translate((c[0],cut+.5,c[2]));print(new.status(),her.status())
r=(her-box)+(new^box);o=max(r.decompose(),key=lambda p:p.volume()).to_mesh64();v9,f9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4');
import scipy.sparse as ss
e=trimesh.Trimesh(v9,f9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v9),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_;ww=sm((.045-np.abs(v9[:,1]-cut))/.035)[:,None]
for k in range(260):v9=v9+(A_@v9-v9)*ww*.6
np.savez(sys.argv[2],v=v9,f=f9,cut=cut);print('cut at',cut,'vertices',len(v9))
