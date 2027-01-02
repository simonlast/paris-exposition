"""sides.py out.jpg angles shape.npz ... : smooth clay in a low side light, one row per shape; Y0,Y1 = heights shown"""
import sys,os,numpy as np,cv2;from look import load,clay
y0,y1=float(os.environ.get('Y0',0)),float(os.environ.get('Y1',2.15));H=int(os.environ.get('H',800));R=[]
for p in sys.argv[3:]:
    S=load(p);row=[]
    for a in map(float,sys.argv[2].split(',')):
        a=np.radians(a);D=np.array([np.sin(a),.05,-np.cos(a)]);O=np.array([0,(y0+y1)/2,0])+D*12;f=-D/np.linalg.norm(D);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);dn=np.cross(f,r);k=12*H/(y1-y0);W=int(min(.85,(y1-y0))*H/(y1-y0));Q=np.stack([r,dn,f]);l=D-1.3*r+[0,.7,0];l/=np.linalg.norm(l);row.append(clay(S,np.array([[k,0,W/2],[0,k,H/2],[0,0,1.]])@np.c_[Q,-Q@O],0,0,1,W,H,l))
    R.append(np.hstack(row))
cv2.imwrite(sys.argv[1],np.vstack(R))
