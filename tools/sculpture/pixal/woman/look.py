"""look.py shape.npz out.jpg plate x0 y0 x1 y1 [lx ly lz] : photograph beside clay with smooth shading, through that plate's camera"""
import sys,numpy as np,cv2,trimesh
def load(p):
    z=np.load(p);m=trimesh.Trimesh(z['v'].astype(float),z['f'],process=False);return m,trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False),m.vertex_normals
def clay(S,P,x0,y0,s,W,H,L):
    m,rt,VN=S;X,Y=np.meshgrid(x0+(np.arange(W)+.5)/s,y0+(np.arange(H)+.5)/s);iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];d=np.c_[X.ravel(),Y.ravel(),np.ones(W*H)]@iM.T;d*=np.sign(d[len(d)//2]@(np.array([0,1.08,0])-O));d/=np.linalg.norm(d,axis=1)[:,None]
    loc,ir,it=rt.intersects_location(np.tile(O,(len(d),1)),d,multiple_hits=False);o=np.full(W*H,20.);b=trimesh.triangles.points_to_barycentric(m.triangles[it],loc);n=(VN[m.faces[it]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None]
    g=np.tile(L,(len(it),1));q=rt.intersects_any(loc+n*5e-3+g*4e-3,g)|(m.face_normals[it]@L<0);lam=np.clip(n@L,0,1)*(1-.75*q);V=d[ir];r=np.cross(V,[0,1,0]);k=np.clip(-(n*V).sum(1),0,1)*.6+np.clip(-(n*r).sum(1),0,1)*.25+.25*np.clip(n[:,1],0,1);o[ir]=20+95*k+125*lam;return o.clip(0,255).reshape(H,W).astype('u1')
if __name__=='__main__':
    C=np.load('o/cams.npz');S=load(sys.argv[1]);k=sys.argv[3];b=list(map(float,sys.argv[4:8]));L=np.array(list(map(float,sys.argv[8:11])) if len(sys.argv)>8 else [1.,.8,-.25]);L/=np.linalg.norm(L);s=900/(b[3]-b[1]);W,H=int((b[2]-b[0])*s),900
    A=np.float32([[s,0,-b[0]*s],[0,s,-b[1]*s]]);p=cv2.warpAffine(cv2.imread(f'dl/{k}.jpg'),A,(W,H),flags=2);cv2.imwrite(sys.argv[2],np.hstack([p,cv2.cvtColor(clay(S,C[k],b[0],b[1],s,W,H,L),8)]))
