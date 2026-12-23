"""The relief over the door, from print PH1985:0166: the panel laid flat, then every form of outlines.py put down on it."""
import cv2,numpy as np
from carve import g,view
from outlines import lay
im=cv2.imread('prints/cca361425.jpg')[270:620,410:1050]
big=cv2.resize(im,(1920,1050),interpolation=cv2.INTER_LANCZOS4)
W,H=1720,870
M=cv2.getPerspectiveTransform(np.float32([(95,103),(1806,85),(1808,962),(98,966)]),np.float32([(0,0),(W,0),(W,H),(0,H)]))
t=cv2.warpPerspective(big,M,(W,H),flags=cv2.INTER_CUBIC);cv2.imwrite('menflat.png',t);gray=cv2.cvtColor(t,cv2.COLOR_BGR2GRAY).astype('f4')
rel=np.log(g(gray,1.2)+15)-np.log(g(gray,60)+15)
yy,xx=np.mgrid[:H,:W]
h=lay(np.full((H,W),.006,'f4'),rel)
rim=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy+40,H-1-yy)).astype('f4');k=np.clip((rim-2)/10,0,1);h=h*k*k*(3-2*k)      # the frame stands before the edge
np.save('men.npy',h);view(h,'men.png',W/1.86);print(h.min(),h.max())
