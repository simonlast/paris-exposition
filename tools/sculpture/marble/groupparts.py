"""the joined group beside the photograph, part by part, same camera and size, light learnt from the photograph for each part: groupparts.py mesh folder"""
import sys,os,numpy as np,cv2,trimesh,torch;AR=sys.argv[:];sys.argv=['x']
from light import basis,solve,T;from camx import *
os.makedirs(AR[2],exist_ok=True);d=np.load(AR[1]);v,f=d['v'].astype(float),d['f'];M=trimesh.Trimesh(v,f,process=False);VN=M.vertex_normals;I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);ph=cv2.imread('raw.png',0);H,W=ph.shape;print(H,W)
BX=dict([('face-neck',(585,30,790,290)),('chest',(540,205,900,480)),('waist-hips',(610,420,950,790)),('hand-on-head',(640,680,790,850)),('hand-in-hand',(880,690,1050,900)),('her-legs',(530,900,800,1405)),('ankles-feet',(530,1230,1000,1410)),('child-head',(650,775,860,960)),('child-back',(690,900,950,1160)),('child-legs',(730,1130,950,1410)),('whole',(500,10,1080,1410))])
for name,box in BX.items():
    st=(box[2]-box[0])/(820 if name!='whole' else 700);D=grid(box,st);s=D.shape[:2];l,r,t=I.intersects_location(np.tile(C,(s[0]*s[1],1)),D.reshape(-1,3),multiple_hits=False);b=trimesh.triangles.points_to_barycentric(v[f[t]],l);n=(VN[f[t]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    N=np.zeros((s[0]*s[1],3));N[r]=n;N=N.reshape(*s,3);h=np.zeros(s[0]*s[1],bool);h[r]=1;h=h.reshape(s);a=cv2.resize(ph[box[1]:box[3],box[0]:box[2]],s[::-1],interpolation=cv2.INTER_CUBIC)
    w=cv2.erode(h.astype('u1'),np.ones((15,15)))>0;w[::2]=0;w[:,::2]=0;B=basis(T(N),torch.zeros(*s,2),4);c=solve(B[T(w)>0],T(a/255.)[T(w)>0]**.6,torch.ones(int(w.sum())));g=(B@c).clamp(.12,1).numpy()**(1/.6)*255;g=np.where(h,g,120).astype('u1');k=max(8,s[1]//60)
    vw=C-v.mean(0);vw/=np.linalg.norm(vw);rt=np.cross([0,1,0],vw);pl=np.where(h,np.clip(.12+.44*(N@vw)+.45*np.clip(N@(-.45*rt+[0,.75,0]+.45*vw),0,1),0,1)*240,45).astype('u1')
    cv2.imwrite(f'{AR[2]}/{name}.png',np.hstack([a,np.full((s[0],k),255,'u1'),g,np.full((s[0],k),255,'u1'),pl]));print(name,s)
