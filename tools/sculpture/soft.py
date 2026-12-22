"""soft.py mesh.npz out.png x,y,z half turn elev size [clipR|-] : unshadowed soft clay with occlusion; saves camera"""
import sys,numpy as np,trimesh,cv2
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f']
if 'split' in d and len(sys.argv)>9:f=f[f[:,0]>=int(d['split'])] if sys.argv[9]=='c' else f[f[:,0]<int(d['split'])]
c=np.array([float(q) for q in sys.argv[3].split(',')]);h=float(sys.argv[4]);t,e=np.radians(float(sys.argv[5])),np.radians(float(sys.argv[6]));S=int(sys.argv[7])
if len(sys.argv)>8 and sys.argv[8]!='-':f=f[(np.linalg.norm(v[f].mean(1)-c,axis=1)<float(sys.argv[8]))]
D=np.array([np.sin(t)*np.cos(e),np.sin(e),np.cos(t)*np.cos(e)]);R=np.cross([0,1,0],D);R/=np.linalg.norm(R);U=np.cross(D,R)
m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
a=(np.arange(S)+.5)/S*2-1;x,y=np.meshgrid(a,-a);o=c+(x.ravel()[:,None]*R+y.ravel()[:,None]*U)*h+D*1.5
i=I.intersects_first(o,np.tile(-D,(len(o),1)));k=i>=0
_,ri,_=0,0,0
tri=v[f[i[k]]];n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)
vn=m.vertex_normals;p=o[k]-D*((o[k]-tri[:,0])*n).sum(1,keepdims=True)/(n@D)[:,None]
b=trimesh.triangles.points_to_barycentric(tri,p);n=(vn[f[i[k]]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)
L=lambda q:(lambda z:np.clip(n@(z/np.linalg.norm(z)),0,1))(q[0]*R+q[1]*U+q[2]*D)
occ=0
rng=np.random.default_rng(0)
for _ in range(16):
    q=rng.normal(size=n.shape);q/=np.linalg.norm(q,axis=1,keepdims=True);q=q+n;q/=np.linalg.norm(q,axis=1,keepdims=True)
    occ=occ+~I.intersects_any(p+n*.0015,q)
occ=occ/16;s=np.zeros(S*S);s[:]=38;s[k]=235*np.clip((.75*L((-.6,.6,.6))+.25*L((.7,.1,.6))+.18)*(.35+.65*occ),0,1)
g=cv2.bilateralFilter(s.reshape(S,S).astype('u1'),7,18,4);cv2.imwrite(sys.argv[2],cv2.cvtColor(g,cv2.COLOR_GRAY2BGR));cv2.imwrite(sys.argv[2][:-4]+'-m.png',(k.reshape(S,S)*255).astype('u1'))
