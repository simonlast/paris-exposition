"""over.py shape(frame).npz : plate | outline and creases on the plate | clay, and four sides"""
import sys,numpy as np,cv2;from look import load,clay;from fig import *
S=load(sys.argv[1]);b=cv2.resize(np.load('o/avg.npy').clip(0,255),None,fx=2,fy=2,interpolation=2).clip(0,255).astype('u1');H,W=b.shape[:2]
L=np.array([-.55,.75,.6]);g=clay(S,P,C0[0],C0[1],2,W,H,L/np.linalg.norm(L));e=cv2.Canny(g,60,140);q=b.copy();q[e>0]=(0,255,0);x=np.s_[100:1240,180:560];cv2.imwrite('/tmp/a.jpg',np.hstack([b[x],q[x],cv2.cvtColor(g,8)[x]]))
