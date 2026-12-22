"""lm.py target.npz viewT 'x,y x,y ..' part.npz viewP 'x,y ..' out.npz centre half scale? -- match a detail to the body by the same landmarks picked in two close-ups (pixels of 500)"""
import sys,numpy as np,trimesh
c=np.array([float(q) for q in sys.argv[8].split(',')]);h=float(sys.argv[9])
def pts(path,t,s):
    d=np.load(path);I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(d['v'],d['f'],process=False),scale_to_box=False);a=np.radians(float(t));X=np.array([np.cos(a),0,-np.sin(a)]);Z=np.array([np.sin(a),0,np.cos(a)]);o=[]
    for q in s.split():
        x,y=(float(k) for k in q.split(','));p=c+X*(x/250-1)*h+np.array([0,1,0])*(1-y/250)*h+Z*2;o.append(I.intersects_location([p],[-Z],multiple_hits=False)[0][0])
    return np.array(o)
T=pts(*sys.argv[1:4]);P=pts(*sys.argv[4:7]);print(T.round(3),P.round(3))
M,_,_=trimesh.registration.procrustes(P,T,reflection=False,scale=False);print('scale',np.cbrt(np.linalg.det(M[:3,:3])),'left',np.linalg.norm(trimesh.transform_points(P,M)-T,axis=1).round(4))
if len(sys.argv)>10:
    k=float(sys.argv[10]);c0=T.mean(0);M=trimesh.transformations.translation_matrix(c0)@np.diag([k,k,k,1])@trimesh.transformations.translation_matrix(-c0)@M
d=np.load(sys.argv[4]);np.savez(sys.argv[7],v=trimesh.transform_points(d['v'].astype(float),M).astype('f4'),f=d['f'],up=1)
