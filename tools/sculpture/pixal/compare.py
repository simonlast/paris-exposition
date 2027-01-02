import sys,numpy as np,cv2,trimesh,fitmask as F
H=620;out=sys.argv[1];C=[a.split('=') for a in sys.argv[2:]]
def shade(v,f,o,q,w,up=np.array([0,1.,0])):
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);l,i,t=I.intersects_location(o,q,multiple_hits=False);bc=trimesh.triangles.points_to_barycentric(v[f[t]],l);vn=M.vertex_normals;n=(vn[f[t]]*bc[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n*=np.sign((n*-q[i]).sum(1))[:,None]
    r=np.cross(up,w);r/=np.linalg.norm(r);L=-.55*r+.7*up+.45*w;L/=np.linalg.norm(L);sh=~I.intersects_any(l+n*.004,np.tile(L,(len(l),1)));g=np.full(len(q),30.);g[i]=np.clip(.12+.4*(n@w)+.5*np.clip(n@L,0,1)*(.3+.7*sh),0,1)*240;return g.astype('u1')
def cam(v,f,n):
    b=F.crop(n);o,q,W,h=F.rays(F.Z['P_'+n],b,H/(b[3]-b[1]));return shade(v,f,np.tile(o,(len(q),1)),q,-q[len(q)//2]).reshape(h,W)[:H-2]
def free(v,f,a):
    a=np.radians(a);d=np.array([np.sin(a),0,np.cos(a)]);r=np.array([np.cos(a),0,-np.sin(a)]);s=2.12/H;W=230;X,Y=np.meshgrid((np.arange(W)-W/2)*s,(H/2-np.arange(H-2))*s);o=np.array([-.135,-.16,.29])+X.ravel()[:,None]*r+Y.ravel()[:,None]*np.array([0,1,0])+3*d;return shade(v,f,o,np.tile(-d,(len(o),1)),d).reshape(H-2,W)
def lab(im,t):
    b=np.full((im.shape[0],70),30,'u1');b=cv2.rotate(b,cv2.ROTATE_90_CLOCKWISE);cv2.putText(b,t,(12,45),0,.8,235,2,16);return np.hstack([cv2.rotate(b,cv2.ROTATE_90_COUNTERCLOCKWISE),im])
rows=[];ph=[cv2.resize(F.photo(n)[(b:=F.crop(n))[1]:b[3],b[0]:b[2]],None,fx=H/(b[3]-b[1]),fy=H/(b[3]-b[1]),interpolation=3)[:H-2] for n in ('m1937','side','front')]
rows.append(lab(np.hstack(ph+[np.full((H-2,230*4),30,'u1')]),'photographs'))
for t,p in C:
    z=np.load(p);v,f=z['v'].astype(float),z['f'];rows.append(lab(np.hstack([cam(v,f,n) for n in ('m1937','side','front')]+[free(v,f,a) for a in (65,110,155,245)]),t))
w=min(r.shape[1] for r in rows);cv2.imwrite(out,np.vstack([r[:,:w] for r in rows]),[1,90])
