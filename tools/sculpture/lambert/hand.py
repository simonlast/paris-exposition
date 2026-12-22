"""Hands built finger by finger from capsules, in the statue's own units (her height is 1).

Give the wrist, the row of knuckles and where the fingers go; every joint is a small swelling, every end is round.
"""
import numpy as np
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
def seg(P,a,b,r0,r1):
    a,b=np.asarray(a,float),np.asarray(b,float);e=b-a;t=np.clip(((P-a)@e)/(e@e),0,1);return np.linalg.norm(P-a-t[...,None]*e,axis=-1)-(r0+(r1-r0)*t)
def finger(P,pts,r0,r1):
    r=np.linspace(r0,r1,4);f=None
    for i in range(3):
        mid=(np.asarray(pts[i])+pts[i+1])/2;w=(r[i]+r[i+1])/2*.985
        s=np.minimum(seg(P,pts[i],mid,r[i],w),seg(P,mid,pts[i+1],w,r[i+1]*(1.02 if i<2 else 1.)));f=s if f is None else smin(f,s,.0012)
    return f
def hand(P,arm,wrist,row,fingers,radii,thumb,palm_r=(.0125,.0078),back=None):
    """arm: a point inside the forearm; row: four knuckles; fingers: four lists of three joints beyond the knuckle."""
    arm,wrist=np.array(arm),np.array(wrist);f=seg(P,arm,wrist,palm_r[2] if len(palm_r)>2 else .018,.0150)
    T=np.array(row[3])-row[0];T/=np.linalg.norm(T);palm=None
    for i,k in enumerate(row):
        s=seg(P,wrist+T*(-.0075+.005*i),k,palm_r[0]*.9,palm_r[1]);palm=s if palm is None else smin(palm,s,.007)
    f=smin(f,palm,.016);fs=None
    for i in range(4):
        q=finger(P,[np.array(row[i]),*map(np.array,fingers[i])],*radii[i]);fs=q if fs is None else smin(fs,q,.0011)
    f=smin(f,fs,.0040)
    t=smin(seg(P,wrist+(np.array(thumb[0])-wrist)*.35,thumb[0],.0125,.0092),seg(P,thumb[0],thumb[1],.0092,.0066),.006);t=smin(t,seg(P,thumb[1],thumb[2],.0063,.0058),.0015);t=smin(t,seg(P,thumb[2],thumb[3],.0058,.0047),.0015)
    return smin(f,t,.0075)
R4=((.0066,.0050),(.0068,.0051),(.0066,.0050),(.0058,.0045))
def her_left(P):
    n=np.array([.28,0,.96]);T=np.array([.96,0,-.28]);c=np.array([.1365,-.0335,.1045]);row=[c+T*s+np.array([0,y,0])+n*z for s,y,z in((-.0170,.000,-.0015),(-.0057,-.0030,.0006),(.0056,-.0012,.0003),(.0162,.0045,-.0022))];F=[]
    for k,L,A in zip(row,((.0235,.0155,.0125),(.0255,.0170,.0130),(.0245,.0160,.0125),(.0195,.0125,.0110)),((12,74,122),(15,80,128),(17,84,133),(20,88,138))):
        p=k;q=[]
        for l,a in zip(L,np.radians(A)):p=p+l*(np.cos(a)*np.array([0,-1,0])-np.sin(a)*n);q.append(p)
        F.append(q)
    return hand(P,[.1245,.040,.0925],[.1268,.013,.0940],row,F,R4,[[.1185,-.0040,.0915],[.1150,-.0200,.0890],[.1150,-.0340,.0800],[.1195,-.0440,.0715]],(.0125,.0080,.0165))
HEAD=np.array([-.0484,-.051,.134]);RH=.0470
def her_right(P):
    T=np.array([1.,0,-.11]);T/=np.linalg.norm(T);c=np.array([-.0570,.0185,.0790]);row=[c+T*s+np.array([0,y,z]) for s,y,z in((.0168,.0005,.0010),(.0057,.0022,.0040),(-.0056,.0010,.0020),(-.0160,-.0030,-.0040))];F=[]   # index first
    def on(x,z,r):   # a point lying on his head
        e=RH+r;return np.array([x,HEAD[1]+np.sqrt(max(e*e-(x-HEAD[0])**2-(z-HEAD[2])**2,1e-6)),z])
    for k,(x,z) in zip(row,((-.0345,.1260),(-.0465,.1315),(-.0585,.1280),(-.0695,.1170))):
        # pads lie along the skull, as in 1937, not perched on their tips
        w=lambda t,r_:on(k[0]+(x-k[0])*t,k[2]+(z-k[2])*t,r_)
        tip=w(1.,.0034);c=w(.70,.0125);c[1]=max(c[1],tip[1]+.0065);B=lambda t:(1-t)**2*k+2*t*(1-t)*c+t*t*tip;F.append([B(.44),B(.75),tip])
    return hand(P,[-.0640,.068,.0220],[-.0592,.0435,.0440],row,F,R4,[[-.0420,.0310,.0580],[-.0285,.0130,.0720],[-.0225,-.0050,.0860],[-.0215,-.0165,.0975]],(.0130,.0080,.0205))
