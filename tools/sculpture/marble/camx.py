"""the 1937 camera as functions: pixels of the 1536 crop <-> points in the figure's metres"""
import numpy as np,json,torch
FP,HX,HY=600.,480.,440.;S,OX,OY=json.load(open('/home/user/w/f/crop.json'));P=torch.load('/home/user/w/f/pose.pt',weights_only=True)
d0=float(torch.exp(P['dist'])[0]);px,py=P['place'].tolist();C=-np.array([(px-HX)/FP*d0,-(py-HY)/FP*d0,-d0])
def see(v):
    q=np.asarray(v)-C;z=-q[...,2];X=HX+FP*q[...,0]/z;Y=HY-FP*q[...,1]/z;return np.stack([(X-OX)/S,(Y-OY)/S],-1),z
def ray(u,v):
    X,Y=OX+np.asarray(u)*S,OY+np.asarray(v)*S;return np.stack([(X-HX)/FP,-(Y-HY)/FP,-np.ones_like(X)],-1)
def at(u,v,z): return C+ray(u,v)*np.asarray(z)[...,None]
def grid(box,st):
    x0,y0,x1,y1=box;u,w=np.meshgrid(np.arange(x0,x1,st)+st/2,np.arange(y0,y1,st)+st/2);return ray(u,w)
