"""her raised forearm and hand, point by point from the plate"""
from ray import P as at
from hand import seg,finger
elb=J('lowerarm01.L')
W_=at(175,168,.208);fA=at(173.5,232,.2105);fB=at(173.5,198,.2085)
sl,G=box((.09,.10,-.10),(.29,.43,.10));f=F[sl];X,Y,Z=G[...,0],G[...,1],G[...,2]
# the old hand and forearm go, down to where the elbow is sound
ol=np.minimum.reduce([seg(G,[.2135,.215,.036],[.207,.303,.022],.0345,.030),seg(G,[.207,.303,.022],[.205,.350,.006],.036,.036),seg(G,[.205,.350,.002],[.200,.350,-.030],.034,.030)])
ol=np.maximum(ol,(.215-Y))
f=np.maximum(f,-ol)
# the garland passes behind the arm and through the hand
gar=smin(seg(G,[.150,.366,-.034],[.202,.338,-.034],.034,.034),seg(G,[.202,.338,-.030],[.208,.205,-.022],.029,.031),.02)
gar=smin(gar,smin(seg(G,[.176,.345,-.022],[.190,.290,-.010],.033,.033),seg(G,[.190,.290,-.010],[.200,.190,-.012],.033,.030),.01),.012);gar=smax(gar,.178-Y,.02)
f=smin(f,gar,.010)
from scipy.interpolate import PchipInterpolator as pc_
tt=np.linspace(0,3,16);ch=pc_(range(4),np.array([elb,fA,fB,W_]))(tt);cr=pc_(range(4),[.0262,.0272,.0212,.0145])(tt);arm_=None
for a_,b_,ra,rb in zip(ch[:-1],ch[1:],cr[:-1],cr[1:]):k=seg(G,list(a_),list(b_),ra,rb);arm_=k if arm_ is None else np.minimum(arm_,k)
arm_=nd.gaussian_filter(arm_,2.5);arm_=smin(arm_,seg(G,list(J('upperarm01.L')*.18+elb*.82),list(elb),.0268,.0255),.010)
# knuckles, first finger nearest the camera
xs=(.2240,.2110,.1980,.1860);dy=((0,0),(-1.5,-2.0),(-1.,-1.),(.5,2.5));K=[at(189.5+a,137+b,x) for x,(a,b) in zip(xs,dy)]
J1=[at(200+a,136+b,x) for x,(a,b) in zip(xs,((0,0),(-1,-2.5),(-.5,-1.5),(-1,2)))]
J2=[at(207.5+a,143+b,x) for x,(a,b) in zip(xs,((0,0),(0,-2),(0,-1),(-1.5,2)))]
J3=[at(210.5+a,150.5+b,x) for x,(a,b) in zip(xs,((0,0),(1,-1),(1,0),(-1,2)))]
rr=((.0088,.0068),(.0090,.0070),(.0087,.0067),(.0076,.0059));fs=None;palm=None;T_=K[3]-K[0];T_/=np.linalg.norm(T_)
for i in range(4):
    q=finger(G,[K[i],J1[i],J2[i],J3[i]],*rr[i]);fs=q if fs is None else smin(fs,q,.0012)
    s=seg(G,list(W_+T_*(-.006+.004*i)),list(K[i]),.0120,.0090);palm=s if palm is None else smin(palm,s,.006)
t0,t1,t2,t3=at(181,163,.2200),at(188.5,160.5,.2260),at(196,157,.2270),at(201.5,153.5,.2250)
th=smin(seg(G,list(W_),list(t0),.0125,.0100),seg(G,list(t0),list(t1),.0100,.0084),.006);th=smin(th,seg(G,list(t1),list(t2),.0084,.0078),.002);th=smin(th,seg(G,list(t2),list(t3),.0080,.0062),.002)
hd_=smin(smin(palm,fs,.004),th,.0045);new_=smin(arm_,hd_,.012)
F[sl]=np.clip(smin(f,new_,.0025),-8*h,8*h)
sk=[(elb,fA,.0272,.0258),(fA,fB,.0262,.0205),(fB,W_,.0205,.0148),(t0,t1,.0100,.0084),(t1,t2,.0084,.0078),(t2,t3,.008,.0062),(W_,t0,.0125,.01)]
for i in range(4):
    c=[K[i],J1[i],J2[i],J3[i]];sk+=[(W_,K[i],.012,.009)]+[(c[k],c[k+1],rr[i][0],rr[i][0]) for k in range(3)]
fa=fB
# the hair falls in a full coil over the ear, as the light catches it
for sg in(1,-1):
    q_=[at(137,92,.0390),at(148,99,.0440),at(157,111,.0440),at(161,123,.0400)];rq=(.0070,.0145,.0185,.0165)
    if sg<0:
        cH=HD([-.0138,.449,.0349]);ax=T['head'][0]@np.array([1.,0,0]);q_=[p-2*((p-cH)@ax)*ax for p in q_]
    sl,G=box(np.min(q_,0)-.05,np.max(q_,0)+.05);e=None
    for a_,b_,ra,rb in zip(q_[:-1],q_[1:],rq[:-1],rq[1:]):k=seg(G,list(a_),list(b_),ra,rb);e=k if e is None else smin(e,k,.008)
    sk+=[(a_,b_,ra+.006,rb+.006) for a_,b_,ra,rb in zip(q_[:-1],q_[1:],rq[:-1],rq[1:])]
    dn=q_[3]-q_[0];dn/=np.linalg.norm(dn);sd=np.cross(dn,T['head'][0]@np.array([1.,0,0]));e=e+.0008*np.cos((G-q_[1])@sd*480+((G-q_[1])@dn)*30)
    F[sl]=smin(F[sl],np.clip(e,-8*h,8*h),.012)
# the garland's full shoulder behind her head and arm
for x_ in(.170,):
    q_=[at(214,150,x_),at(236,180,x_),at(242,222,x_)];sl,G=box(np.min(q_,0)-.10,np.max(q_,0)+.10);ed=np.minimum.reduce([np.minimum(G[...,i]-G[...,i].min(),G[...,i].max()-G[...,i]) for i in(0,1)]);F[sl]=smin(F[sl],np.clip(smax(np.minimum(seg(G,list(q_[0]),list(q_[1]),.034,.036),seg(G,list(q_[1]),list(q_[2]),.036,.036)),-.114-G[...,2],.03),-8*h,8*h),.012);f=F[sl];w=S((-.045-G[...,2])/.02)*S((ed-.012)/.04);F[sl]=f*(1-w)+nd.gaussian_filter(f,7)*w;print(x_,q_[1])
# no pit between cheek and hair
for sg in(1,-1):
    c_=at(149,121,.040)
    if sg<0:c_=c_-2*((c_-cH)@ax)*ax
    sl,G=box(c_-.05,c_+.05);w=S((.030-np.linalg.norm(G-c_,axis=-1))/.022);f=F[sl]
    for _ in range(3):f=f*(1-w)+(nd.gaussian_filter(f,5)-.0004)*w
    F[sl]=f
exec(open('face.py').read())
exec(open('bust.py').read())
# a round far shoulder
s0,s1=J('upperarm01.R'),J('lowerarm01.R');sa=s0+np.array([-.002,-.004,-.004]);sb=s0*.6+s1*.4;sl,G=box(np.min([sa,sb],0)-.06,np.max([sa,sb],0)+.06);F[sl]=smin(F[sl],seg(G,list(sa),list(sb),.0325,.0275),.014)
sk+=[(sa,sb,.0345,.0285)]
sl,G=box(sa-.075,sa+.075);w=S((.058-np.linalg.norm(G-(sa+[.004,.018,0]),axis=-1))/.03);f=F[sl]
for _ in range(4):f=f*(1-w)+nd.gaussian_filter(f,5)*w
F[sl]=f
# the hanging hand rests on stone, no gap behind it
p1,p2,p3=RH([-.150,.004,.052]),RH([-.150,-.040,.050]),RH([-.150,-.082,.052]);lo_,hi_=np.min([p1,p2,p3],0)-.05,np.max([p1,p2,p3],0)+.05;sl,G=box(lo_,hi_)
F[sl]=smin(F[sl],np.minimum(seg(G,list(p1),list(p2),.018,.019),seg(G,list(p2),list(p3),.019,.013)),.005)

# a torn edge of the lower tie, beside that hand
sl,G=box((-.175,-.125,-.02),(-.095,-.035,.10));f=F[sl];zf=G[...,2].max()
c_=np.array([-.134,-.078]);w=S((.034-np.hypot(G[...,0]-c_[0],(G[...,1]-c_[1])))/.012)*S((np.linalg.norm((G-TH)/np.array([.036,.075,.040]),axis=-1)-1)/.15)
b_=f.copy()
for _ in range(3):b_=nd.gaussian_filter(b_,[3,6,5])
F[sl]=f*(1-w)+b_*w
np.savez('arm.npz',a=np.array([s[0] for s in sk]),b=np.array([s[1] for s in sk]),r=np.array([s[2:] for s in sk]))
