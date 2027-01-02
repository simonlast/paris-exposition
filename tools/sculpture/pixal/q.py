"""q.py out.jpg mesh.. : quick, from raw double skins too: flat normals turned to the viewer"""
import sys,numpy as np,cv2,trimesh
def draw(v,f,az,W,H,c,h,box=None):
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);t=np.radians(az);w=np.array([np.sin(t),0,np.cos(t)]);r=np.array([np.cos(t),0,-np.sin(t)]);s=2*h/H;g,y=np.meshgrid((np.arange(W)-W/2)*s,(H/2-np.arange(H))*s);o=c+g.ravel()[:,None]*r+y.ravel()[:,None]*[0,1,0]+4*w
    k=I.intersects_first(o,np.tile(-w,(W*H,1)));n=M.face_normals[k]*(k>=0)[:,None];n*=np.sign(n@w)[:,None];n=n.reshape(H,W,3);n=cv2.GaussianBlur(n,(0,0),1.);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9;L=-.55*r+np.array([0,.7,0])+.45*w;L/=np.linalg.norm(L)
    return np.where(k.reshape(H,W)>=0,np.clip(.12+.4*(n@w)+.5*np.clip(n@L,0,1),0,1)*240,40).astype('u1')
if __name__=='__main__':
    R=[]
    for p in sys.argv[2:]:
        z=np.load(p);v,f=z['v'].astype(float),z['f'];c=(v.min(0)+v.max(0))/2;h=np.ptp(v[:,1])/2*1.04;top=c+[0,h*.62,0]
        R.append(np.hstack([draw(v,f,a,330,700,c,h) for a in (-25,65,155,245)]+[draw(v,f,a,460,700,np.array([c[0],v[:,1].max()-.3,c[2]]),.33) for a in (-25,)]))
    cv2.imwrite(sys.argv[1],np.vstack(R))
