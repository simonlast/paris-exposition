"""partfit.py part.npz cut.png frame(json of cut->A 2x3) wristA(y in A px) cx,cy,cz(near point) reach out.npz -- pose a detail in the photograph, then slide it onto the coarse body by ICP on the arm only"""
import cv2,numpy as np,json,sys,trimesh,runpy
from scipy.spatial import cKDTree
TW=float(sys.argv[9]) if len(sys.argv)>9 else 1
part,cut,fr,wy,near,reach,out,start=sys.argv[1:9];T=np.array(json.load(open(fr)));wy=float(wy);near=np.array([float(q) for q in near.split(',')]);reach=float(reach)
full=cv2.warpAffine(cv2.imread(cut,-1)[...,3],T,(1536,1536),flags=cv2.INTER_AREA)
sys.argv=['x','-','-','0','3'];g=runpy.run_path('align.py')
y,x=np.where(full>127);hh=(y.max()-y.min())/1536/.92;cx=((x.max()+x.min())/2/768-1)*.5/.92;cy=(1-(y.max()+y.min())/2/768)*.5/.92
k,a,b=g['fit'](part,full,[0,float(start),0,cx,cy,hh]);cv2.imwrite(out[:-4]+'-fit.png',np.dstack([a*255,b*0,b*255]).astype('u1'))
mk_=json.load(open('al-D.json'))['mother'][1:];Rm=trimesh.transformations.euler_matrix(*np.radians(mk_[:3]),'sxyz')[:3,:3]
d=np.load(part);v=d['v'].astype(float);v=np.stack([v[:,0],v[:,2],-v[:,1]],1) if 'up' not in d else v;v=(v-(v.min(0)+v.max(0))/2)/np.ptp(v[:,1])
R=trimesh.transformations.euler_matrix(*np.radians(k[:3]),'sxyz')[:3,:3];eye=np.array([0,0,3.]);p=v*k[5]@R.T+[k[3],k[4],0]
toM=lambda q:(q-[mk_[3],mk_[4],0])@Rm/mk_[5]
py=(1-(p[:,1]/(3-p[:,2])*3)/(.5/.92))*768;arm=py<wy;print('arm share',arm.mean())
G=np.load('Dg.npz');gv=G['v'].astype(float);gn=trimesh.Trimesh(gv,G['f'],process=False).vertex_normals;gv=(gv-(gv.min(0)+gv.max(0))/2)/np.ptp(gv[:,1])
use=np.linalg.norm(gv-near,axis=1)<reach;gv,gn=gv[use],gn[use];tr=cKDTree(gv);best=None;P0=p[arm][::40]
for s in np.arange(-.4,.41,.02):
    q=toM(eye+(P0-eye)*(1+s/3));e=np.sort(tr.query(q)[0])[:int(len(q)*.8)].mean()
    if best is None or e<best[0]:best=(e,s)
print('depth',best);cur=toM(eye+(p-eye)*(1+best[1]/3));ai=np.flatnonzero(arm);sub=np.random.default_rng(0).choice(ai,min(20000,len(ai)),False)
hn=trimesh.Trimesh(cur,d['f'],process=False).vertex_normals
for it in range(80):
    dd,ii=tr.query(cur[sub]);keep=dd<np.quantile(dd,.8);P=cur[sub][keep];N=gn[ii][keep];Q=gv[ii][keep];c=P.mean(0);X=P-c
    J=np.hstack([np.cross(X,N),N,(X*N).sum(1)[:,None]]);rg=np.diag([1,1,1,0,0,0,.05])*np.sqrt(len(X))*TW
    z=np.linalg.lstsq(np.vstack([J,rg]),np.r_[((Q-P)*N).sum(1),np.zeros(7)],rcond=None)[0]
    cur=(cur-c)@trimesh.transformations.euler_matrix(*z[:3])[:3,:3].T*(1+z[6])+c+z[3:6]
print('icp',np.quantile(tr.query(cur[sub])[0],[.25,.5,.75,.9]).round(4));np.savez(out,v=cur.astype('f4'),f=d['f'],up=1)
