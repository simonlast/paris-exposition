"""prep.py : whole mask with the bird's two legs, and the plate's camera. Metres, z towards the camera, origin on the ground under the middle"""
import numpy as np,cv2
m=np.zeros((1100,760),'u1');cc=lambda a:(lambda r:(r[1]==1+np.argmax(r[2][1:,4])).astype('u1'))(cv2.connectedComponentsWithStats(a))
for k in('bird','post','bowl'):m|=cc(np.load(f'o/{k}.npy')[:1100,:760])
for a,b in(((698,398),(706,472)),((728,378),(722,476))):cv2.line(m,tuple(int(t/1.4) for t in a),tuple(int(t/1.4) for t in b),1,7)
M=lambda n:cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((n,n)));w=M(19);m=M(3);m[640:]=w[640:];raw=cv2.imread('dl/raw.jpg');f=np.zeros(raw.shape[:2],'u1');f[560:1110,60:440]=(cv2.resize(m*255,(380,550),interpolation=cv2.INTER_AREA)>110)*255;cv2.imwrite('o/a-m.png',f)
cv2.imwrite('dl/a.jpg',cv2.fastNlMeansDenoisingColored(raw,None,3,12,5,15),[1,97])
F=742/np.tan(np.radians(33.4027/2));p=np.radians(.21);y,x=np.where(f);px=(x.min()+x.max())/2;h=742+F*np.tan(p);D=12.7;print('horizon',h,'distance',D,'height',(y.max()-y.min())*D/F)
a=np.arctan((px-1000)/F);fw=np.array([-np.sin(a)*np.cos(p),np.sin(p),-np.cos(a)*np.cos(p)]);r=np.cross(fw,[0,1,0]);r/=np.linalg.norm(r);d=np.cross(fw,r);r2=np.radians(-.54);r,d=np.cos(r2)*r+np.sin(r2)*d,-np.sin(r2)*r+np.cos(r2)*d;C=np.array([0,1.65,D]);Q=np.stack([r,d,fw]);P=np.array([[F,0,1000],[0,F,742],[0,0,1.]])@np.c_[Q,-Q@C]
for X in([0,0,0],[0,2.4,0],[.5,0,0]):q=P@np.r_[X,1];print(X,(q[:2]/q[2]).round(1))
np.savez('o/cams.npz',a=P)
