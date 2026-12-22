"""hold.py -- her left hand holds his: the palm turned to the front, his small fist lying in it, her thumb on the outer side.
Read off the 1937 photograph, where the lit strip on the right is her thumb and the dark part is the hollow of her palm."""
import numpy as np
from hand import smin,seg,finger
C=np.array([.1070,-.0640,.1010])                                   # the middle of his fist
q=np.array([-.50,0,.866]);n=-q;T=np.array([.866,0,.50]);dn=np.array([0,-1.,0])
SHO=np.array([.0140,-.1260,.1390]);ELB=np.array([.0480,-.1095,.1260]);MID=np.array([.0800,-.0890,.1130]);A=np.array([.62,.72,-.18]);A/=np.linalg.norm(A)
def his_arm(P):
    a=smin(smin(seg(P,SHO,ELB,.0235,.0213),seg(P,ELB,MID,.0213,.0212),.004),seg(P,MID,C-A*.006,.0222,.0172),.006)
    a=smin(a,seg(P,C-A*.006,C+A*.0045,.0172,.0178),.004)
    up=np.array([-.71,.61,.35])-(np.array([-.71,.61,.35])@A)*A;up/=np.linalg.norm(up)     # his own thumb, lying along the top
    t=smin(seg(P,C-A*.021+up*.0125,C-A*.004+up*.0150,.0078,.0066),seg(P,C-A*.004+up*.0150,C+A*.0110+up*.0110,.0064,.0052),.0015)
    return smin(a,t,.0100)
def her_hand(P):
    kc=np.array([.1285,-.0400,.0775]);wr=np.array([.1262,.0130,.0915])
    row=[kc+T*s+[0,y,0]+n*z for s,y,z in((.0165,.0010,-.0025),(.0052,-.0010,.0008),(-.0062,.0005,.0004),(-.0165,.0050,-.0030))]
    f=seg(P,[.1245,.040,.0925],wr,.0165,.0150);palm=None
    for i,k in enumerate(row):
        s=seg(P,wr+T*(.0070-.0047*i),k,.0112,.0085);palm=s if palm is None else smin(palm,s,.009)
    f=smin(f,palm,.014);fs=None
    for i,(L,ang,sp) in enumerate((((.0250,.0165,.0060),(24,64,92),-.26),((.0265,.0175,.0120),(24,64,92),-.12),((.0245,.0150,.0080),(24,64,92),-.04),((.0200,.0120,.0060),(24,62,90),.02))):
        p=row[i];Q=[]
        for l,a in zip(L,np.radians(ang)):p=p+l*(np.cos(a)*dn+np.sin(a)*q+sp*T);Q.append(p)
        g=finger(P,[row[i],*Q],*((.0072,.0054),(.0074,.0055),(.0072,.0054),(.0063,.0048))[i]);fs=g if fs is None else smin(fs,g,.0022)
    f=smin(f,fs,.006)
    t0=wr+T*.006+q*.003-[0,.006,0];t1=np.array([.1475,-.0215,.1030]);t2=np.array([.1450,-.0415,.1125]);t3=np.array([.1375,-.0560,.1195])
    ball=seg(P,t0,t1,.0130,.0092);t=smin(ball,seg(P,t1,t2,.0088,.0072),.004);t=smin(t,seg(P,t2,t3,.0070,.0054),.0018)
    return smin(f,t,.011)
