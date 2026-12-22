import sys,cv2
from at import *
d=np.load(sys.argv[1]);S=Scan(d['v'].astype(float),d['f']);a=cv2.imread('cut.png');o=[]
L=np.array([-.75,.45,.5]);L/=np.linalg.norm(L)
for s in sys.argv[3:]:
    u,v,r=map(float,s.split(','));N=500;x=np.linspace(u-r,u+r,N);y=np.linspace(v-r,v+r,N);X,Y=np.meshgrid(x,y);q=back(np.array([((X-cx)/(F_*Di)).ravel(),((cy-Y)/(F_*Di)).ravel(),-np.ones(X.size)])).T;q/=np.linalg.norm(q,axis=1)[:,None]
    t,B,P=S.cast(np.repeat(O[None],len(q),0),q);k=t>=0;c=np.full(len(t),30.);n=S.m.face_normals[t[k]];c[k]=45+200*np.clip(n@L,0,1);c=c.reshape(N,N).astype('u1');M=np.float32([[N/(2*r),0,-(u-r)*N/(2*r)],[0,N/(2*r),-(v-r)*N/(2*r)]])
    o.append(np.vstack([cv2.warpAffine(a,M,(N,N),flags=cv2.INTER_CUBIC),cv2.cvtColor(c,cv2.COLOR_GRAY2BGR)]))
cv2.imwrite(sys.argv[2],np.hstack(o))
