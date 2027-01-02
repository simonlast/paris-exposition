import cv2,numpy as np,sys
# tile.py out k:x0,y0,x1,y1 ... each 660 px wide, 3 a row
o=[]
for a in sys.argv[2:]:
    k,b=a.split(':');X0,Y0,X1,Y1=map(int,b.split(','));j=cv2.imread(f'dl/{k}.jpg')[Y0:Y1,X0:X1];s=660/max(j.shape[:2]);j=cv2.resize(j,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC);j=(255*(j/255.)**.7).astype('u1');st=20 if s<6 else 10
    for v in range((X0//st+1)*st,X1,st):p=int((v-X0)*s);cv2.line(j,(p,0),(p,j.shape[0]),(200,200,0),1);cv2.putText(j,str(v),(p+1,12),0,.42,(0,0,255),1)
    for v in range((Y0//st+1)*st,Y1,st):p=int((v-Y0)*s);cv2.line(j,(0,p),(j.shape[1],p),(200,200,0),1);cv2.putText(j,str(v),(1,p-1),0,.42,(0,0,255),1)
    cv2.putText(j,k,(300,640),0,.8,(0,0,255),2);c=np.zeros((664,664,3),'u1');c[:j.shape[0],:j.shape[1]]=j;o.append(c)
while len(o)%3:o.append(np.zeros((664,664,3),'u1'))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(o[i:i+3]) for i in range(0,len(o),3)]))
