import numpy as np
from scipy.optimize import least_squares
def T(x,y): return (380+x/2,140+y/2)
def B(x,y): return (380+x/2,980+y/2)
# level: left end, a, b, right end
L={
'plinth0':[B(107,1115),B(362,1125),None,None],
'relief0':[B(90,1025),B(350,1042),None,None],
'relief1':[B(80,175),B(338,68),B(490,58),None],
'cornice':[B(85,135),B(343,10),B(490,2),B(1108,95-33)],
'b1':[T(155,1632),T(380,1495),T(500,1483),T(1008,1553)],
'b2':[T(200,1475),T(408,1345),T(498,1330),T(960,1400)],
'b3':[T(248,1345),T(428,1200),T(505,1195),T(912,1270)],
}
names=list(L)
S=2.535
def cam(p,P):
    pos=p[:3];yaw,pitch,roll,f=p[3:7]
    a=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)])
    r=np.array([np.cos(yaw),0,np.sin(yaw)]);u=np.cross(r,a)
    c,s=np.cos(roll),np.sin(roll);r,u=r*c+u*s,u*c-r*s
    q=P-pos;z=q@a;return np.column_stack((cx+f*(q@r)/z,cy-f*(q@u)/z))
cx,cy=700,930
def pts(h,ins,c,k=1):
    s=S-ins
    # x east, z south, centre 0
    return np.array([[-(s-c*k),h,s],[s-c*k,h,s],[s,h,s-c],[s,h,-(s-c)]])
def res(v,full=False):
    p=v[:7];cc=v[7];H=v[8:8+7];I=np.r_[v[15],0,0,v[16:20]];C=np.r_[cc,cc,cc,cc+v[16]*0,v[20:23]]
    out=[]
    for k,n in enumerate(names):
        q=cam(p,pts(H[k],I[k],C[k],v[23]))
        for j,o in enumerate(L[n]):
            if o: out+= [q[j][0]-o[0],q[j][1]-o[1]]
    out+= [(cc-.85)*30,(H[0]-0)*1000, (p[1]-1.65)*2]
    return np.array(out)
best=None
for d in(9,13,18):
  for f in(1500,2200,3000):
    v0=np.r_[d*.8,1.6,d*.75,np.radians(-50),.2,0,f,.85,0,.5,4.6,4.9,5.5,6.2,6.9,.0,-.1,.1,.35,.6,.75,.65,.6,1.]
    r=least_squares(res,v0,loss='soft_l1',max_nfev=400)
    if best is None or r.cost<best.cost: best=r
v=best.x;print('cost',best.cost)
print('cam',v[:3].round(2),'deg',np.degrees(v[3:6]).round(2),'f',v[6].round(0))
print('c',v[7].round(3));print(dict(zip(names,v[8:15].round(2))));print('ins plinth,cornice,b1,b2,b3',v[15:20].round(3),'c',v[20:23].round(3))
print(res(v).round(1))
print('chamfer ratio',v[23])
p=v[:7]
def ray(X,Y):
    # numeric inverse
    pos=p[:3];yaw,pitch,roll,f=p[3:7]
    a=np.array([np.sin(yaw)*np.cos(pitch),np.sin(pitch),-np.cos(yaw)*np.cos(pitch)])
    r=np.array([np.cos(yaw),0,np.sin(yaw)]);u=np.cross(r,a);c,s=np.cos(roll),np.sin(roll);r,u=r*c+u*s,u*c-r*s
    d=a+r*(X-cx)/f-u*(Y-cy)/f;return pos,d
def on(X,Y,ax,val):
    o,d=ray(X,Y);t=(val-o[ax])/d[ax];return (o+d*t).round(2)
np.save('cam.npy',p)
if __name__=='__main__':
  for e in(.6,.8,1,1.2,1.4):
    print(e,'pier L',on(*B(572,700),0,S+e),'R',on(*B(1152,700),0,S+e),'step corner?')
  for nm,q in dict(crownband=T(575,1115),crownR=T(778,1100),crownbot=T(540,1200),neckbandtopfront=T(600,1035),tier1top=T(530,765),t2=T(525,620),t3=T(527,510),pole=T(565,400),flagtop=T(555,40),flaglow=T(560,400),l1=T(395,900),r1=T(757,900)).items():
    # vertical plane through axis facing the camera
    o,d=ray(*q);n=np.array([-o[0],0,-o[2]]);t=(-(o@n))/(d@n);h=o+d*t;print(nm,'h %.2f'%h[1],'side %.2f'%(np.cross([0,1,0],n/np.linalg.norm(n))@h))
