"""over.py out.jpg cams.npz mesh view,view : clay through each photograph's camera beside the cut-out, and the two outlines"""
import sys,os;sys.path.insert(0,'/home/user/w/new/pixal');import numpy as np,cv2,trimesh,cams as C
from trimesh.ray.ray_pyembree import RayMeshIntersector as RI
Z=np.load(sys.argv[2]);z=np.load(sys.argv[3]);v=z['v'].astype(float);f=z['f'];m=trimesh.Trimesh(v,f,process=False);
if m.volume<0:m.invert()
rt=RI(m,scale_to_box=False);o=[]
for k in (sys.argv[4].split(',') if len(sys.argv)>4 else C.names):
    P=Z[k];im=cv2.imread(f'dl/{k}.jpg');ma=cv2.imread(f'o/{k}-m.png',0)>0;y,x=np.where(ma);a=max(y.max()-y.min(),x.max()-x.min())*.56;cx,cy=(x.max()+x.min())/2,(y.max()+y.min())/2;n=int(sys.argv[5]) if len(sys.argv)>5 else 440
    g=np.stack(np.meshgrid(cx-a+(np.arange(n)+.5)*2*a/n,cy-a+(np.arange(n)+.5)*2*a/n),-1).reshape(-1,2);iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];d=np.c_[g,np.ones(len(g))]@iM.T;d/=np.linalg.norm(d,axis=1)[:,None]
    h=rt.intersects_first(np.tile(O,(len(d),1)),d);nn=m.face_normals[h];ok=h>=0;up=np.array([0,1,0.]);r=np.cross(-d.mean(0),up);r/=np.linalg.norm(r);L=-d.mean(0)*.5+up*.8-r*.4;L/=np.linalg.norm(L);s=np.where(ok,60+185*(nn@L).clip(0,1),30).reshape(n,n).astype('u1')
    M=np.array([[n/2/a,0,-(cx-a)*n/2/a],[0,n/2/a,-(cy-a)*n/2/a]]);w=cv2.warpAffine(im,M,(n,n),flags=cv2.INTER_CUBIC if n/2/a>1 else cv2.INTER_AREA);mm=cv2.warpAffine(ma.astype('f4'),M,(n,n))>.5;k2=ok.reshape(n,n);print(k,'overlap',((mm&k2).sum()/(mm|k2).sum()).round(3))
    e=cv2.cvtColor(s,8);c,_=cv2.findContours(mm.astype('u1'),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE);cv2.drawContours(e,c,-1,(0,0,255),1);o.append(np.vstack([w,e]))
cv2.imwrite(sys.argv[1],np.hstack(o))
