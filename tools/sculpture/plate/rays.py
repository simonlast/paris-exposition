import sys;sys.path.insert(0,'/home/user/py')
import numpy as np
from place import C,world
r=np.pi/180;s=np.load('place.npy')
def inv(W):
    a,k,X,Z=s;W=np.asarray(W,float);c,i=np.cos(a),np.sin(a);x=(W[...,0]-X)/k;z=(W[...,2]-Z)/k;return np.stack([x*c-z*i,(W[...,1]-.9)/k-.5,x*i+z*c],-1)
x,y,z,yaw,pit,roll,fov,sh=C;yaw,pit,roll=yaw*r,pit*r,roll*r
f=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),-np.cos(yaw)*np.cos(pit)]);R=np.array([np.cos(yaw),0,np.sin(yaw)]);U=np.cross(R,f)
R,U=R*np.cos(roll)+U*np.sin(roll),U*np.cos(roll)-R*np.sin(roll);t=np.tan(fov*r/2);O=inv([x,y,z])
def ray(u,v):
    X=(u/760-1)*(500/674)/(2560/1900);v=v/2048*1900;X0=X   # back through pj
    ndc_x=(( X)*1280)/1280;Y=1-2*v/1900
    d=f+R*ndc_x*t*(2560/1900)+U*(Y+2*sh)*t;e=inv(np.array([x,y,z])+d)-O;return e/np.linalg.norm(e)
Fw=inv(np.array([x,y,z])+f)-O;Fw/=np.linalg.norm(Fw)
