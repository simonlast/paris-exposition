"""bird.py in.npz out.npz cell wave : the closed peacock. Neck, head, crest and both legs on the pixels of the print (A47896S), the unseen back of the rock filled plainly down to the ground"""
import sys,numpy as np,trimesh,igl;from scipy import ndimage as nd;from skimage.measure import marching_cubes;from skimage.morphology import disk,convex_hull_image
from solid import shell,outward,fair
h,l=map(float,sys.argv[3:5]);m=shell(sys.argv[1]);P=np.load('o/cams.npz')['a'];iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
V,F=np.asfortranarray(m.vertices,dtype=float),np.asfortranarray(outward(m).astype('i4'));lo=m.bounds[0]-6*h;lo[1]=-.04;n=np.ceil((m.bounds[1]+[.09,.03,0]-lo)/h).astype(int)+6;near=np.zeros(tuple(n),bool);p=np.r_[m.vertices,m.triangles_center];i=np.round((p-lo)/h).astype(int);near[tuple(i.T)]=1
band=nd.binary_dilation(near,np.ones((3,3,3)),iterations=2);q=np.argwhere(band);W=np.zeros(tuple(n),'f4');W[band]=np.clip(igl.fast_winding_number(V,F,np.asfortranarray(lo+q*h)),0,1);Y=lambda y:int(round((y-lo[1])/h))
# inside is where nearly every look outwards meets the shell
c_=.012;nc=np.ceil(n*h/c_).astype(int)+1;gc=np.stack(np.meshgrid(*[np.arange(k) for k in nc],indexing='ij'),-1).reshape(-1,3)*c_+lo;gc_=(gc>m.bounds[0]).all(1)&(gc<m.bounds[1]).all(1);gi=gc[gc_].astype(float);k_=np.arange(40)+.5;ph,th=np.arccos(1-2*k_/40),np.pi*(1+5**.5)*k_;dirs=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)]
hit=np.zeros(len(gi),'f4');alive=np.arange(len(gi))
for t,u in enumerate(dirs):
    hit[alive]+=rt.intersects_any(gi[alive],np.tile(u,(len(alive),1)))
    if t%5==4:alive=alive[t+1-hit[alive]<=5]
full_=np.zeros(len(gc),'f4');full_[gc_]=hit/40;full_=full_.reshape(nc);sol=(full_>.89).astype('f4');print('solid, litres',sol.sum()*c_**3*1e3)
big=nd.affine_transform(sol,np.full(3,h/c_),output_shape=tuple(n),order=1)>.5;W[big]=1;r_=4.5;w_=np.pad(W>.5,8);w_=nd.distance_transform_edt(nd.distance_transform_edt(~w_)<=r_)>r_;w_=w_[8:-8,8:-8,8:-8];W[w_&~band]=1;W=np.maximum(W,np.where(w_,nd.gaussian_filter(np.maximum(W,w_).astype('f4'),1.2),0));del big,w_
# rock: unseen from the camera and within the outline of each level
X=lo[0]+np.arange(n[0])*h;Z=lo[2]+np.arange(n[2])*h
def seen(y): # behind the first thing the camera meets, level y
    g=np.stack(np.meshgrid(X,Z,indexing='ij'),-1).reshape(-1,2);w=np.c_[g[:,0],np.full(len(g),y),g[:,1]];d=w-O;t=np.linalg.norm(d,axis=1);d/=t[:,None];j=rt.intersects_first(np.tile(O,(len(d),1)),d);T=m.triangles[np.maximum(j,0)];N=m.face_normals[np.maximum(j,0)];u=((T[:,0]-O)*N).sum(1)/(d*N).sum(1);return ((j>=0)&(t>u)).reshape(n[0],n[2])
R=int(.28/h);dk=nd.generate_binary_structure(2,1)
def close2(a):
    a=np.pad(a,R+2);d=nd.distance_transform_edt(~a)<=R;return (nd.distance_transform_edt(d)>R)[R+2:-R-2,R+2:-R-2]
top=Y(.90);bot=Y(.47);er=lambda a,r:nd.distance_transform_edt(np.pad(a,1))[1:-1,1:-1]>r/h
post=convex_hull_image(near[:,Y(.93):Y(1.0)].any(1));rock=convex_hull_image(near[:,Y(.49):Y(.52)].any(1));fill=np.zeros_like(near)
for k in range(bot,top):
    t=np.clip((k-bot)/(Y(.80)-bot),0,1);core=post|(rock if t<.55 else er(rock,.25*(t-.55)/.45));fill[:,k]=convex_hull_image(near[:,k])&core&nd.binary_closing(seen(lo[1]+k*h),disk(3))
run=fill[:,bot].copy()
R=int(.10/h)
for k in range(bot-1,1,-1):
    if near[:,k].any() and lo[1]+k*h>.33:run|=close2(near[:,k])
    fill[:,k]=run
rg=np.random.default_rng(4);co=lambda s:(lambda x:x/x.std())(nd.zoom(rg.normal(size=tuple(int(c*h/s)+4 for c in n)),[c/(int(c*h/s)+4) for c in n],order=1)[:n[0],:n[1],:n[2]].astype('f4'))
soft=nd.gaussian_filter(fill.astype('f4'),.012/h);b2=nd.gaussian_filter(fill[:,:bot+int(.1/h)].astype('f4'),.045/h);wt=np.clip((Y(.56)-np.arange(b2.shape[1]))/(.12/h),0,1)[None,:,None];soft[:,:b2.shape[1]]=soft[:,:b2.shape[1]]*(1-wt)+b2*wt;del b2
soft+=.10*co(.13)+.05*co(.05);fill=soft>.46;del soft;W[fill]=1
cl=nd.gaussian_filter(np.maximum(W[:,:top],0),.9);r_=.055/h;w_=np.pad(W[:,:top]>.5,8);w_=nd.distance_transform_edt(nd.distance_transform_edt(~w_)<=r_)>r_;w_=w_[8:-8,8:-8,8:-8];S3=np.stack([nd.binary_closing(seen(lo[1]+k*h),disk(3)) for k in range(0,top,6)],1);S3=np.repeat(S3,6,1)[:,:top];W[:,:top][w_&S3]=1;del cl,w_,S3;near[:,:2]=0
# what the shell encloses
wall=nd.binary_dilation(near,np.ones((3,3,3)),iterations=5);wall|=W>.5;l_,k=nd.label(~wall);rim=np.unique(np.r_[l_[0].ravel(),l_[-1].ravel(),l_[:,-1].ravel(),l_[:,:,0].ravel(),l_[:,:,-1].ravel()]);I=(l_>0)&~np.isin(l_,rim);I=nd.binary_dilation(I,np.ones((3,3,3)),iterations=6,mask=~near|I);W[I]=1;print('inside, litres',I.sum()*h**3*1e3)
b=nd.binary_fill_holes(W>.5);W[b&(W<=.5)]=1
# neck, crest and legs on their pixels
full=W;cutk=Y(1.68);W=full[:,cutk:];G=np.stack(np.meshgrid(X,lo[1]+np.arange(cutk,n[1])*h,Z,indexing='ij'),-1).astype('f4');e=G@P[:,:3].T.astype('f4')+P[:,3].astype('f4');px,py=e[...,0]/e[...,2],e[...,1]/e[...,2]
def at(x,y,z):d=iM@np.array([x,y,1.]);return O+d*(z-O[2])/d[2]
def mid(x,y): # middle of the body along the line of sight
    d=iM@np.array([x,y,1.]);d*=-np.sign(d[2])*1;d/=np.linalg.norm(d);a=rt.intersects_location(O[None],d[None],multiple_hits=True)[0];return float((a[:,2].min()+a[:,2].max())/2),a[:,2]
zb,_=mid(336,668);zl,zz=mid(318,745);print('depth of breast',zb,'of the volute',zz)
lg=lo+[0,cutk*h,0]
def tube(pts,z):
    c=np.array([at(x,y,z+(p[0] if p else 0)) for x,y,r,*p in pts]);r=np.array([a[2] for a in pts])/195;D=np.full(W.shape,9.,'f4');bx=[np.clip(((c.min(0)-.12-lg)/h).astype(int),0,None),((c.max(0)+.12-lg)/h).astype(int)];sl=tuple(slice(a,b) for a,b in zip(*bx));g=G[sl]
    for a,b_,ra,rb in zip(c[:-1],c[1:],r[:-1],r[1:]):t=np.clip(((g-a)@(b_-a))/((b_-a)@(b_-a)),0,1);D[sl]=np.minimum(D[sl],np.linalg.norm(g-a-t[...,None]*(b_-a),axis=-1)-(ra+(rb-ra)*t))
    return np.clip(.5-D/h/2,0,1)
pl=(G[...,1]-2.13)+(-.40-G[...,2])*.7;W[(pl>0)&(px>300)]=0
from scipy.interpolate import PchipInterpolator as C
def dense(p,k=40):p=np.array(p,float);t=np.arange(len(p));s=np.linspace(0,len(p)-1,k);return np.c_[[C(t,p[:,i])(s) for i in range(p.shape[1])]].T
# above the line of the back and left of the neck the print shows open air
W[(px>300)&(py<np.interp(px,[300,306.7,320,330,338,343,352],[663,658,653.5,651,650,651,655]))]=0
W[:]=np.maximum(W,tube(dense([(331,671,16,0),(336.5,662.5,13,0),(341.3,655,9.3,0),(342.3,648.6,7.6,.004),(338.6,643.6,6.6,.012),(332,641.3,6.0,.022),(326,638,4.6,.03),(321.8,633,3.5,.036),(319.6,629.6,3.5,.038)],60),zb))
W[:]=np.maximum(W,tube([(320.2,630,3.5,.036),(318.6,627.8,4.1,.038),(317,626.2,3.1,.037)],zb))
# the bill lies hidden behind the crest: short and plain, turned away (inferred)
W[:]=np.maximum(W,tube([(317.6,627.6,3.0,.036),(315.8,627.6,1.9,.012),(314.2,628.6,.8,-.012)],zb))
W[:]=np.maximum(W,tube([(316.6,625.4,1.3,.037),(313.4,622.2,1.0,.036),(310.6,619.0,1.2,.036),(308.6,616.8,2.1,.036),(307.6,615.4,1.0,.036)],zb))

import cv2
def ball(a,r,grow):d=nd.distance_transform_edt(~a if grow else a);return d<=r/h if grow else d>r/h
bx=np.argwhere((np.abs(pl)<.09)&(px>300)&(W>.5));a_=np.maximum(bx.min(0)-int(.07/h),0);sl=tuple(slice(a,b) for a,b in zip(a_,bx.max(0)+int(.07/h)));c_=nd.gaussian_filter(np.maximum(ball(ball(W[sl]>.5,.014,1),.014,0),W[sl]).astype('f4'),.010/h);z_=nd.gaussian_filter(((np.abs(pl[sl])<.075)&(px[sl]>300)&(py[sl]>636)&(py[sl]<694)).astype('f4'),.015/h);W[sl]=W[sl]*(1-z_)+c_*z_
bx=np.argwhere((py>672)&(py<738)&(px>258)&(px<334)&(G[...,2]<-.17));a_=np.maximum(bx.min(0)-int(.05/h),0);sl=tuple(slice(a,b) for a,b in zip(a_,bx.max(0)+int(.05/h)));o_=nd.gaussian_filter(ball(ball(W[sl]>.5,.026,0),.026,1).astype('f4'),.008/h);z_=nd.gaussian_filter(((py[sl]>682)&(py[sl]<738)&(px[sl]>258)&(px[sl]<334)&(G[sl][...,2]<-.17)).astype('f4'),.006/h);W[sl]=W[sl]*(1-z_)+o_*z_
def seg(P_,r_): # a tapering limb through given points, metres
    global W
    c=np.array(P_,float);D=np.full(W.shape,9.,'f4')
    for a,b_,ra,rb in zip(c[:-1],c[1:],r_[:-1],r_[1:]):
        sl=tuple(slice(max(int((min(a[i],b_[i])-.05-lg[i])/h),0),int((max(a[i],b_[i])+.05-lg[i])/h)+1) for i in range(3));g=G[sl];t=np.clip(((g-a)@(b_-a))/((b_-a)@(b_-a)),0,1);D[sl]=np.minimum(D[sl],np.linalg.norm(g-a-t[...,None]*(b_-a),axis=-1)-(ra+(rb-ra)*t))
    W[:]=np.maximum(W,np.clip(.5-D/h/2,0,1))
def ground(x,z): # top of the volute under a point
    i,k=int((x-lg[0])/h),int((z-lg[2])/h);y=np.where((W[i,:,k]>.5)&(lg[1]+np.arange(W.shape[1])*h<1.86))[0];return lg[1]+y.max()*h if len(y) else ground(x-.004,z+.008)
bird=np.array([.93,0,-.36]) # which way it faces
for pts,dz in(([(297,688,3.6),(297.6,704,2.5),(298.3,719,1.9),(300.3,729,2.1)],-.305),([(306,684,3.8),(307.6,700,2.6),(309,714,1.9),(313,727,2.1)],-.235)):
    A_=[at(x,y,dz+[0,.012,.03,.045][i_]) for i_,(x,y,r) in enumerate(pts)];f_=A_[-1]+[.004,0,0];f_[1]=ground(f_[0],f_[2])+.010;A_[-1]=f_;seg(A_,[p[2]/195 for p in pts])
    for tn,ln in((-28,.062),(2,.072),(32,.062),(180,.03)):
        t_=np.radians(tn);u=np.array([bird[0]*np.cos(t_)-bird[2]*np.sin(t_),0,bird[0]*np.sin(t_)+bird[2]*np.cos(t_)]);mids=[f_]
        for q_ in(.5,1):e_=f_+u*ln*q_;e_[1]=ground(e_[0],e_[2])+(.009 if q_<1 else .004);mids.append(e_)
        seg(mids,[.0085,.008,.0045])
del G,e,px,py,pl;W=full;W[:,cutk:]=np.maximum(0,W[:,cutk:]);b=W>.5;l_,k=nd.label(b);W[b&(l_!=1+np.argmax(np.bincount(l_.ravel())[1:]))]=0;print('pieces',k);W[:,:3]=0
t=trimesh.Trimesh(*marching_cubes(nd.gaussian_filter(W,.9),.5,spacing=(h,)*3)[:2]);t.vertices+=lo;t=max(t.split(only_watertight=False),key=lambda p:len(p.faces))
if t.volume<0:t.invert()
v=np.array(t.vertices);F=np.array(t.faces);
d=v-O;t_=np.linalg.norm(d,axis=1);d/=t_[:,None];r2=trimesh.ray.ray_pyembree.RayMeshIntersector(t,scale_to_box=False);N=np.array(t.vertex_normals);hid=r2.intersects_any(v-d*.02+N*.004,-d)|((N*d).sum(1)>-.05);E_=t.edges_unique
hid=hid.astype('f4')
for _ in range(25):
    c_=np.bincount(E_.ravel(),hid[E_[:,::-1]].ravel(),len(v))/np.bincount(E_.ravel(),minlength=len(v));hid=.5*hid+.5*c_
hid*=np.clip((2.0-v[:,1])/.1,0,1)*.9;
e_=np.c_[v,np.ones(len(v))]@P.T;bx_,by_=e_[:,0]/e_[:,2],e_[:,1]/e_[:,2];body=np.clip((by_-640)/8,0,1)*np.clip((694-by_)/5,0,1)*np.clip((bx_-240)/25,0,1)*(v[:,1]>1.88);knob=np.exp(-(((bx_-238)/11)**2+((by_-782)/9)**2)**2);w=fair(v,F,l+np.maximum(np.maximum((.05-l)*hid,(.022-l)*body),(.10-l)*knob));print('closed',t.is_watertight,'litres',t.volume*1e3,'vertices',len(v));np.savez(sys.argv[2],v=w,f=F)
