"""avg.py : A47965S laid on A47966S around the statue, both averaged (weight by sharpness), then the grain calmed"""
import cv2,numpy as np
a=cv2.imread('dl/A47966S.jpg').astype('f4');b=cv2.imread('dl/A47965S.jpg').astype('f4')
X0,Y0,X1,Y1=1030,470,1270,1140
s=cv2.SIFT_create(6000);g=lambda i:cv2.GaussianBlur(i,(0,0),1.2).clip(0,255).astype('u1')
m=np.zeros(a.shape[:2],'u1');m[Y0:Y1,X0:X1]=255
k,d=s.detectAndCompute(g(a),m);K,D=s.detectAndCompute(g(b),None)
M=[p for p,q in cv2.BFMatcher().knnMatch(d,D,k=2) if p.distance<.8*q.distance]
A=np.float32([k[p.queryIdx].pt for p in M]);B=np.float32([K[p.trainIdx].pt for p in M]);T,ok=cv2.estimateAffine2D(B,A,ransacReprojThreshold=1.5);print(len(M),ok.sum(),T)
w0=np.r_[T].astype('f4');inv=cv2.invertAffineTransform(T).astype('f4')
gray=lambda i:cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),(0,0),1.5)
inv2=inv.copy();inv2[:,2]+=inv[:,:2]@[X0,Y0]
cc,inv2=cv2.findTransformECC(gray(a[Y0:Y1,X0:X1]),gray(b),inv2,cv2.MOTION_AFFINE,(3,200,1e-6),None,5);print('ecc',cc,inv2)
inv2[:,2]-=inv2[:,:2]@np.float32([X0,Y0]);W=cv2.warpAffine(b,inv2,(2000,1484),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
# same tone
c=np.s_[Y0:Y1,X0:X1]
for i in range(3):
    p=np.polyfit(cv2.GaussianBlur(W[c][...,i],(0,0),4).ravel(),cv2.GaussianBlur(a[c][...,i],(0,0),4).ravel(),1);W[...,i]=np.polyval(p,W[...,i])
f=((a+W)/2).clip(0,255);import os;os.makedirs('dn',exist_ok=True)
out=a.clip(0,255).astype('u1').copy();n=cv2.fastNlMeansDenoisingColored(f[Y0-20:Y1+20,X0-60:X1+20].astype('u1'),None,4,14,5,15);out[Y0-20:Y1+20,X0-60:X1+20]=n
cv2.imwrite('dn/A47966S.jpg',out,[1,97]);np.save('o/avg.npy',f[Y0-20:Y1+20,X0-60:X1+20])
v=[x[470:1090,1040:1250] for x in(a.clip(0,255).astype('u1'),f.astype('u1'),out)]
cv2.imwrite('/tmp/d.png',np.hstack([cv2.resize(i,None,fx=2.4,fy=2.4,interpolation=2) for i in v]))
