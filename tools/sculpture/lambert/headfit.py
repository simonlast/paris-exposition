import cv2,numpy as np,json,sys,trimesh
from scipy.spatial import cKDTree
import runpy
chk=cv2.imread('Hc-check.png');W=chk.shape[1]//2;r=chk[:,W:];mk=(~((r[...,0]>240)&(r[...,1]<16)&(r[...,2]>240))).astype('u1');mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((3,3)))
T=np.array([[340/768,0,535],[0,340/768,20]]);full=cv2.warpAffine(mk*255,T,(1536,1536),flags=cv2.INTER_AREA)
sys.argv=['x','-','-','0','3'];g=runpy.run_path('align.py');fit=g['fit']
y,x=np.where(full>127);hh=(y.max()-y.min())/1536/.92;cx=((x.max()+x.min())/2/768-1)*.5/.92;cy=(1-(y.max()+y.min())/2/768)*.5/.92
k,a,b=fit('H1-512.npz',full,[0,0,0,cx,cy,hh]);cv2.imwrite('head-fit.png',np.dstack([a*255,b*0,b*255]).astype('u1'))
# into the mother's upright frame
mk_=json.load(open('al-D.json'))['mother'][1:];Rm=trimesh.transformations.euler_matrix(*np.radians(mk_[:3]),'sxyz')[:3,:3]
d=np.load('H1-512.npz');v=d['v'].astype(float);v=np.stack([v[:,0],v[:,2],-v[:,1]],1);v=(v-(v.min(0)+v.max(0))/2)/np.ptp(v[:,1])
R=trimesh.transformations.euler_matrix(*np.radians(k[:3]),'sxyz')[:3,:3];eye=np.array([0,0,3.])
p=v*k[5]@R.T+[k[3],k[4],0]
toM=lambda q:(q-[mk_[3],mk_[4],0])@Rm/mk_[5]
G=np.load('Df.npz');gv,_=G['v'].astype(float),G['f'];gv=(gv-(gv.min(0)+gv.max(0))/2)/np.ptp(gv[:,1]);gn=trimesh.Trimesh(gv,G['f'],process=False).vertex_normals
use=gv[:,1]>.27;gv,gn=gv[use],gn[use];tr=cKDTree(gv)
best=None
for s in np.arange(-.3,.31,.03):
    q=toM(eye+(p-eye)*(1+s/3));e=np.sort(tr.query(q[::60])[0])[:int(len(q)/60*.7)].mean()
    if best is None or e<best[0]:best=(e,s)
print('depth',best);q=toM(eye+(p-eye)*(1+best[1]/3))
hn=trimesh.Trimesh(q,d['f'],process=False).vertex_normals
A=np.eye(3);s_=1.;sub=np.random.default_rng(0).choice(len(q),30000,False);cur=q.copy()
for it in range(60):
    dd,ii=tr.query(cur[sub]);n=gn[ii];keep=dd<np.quantile(dd,.75 if it<20 else .65)
    P=cur[sub][keep];N=n[keep];Q=gv[ii][keep];c=P.mean(0);X=P-c
    J=np.hstack([np.cross(X,N),N,(X*N).sum(1)[:,None]]);z=np.linalg.lstsq(J,((Q-P)*N).sum(1),rcond=None)[0]
    cur=(cur-c)@trimesh.transformations.euler_matrix(*z[:3])[:3,:3].T*(1+z[6])+c+z[3:6]
print('icp',np.quantile(tr.query(cur[sub])[0],[.25,.5,.7,.9]))
np.savez('Hf.npz',v=cur.astype('f4'),f=d['f'],up=1)
