"""heads.py in.png out.png "ours box>plate box;..." : bring each head to the size and place the plate gives it.
Boxes are x0,y0,x1,y1. The redraw makes heads too big; everything round a head eases back within 45 pixels."""
import sys,cv2,numpy as np
p=cv2.imread(sys.argv[1],0);H,W=p.shape;Y,X=np.mgrid[:H,:W].astype('f4');dx=np.zeros_like(X);dy=np.zeros_like(X)
for r in sys.argv[3].split(';'):
    a,b=[list(map(float,q.split(','))) for q in r.split('>')]
    sx=a[0]+(X-b[0])*(a[2]-a[0])/(b[2]-b[0])-X;sy=a[1]+(Y-b[1])*(a[3]-a[1])/(b[3]-b[1])-Y
    d=np.hypot(np.maximum(np.maximum(b[0]-4-X,X-b[2]-4),0),np.maximum(np.maximum(b[1]-4-Y,Y-b[3]-2),0));w=np.clip(1-d/45,0,1);w=w*w*(3-2*w)
    dx+=w*sx;dy+=w*sy
cv2.imwrite(sys.argv[2],cv2.remap(p,X+dx,Y+dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))
