"""the real cameras: points of a cast in the pixels of a plate"""
import sys;sys.path.insert(0,'../../../italyReliefs')
import numpy as np,trimesh,cv2
from cam import proj
W,H=2000,1483;BOX=(980,1360,430,1290)
CAM=(43.4535,458.3044,1.9216,27.8288,.058,-.3868,32.6298,-.0338)
SITE=dict(p=np.array([47.8,.617,451.09]),f=np.radians(-106),s=.933)
def world(v,site=SITE):c,s=np.cos(site['f']),np.sin(site['f']);return v@np.array([[c,0,s],[0,1,0],[-s,0,c]]).T*site['s']+site['p']
def local(w,site=SITE):c,s=np.cos(site['f']),np.sin(site['f']);return (w-site['p'])/site['s']@np.array([[c,0,s],[0,1,0],[-s,0,c]])
def pix(v,site=SITE,cam=CAM):return proj(cam,world(v,site),W,H)-[BOX[0],BOX[2]]
def eye(cam=CAM):return np.array([cam[0],cam[2],cam[1]])
def units(v,lo,cx,cz,k=1.989):return (v-[cx,lo,cz])*k
def draw(v,f,q=1,site=SITE,cam=CAM):
    """clay from the plate's own camera, in the box's pixels times q"""
    w=world(v,site);m=trimesh.Trimesh(w,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);nx,ny=(BOX[1]-BOX[0])*q,(BOX[3]-BOX[2])*q
    x,y=np.meshgrid((np.arange(nx)+.5)/q+BOX[0],(np.arange(ny)+.5)/q+BOX[2]);o=eye(cam)
    # invert proj by three points at a far plane
    x_,z_,e,yaw,pitch,roll,fov,sh=cam;a,b,r=np.radians([-yaw,pitch,roll]);Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);Rz=np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]]);R=Ry@Rx@Rz
    F=1/np.tan(np.radians(fov)/2);X=(x/W*2-1)*W/H/F;Y=((1-y/H*2)+sh*2)/F;d=(np.stack([X,Y,-np.ones_like(X)],-1).reshape(-1,3))@R.T
    l,ri,ti=I.intersects_location(np.tile(o,(len(d),1)),d,multiple_hits=False);n=m.face_normals[ti];g=o-l;g/=np.linalg.norm(g,axis=1)[:,None];n=n*np.sign((n*g).sum(1))[:,None];L=g*.6+np.array([-.75,.35,0]);L/=np.linalg.norm(L,axis=1)[:,None]
    im=np.full((len(d),3),30.);im[ri]=(45+200*np.clip((n*L).sum(1),0,1))[:,None];ms=np.zeros(len(d),'u1');ms[ri]=1;return im.reshape(ny,nx,3).astype('u1'),ms.reshape(ny,nx),(l,ri,ti)
