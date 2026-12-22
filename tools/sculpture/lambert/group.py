"""group.py mother.npz alignM.json child.npz alignC.json out.npz -- both in the photograph's frame, child slid along his sight line until his feet stand on the base"""
import sys,json,numpy as np,trimesh
def load(p):
    d=np.load(p);v=d['v'].astype(float)
    if 'up' not in d:v=np.stack([v[:,0],v[:,2],-v[:,1]],1)
    return (v-(v.min(0)+v.max(0))/2)/np.ptp(v[:,1]),d['f']
def world(p,k):
    v,f=load(p);R=trimesh.transformations.euler_matrix(*np.radians(k[:3]),'sxyz')[:3,:3];return v*k[5]@R.T+[k[3],k[4],0],f,R
D=float(sys.argv[6]);eye=np.array([0,0,D])
mk=json.load(open(sys.argv[2]))['mother'][1:];ck=json.load(open(sys.argv[4]))['child'][1:]
m,mf,R=world(sys.argv[1],mk);c,cf,_=world(sys.argv[3],ck)
M=(m-[mk[3],mk[4],0])@R/mk[5];C0=lambda q:(q-[mk[3],mk[4],0])@R/mk[5]   # mother's own upright frame, height 1

h,e=np.histogram(M[:,1],bins=np.arange(-.5,-.38,.002),weights=None);
fn=trimesh.Trimesh(M,mf,process=False);n=fn.face_normals;ar=fn.area_faces;ce=fn.triangles_center;up=(abs(n[:,1])>.95)&(ce[:,1]<-.38);h,e=np.histogram(ce[up,1],bins=np.arange(-.505,-.38,.002),weights=ar[up]);i=h[4:].argmax()+4;top=(e[i]+e[i+1])/2;print('slab top',top)
best=None
for s in np.arange(-.3,.31,.02):
    q=C0(eye+(c-eye)*(1+s/D));low=np.sort(q[:,1])[int(len(q)*.004)]
    lf=q[q[:,1]<low+.03];print(f'{s:+.2f} foot-low {low-top:+.4f} x {q[:,0].min():.3f}..{q[:,0].max():.3f} z {lf[:,2].mean():.3f}')
s=float(sys.argv[7]) if len(sys.argv)>7 else -.09
q=C0(eye+(c-eye)*(1+s/D));np.savez(sys.argv[5],v=np.vstack([M,q]).astype('f4'),f=np.vstack([mf,cf+len(M)]),up=1,split=len(M));print('slab z',M[M[:,1]<-.45][:,2].min(),M[M[:,1]<-.45][:,2].max())
