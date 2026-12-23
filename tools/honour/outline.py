"""outline.py t:170 d:280 s:540 : heads of a panel, the plate with our outline over it beside our shape, to z.jpg"""
import cv2,numpy as np,sys
P={'t':('trades.png','ht',(0,0,1392,704)),'d':('dance.png','hd',(10,19,1382,692)),'s':('seven.png','hs',(8,20,1528,540))}
out=[]
for s in sys.argv[1:]:
    k_,x=s.split(':');a,b,c=P[k_];x=min(int(x),cv2.imread(b+'.jpg').shape[1]-160);xs=(x,x+160)
    p=cv2.imread(a);h=cv2.imread(b+'.jpg');W=h.shape[1];H=h.shape[0]//2;h=h[:H];x0,y0,x1,y1=c;p=cv2.resize(p[y0:y1,x0:x1],(W,H));r=[]
    z=np.load(b+'.npz')['h'];m=(z>.01).astype('u1')
    for im in (p,h):
        im=im.copy()
        if im is not h and len(r)==0: ks,_=cv2.findContours(m,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE);cv2.drawContours(im,ks,-1,(0,0,255),1)
        q=cv2.resize(im[0:150,xs[0]:xs[1]],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
        for k in range(0,160,20):
            i=k*3;cv2.line(q,(i,0),(i,640),(0,200,255),1);cv2.line(q,(0,i),(640,i),(0,200,255),1);cv2.putText(q,str(k),(2,i+12),0,.4,(0,255,0),1);cv2.putText(q,str(k+xs[0]),(i,445),0,.35,(0,255,0),1)
        r.append(q)
    out.append(np.hstack(r))
if len(out)%2: out.append(out[0]*0)
cv2.imwrite('z.jpg',np.vstack([np.hstack(out[i:i+2]) for i in range(0,len(out),2)]))
