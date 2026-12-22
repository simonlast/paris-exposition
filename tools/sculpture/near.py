"""near.py mesh out x,y,z half turn,turn.. [size] -- clay close-up round a point"""
import sys,numpy as np,trimesh,cv2
d=np.load(sys.argv[1]);v=d['v'].astype(float);f=d['f'];c=np.array([float(q) for q in sys.argv[3].split(',')]);h=float(sys.argv[4]);N=int(sys.argv[6]) if len(sys.argv)>6 else 420
m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);k=int(d['split']) if 'split' in d else 1<<30;out=[];vn=m.vertex_normals
x,y=np.meshgrid((np.arange(N)+.5)/N*2-1,1-(np.arange(N)+.5)/N*2)
for t in sys.argv[5].split(','):
    t,*e=t.split('/');a=np.radians(float(t));b=np.radians(float(e[0]) if e else 0);X=np.array([np.cos(a),0,-np.sin(a)]);Z=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]);Y=np.cross(Z,X)
    o=c+(x.ravel()[:,None]*X+y.ravel()[:,None]*Y)*h+Z*2;loc,ri,ti=I.intersects_location(o,np.tile(-Z,(len(o),1)),multiple_hits=False)
    tri=f[ti];bc=trimesh.triangles.points_to_barycentric(v[tri],loc);n=(vn[tri]*bc[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    n*=np.sign((n*Z).sum(1))[:,None];L=-.5*X+.7*Y+.5*Z;L/=np.linalg.norm(L);s=np.clip(n@L,0,1);sh=I.intersects_any(loc+n*6e-4,np.tile(L,(len(loc),1)));s=np.where(sh,s*.25,s)
    g=(.22+.75*s)[:,None]*np.where((tri[:,0]>=k)[:,None],[.75,.88,1],[1,1,1])*250;im=np.full((N*N,3),40.);im[ri]=g;im=im.reshape(N,N,3).astype('u1');cv2.line(im,(N//2-4,N//2),(N//2+4,N//2),(0,0,255));cv2.putText(im,t,(4,14),0,.45,(0,255,0));out.append(im)
cv2.imwrite(sys.argv[2],np.hstack(out))
