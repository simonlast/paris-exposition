"""arm.py body.npz out.npz : what the shape model left as a stump. Her right forearm and hand laid across the small of her back, and the left wrist carried up into the forearm. The right hand is inferred: every photograph shows the arm go behind her and none shows where it ends"""
import sys,os,numpy as np,trimesh,igl,manifold3d as m3,importlib.util;import scipy.sparse as ss;from scipy import ndimage as nd;from skimage.measure import marching_cubes
BODY=os.environ.get('BODY','../../body');sys.path.insert(0,BODY);sp=importlib.util.spec_from_file_location('bhand',BODY+'/hand.py');b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')))
def field(v,f,g,n):
    a=np.asfortranarray(v);k=np.abs(igl.fast_winding_number(a,np.asfortranarray(f.astype('i4')),np.asfortranarray(g)))>.5;d=np.sqrt(igl.point_mesh_squared_distance(g,a,np.asfortranarray(f.astype('i8')))[0]);return np.where(k,-d,d).reshape(n)
def patch(V,F,lo,hi,fn,h=.002):
    """V, F with the box lo..hi replaced by the zero of fn(distance field, X, Y, Z)"""
    lo=np.array(lo,float);n=np.ceil((np.array(hi)-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij');g=np.stack([X,Y,Z],-1).reshape(-1,3);O=field(V,F,g,n);D=fn(O,X,Y,Z)
    e=np.minimum.reduce([X-lo[0],Y-lo[1],Z-lo[2],lo[0]+(n[0]-1)*h-X,lo[1]+(n[1]-1)*h-Y,lo[2]+(n[2]-1)*h-Z]);w=sm((e-.006)/.02);D=O*(1-w)+D*w # untouched at the walls of the box
    v,f,_,_=marching_cubes(np.pad(D,1,constant_values=.05),0);v=(v-1)*h+lo;m=trimesh.Trimesh(v,f,process=False);m.invert() if m.volume<0 else None
    s=(n-1)*h-.006;c=lo+(n-1)*h/2;B=m3.Manifold.cube(tuple(s),True).translate(tuple(c));r=(M(V,F)-B)+(M(m.vertices,m.faces)^B);o=max(r.decompose(),key=lambda p:p.volume()).to_mesh64();v,f=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4')
    ed=trimesh.Trimesh(v,f,process=False).edges_unique;A=ss.coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(v),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A;w=sm((.005-np.abs(np.max(np.abs(v-c)-s/2,1)))/.004)[:,None]
    for _ in range(10):v=v+(A@v-v)*w*.6
    return v,f
def cone(X,Y,Z,a,b,r,q): # a limb from a to b, radius r to q
    a,b=np.array(a),np.array(b);d=b-a;p=[X-a[0],Y-a[1],Z-a[2]];t=np.clip(sum(p[i]*d[i] for i in range(3))/(d@d),0,1);return np.sqrt(sum((p[i]-t*d[i])**2 for i in range(3)))-(r+(q-r)*t)
z=np.load(sys.argv[1]);V,F=z['v'].astype(float),z['f']
E_,W=np.array([.158,1.392,.258]),np.array([.010,1.283,.106]);out=np.array([-.82,.05,.55])
hv,hf=b.hand('R',{1:(.05,.12,.1),2:(.04,.10,.06),3:(.06,.12,.07),4:(.08,.14,.08),5:(.10,.16,.1)},spread=-.04);q=sm((hv[:,1]-.75)/.7);k=hv[:,1]>.7;c=np.median(hv[k,0]);hv[:,0]=np.where(k,c+(hv[:,0]-c)*(1-.30*q),hv[:,0]);hv=b.place(hv*[.95,1,.95],W-out*.008,(W-E_)/np.linalg.norm(W-E_)+[.20,.12,-.25],-out,.112)
def right(D,X,Y,Z):
    n=D.shape;g=np.stack([X,Y,Z],-1).reshape(-1,3);H=field(hv,hf,g,n)-.0025;q=.008;C=q-(nd.distance_transform_edt(H<q)-.5)*.002;H=nd.gaussian_filter(np.minimum(H,np.where(H<q,C,9)),.7);mid=E_+(W-E_)*.35
    f=su(cone(X,Y,Z,E_,mid,.056,.050),cone(X,Y,Z,mid,W,.050,.033),.015);o=out/np.linalg.norm(out)/.002;H=np.minimum.reduce([nd.shift(H,-o*t,order=1,mode='nearest')-.10*t for t in np.arange(0,.056,.003)]);f=su(f,H,.016);D=su(D,f,.018);return nd.gaussian_filter(D,.7)
V,F=patch(V,F,[-.26,1.13,-.24],[.27,1.50,.36],right);print('right arm',len(V))
def left(D,X,Y,Z):
    f=cone(X,Y,Z,[-.044,1.045,-.279],[-.090,1.235,-.188],.031,.044);D=su(D,f,.022);w=sm((.075-np.abs(Y-1.12))/.03)*sm((-.17-Z)/.03)*sm((.03-X)/.03);D=D*(1-w)+nd.gaussian_filter(D,2.5)*w;w=sm((.085-np.sqrt((X+.05)**2+(Y-.965)**2+(Z+.287)**2))/.03);return D*(1-w)+nd.gaussian_filter(D,1.6)*w # the fist as soft as the stone round it
V,F=patch(V,F,[-.17,.86,-.40],[.09,1.29,-.10],left);np.savez(sys.argv[2],v=V,f=F);print('left wrist',len(V))
