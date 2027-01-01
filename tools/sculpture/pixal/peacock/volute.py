"""volute.py : a rolled scroll with a spiral cut into its ends, and where it lies"""
import numpy as np,trimesh;from skimage.measure import marching_cubes;from scipy import ndimage as nd
def roll(R,L,both,h=.0024,turns=2.1,wave=.0022):
    g=[np.arange(-a-.012,a+.012,h) for a in(R,R,L/2)];X,Y,Z=np.meshgrid(*g,indexing='ij');r=np.hypot(X,Y);th=np.arctan2(Y,X)
    p=.80*R/turns;k=(.93*R-r)/p-(th/(2*np.pi));c=np.abs(k-np.round(k))*p # distance to the spiral
    dome=.010*np.clip(1-(r/R)**2,0,1);s=np.maximum(r-R,np.abs(Z)-(L/2-.012+dome));gr=np.clip(1-c/(.24*p),0,1)*(r<.93*R)*(r>.2*R);cut=.016*np.sqrt(gr);side=(Z>0)|both;s=np.where(side,np.maximum(s,np.abs(Z)+cut-(L/2-.012+dome)),s)
    r_=np.random.default_rng(3);s=s+wave*nd.zoom(r_.normal(size=(9,9,9)),[a/9 for a in s.shape],order=3)[:s.shape[0],:s.shape[1],:s.shape[2]]
    s=nd.gaussian_filter(s,1.3);m=trimesh.Trimesh(*marching_cubes(-s,0,spacing=(h,)*3)[:2]);m.vertices+=[a[0] for a in g]
    if m.volume<0:m.invert()
    return m
def put(m,c,a,up=(0,1,0)):
    a=np.array(a,float);a/=np.linalg.norm(a);X=np.cross(up,a);X/=np.linalg.norm(X);Y=np.cross(a,X);T=np.eye(4);T[:3,:3]=np.c_[X,Y,a];T[:3,3]=c;m=m.copy();m.apply_transform(T);return m
