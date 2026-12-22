"""Eyes, mouth and combed hair of Dejean's head, placed by the pixels of CNAM-II-23. The strands behind the ears are inferred."""
from hk import *;from weldn import ss;from cam import proj
import cv2
q=np.load(sys.argv[1]);V=q['v'].astype(float);F=q['f'];S=Scan(V,F);on=lambda u,v,o=0:(lambda r:S.cast(O[None],r[None])[2][0]+r*o)(ray(u,v))
k=V[:,1]>.33;LO=np.array([-.085,.335,-.08]);HI=np.array([.065,.505,.09]);D,X,Y,Z,h=field(V,F,LO,HI,h=.0009,reach=.012,N=2500000)
G=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1).astype('f4');sh=D.shape;u=proj(P_,G.reshape(-1,3));U=u[:,0].reshape(sh);W=u[:,1].reshape(sh)
front=ss((G[...,2]-.012)/.012)
B=nd.gaussian_filter(D,2.2);D=nd.gaussian_filter(D,.8)+(B-nd.gaussian_filter(D,.8))*.0+0
ell=lambda a,b,ra,rb:np.exp(-(((U-a)/ra)**2+((W-b)/rb)**2)**2)*front
for a,b,ra,rb in((723,131,27,17),(786,133,27,17),(756,186,27,13),(748,95,34,16),(715,165,20,22),(795,168,18,24)): m=ell(a,b,ra,rb);D=D+(B-D)*m
top=np.sqrt(((G[...,0]+.0095)/.0495)**2+((G[...,1]-.436)/.060)**2+((G[...,2]+.010)/.058)**2);D=smin(D,(top-1)*.055,.010)
# face mask in the plate
fp=np.array([(704,214),(699,190),(695,160),(697,125),(708,104),(724,88),(745,79),(768,82),(788,94),(804,114),(813,138),(815,165),(811,190),(800,214)],float)
im=np.zeros((240,240),'u1');im=cv2.resize(im,(960,960),interpolation=0);cv2.fillPoly(im,[((fp-[640,20])*4).astype(int)],1);sd=(cv2.distanceTransform(1-im,cv2.DIST_L2,5)-cv2.distanceTransform(im,cv2.DIST_L2,5))/4
sd=cv2.GaussianBlur(sd,(0,0),4);E=nd.map_coordinates(sd,[np.clip((W-20)*4,0,959),np.clip((U-640)*4,0,959)],order=1);w_=ss((G[...,2]+.002)/.022);E=E*w_+30*(1-w_)  # px outside the face
low=.383+.012*ss((.03-G[...,2])/.05)*0;bot=ss((G[...,1]-.385)/.006)
H=ss((E+2.5)/5)*bot
H=nd.gaussian_filter(H,1.6)
c=np.array([-.011,.425,-.004]);phi=np.arctan2(G[...,2]-c[2],G[...,1]-c[1]);r=np.hypot(G[...,2]-c[2],G[...,1]-c[1]);s=(G[...,0]-c[0])/.05
wob=.10*np.sin(phi*3+1.3)+.07*np.sin(s*4+phi);ph=(phi+wob+.10*s*s)*27;st=np.abs(np.cos(ph/2+.6*np.sin(ph*.23)))
amp=.0013*ss((r-.010)/.030);part=np.exp(-((G[...,0]-c[0]+.006)/.0014)**2)*ss((G[...,1]-.45)/.01)*ss((G[...,2]+.03)/.02)
D=D-H*(.0022+amp*(st-.55))+H*.0016*part
def tube(P,pts,r0):
    f=None
    for i in range(len(pts)-1):
        a=.35 if i==0 else 1;b=.35 if i==len(pts)-2 else 1;q_=seg(P,pts[i],pts[i+1],r0*a,r0*b);f=q_ if f is None else np.minimum(f,q_)
    return f
def curve(p,o,n=14):
    from scipy.interpolate import PchipInterpolator as C;p=np.array(p,float);x=np.linspace(p[0,0],p[-1,0],n);y=C(p[:,0],p[:,1])(x);return [on(a,b,o) for a,b in zip(x,y)]
sl=tuple(slice(*np.searchsorted(A_,b_)) for A_,b_ in((X,(-.062,.040)),(Y,(.360,.452)),(Z,(.012,.085))));D0=D;D=D0[sl];P=G[sl]
# eyes as heights over the face, drawn in the plate: a rounded ball inside a clear almond, lids that overhang it, a drilled pupil
from scipy.interpolate import PchipInterpolator as Pc
K=10;yy,xx=np.mgrid[:60*K,:130*K].astype(float);xx=xx/K+690;yy=yy/K+100;H_=np.zeros(xx.shape)
def ln(p,w):
    m=np.ones(xx.shape,'u1');cv2.polylines(m,[((np.array(p)-[690,100])*K).round().astype(int)],False,0,1);return np.exp(-(cv2.distanceTransform(m,cv2.DIST_L2,5)/K/w)**2)
for cen,up,lo in(((724,132.5),[(703,134),(711,126),(723,122.5),(734,125),(743,133)],[(703,134),(714,139.5),(724,141.5),(734,139),(743,133)]),((786,134),[(766,134),(774,126),(786,123.5),(797,127),(806,135)],[(766,134),(776,140.5),(786,143),(796,141),(806,135)])):
    u_,l_=[np.c_[np.linspace(p[0][0],p[-1][0],80),Pc(*np.array(p,float).T)(np.linspace(p[0][0],p[-1][0],80))] for p in(up,lo)];m=np.zeros(xx.shape,'u1');cv2.fillPoly(m,[((np.r_[u_,l_[::-1]]-[690,100])*K).round().astype(int)],1);d=cv2.distanceTransform(m,cv2.DIST_L2,5)/K
    ball=np.sqrt(np.clip(1-((xx-cen[0])/19.5)**2-((yy-cen[1])/13)**2,0,1));H_+=m*(-.0010+.0040*ball*np.clip(d/2.5,0,1)**.5)*1.25
    t_=np.sin(np.linspace(0,np.pi,80));H_+=.0024*ln(u_-[0,1.2],2.1)*(1-m*.6)+.0012*ln(l_+[0,.9],1.6)*(1-m*.6)-.0011*ln((u_-np.c_[t_*0,2+4.5*t_])[10:-10],1.3)
    H_-=.0022*np.clip((4.0-np.hypot(xx-cen[0],yy-cen[1]+.6))/1.2,0,1)
    H_-=.0022*ln([(cen[0]-20*(1 if cen[0]<750 else -1)*0-14,cen[1]-21),(cen[0]+14,cen[1]-21)],.1)*0
g_=lambda a,b,r,q_:np.exp(-((xx-a)/r)**2-((yy-b)/q_)**2);H_-=.0040*(g_(741,122,9,10)+g_(767,122,9,10))+.0022*(g_(722,121,16,6)+g_(788,122,16,6));H_=cv2.GaussianBlur(H_,(0,0),.8*K);U1,W1=U[sl],W[sl];Q=nd.map_coordinates(H_,[(W1-100)*K,(U1-690)*K],order=1,mode='constant')*ss((P[...,2]-.012)/.012);D=D-Q
D=smin(D,tube(P,curve([(738,184),(746,181),(751,180),(756,181.5),(761,180.3),(767,181),(775,184.5)],.0012),.0025),.0035)
D=smin(D,tube(P,curve([(742,189),(750,192),(756,193),(763,192),(771,189)],.0014),.0031),.0035)
D=-smin(-D,tube(P,curve([(734,185),(745,186),(756,187.3),(767,186.2),(778,185.5)],-.0010),.0011),.0016)
for a,b in((745,166),(761,166.5)): D=-smin(-D,np.linalg.norm(P-on(a,b,.0002),axis=-1)-.0014,.0015)
D0[sl]=D;D=D0;v,t,_,_=marching_cubes(np.pad(nd.gaussian_filter(D,.45),1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];C=m3.Manifold()
for c_ in trimesh.Trimesh(v,t).split(only_watertight=True):
    if len(c_.faces)<3000: continue
    if c_.volume<0:c_.invert()
    C=C+man(c_.vertices,c_.faces)
M=man(V,F);bx=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());M=(M-bx)+(C^big);M=max(M.decompose(),key=lambda k:k.volume())
g=M.to_mesh();np.savez(sys.argv[2],v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts),up=1);print(M.status(),M.num_tri())
