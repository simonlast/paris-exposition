import cv2,numpy as np
a=cv2.imread('A45501S.jpg')[96:364,734:1070];d=cv2.fastNlMeansDenoisingColored(a,None,4,10,5,15);z=cv2.resize(d,(1344,1072),interpolation=cv2.INTER_LANCZOS4)
u=cv2.addWeighted(z,1.6,cv2.GaussianBlur(z,(0,0),4),-.6,0)
k=cv2.imread('c0.png',-1)[...,3].copy();cv2.fillPoly(k,[np.array([[640,234],[690,240],[728,268],[754,310],[772,360],[783,405],[776,435],[735,465],[640,470]])],255)
k[1000:,1218:]=0;k[930:1000,1225:]=0;k=cv2.medianBlur(k,15);k=cv2.erode(k,np.ones((3,3)))
s=np.zeros(k.shape,'u1');cv2.circle(s,(628,600),26,255,-1);u=cv2.inpaint(u,s,9,cv2.INPAINT_TELEA)
g=(cv2.cvtColor(u,6)/255.)**1.25;lo=np.percentile(g[k>0],.5);g=np.clip((g-lo)/(np.percentile(g[k>0],99.5)-lo),0,1)*.86+.05
col=np.dstack([g*.86,g*.95,g])*255
W=1536;s=W*.9/(1230-90);M=np.float32([[s,0,W/2-s*660],[0,s,W/2-s*640]]);C=cv2.warpAffine(np.dstack([col,k]).astype('u1'),M,(W,W),flags=cv2.INTER_CUBIC);cv2.imwrite('cut.png',C);q=C[...,:3]*(C[...,3:]/255.);cv2.imwrite('c.jpg',cv2.resize(q,(900,900),interpolation=cv2.INTER_AREA))
