import numpy as np
from scipy.optimize import least_squares
W,H=593,800
C=np.array([-54.3,-150.72]);b=np.radians(2)
def w(x,y,z): return np.array([C[0]+x*np.cos(b)-z*np.sin(b),y,C[1]+x*np.sin(b)+z*np.cos(b)])
half=2.687;P=[];Q=[];N=[]
def add(n,p,q): P.append(w(*p));Q.append((180+q[0]/4,240+q[1]/4));N.append(n)
def ring(n,s,cx,cz,y,a,bb,c,d):
    for k,p,q in(('A',(s-cx,y,s),a),('B',(s,y,s-cz),bb),('C',(s,y,-(s-cz)),c),('D',(cx-s,y,s),d)):
        if q: add(n+k,p,q)
ring('b1',half-.369,.604,.484,7.55,(370,360),(478,352),(930,432),(110,465))
ring('b2',half-.629,.472,.378,8.61,(395,215),(482,208),(883,290),(158,322))
ring('b3',half-.863,.396,.317,9.56,(418,92),(485,85),(845,160),(200,190))
ring('cr',half,.721,.578,6.34,(325,535),(478,530),(1003,605),(45,640))
ring('ft',half,.721,.578,.615,(335,1505),None,None,(25,1490))
add('cheekS',(4.35,.56,2.03),(605,1545));add('cheekS0',(4.35,0,2.03),(605,1665));add('cheekN',(4.35,.56,-2.03),(1155,1525));add('cheekN0',(4.35,0,-2.03),(1155,1640))
add('panSf',(2.6,3.79,1.02),(605,922));add('panNf',(2.6,3.79,-1.02),(890,937));add('panSt',(2.6,4.87,1.02),(605,735));add('panNt',(2.6,4.87,-1.02),(895,752))
add('piN',(3.13,.56,-1.887),(1060,1525));add('piNt',(3.13,5.44,-1.887),(1060,705))
P=np.array(P);Q=np.array(Q)
def cam(p,X):
    x,e,z,yaw,pit,rol,f,cy=p
    a=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),-np.cos(yaw)*np.cos(pit)]);r=np.array([np.cos(yaw),0,np.sin(yaw)]);u=np.cross(r,a)
    c,s=np.cos(rol),np.sin(rol);r,u=r*c+u*s,u*c-r*s
    q=X-np.array([x,e,z]);d=q@a;return np.column_stack((W/2+f*(q@r)/d,cy-f*(q@u)/d))
best=None
for f in(700,1000,1400):
  for ang in(-45,-60,-75):
    for shift in (0,1):
      t=np.radians(ang);D=f/40
      v=[C[0]-D*np.sin(t),1.6,C[1]+D*np.cos(t),t,0 if shift else .15,0,f,550 if shift else 400]
      fn=lambda v:np.r_[(cam(v,P)-Q).ravel(),(v[1]-1.6)*4,np.degrees(v[4])*.15]
      r=least_squares(fn,v,loss='soft_l1',x_scale=[1,.1,1,.02,.02,.01,50,30],max_nfev=300)
      if best is None or r.cost<best.cost:best=r
v=best.x;print(best.cost,v[:3].round(2),np.degrees(v[3:6]).round(2),'f',v[6].round(1),'cy',v[7].round(1))
for n,d in zip(N,(cam(v,P)-Q).round(1)):print(n,d,end='; ')
fov=2*np.degrees(np.arctan(H/2/v[6]));print('\nfov',fov)
import json;json.dump(v.tolist(),open('cam208.json','w'))
