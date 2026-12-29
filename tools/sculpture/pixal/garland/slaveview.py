import sys,numpy as np,cv2;from look import load,clay
S=load('dl/slave.npz');E=[]
for D in((-.35,-.45,.85),(-.95,-.2,-.25)):
    D=np.array(D);D/=np.linalg.norm(D);O=np.array([-.19,.74,.10])+D*4;F=-D;r=np.cross(F,[0,1,0]);r/=np.linalg.norm(r);dn=np.cross(F,r);f=800/.36*4;P=np.array([[f,0,400],[0,f,400],[0,0,1.]])@np.c_[np.stack([r,dn,F]),-np.stack([r,dn,F])@O]
    L=D-.8*r+[0,.9,0];E.append(clay(S,P,0,0,1,800,800,L/np.linalg.norm(L)))
    np.save('o/slave-view.npy',P) if len(E)==1 else None
cv2.imwrite('o/slave-view.png',np.hstack(E))
