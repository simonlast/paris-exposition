import sys,json,numpy as np
from scipy.optimize import least_squares
B=np.radians(-5.71); X0,Z0=-27.37,-126.6
def W(l):
    x,y,z=np.array(l,float).T; c,s=np.cos(B),np.sin(B)
    # out=(c,s) north=(s,-c)
    return np.c_[X0+z*c+x*s,y,Z0+z*s-x*c]
def proj(p,P,w,h):
    x,z,e,yaw,pitch,roll,fov,sh=p
    a,b,r=np.radians([-yaw,pitch,roll])
    Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])
    Rz=np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]])
    q=(P-[x,e,z])@(Ry@Rx@Rz); f=1/np.tan(np.radians(fov)/2)
    X=q[:,0]/-q[:,2]*f*h/w; Y=q[:,1]/-q[:,2]*f-sh*2
    return np.c_[(X+1)/2*w,(1-Y)/2*h]
def fit(pts,box,p0,fixroll=False,lo=None,hi=None,fix={}):
    l=[p[0] for p in pts]; px=np.array([p[1] for p in pts],float)-[box[0],box[1]]
    w,h=box[2]-box[0],box[3]-box[1]; P=W(l)
    def full(q):
        q=np.array(q,float).copy()
        for k,v in fix.items(): q[k]=v
        return q
    s=least_squares(lambda q:(proj(full(q),P,w,h)-px).ravel()/h*1000,p0,loss='soft_l1',f_scale=4,x_scale=[1,1,1,1,1,1,1,.02],max_nfev=4000)
    q=full(s.x); r=(proj(q,P,w,h)-px)/h*1000
    print('x z eye yaw pitch roll fov shift',q.round(4).tolist(),'rms permille',np.sqrt((r**2).mean()).round(2))
    for a,b in zip(l,r.round(1)): print(a,b)
    return q,w,h
