"""touch.py in out : her skin evened where the clean figure and the print's skin meet: the lip at her left waist, the fold behind her left hip (the foyer photograph shows one round turn there), the ring at her left wrist"""
import sys;IN,OUT=sys.argv[1:3];import numpy as np,trimesh;from scipy import ndimage as nd;from scipy.spatial import cKDTree
z=np.load(IN);v,f=z['v'].astype(float),z['f'];M=trimesh.Trimesh(v,f,process=False)
def seg_(x,a,b):ab=b-a;t=np.clip((x-a)@ab/(ab@ab),0,1);return np.linalg.norm(x-a-t[:,None]*ab,axis=1)
J_=np.array([[-.12,.526,.36],[.003,.216,.444],[.047,-.121,.477]]);armd=lambda x:np.minimum(seg_(x,J_[0],J_[1]),seg_(x,J_[1],J_[2]))
def even(c,r,sig,fill=False,h=.004,cut=None,steps=6):
    global v
    M=trimesh.Trimesh(v,f,process=False);R=r+3*sig;ax=[np.arange(c[i]-R,c[i]+R,h) for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1);n=g.shape[:3];o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)]
    l,rr,_=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n[2]+1),'i4');np.add.at(vol,(rr,np.clip(np.ceil((l[:,2]-ax[2][0])/h).astype(int),0,n[2])),1);b=(np.cumsum(vol,1)[:,:n[2]]%2).astype(bool).reshape(n)
    E=nd.distance_transform_edt;D=((E(~b)-E(b))*h);D=np.clip(D,-.05,.05);D=D if cut is None else np.maximum(D,cut(g.reshape(-1,3)).reshape(n));S=nd.gaussian_filter(D,sig/h);S=np.minimum(S,nd.gaussian_filter(D,2.5)) if fill else S
    dd=np.linalg.norm(v-c,axis=1);i=np.where(dd<r)[0];w=np.clip((r-dd[i])/(r*(.6 if cut is None else .15)),0,1);w=w*w*(3-2*w);w=w*(np.clip((armd(v[i])-.052)/.03,0,1) if c[1]>-.05 and c[0]>-.1 and 'him' not in sys.argv and 'hand' not in sys.argv and 'crown' not in sys.argv and 'last' not in sys.argv else 1);G=np.gradient(S,h);lo=np.array([a[0] for a in ax])
    x=v[i].copy()
    for _ in range(steps):
        q=((x-lo)/h).T;s=nd.map_coordinates(S,q,order=1);gr=np.stack([nd.map_coordinates(k,q,order=1) for k in G],1);gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-9;x=x-gr*(s*.7)[:,None]
    v[i]+=(x-v[i])*w[:,None];print(c,'moved up to mm',(np.linalg.norm(x-z['v'][i],axis=1)*w).max()*1000)
# the outline of her left hip in 1937: seen in the brightest tones, a slope from the waist down to the arm, with the marble wall behind it
import cv2;c_=np.load('/mnt/project-files/sculpture/guenot-evidence/cameras.npz') if 0 else None
import fitmask as FM;P_=FM.Z['P_m1937'];AIR=np.array([(840,476),(850,490),(862,508),(876,535),(890,566),(985,640),(985,440),(850,400),(812,440),(810,494),(822,486)],'f4')
s0=cv2.resize(np.zeros((1,1),'u1'),(700,700));cv2.fillPoly(s0,[np.round((AIR-[700,300])*2).astype('i4')],1);SD=(nd.distance_transform_edt(s0)-nd.distance_transform_edt(1-s0))/2*.00143
def seg_(x,a,b):ab=b-a;t=np.clip((x-a)@ab/(ab@ab),0,1);return np.linalg.norm(x-a-t[:,None]*ab,axis=1)
def hip(x):
    q=np.c_[x,np.ones(len(x))]@P_.T;q=q[:,:2]/q[:,2:];s=nd.map_coordinates(SD,((q-[700,300])*2)[:,::-1].T,order=1,cval=-.2);J_=np.array([[-.12,.526,.36],[.003,.216,.444],[.047,-.121,.477]]);arm=np.minimum(seg_(x,J_[0],J_[1]),seg_(x,J_[1],J_[2]));return np.where(arm<.075,-.2,s)
def seen(c,h,az,px,py): # the point at a pixel of a 333-wide view of hq.py
    a=np.radians(az);w=np.array([np.sin(a),0,np.cos(a)]);r=np.array([np.cos(a),0,-np.sin(a)]);o=np.array(c)+r*(px-166.5)/166.5*h+np.array([0,1,0])*(166.5-py)/166.5*h+3*w;return trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v,f,process=False),scale_to_box=False).intersects_location([o],[-w],multiple_hits=False)[0][0]
if 'last' in sys.argv: # what a fresh critic saw in bronze
    for px,py in((183,170),(178,195),(172,218)):even(seen((.0,.02,.22),.3,110,px,py),.045,.006,h=.003)
    even(seen((-.27,.82,.29),.13,-25,190,285),.05,.010,True,h=.002);even(seen((-.27,.82,.29),.13,-25,190,270),.055,.008,h=.002);even(seen((-.27,.82,.29),.13,-25,192,225),.045,.008,h=.002)
    even(seen((-.27,.77,.29),.16,-25,232,218),.05,.010,h=.002);even(seen((-.27,.77,.29),.16,20,159,172),.075,.007,h=.002);even(seen((-.27,.77,.29),.16,70,98,126),.07,.007,h=.002);even(seen((-.27,.77,.29),.16,150,170,190),.075,.007,True,h=.002);even(np.array([-.204,-.172,.298]),.075,.018)
    even(np.array([.047,-.095,.468]),.055,.012,h=.003);even(np.array([.047,-.095,.468]),.05,.009,h=.003) # ring at her left wrist, last
    even(np.array([.0,.235,.23]),.14,.024,True);even(np.array([.0,.235,.23]),.12,.014)
elif 'crown' in sys.argv: # the top of his head, where the finer try had run her fingertips into it
    c=np.load(sys.argv[-1])['tips'].mean(0);q=v-c;top=v[np.linalg.norm(q,axis=1).argmin()]
    for s in (.012,.012,.008):even(top,.075,s,h=.003)
elif 'hand' in sys.argv: # where her new right hand meets her own arm
    for s in (.008,.006):even(seen((-.2,.42,.32),.17,-25,219,172),.05,s,True,h=.002) # the fold at her left armpit
    a=z['wr'];u=a-J_r if 0 else np.array([-.3066,.1753,.048])-a;u/=np.linalg.norm(u)
    for o,s in ((.0,.010),(.022,.010),(.01,.008)):even(a+u*o,.066,s,s==.008,h=.003)
elif 'him' in sys.argv:
    e=np.load('/tmp/egg.npz');ry=np.array([.42,-.03,-.9]);even(e['HB']+ry*.07,.135,.011);even(e['peg'],.045,.012);even(e['peg'],.04,.010);A=e['arm']
    for a in (.25,.6,.95):even(A[1]*(1-a)+A[2]*a,.062,.009)
    even(A[1],.06,.008);even(A[4],.05,.007);even((A[4]+A[5])/2,.055,.007)
else:
    even(np.array([-.209,-.182,.297]),.034,.014);even(np.array([-.209,-.182,.297]),.034,.014)
    for _ in range(4):even(np.array([.01,.15,.22]),.19,.010,cut=hip,steps=12)
    even(np.array([.0,.17,.24]),.17,.014);even(np.array([-.05,.31,.22]),.10,.015);even(np.array([.0,.16,.19]),.16,.028);even(np.array([.0,.17,.2]),.15,.024)
    even(np.array([.085,-.02,.24]),.12,.024);even(np.array([.085,-.02,.09]),.12,.024);even(np.array([.085,-.03,.16]),.13,.018)
    even(np.array([-.28,.65,.37]),.085,.003,h=.002)
    even(np.array([-.055,.235,.285]),.06,.014)
    even(np.array([-.02,.12,.19]),.15,.020,True)
    even(np.array([-.02,.05,.31]),.12,.011);even(np.array([-.085,.03,-.039]),.06,.014);even(np.array([.045,-.125,.47]),.035,.007)
np.savez(OUT,v=v,f=f)
