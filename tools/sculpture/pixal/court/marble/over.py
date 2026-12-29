"""over.py shape.npz : both plates | outline on them | clay in the same cameras"""
import sys,numpy as np,cv2;from look import load,clay;from fig import *
S=load(sys.argv[1]);R=[]
for k,w,h,up in(('A47966S',110,300,10),('A47983',140,480,20)):
    (x0,y0),s=BOX[k];im=cv2.imread(f'dl/{k}.jpg')[y0-up:y0+h-up,x0:x0+w];K=1080/h;W,H=round(w*K),1080
    b=cv2.resize(im,(W,H),interpolation=2);b=cv2.normalize(cv2.GaussianBlur(b,(0,0),1.2),None,0,255,cv2.NORM_MINMAX)
    L=np.array([.35,.75,.6]);g=clay(S,CAM[k],x0,y0-up,K,W,H,L/np.linalg.norm(L));e=cv2.Canny(g,50,130);q=b.copy();q[e>0]=(0,255,0);R+=[b,q,cv2.cvtColor(g,8)]
cv2.imwrite('/tmp/o.jpg',np.hstack(R))
