"""relief.py in.npz out.npz camera : what the eye meets first and last along every ray, as two depth maps; also a clay picture"""
import sys,numpy as np,trimesh,cv2
z=np.load(sys.argv[1]);m=trimesh.Trimesh(z['v'],z['f'],process=False);R=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
h=.004;Y,Z=np.meshgrid(np.arange(0,1.76,h)[::-1],np.arange(-.36,.40,h),indexing='ij');a=float(sys.argv[3]);D=np.array([np.cos(a),0,np.sin(a)]);S=np.array([-np.sin(a),0,np.cos(a)])
def hit(s):
    o=S*Z[...,None]+[0,1,0]*Y[...,None]-D*3*s;l,r,_=R.intersects_location(o.reshape(-1,3),np.tile(D*s,(Y.size,1)),multiple_hits=False);d=np.full(Y.size,np.nan);d[r]=l@D;return d.reshape(Y.shape)
F,B=hit(1),hit(-1);np.savez(sys.argv[2],F=F,B=B,Y=Y,Z=Z)
def clay(d,s):
    d=cv2.bilateralFilter(np.nan_to_num(d,nan=.6*s).astype('f4'),5,.02,3);gy,gx=np.gradient(d,h);n=np.stack([gx*s,-gy*s*-1*-1,-np.ones_like(d)],-1);n=np.stack([-gx*s,gy*s,np.ones_like(d)],-1);n/=np.linalg.norm(n,axis=2)[...,None];L=np.array([-.5,-.0,.7]);L=np.array([-.6,.6,.6]);L/=np.linalg.norm(L);return np.uint8((30+215*np.clip(n@L,0,1)).clip(0,255))
cv2.imwrite('/tmp/a.jpg',cv2.resize(np.hstack([clay(F,1),clay(B,-1)]),None,fx=2.4,fy=2.4,interpolation=2));print(np.isfinite(F).mean(),np.nanpercentile(B-F,[5,50,95]))
