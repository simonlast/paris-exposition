"""New feet for the woman with the sword: capsule feet on tiptoe, bent to the ball she stands on, blended into her own shins."""
import sys;sys.path.append('/home/user/w/nude')
import numpy as np,trimesh,manifold3d as m3
from lfeet import grown,smin,cap
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
S,PITCH,h=1.9,np.radians(47),.0024
def ss(t,a,b): k=np.clip((t-a)/(b-a),0,1);return k*k*(3-2*k)
def shod(W,f,fc,R=.392):
    body=trimesh.Trimesh(W,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(body,scale_to_box=False);out=[]
    for (ax,az),d,side in(((-.040,.072),(-.025,.085),1),((.079,-.120),(.040,.072),-1)):
        d=np.array(d)/np.hypot(*d);mid=np.array([d[1],-d[0]])*side;ball=np.array([ax,az])+d*.047
        lo=np.array([ax-.13,-.075,az-.13]);n=(np.array([.29,.40,.33])/h).astype(int);X=[lo[i]+h*np.arange(n[i]) for i in range(3)]
        x,y,z=np.meshgrid(*X,indexing='ij')
        # her own shin as a distance field
        o=np.stack(np.meshgrid(X[0],X[2],indexing='ij'),-1).reshape(-1,2);o=np.c_[o[:,0],np.full(len(o),3.2),o[:,1]]+1e-5
        ys=X[1];K=np.zeros((n[0]*n[2],n[1]+1),np.int16);p,ri,ti=I.intersects_location(o,np.tile([0,-1.,0],(len(o),1)),multiple_hits=True);s=np.where(body.face_normals[ti][:,1]>0,1,-1);np.add.at(K,(ri,np.clip(np.ceil((p[:,1]-ys[0])/h),0,n[1]).astype(int)),s);occ=(np.cumsum(K[:,::-1],1)[:,::-1][:,1:]>0).reshape(n[0],n[2],n[1]).transpose(0,2,1)
        lab,_=nd.label(occ[:,int((.26-lo[1])/h)]);i,j=int((ax-lo[0])/h),int((az-lo[2])/h);k=lab[i,j];seed=np.zeros_like(occ);seed[:,int((.26-lo[1])/h)]=lab==k
        own=(np.hypot(x-ax-(y-.2)*0,z-az+(.0))<.115)&(np.hypot(x-ax,z-az)<np.hypot(x-(.079 if side>0 else -.040),z-(-.120 if side>0 else .072)))
        B=nd.gaussian_filter((nd.distance_transform_edt(~occ)-nd.distance_transform_edt(occ))*h,2.4)
        r=np.hypot(x-fc[0],z-fc[1]);g=.008-(R-np.sqrt(np.maximum(R*R-r*r,.01)));w=y-g*(1-ss(y,.02,.13))
        u,v=x-ball[0],z-ball[1];P=np.stack([(u*d[0]+v*d[1])/S+.072,w/S,(u*mid[0]+v*mid[1])/S],-1);F=grown(P,PITCH)*S
        # ankle up into the shin
        c26=np.array([x[:,0][seed[:,int((.26-lo[1])/h)]].mean(),z[:,0][seed[:,int((.26-lo[1])/h)]].mean()]);print('shin',c26.round(3),'ankle',ax,az)
        Q=np.stack([x,y,z],-1);F=smin(F,cap(Q,[ax,.178,az],[c26[0],.27,c26[1]],.027,.041),.014)
        heel=ball-d*.0955*S*np.cos(PITCH);F=smin(F,cap(Q,[heel[0]+d[0]*.02,.165,heel[1]+d[1]*.02],[c26[0]-d[0]*.012,.27,c26[1]-d[1]*.012],.017,.032),.018)
        t=ss(y,.20,.285);D=F*(1-t)+(B+.0007*ss(y,.285,.30))*t;D=np.where(own,D,np.maximum(D,.01)*0+np.minimum(np.maximum(D,F),.02));D=np.where(y>.312,.01,D);D[0]=D[-1]=D[:,0]=D[:,-1]=D[:,:,0]=D[:,:,-1]=.02
        D=nd.gaussian_filter(D,.5);V,T,_,_=marching_cubes(D,0);m=max(trimesh.Trimesh(V*h+lo,T).split(only_watertight=False),key=lambda q:len(q.faces));m.invert() if m.volume<0 else 0;out.append(man(m.vertices,m.faces));print('foot',len(m.faces),m.is_watertight,m.bounds.round(3).tolist())
    top=man(W,f).trim_by_plane([0,1.,0],.287)
    return top+out[0]+out[1]
