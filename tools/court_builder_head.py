"""Bring the head of tools/court_builder.py onto the outline that the plate shows.

The picture models gave her a pointed nose, a receding forehead and too much hair behind.
P are places read from the plate, O the same places in the heights that came out, both
on a picture 2.2 times the working grid. The heights are pulled from O to P.

  python tools/court_builder_head.py builder.npz builder-flat.png fitted.npz
"""
import sys
import numpy as np,cv2
from scipy.interpolate import RBFInterpolator
P=[(390,152),(480,160),(530,185),(556,215),(576,255),(584,300),(603,332),(650,363),(690,403),(717,423),(645,459),(711,488),(701,507),(685,550),(690,600),(681,638),(605,705),(590,780),(300,175),(232,215),(184,270),(165,320),(152,350),(320,460),(385,570)]
O=[(400,149),(500,157),(559,185),(577,215),(594,255),(604,300),(618,325),(655,360),(686,395),(709,417),(624,465),(696,482),(692,507),(679,550),(686,600),(682,638),(599,705),(585,780),(290,172),(214,215),(149,270),(114,320),(94,350),(330,455),(383,566)]
g=lambda a:np.array(a,float)/2.2+130
P,O=g(P),g(O)
d=np.load(sys.argv[1]);h=d['h'];n=d['n'];H,W=h.shape
fix=[(x,y) for x in range(20,640,40) for y in range(60,620,40) if min(np.hypot(*(np.array([x,y])-P).T))>55 and not(205<x<470 and 200<y<470)]
A=np.vstack([P,fix]);D=np.vstack([O-P,np.zeros((len(fix),2))])
f=RBFInterpolator(A,D,kernel='thin_plate_spline',smoothing=2)
y,x=np.mgrid[0:660:4,0:W:4];q=f(np.c_[x.ravel(),y.ravel()]).reshape(*x.shape,2).astype('f4')
q=cv2.GaussianBlur(cv2.resize(q,(W,660),interpolation=cv2.INTER_CUBIC),(0,0),3)
# fade out below and above
yy=np.arange(660);w=np.clip((yy-40)/40,0,1)*np.clip((640-yy)/60,0,1);q*=w[:,None,None]
Y,X=np.mgrid[0:H,0:W].astype('f4');X[:660]+=q[...,0];Y[:660]+=q[...,1]
print('max shift',abs(q).max(),'fold',(np.diff(X[:660],axis=1)<=0).sum(),(np.diff(Y[:660],axis=0)<=0).sum())
from scipy.ndimage import map_coordinates
h2=h.copy();h2[:660]=map_coordinates(h,[Y[:660],X[:660]],order=3,mode='nearest').astype('f4')
n2=cv2.remap(n,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);n2/=np.linalg.norm(n2,axis=2,keepdims=True)
# The locks of the cap are drawn sharply in the plate and barely in the heights:
# what is darker than its surroundings there lies deeper.
tone=np.log(cv2.cvtColor(cv2.imread(sys.argv[2]),cv2.COLOR_BGR2GRAY)[:700].astype('f4')+24)
b=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
hair=np.zeros((700,W),'f4');pts=np.array([(112,105),(185,62),(290,54),(365,85),(322,180),(300,250),(255,360),(200,470),(0,530),(0,225),(85,215)])/1.7+[150,170]
pts[-3:-2]=[(20,500)];pts[8]=[0,480];pts[9]=[0,300]
cv2.fillPoly(hair,[np.int32(pts)],1);hair=b(hair,5)
lock=np.clip(b(tone,1)-b(tone,7),-.16,.16)*hair*.010
h2[:700]+=lock
gy,gx=np.gradient(lock,.396/W);m=n2[:700]/np.maximum(n2[:700,:,2:],.2);m[...,0]-=gx;m[...,1]+=gy;n2[:700]=m/np.linalg.norm(m,axis=2,keepdims=True)
np.savez(sys.argv[3],h=h2,n=n2,metres=d['metres'])

