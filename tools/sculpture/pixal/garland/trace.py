"""trace.py : her outline, read by hand in the mean of both plates; dark sides then snapped to the edge"""
import cv2,numpy as np
Q=[(103,145),(105,125),(118,100),(145,84),(185,76),(225,83),(255,98),(270,113),(300,110),(320,122),(330,150),(345,188),(380,205),(415,235),(442,285),(463,360),(474,440),(477,495),(464,540),(468,620),(471,730),(470,800),(455,860),(453,960),(453,1080),(453,1200),(441,1255),(443,1310),(460,1340),(463,1478),(250,1484),(166,1474),(46,1440),(46,1330),(55,1290),(82,1262),(72,1215),(70,1130),(75,1000),(70,900),(78,850),(85,800),(68,735),(68,680),(78,600),(85,540),(95,470),(108,430),(122,395),(112,355),(118,330),(130,300),(165,264),(150,247),(130,230),(118,205),(108,170)]
f=np.load('o/avg.npy');s=4;x0,y0=970,450 # avg.npy starts there
big=cv2.resize(f,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC).clip(0,255).astype('u1')
p=np.float32([((u/2.4+1040-x0)*s,(v/2.4+470-y0)*s) for u,v in Q]);m=np.zeros(big.shape[:2],'u1');cv2.fillPoly(m,[p.astype('i4')],255)
G=np.where(m>0,3,2).astype('u1');e=lambda r:cv2.getStructuringElement(2,(2*r+1,2*r+1));G[cv2.erode(m,e(16))>0]=1;G[cv2.dilate(m,e(16))==0]=0
hand=np.zeros_like(m);b=lambda u,v:(int((u/2.4+1040-x0)*s),int((v/2.4+470-y0)*s))
cv2.rectangle(hand,b(150,60),b(440,215),255,-1);cv2.rectangle(hand,b(0,1235),b(500,1500),255,-1) # sunlit against white, and base: by hand only
G[(hand>0)&(m>0)]=1;G[(hand>0)&(m==0)]=0
cv2.grabCut(cv2.bilateralFilter(cv2.GaussianBlur(big,(0,0),4),9,20,9),G,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
o=np.where((G==1)|(G==3),255,0).astype('u1');o=cv2.GaussianBlur(o,(0,0),6);o=np.uint8(o>127)*255;n,l,st,_=cv2.connectedComponentsWithStats(o);o=np.uint8(l==1+np.argmax(st[1:,4]))*255
c,_=cv2.findContours(o,0,1);o[:]=0;cv2.drawContours(o,c,-1,255,-1);M=np.zeros((1484,2000),'u1');sm=cv2.resize(o,None,fx=1/s,fy=1/s,interpolation=3);M[y0:y0+sm.shape[0],x0:x0+sm.shape[1]]=sm;cv2.imwrite('o/A47966S-m.png',M)
d=big.copy();cv2.drawContours(d,c,-1,(0,0,255),1);cv2.polylines(d,[p.astype('i4')],1,(0,200,0),1);d=d[60:2620,240:1130];cv2.imwrite('/tmp/m.png',np.hstack([d[:1280],d[1280:]]))
