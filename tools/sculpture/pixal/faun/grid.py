import cv2,numpy as np,sys
# grid.py out names scale x0,y0,x1,y1 (as share of the figure's box)
out,names,(a,b,c,d),H=sys.argv[1],sys.argv[2].split(','),map(float,sys.argv[3].split(',')),int(sys.argv[4]);o=[]
for k in names:
    i=cv2.imread(f'dl/{k}.jpg');y,x=np.where(cv2.imread(f'o/{k}-m.png',0)>0);w,h=x.max()-x.min(),y.max()-y.min();X0,X1=int(x.min()+a*w)-8,int(x.min()+c*w)+8;Y0,Y1=int(y.min()+b*h)-8,int(y.min()+d*h)+8;j=i[max(Y0,0):Y1,max(X0,0):X1];s=H/j.shape[0];j=cv2.resize(j,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC);j=(255*(j/255.)**.7).astype('u1')
    st=20 if s<6 else 10
    for v in range((X0//st+1)*st,X1,st):
        p=int((v-X0)*s);cv2.line(j,(p,0),(p,j.shape[0]),(255,255,0),1);cv2.putText(j,str(v),(p+1,10),0,.35,(0,0,255),1)
    for v in range((Y0//st+1)*st,Y1,st):
        p=int((v-Y0)*s);cv2.line(j,(0,p),(j.shape[1],p),(255,255,0),1);cv2.putText(j,str(v),(1,p-1),0,.35,(0,0,255),1)
    o.append(cv2.copyMakeBorder(j,0,0,0,8,cv2.BORDER_CONSTANT))
cv2.imwrite(out,np.hstack(o))
