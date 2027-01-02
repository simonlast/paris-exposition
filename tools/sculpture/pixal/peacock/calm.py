"""calm.py in.npz out.npz : the body under the train as one calm solid: folds and pockets filled, dips evened, so that the feathers lie in order on it"""
import sys,numpy as np,trimesh,igl,manifold3d as m3;from scipy import ndimage as nd;from skimage.measure import marching_cubes
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].astype(float);F=z['f'];h=.004;u=np.array([.93,0,-.36]);u/=np.linalg.norm(u)
Tf=lambda p:(lambda y,t:sm((np.interp(y,[1.0,1.1,1.4,1.7,1.9,2.0],[.0,.03,.15,.28,.40,.46])-.01-t)/.05)*sm((y-.97)/.05)*sm((1.84-y+.5*(t-.3))/.08))(p[:,1],p@u)
k=Tf(V)>.02;k&=np.abs(V[:,2]-np.median(V[k,2]))<.6;lo=V[k].min(0)-.05;hi=V[k].max(0)+.05;n=np.ceil((hi-lo)/h).astype(int);print(lo.round(2),hi.round(2),n)
X=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).reshape(-1,3)
a=np.asfortranarray(V);b=(np.abs(igl.fast_winding_number(a,np.asfortranarray(F.astype('i4')),np.asfortranarray(X)))>.5).reshape(n);E=nd.distance_transform_edt;near=np.sqrt(igl.point_mesh_squared_distance(X,a,np.asfortranarray(F.astype('i8')))[0]).reshape(n);D=np.where(b,-near,near)
w=Tf(X).reshape(n);r=.05;C=r-E(D<r)*h+h/2;S=nd.gaussian_filter(np.where(D<r,np.minimum(C,D),D),5.);S=S-.004;e=np.minimum.reduce([(X[:,i].reshape(n)-lo[i]) for i in range(3)]+[(hi[i]-X[:,i].reshape(n)) for i in range(3)]);w=nd.gaussian_filter(w,2)*sm((e-.012)/.03);D=D*(1-w)+S*w
v,f,_,_=marching_cubes(np.pad(D,1,constant_values=.05),0);v=(v-1)*h+lo;m=trimesh.Trimesh(v,f,process=False);m.invert() if m.volume<0 else None
M=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));s=(n-1)*h-.012;B=m3.Manifold.cube(tuple(s),True).translate(tuple(lo+(n-1)*h/2));r=(M(V,F)-B)+(M(m.vertices,m.faces)^B);o=max(r.decompose(),key=lambda p:p.volume()).to_mesh64();np.savez(sys.argv[2],v=np.array(o.vert_properties)[:,:3],f=np.array(o.tri_verts).astype('i4'));print('ok',len(o.vert_properties))
