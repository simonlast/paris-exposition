"""Frees the arms from the body and cuts the deep hollow beside the leading leg, both drawn in the plate's pixels."""
from hk import *;from weldn import ss;from cam import proj
import cv2
from scipy.interpolate import PchipInterpolator as Pc
q=np.load(sys.argv[1]);M=man(q['v'],q['f'])
for p in([(629,440),(640,500),(637,570),(633,640),(612,662),(596,640),(606,570),(615,500)],[(884,425),(893,430),(902,500),(921,580),(932,640),(915,662),(890,640),(878,560),(874,480)]):
    c=np.mean(p,0)
    for i in range(len(p)): M=M-prism([p[i],p[(i+1)%len(p)],tuple(c)],-.13,.13)
g=M.to_mesh();V=np.asarray(g.vert_properties)[:,:3].astype(float);F=np.asarray(g.tri_verts);LO,HI=V.min(0),V.max(0)
D,X,Y,Z,h=field(V,F,LO,HI,h=.0018,reach=.022,N=5000000);sh=D.shape
S=Scan(V,F);x0,y0,w_,h_=560,640,400,760;uu,vv=np.meshgrid(np.arange(x0,x0+w_,2),np.arange(y0,y0+h_,2));R=np.stack([ray(a,b) for a,b in zip(uu.ravel(),vv.ravel())]);t,_,P=S.cast(np.repeat(O[None],len(R),0),R);dep=np.where(t>=0,np.linalg.norm(P-O,axis=1),9.).reshape(uu.shape)
K=2;yy,xx=np.mgrid[:h_*K,:w_*K].astype(float);xx=xx/K+x0;yy=yy/K+y0
def side(p): a=np.array(p,float);y=np.clip(yy,a[0,1],a[-1,1]);f=Pc(a[:,1],a[:,0]);return xx-f(y)
def fade(a,b,s=40): return ss((yy-a)/s)*ss((b-yy)/s)
L=side([(812,700),(806,800),(778,880),(757,960),(748,1100),(750,1250),(755,1378)]);R_=side([(830,700),(832,800),(836,900),(828,1000),(820,1100),(816,1250),(812,1378)]);hem=side([(903,760),(892,880),(869,990),(842,1100),(826,1250),(820,1378)])
H_=-.0095*ss(L/16)*ss(-R_/20)*ss((yy-690)/190)*ss((1430-yy)/40)+.0040*np.exp(-(hem/7)**2)*fade(780,1420,70)-.0045*np.exp(-((hem+15)/8)**2)*fade(800,1420,90)-.0030*np.exp(-((side([(735,700),(752,800),(757,900),(750,960)]))/9)**2)*fade(660,960,60)
B=nd.gaussian_filter(D,2.2);D=nd.gaussian_filter(D,1.0)
for i in range(sh[0]):
    if not -.13<X[i]<.12: continue
    G=np.stack(np.meshgrid(X[i:i+1],Y,Z,indexing='ij'),-1).reshape(-1,3);u=proj(P_,G);Q=nd.map_coordinates(H_,[(u[:,1]-y0)*K,(u[:,0]-x0)*K],order=1,mode='constant');r=nd.map_coordinates(dep,[(u[:,1]-y0)/2,(u[:,0]-x0)/2],order=1,mode='nearest')
    e=np.linalg.norm(G-O,axis=1);D[i]-=(Q*ss((r+.034-e)/.012)*(G[:,1]<.13)).reshape(sh[1:]);
D=nd.gaussian_filter(D,.7);y=Y[None,:,None];x=X[:,None,None];w=np.exp(-((y-.13)/.09)**4)*ss((abs(x+.012)-.055)/.02)*ss((.125-abs(x+.012))/.02);D=D+(B-D)*w
C_=nd.gaussian_filter(D,6.);xa=abs(x+.012);w=np.exp(-((y-.066)/.058)**4)*ss((xa-.060)/.02)*ss((.158-xa)/.02);D=D+(C_-D)*w;C_=nd.gaussian_filter(D,4.);w=np.exp(-((y-.075)/.075)**4)*ss((xa-.055)/.02)*ss((.17-xa)/.02);D=D+(C_-D)*w
v,t,_,_=marching_cubes(np.pad(D,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];m=max(trimesh.Trimesh(v,t).split(only_watertight=False),key=lambda q:len(q.faces))
if m.volume<0:m.invert()
W=np.asarray(m.vertices).copy();k=ss((W[:,1]-.345)/.045);W[:,0]=(W[:,0]+.0095)*(1-.065*k)-.0095
np.savez(sys.argv[2],v=W.astype('f4'),f=np.asarray(m.faces).astype('i4'),up=1);print(len(m.faces),m.is_watertight)
