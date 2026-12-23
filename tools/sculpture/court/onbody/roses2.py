# the garland's roses: placed where the enlarged photograph shows them on the side it sees, packed the same way elsewhere
import numpy as np,trimesh,cv2
from scipy.spatial import cKDTree
import sys;sys.path.insert(0,'.')
from view import pix,local,eye
N_=lambda q:q*1.989+[0,1.12,0]
d=np.load('work/P1.npz');v=d['v'].astype(float);f=d['f'];m=trimesh.Trimesh(v,f,process=False);n=np.asarray(m.vertex_normals)
# where each point lay before the figure was carried over: the garland's plan is written in that frame
nw=np.load('work/W1.npz')['v'];nw=(nw-[0,1.12,0])/1.989;od=np.load('work/Wcut.npz')['v'];dd,ii=cKDTree(nw).query(v,k=6);wt=1/(dd+1e-3)**2;wt/=wt.sum(1,keepdims=True);O_=v+((od[ii]-nw[ii])*wt[...,None]).sum(1)
Tp=np.load('work/Fp.npz');back_=lambda k,p:(p-Tp[k][10:])@Tp[k][:9].reshape(3,3)/Tp[k][9]
jb=(np.load('work/f0.npz')['b']-[0,1.12,0])/1.989;bn=np.load('work/bones.npy').tolist();J=lambda k:jb[bn.index(k)]
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1));x,y,z=O_.T
def axis(a,b):a,b=np.array(a),np.array(b);e=b-a;t=np.clip((v-a)@e/(e@e),0,1);return np.linalg.norm(v-a-t[:,None]*e,axis=1)
hR=Tp['ThandR'];hr=lambda p:hR[9]*hR[:9].reshape(3,3)@np.array(p)+hR[10:]
arm=np.minimum.reduce([axis(J('upperarm01.R'),J('lowerarm01.R')),axis(J('lowerarm01.R'),J('wrist.R'))+.004,axis(hr([-.150,.0,.0625]),hr([-.150,-.075,.066])),axis(J('wrist.L'),J('lowerarm01.L'))+.002,axis(J('upperarm01.L'),J('lowerarm01.L')),axis(J('lowerarm01.L'),[.207,.303,.019])-.004,axis([.207,.303,.019],[.210,.335,.013])-.007])
right=S((np.interp(y,[-.5,-.44,-.42,-.3,-.12,-.04],[-.082,-.086,-.098,-.100,-.112,-.128])-x)/.012)*S((.092-z)/.01);left=S((x-np.interp(y,[-.5,-.2,0,.1,.2,.3,.4],[.105,.110,.107,.100,.095,.105,.115]))/.012)*S((np.interp(y,[-.5,-.1,.1,.4],[.075,.05,.03,.03])-z)/.012)
back=S((-.028-z)/.010)
low=S((-.060-x)/.006)*S((-.425-y)/.012);right=np.maximum(right,low);inner=S((-.048-x)/.012)*S((.040-z)/.010)*S((-.10-y)/.02)
right=np.maximum(right,inner)
g=np.maximum(np.maximum(right,left)*S((arm-.027-.012*S((y-.22)/.08)*(x<0))/.008),back)
# plain ties, the fluted band and the plain top on the shoulder
band=np.where(x<0,-.405,-.363);band=-.395+(band+.395)*S((z+.055)/.03)
ties=np.minimum.reduce([S((abs(y-.157)-.012)/.008),S((abs(y+.067)-.012)/.008),S((abs(y-band)-.022)/.006)])
behind=S((-.030-x)/.012)*S((.05-z)/.012)*S((y-np.interp(x,[-.17,-.140,-.105,-.050],[.325,.346,.357,.374])-.007)/.007);g=np.maximum(g,behind)
g=np.maximum(g,S((x-.040)/.012)*S((.05-z)/.012)*S((y-np.interp(x,[.02,.045,.075,.105,.135,.17],[.396,.379,.365,.350,.325,.30])-.007)/.007))
from scipy.interpolate import PchipInterpolator as pc
P_=np.array([[.03,.352,-.060],[-.035,.348,-.042],[-.090,.322,-.012],[-.126,.283,.008],[-.150,.230,.008],[-.166,.165,.0],[-.172,.10,-.012]]);t_=np.linspace(0,6,25);Q=pc(range(7),P_)(t_);rq=pc(range(7),[.030,.031,.030,.031,.033,.035,.036])(t_)
rolled=np.minimum.reduce([axis(a,b)-r for a,b,r in zip(Q[:-1],Q[1:],rq)]);g=np.maximum(g,S((.006-rolled)/.005)*(arm>.024))
h_=back_('Thead',v);D=np.linalg.norm((h_-np.array([-.0138,.449,.0349]))/np.array([.060,.060,.062]),axis=1);fi=back_('ThandL',v)
neck=axis(J('neck01'),J('head'))
Ar=np.load('work/arm.npz')
def cone(a,b,r):e=b-a;t=np.clip((v-a)@e/(e@e),0,1);return np.linalg.norm(v-a-t[:,None]*e,axis=1)-(r[0]+(r[1]-r[0])*t)
raised=np.min([cone(a,b,r) for a,b,r in zip(Ar['a'],Ar['b'],Ar['r'])],0)-.0012
skin=np.minimum.reduce([raised,axis(J('upperarm01.R'),J('lowerarm01.R'))-.027,(D-1)*.06-.007,np.linalg.norm(h_-np.array([-.0175,.4466,-.0329]),axis=1)-.036,neck-.036])
g*=S(skin/.006)

g*=ties*np.where(x>.096,S((v[:,1]+.512)/.005),S((v[:,1]-(-.4783+.004))/.005))
# plane the garland smooth first: the shaping model left cracked rock there
import scipy.sparse as sp
e=m.edges_unique;A=sp.coo_matrix((np.ones(2*len(e),'f4'),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr();A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
wg=(np.clip(g*1.3,0,1)*.9)[:,None]
for _ in range(160):v=v+(A@v-v)*wg
m=trimesh.Trimesh(v,f,process=False);n=np.asarray(m.vertex_normals)
n=n+0
for _ in range(25):n=A@n
n/=np.linalg.norm(n,axis=1)[:,None]
# roses seen in the photograph: X,Y,r on the two right-hand panels of ro.jpg
P4=[(1760,390,45),(1690,640,40),(1685,770,50),(1700,170,50),(1610,400,45),(1760,500,40),(1580,500,35),(1540,420,35),(1540,590,45),(1610,740,40),(1520,680,35),(1800,660,40),(1530,250,40),(1800,190,40),(1590,1000,45),(1660,980,45),(1520,930,35),(1760,960,45),(1810,1010,35),(1700,1060,40),(1520,1070,40),(1610,1080,35)]
P3=[(1380,870,50),(1200,830,35),(1130,870,35),(1290,810,40),(1370,1040,50),(1290,900,40),(1210,940,40),(1240,1010,45),(1130,960,35),(1310,1110,45),(1270,420,40),(1350,200,40),(1270,540,40),(1200,470,35),(1370,330,40),(1270,300,45),(1380,450,40),(1230,230,35)]
q=1.3644;pts=[((X-1458)/q,879.5+Y/q,r/q) for X,Y,r in P4]+[((X-1030)/q,Y/q,r/q) for X,Y,r in P3]
a=cv2.imread('leaves-s.png');k=a.shape[0]/1100;pts=np.array(pts);pts[:,0]+=int(355*k);pts[:,1]+=int(110*k)
# leaves-s to the cut-out's 1536 canvas
V=cv2.imread('Vc.png',-1);A=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY);C=cv2.cvtColor(V[...,:3],cv2.COLOR_BGR2GRAY)[500:1400,560:1040];best=None
for s in np.arange(.45,1.4,.005):
    t=cv2.resize(C,None,fx=s*.5,fy=s*.5,interpolation=3);b=cv2.resize(A,None,fx=.5,fy=.5,interpolation=3)
    if t.shape[0]>b.shape[0] or t.shape[1]>b.shape[1]:break
    w=cv2.minMaxLoc(cv2.matchTemplate(b,t,cv2.TM_CCOEFF_NORMED))
    if best is None or w[1]>best[0]:best=(w[1],s,w[3])
print('match',best);s=best[1];c=np.c_[(pts[:,0]-best[2][0]*2)/s+560,(pts[:,1]-best[2][1]*2)/s+500];rp=pts[:,2]/s
# the plate's own camera: from her points to the picture cut out of it
hr_=cv2.cvtColor(cv2.imread('work/her.png'),6);Vg=cv2.cvtColor(V[...,:3],6);bb=None
tm=hr_[200:560,120:255]
for s in np.arange(1.2,3.2,.01):
    t=cv2.resize(tm,None,fx=s*.5,fy=s*.5,interpolation=3);w=cv2.minMaxLoc(cv2.matchTemplate(cv2.resize(Vg,None,fx=.5,fy=.5,interpolation=3),t,cv2.TM_CCOEFF_NORMED))
    if bb is None or w[1]>bb[0]:bb=(w[1],s,w[3])
print('plate to cut-out',bb);sv=bb[1];ov=np.array(bb[2])*2-sv*np.array([120,200])
o=(local(eye()[None])[0]-[0,1.12,0])/1.989
from scipy.optimize import least_squares
def ray(c):
    u=(c-ov)/sv;z0=0.;f_=lambda p:(pix(N_(np.c_[p.reshape(-1,2)[:,0]*0+0,p.reshape(-1,2)]))-u).ravel()
    # points on the plane x=0: a flat map between it and the plate
    g4=np.array([[0,.4,-.2],[0,.4,.2],[0,-.4,.2],[0,-.4,-.2]]);H=cv2.getPerspectiveTransform(pix(N_(g4)).astype('f4'),g4[:,[2,1]].astype('f4'));q=cv2.perspectiveTransform(u[None].astype('f8'),H.astype('f8'))[0];p=np.c_[np.zeros(len(q)),q[:,1],q[:,0]];return p-o
dr=ray(c);dr/=np.linalg.norm(dr,axis=1)[:,None];pxu=sv/(.0037/1.989)
I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);loc,ri,ti=I.intersects_location(np.tile(o,(len(dr),1)),dr,multiple_hits=False)
Kv=cKDTree(v);_,iv=Kv.query(loc);seen=[(p,rp[i]/pxu) for p,i,j in zip(loc,ri,iv) if g[j]>.3];print('seen roses on the garland',len(seen),'of',len(pts),'radius',np.mean([r for _,r in seen]))
rng=np.random.default_rng(3);cen=[p for p,_ in seen];rad=[r for _,r in seen]
idx=np.nonzero(g>.75)[0];idx=rng.permutation(idx)[:40000]
for ro,gap in((.0300,.88),(.0240,.84),(.0185,.78),(.0140,.66)):
    for i in idx:
        r=ro*rng.uniform(.9,1.1)
        e=np.linalg.norm(np.array(cen)-v[i],axis=1)
        if (e>(np.array(rad)+r)*gap).all():cen.append(v[i]);rad.append(r)
cen=np.array(cen);rad=np.array(rad);print(len(cen),'roses')
H=np.zeros(len(v));own=np.zeros(len(v))
_,ic=Kv.query(cen)
nb=Kv.query_ball_point(cen,rad*1.35)
for c0,r,i,ids in zip(cen,rad,ic,nb):
    ids=np.array(ids);nn=n[Kv.query_ball_point(c0,r*.6)].mean(0);nn/=np.linalg.norm(nn);ids=ids[(n[ids]@nn)>.2]
    u=np.cross([0,1,0],nn);u/=np.linalg.norm(u)+1e-9;w=np.cross(nn,u);e=v[ids]-c0;X,Y=e@u/r,e@w/r;ph=rng.uniform(0,6.28);hh=np.zeros(len(ids))
    if r>.0150:                                                                             # overlapping petals, cut as low discs with a sharp edge, in rings round the heart
        sx,sy=1+.10*np.cos(ph),1-.10*np.cos(ph);X,Y=X/sx,Y/sy
        for ring,(k,at,pr,base) in enumerate(((6,.64,.50,.10),(5,.42,.38,.36),(3,.20,.27,.60),(1,.03,.15,.78))):
            for j in range(k):
                t=ph+ring*.5+(j+rng.uniform(-.13,.13))*2*np.pi/k;a=at*rng.uniform(.93,1.07);px,py=a*np.cos(t),a*np.sin(t);dx,dy=X-px,Y-py;rr=np.hypot(dx,dy)/(pr*rng.uniform(.9,1.1))
                out=(dx*np.cos(t)+dy*np.sin(t))/pr                                          # every petal lifts towards its rim
                hh=np.maximum(hh,np.where(rr<1,base+.20+.10*out-.16*rr**2,0)*S((1-rr)/.22))
        hh-=.20*np.exp(-(np.hypot(X,Y)/.07)**2)
    else:                                                                                   # leaves, pointed, with a middle rib and two lit halves
        a1=X*np.cos(ph)+Y*np.sin(ph);b1=-X*np.sin(ph)+Y*np.cos(ph);wd=.85*np.clip(1-(a1/1.3)**2,0,1)**.8;l=np.abs(b1)/np.maximum(wd,1e-3);hh=np.where(np.abs(a1)<1.3,(.50+.25*l-.35*l**4)*S((1-l)/.18),0)-.15*np.exp(-(b1/.07)**2)*(wd>.1);hh=np.maximum(hh,0)
    amp=.0125*(r/.0166)**.5;hh=hh*amp;b=hh>H[ids];H[ids[b]]=hh[b]
# where the photograph shows this very stone, its own light and dark cut the last lines
pp=pix(N_(v))*sv+ov;px,py=pp.T
gr=cv2.cvtColor(V[...,:3],cv2.COLOR_BGR2GRAY).astype('f4');dg=cv2.GaussianBlur(gr,(0,0),2.6)-cv2.GaussianBlur(gr,(0,0),13);Am=cv2.erode((V[...,3]>127).astype('u1'),np.ones((9,9)))>0
ix=np.clip(px.round().astype(int),0,1535);iy=np.clip(py.round().astype(int),0,1535);face=(n*((o-v)/np.linalg.norm(o-v,axis=1)[:,None])).sum(1);cand=np.nonzero((g>.05)&(face>.25)&Am[iy,ix])[0]
ry=(o-v[cand]);ry/=np.linalg.norm(ry,axis=1)[:,None];vis=~I.intersects_any(v[cand]+n[cand]*2e-3,ry);cand=cand[vis];dv=dg[iy[cand],ix[cand]];dv=dv/dv.std();print('from the photograph',len(cand))
cut=np.zeros(len(v));cut[cand]=.0014*np.clip(dv,-1.6,.7)*S((face[cand]-.25)/.3)
side=S((.075-z)/.02)*S((.019-abs(y-band))/.006);q=np.where(abs(n[:,0])>abs(n[:,2]),z,x)
flute=-.0036*(1-abs(np.sin(np.pi*q/.0125)))**2*side*(abs(n[:,1])<.6)*np.maximum(np.maximum(right,left)*S((arm-.027)/.008),back)
foot=S((x-.100)/.004)*S((.0145-abs(v[:,1]+.5290))/.003)*(abs(n[:,1])<.6);flute-=.0036*(1-abs(np.sin(np.pi*q/.0125)))**2*foot
swell=.007*S((x-.09)/.02)*np.clip(1-((y+.452)/.046)**2,0,1)**.6*(abs(n[:,1])<.8)
w=v+n*((H-.0056+cut)*g+flute+swell)[:,None]
np.savez('work/R1.npz',v=w.astype('f4'),base=(v+n*(-.0018*g+swell)[:,None]).astype('f4'),f=f,up=1)
