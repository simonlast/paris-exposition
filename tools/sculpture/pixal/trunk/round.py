"""round.py shape.npz out.jpg cy L az az ... : large clay from chosen sides (degrees from north, eastwards)"""
import sys,numpy as np,cv2;from look import load,clay
S=load(sys.argv[1]);cy,l=map(float,sys.argv[3:5]);E=[]
for a in sys.argv[5:]:
    a=np.radians(float(a));D=np.array([np.sin(a),.1,-np.cos(a)]);O=np.array([float(__import__('os').environ.get('CX',S[0].bounds[:,0].mean())),cy,float(__import__('os').environ.get('CZ',S[0].bounds[:,2].mean()))])+D*12;F=-D/np.linalg.norm(D);r=np.cross(F,[0,1,0]);r/=np.linalg.norm(r);dn=np.cross(F,r);f=800/l*12;W=int(800*(float(__import__('os').environ.get('ASP','.5'))));P=np.array([[f,0,W/2],[0,f,400],[0,0,1.]])@np.c_[np.stack([r,dn,F]),-np.stack([r,dn,F])@O];L=D-.8*r+[0,.9,0];E.append(clay(S,P,0,0,1,W,800,L/np.linalg.norm(L)))
cv2.imwrite(sys.argv[2],np.hstack(E))
