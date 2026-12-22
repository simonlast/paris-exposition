import numpy as np
from scipy.optimize import least_squares
from cams import C,proj
d=np.load('wz.npz');v=d['v'].astype(float);x,y,z=v.T
pick=lambda m,s:v[np.where(m)[0][s[m].argmax()]]
K={'pommel':pick(x<-.05,y),'tips':pick(x>.05,y),'breastR':pick((x<-.02)&(y>.095)&(y<.15),z),'breastL':pick((x>.02)&(y>.095)&(y<.15),z),'headback':pick((abs(x)<.06)&(y>.2)&(y<.33),-z),'seat':pick((y>-.12)&(y<.03),-z),'toeR':pick((x<0)&(y<-.47),z),'toeL':pick((x>0)&(y<-.47),z),'heelR':pick((x<0)&(y<-.38),-z),'heelL':pick((x>0)&(y<-.38),-z),'crown':pick(abs(x)<.05,y*(abs(x)<.05)),'thumb':pick((y>.40)&(x>.05),-x)}
for k in K: print(k,K[k].round(3))
s=1.28;S={'pommel':(236,383),'tips':(388,460),'thumb':(362,476),'breastR':None,'breastL':(374,672),'seat':(271,795),'heelL':(278,1060),'toeR':(357,1112),'crown':(300,552)}
P={'pommel':(466,842),'headback':(442,967),'breastL':(520,1027),'seat':(455,1112),'toeR':(512,1319),'toeL':(462,1318),'heelL':(442,1287)}
L=[('S',K[k],np.array(p)*s,1.) for k,p in S.items() if p]+[('P',K[k],np.array(p,float),1.4) for k,p in P.items()];names=[('S',k) for k,p in S.items() if p]+[('P',k) for k in P]
def world(p,q): a,c,X,Y,Z=p[:5];co,si=np.cos(a),np.sin(a);q=np.atleast_2d(q);return np.stack([X+c*(q[:,0]*co+q[:,2]*si),Y+c*(q[:,1]+.5),Z+c*(-q[:,0]*si+q[:,2]*co)],1)
def res(p,full=False):
    o=[]
    for c,q,t,w in L:
        u=proj(C[c],world(p,q))[0]-(np.array([p[5],p[6]]) if c=='P' else 0);o+=list((u-t)*w)
    return np.array(o+[p[5]*.3,p[6]*.3,(p[2]-36.5)*40,(p[4]-170.3)*30])
if __name__=='__main__':
    b=min((least_squares(res,[a,2.67,36.5,.75,170.3,0,0],loss='soft_l1',f_scale=10) for a in np.radians([30,60,90,120,150])),key=lambda q:q.cost);p=b.x;print('yaw',np.degrees(p[0]).round(1),'scale,x,y,z,dx,dy',p[1:].round(3));r=res(p)[:-4].reshape(-1,2)
    for n,e in zip(names,r): print(n,e.round(0))
    np.save('place.npy',p)
