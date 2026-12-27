import numpy as np,json
from scipy.optimize import least_squares
exec(open('fit208.py').read().split("best=None")[0])
# body points and the new door
keep=[i for i,n in enumerate(N) if not n.startswith(('cheek','pan','pi'))];P0=list(P[keep]);Q0=list(Q[keep]);N0=[N[i] for i in keep]
def a(n,p,q):P0.append(w(*p));Q0.append((180+q[0]/4,240+q[1]/4));N0.append(n)
a('pSf',(2.55,3.985,1.02),(605,920));a('pNf',(2.55,3.985,-1.02),(890,937));a('pSt',(2.55,5.065,1.02),(605,735));a('pNt',(2.55,5.065,-1.02),(895,752))
a('oS',(2.6,3.69,.93),(608,975));a('cS',(4.1,.56,1.88),(607,1545));a('cS0',(4.1,0,1.88),(607,1665));a('cN',(4.1,.56,-1.88),(1155,1527));a('cN0',(4.1,0,-1.88),(1155,1640))
a('piN',(3.13,.56,-1.887),(1060,1525));a('stS',(4.33,.14,1.68),(670,1635));a('stN',(4.33,.14,-1.68),(1150,1615))
P0=np.array(P0);Q0=np.array(Q0)
W,H=568,678;Q0=Q0-[17,18]
for cy in (None,):
    v=np.array(json.load(open('cam208.json')));v[7]-=18
    def ex(v): v=v.copy(); v[7]=cy if cy else v[7]; return v
    r=least_squares(lambda v:np.r_[(cam(ex(v),P0)-Q0).ravel(),(v[1]-1.6)*2],v,loss='soft_l1',x_scale=[1,.1,1,.02,.02,.01,50,30]);u=ex(r.x)
    J=dict(id='A46208',x=round(u[0],3),y=1.72,z=round(u[2],3),eye=round(u[1],3),yaw=round(np.degrees(u[3]),3),pitch=round(np.degrees(u[4]),3),roll=round(np.degrees(u[5]),3),fov=round(2*np.degrees(np.arctan(H/2/u[6])),3),shift=round(u[7]/H-.5,4),aspect=W/H,long=1400,flat=True);print(J);json.dump(J,open('camera.json','w'))
    e=np.hypot(*(cam(u,P0)-Q0).T);print(cy,round(r.cost,1),u[:3].round(2),np.degrees(u[3:6]).round(2),u[6:].round(1),'rms %.2f'%np.sqrt((e**2).mean()),dict(zip(N0,e.round(1))))
