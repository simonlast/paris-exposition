"""lit.py mesh out -- the mesh in the 1937 photograph's frame, beside it, under a like light"""
import sys,cv2,numpy as np,subprocess
subprocess.run([sys.executable,'amap.py',sys.argv[1],'/tmp/am.npz']);d=np.load('/tmp/am.npz');n=d['n'];s=np.isfinite(n[...,0]);x,y,z=np.moveaxis(np.nan_to_num(n),-1,0)
def lit(L,p=1):L=np.array(L,float);L/=np.linalg.norm(L);return np.clip(n@L,0,1)**p
g=np.nan_to_num(.10+.95*lit((.93,.25,-.12))+.10*lit((-.9,.2,.4))+.55*lit((.62,.45,.64),14))
sky=np.nan_to_num(.30+.62*np.clip(lit((-.35,.85,.4)),0,1))
r=cv2.resize(cv2.imread('raw.png'),(768,768),interpolation=cv2.INTER_AREA)[...,0]/255.
e=[r**.6,np.clip(g*s,0,1)**.6,sky*s];x0,x1,y0,y1=(int(q) for q in (sys.argv[3] if len(sys.argv)>3 else '225,520,10,350').split(','))
cv2.imwrite(sys.argv[2],np.hstack([cv2.resize((np.clip(q,0,1)*255).astype('u1')[y0:y1,x0:x1],None,fx=3,fy=3,interpolation=2) for q in e]))
