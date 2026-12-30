"""body.py : the carved marble (Powers, Greek Slave, CC0) without arms, pillar and base, laid on her outlines in A47966S (from the front) and A47983 (from her right). o/body.npz"""
import numpy as np,trimesh;from scipy.interpolate import PchipInterpolator as PC;from scipy.spatial.transform import Rotation as Ro;from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as gf
from fig import *
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load('o/even.npz');v0,f=z['v'].astype(float),z['f'];use=np.zeros(len(v0),bool);use[f]=1
left=z['left'].astype(float)
# heights: sole, ankle, knee, fork, navel, breast, shoulder, crown, from both plates
Y=PC([.090,.145,.215,.505,.838,1.033,1.23,1.40,1.70],[.111,.172,.262,.605,1.115,1.33,1.60,1.80,2.14]);S=1.235
V=(v0-[0,0,.02])*S;V[:,1]=Y(v0[:,1])

line=lambda P:(lambda a:lambda y:np.interp(y,a[:,1],a[:,0]))(np.array(P,float))
legs=use&(v0[:,1]<.90)&(z['left']|z['right'])
RIn=line([(372,870),(372,1000),(362,1100),(350,1200),(330,1300),(330,1400),(345,1500),(368,1600)]);ROut=line([(248,1300),(255,1400),(275,1500),(303,1600)])
LOut=line([(470,950),(480,1000),(500,1200),(515,1300),(518,1400),(510,1500),(500,1600)])
RF=line([(360,900),(378,1000),(378,1100),(370,1200),(365,1300),(352,1400),(330,1500),(310,1600),(303,1700)]);LF=line([(430,900),(455,1000),(476,1100),(495,1200),(503,1300),(503,1350),(492,1450),(482,1550),(470,1700)])
# the mirrored foot turns out twice as far as hers: the leg is turned back from the thigh down
k=np.where(z['left'])[0];q=V[k];yy=np.arange(.12,1.0,.03);C=gf(np.array([(q[abs(q[:,1]-max(y,.20))<.015].min(0)+q[abs(q[:,1]-max(y,.20))<.015].max(0))/2 for y in yy]),1.,axis=0);c=np.array([np.interp(q[:,1],yy,C[:,i]) for i in range(3)]).T;c[:,1]=0
V[k]=Ro.from_euler('y',(-22*sm((.95-q[:,1])/.55))[:,None],degrees=True).apply(q-c)+c
XO=line([(.188,.70),(.200,.80),(.208,.90),(.214,1.0),(.218,1.1)]);FZ=line([(.150,.70),(.140,.80),(.122,.90),(.100,1.0),(.080,1.1)])
def rows(V,sel,ys,fn):
    o=[]
    for y in ys:
        q=V[sel&(abs(V[:,1]-y)<.008)];x0=o[-1] if o else np.array([0,0,1.])
        c=q.mean(0)
        def res(p):
            Q=(q-c)*[p[2],1,p[2]]+c+[p[0],0,p[1]];zf=(Q[:,2].max(),Q[:,0].max());yy=Q[:,1].mean();a,b=px('A47966S',Q),px('A47983',Q);return fn(a[:,0],a[:,1].mean(),b[:,0],b[:,1].mean(),zf,yy)+[(p[2]-1.03)/.09]
        s=least_squares(res,x0);o.append(np.array([*s.x]))
        if len(o)%4==1:print(round(y,2),s.x.round(3),np.round(res(s.x),1))
    o=np.array(o);
    return gf(o,1.6,axis=0),c
ys=np.arange(.20,1.09,.03);yh=lambda k,y:px(k,np.array([[0,y,0.]]))[0,1]
fR=lambda a,ay,b,by,zf,yy:[(a.max()-RIn(ay))/8,(b.max()-RF(by))/4]+([(a.min()-ROut(ay))/20] if ay>1300 else [])
fL=lambda a,ay,b,by,zf,yy:[(a.max()-LOut(ay))/8 if ay>1250 else (zf[1]-XO(yy))/.004,(b.max()-LF(by))/4 if by>1100 else (zf[0]-FZ(yy))/.004]
print('right');PR,_=rows(V,legs&(left<.5),ys,fR);print('left');PL,_=rows(V,legs&(left>.5),ys,fL)
def centre(V,sel):return np.array([V[sel&(abs(V[:,1]-y)<.010)].mean(0) for y in ys])
def app(V,P,sel):
    C=gf(centre(V,sel),1.,axis=0);g=lambda t:np.interp(V[:,1],ys,t);s=g(P[:,2]);U=V.copy();U[:,0]=(V[:,0]-g(C[:,0]))*s+g(C[:,0])+g(P[:,0]);U[:,2]=(V[:,2]-g(C[:,2]))*s+g(C[:,2])+g(P[:,1]);return U
UR=app(V,PR,legs&(left<.5));UL=app(V,PL,legs&(left>.5))
# trunk: middle, width and front by height, from the calm shape both plates gave
T=np.array([(1.0,.000,.42,.098),(1.10,.002,.428,.088),(1.18,.004,.418,.078),(1.26,.008,.39,.072),(1.35,.012,.352,.070),(1.42,.018,.330,.066),(1.52,.030,.322,.060),(1.62,.036,.322,.058),(1.72,.040,.322,.030),(1.80,.045,.32,.0),(2.2,.045,.32,.0)])
yt=np.arange(1.0,1.82,.03);tr=use&(v0[:,1]>.70);r=[]
for y in yt:
    q=V[tr&(abs(V[:,1]-min(y,1.60))<.012)];a,b=np.percentile(q[:,0],[.5,99.5]);r.append((a,b,np.percentile(q[:,2],98)))
r=gf(np.array(r),1.5,axis=0);k=np.array([np.interp(yt,T[:,0],T[:,2])/(r[:,1]-r[:,0])]).T[:,0].clip(.90,1.16);m=np.interp(yt,T[:,0],T[:,1]);g=lambda t:np.interp(V[:,1],yt,t);print('trunk k',k.round(2)[::3])
kz=1+(k-1)*.6;UT=V.copy();UT[:,0]=(V[:,0]-g((r[:,0]+r[:,1])/2))*g(k)+g(m);UT[:,2]=(V[:,2]-g(r[:,2]))*g(kz)+np.interp(V[:,1],T[:,0],T[:,3])
# his back is deeper than her block: what lies behind the middle is pressed evenly to its back face
for Q in(UT,UR,UL):
    y_=np.arange(.9,2.0,.03);b_=gf(np.array([Q[abs(Q[:,1]-y)<.02][:,2].min() if (abs(Q[:,1]-y)<.02).any() else -.2 for y in y_]),2);bk=np.interp(Q[:,1],y_,b_);lim=-.238;zc=-.06;c=np.where(bk<lim,(lim-zc)/(bk-zc),1.);Q[:,2]=np.where(Q[:,2]<zc,zc+(Q[:,2]-zc)*c,Q[:,2])
lg=(z['left']|z['right'])*1.;w=(lg*sm((1.21-V[:,1])/.22)*(1-(1-sm(z['s']/.055))*sm((V[:,1]-1.02)/.07)))[:,None];U=(UL*left[:,None]+UR*(1-left)[:,None])*w+UT*(1-w)
np.savez('o/body.npz',v=U,f=f);np.savez('o/both.npz',v=U,f=f)
