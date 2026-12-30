"""see.py world.npz : plate | outline | clay through A47966S, and four sides"""
import sys,numpy as np,cv2;from look import load,clay
S=load(sys.argv[1]);C=np.load('o/cams.npz')['A47966S'];x0,y0,x1,y1=625,535,780,990;s=2.;W,H=310,910
L=np.array([-.6,.75,.5]);L/=np.linalg.norm(L);p=cv2.resize(cv2.imread('dl/A47966S.jpg')[y0:y1,x0:x1],(W,H),interpolation=2);p=cv2.normalize(cv2.GaussianBlur(p,(0,0),1.3),None,0,255,cv2.NORM_MINMAX);g=clay(S,C,x0,y0,s,W,H,L);e=cv2.Canny(g,50,130);q=p.copy();q[e>0]=(0,255,0);E=[p,q,cv2.cvtColor(g,8)]
for a in (270,225,180,315,90):
    a=np.radians(a);D=np.array([np.sin(a),.1,-np.cos(a)]);O=np.array([-1.50,.93,7.43])+D*12;F=-D/np.linalg.norm(D);r=np.cross(F,[0,1,0]);r/=np.linalg.norm(r);dn=np.cross(F,r);f=H/2.2*12;w=330;P=np.array([[f,0,w/2],[0,f,H/2],[0,0,1.]])@np.c_[np.stack([r,dn,F]),-np.stack([r,dn,F])@O];l=D-.8*r+[0,.9,0];E.append(cv2.cvtColor(clay(S,P,0,0,1,w,H,l/np.linalg.norm(l)),8))
cv2.imwrite('/tmp/t.jpg',np.hstack(E))
