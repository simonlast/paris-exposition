"""hand.py body.npz out.npz : her left hand closed on the cloth, from tools/sculpture/body/hand.py, wrist and knuckles on their pixels in A45591S. How the fingers close is inferred: the print shows the back of a fist and the shade under its knuckles"""
import sys,os,numpy as np,trimesh,igl,manifold3d as m3,importlib.util;from scipy import ndimage as nd;from skimage.measure import marching_cubes
BODY=os.environ.get('BODY','../../body');sys.path.insert(0,BODY);sp=importlib.util.spec_from_file_location('bhand',BODY+'/hand.py');b=importlib.util.module_from_spec(sp);sp.loader.exec_module(b)
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'].astype('i4')
c='/tmp/fist.npz'
if not os.path.exists(c) or os.environ.get('NEW'):v,f=b.hand('L',{1:(.45,.75,.6),2:(1.15,1.35,.7),3:(1.25,1.4,.7),4:(1.2,1.4,.6),5:(1.1,1.2,.5)},spread=.02);np.savez(c,v=v,f=f)
q=np.load(c);hv=q['v']*[1.0,1,1.05];wr=np.array([-.040,1.082,-.282]);al=np.array([-.006,-.118,-.036]);hv=b.place(hv,wr,al,[-.42,.05,-1],.144);hf=q['f'].astype('i4');print('hand',hv.min(0).round(3),hv.max(0).round(3))
h=.0015;lo=np.array([-.150,.84,-.40]);n=np.array([166,205,150]);ax=[lo[i]+np.arange(n[i])*h for i in range(3)];X,Y,Z=np.meshgrid(*ax,indexing='ij');g=np.stack([X,Y,Z],-1).reshape(-1,3)
def field(v,f):
    k=np.abs(igl.fast_winding_number(np.asfortranarray(v),np.asfortranarray(f),np.asfortranarray(g)))>.5;d=np.sqrt(igl.point_mesh_squared_distance(g,np.asfortranarray(v),np.asfortranarray(f.astype('i8')))[0]);return np.where(k,-d,d).reshape(n)
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
D=field(V,F);Dh=field(hv,hf);e=np.minimum
u=(Y-wr[1])/-.12;cx=wr[0]+.004*u;zc=wr[2]-.03*u # along the hand
a_,b_=[int(round((y-lo[1])/h)) for y in (.862,1.085)];t=np.clip((Y-.862)/(1.085-.862),0,1);lerp=D[:,[a_]]*(1-t)+D[:,[b_]]*t+(.012+.010*sm((Y-.98)/.05))*np.sin(np.pi*t)**2;mx=sm((.046-X)/.030)*sm((-.185-Z)/.05);mk=mx*((Y>.862)&(Y<1.085))
D=lerp*mk+D*(1-mk);D=nd.gaussian_filter(D,4)*mx*sm((.125-np.abs(Y-.972))/.02)+D*(1-mx*sm((.125-np.abs(Y-.972))/.02)) # the cloth behind the fist runs on from the forearm to the folds below
rim=np.minimum.reduce([X-lo[0],lo[0]+n[0]*h-X,Y-lo[1],lo[1]+n[1]*h-Y,Z-lo[2],lo[2]+n[2]*h-Z]);D=su(D,nd.gaussian_filter(Dh,1.4)+.022*sm((Y-1.045)/.05),.005+.013*sm((Y-1.025)/.03));wz=sm((.034-np.abs(Y-1.092))/.02)*mx;D=nd.gaussian_filter(D,.6);D=D*(1-wz)+(nd.gaussian_filter(D,5)+.001)*wz # WRIST: hand and forearm one surface
v2,f2,_,_=marching_cubes(D,0) if 0 else marching_cubes(np.pad(D,1,constant_values=.05),0);v2=(v2-1)*h+lo;m=trimesh.Trimesh(v2,f2,process=False);m.invert() if m.volume<0 else None
M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));s=n*h-.008;B=m3.Manifold.cube(tuple(s),True).translate(tuple(lo+n*h/2-h/2));r=(M(V,F)-B)+(M(m.vertices,m.faces)^B);o=max(r.decompose(),key=lambda p:p.volume()).to_mesh64();v9,f9=np.array(o.vert_properties)[:,:3],np.array(o.tri_verts).astype('i4');
import scipy.sparse as ss
e=trimesh.Trimesh(v9,f9,process=False).edges_unique;A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v9),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
q9=np.abs(v9-(lo+n*h/2-h/2))-s/2;d9=np.abs(np.max(q9,1));ww=sm((.004-d9)/.003)[:,None]
for k in range(8):v9=v9+(A@v9-v9)*ww*.6
m=max(trimesh.Trimesh(v9,f9,process=False).split(only_watertight=False),key=lambda p:len(p.faces));v9,f9=m.vertices,m.faces # without the closed hollow of the mouth, which darkened her lips
np.savez(sys.argv[2],v=v9,f=f9);print(len(v9))
