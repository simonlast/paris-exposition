"""clay.py in.npz out.jpg x0 y0 x1 y1 [gamma] : photograph ag and our clay through its camera, same pixels"""
import sys,numpy as np,cv2,trimesh
z=np.load(sys.argv[1]);v=(z['v']-z['shift'])/z['scale'];x0,y0,x1,y1=map(float,sys.argv[3:7]);P=np.load('o/cams2.npz')['ag'];m=trimesh.Trimesh(v,z['f'],process=False);rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False)
s=900/max(x1-x0,y1-y0);W,H=int((x1-x0)*s),int((y1-y0)*s);X,Y=np.meshgrid(x0+(np.arange(W)+.5)/s,y0+(np.arange(H)+.5)/s);iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];d=np.c_[X.ravel(),Y.ravel(),np.ones(W*H)]@iM.T;d*=np.sign(d[0]@(np.array([0,.5,0])-O));d/=np.linalg.norm(d,axis=1)[:,None]
h=rt.intersects_first(np.tile(O,(len(d),1)),d);n=np.array(m.face_normals)[h];L=np.array([-.45,.75,.5]);L/=np.linalg.norm(L);c=np.where(h>=0,60+170*np.clip(n@L,0,1)+20*n[:,2],20).clip(0,255).reshape(H,W).astype('u1')
i=cv2.imread('dl/ag.jpg');M=np.array([[s,0,-x0*s],[0,s,-y0*s]]);p=cv2.warpAffine(i,M,(W,H),flags=cv2.INTER_CUBIC);p=((p/255.)**.6*255).astype('u1');c=cv2.cvtColor(c,8)
for g in(p,c):
    for t in range(int(x0//20+1)*20,int(x1),20):cv2.putText(g,str(t),(int((t-x0)*s)-12,12),0,.4,(0,200,255),1);cv2.line(g,(int((t-x0)*s),14),(int((t-x0)*s),22),(0,200,255),1)
    for t in range(int(y0//20+1)*20,int(y1),20):cv2.putText(g,str(t),(0,int((t-y0)*s)+4),0,.4,(0,200,255),1);cv2.line(g,(28,int((t-y0)*s)),(36,int((t-y0)*s)),(0,200,255),1)
cv2.imwrite(sys.argv[2],np.hstack([p,c]))
