import sys,numpy as np,cv2;sys.argv,a=[sys.argv[0]],sys.argv[1:]
from look import load,clay
from fig import P
S=load(a[0]);x0,y0,x1,y1=1512,784,1608,1024;s=900/(y1-y0);W=int((x1-x0)*s);p=cv2.warpAffine(cv2.imread('dl/A47983.jpg'),np.float32([[s,0,-x0*s],[0,s,-y0*s]]),(W,900),flags=2);p=(p.astype('f4')*1.5-45).clip(0,255).astype('u1');L=np.array([-.6,.75,.55]);c=cv2.cvtColor(clay(S,P,x0,y0,s,W,900,L/np.linalg.norm(L)),8);e=cv2.Canny(c,40,110);q=p.copy();q[e>0]=(0,255,0);cv2.imwrite('/tmp/a.jpg',np.hstack([p,q,c]))
