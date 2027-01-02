"""back.py mesh.npz out.jpg : the shape's outline over A45406S, placed on the slab seen there"""
import sys,numpy as np,cv2,trimesh
from scipy.optimize import least_squares
a=np.radians(5.336);f=742/np.tan(np.radians(33.934/2));C=np.array([146.2,1.78,-183.15]);F=np.array([np.cos(a),0,-np.sin(a)]);R=np.array([np.sin(a),0,np.cos(a)]);cy=742-.1038*1484
z=np.load(sys.argv[1]);v=z['v'].astype(float);fc=z['f']
# he faces east (+x): model +z -> world +x, model +x -> world -z
W=np.c_[v[:,2],v[:,1],-v[:,0]]
im=cv2.imread('/mnt/project-files/plates/albert/A45406S.jpg');s=5;x0,y0=1080,850;w,h=150,210
def P(X):q=X-C;return np.c_[1000+f*(q@R)/(q@F),cy-f*q[:,1]/(q@F)]
o=np.array([149.77+4.71,.17+.045,-183.4-.024])
q=P(W+o);print('px box ours',q.min(0),q.max(0))
q[:,1]+=1048-q[:,1].max();q[:,0]+=float(sys.argv[3]) if len(sys.argv)>3 else 0
m=np.zeros((h*s,w*s),'u1');t=np.round((q-[x0,y0])*s*16).astype('i4')[fc]
for p in t:cv2.fillConvexPoly(m,p,255,shift=4)
b=cv2.resize(im[y0:y0+h,x0:x0+w],None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC);c=b.copy()
cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(c,cs,-1,(0,0,255),1,cv2.LINE_AA)
sys.path.insert(0,'/home/user/w/new/pixal')
r=trimesh.Trimesh(v,fc,process=False);n=np.abs(r.vertex_normals)
cv2.imwrite(sys.argv[2],np.hstack([b,c]))
