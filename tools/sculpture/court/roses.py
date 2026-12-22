"""6. The garland: roses where the photograph has them, the same kind packed elsewhere, fluted bands at the ties."""
# the garland's roses: placed where the enlarged photograph shows them on the side it sees, packed the same way elsewhere
import numpy as np,trimesh,cv2
from scipy.spatial import cKDTree
d=np.load('Wo.npz');v=d['v'].astype(float);f=d['f'];m=trimesh.Trimesh(v,f,process=False);n=np.asarray(m.vertex_normals)
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1));x,y,z=v.T
def axis(a,b):a,b=np.array(a),np.array(b);e=b-a;t=np.clip((v-a)@e/(e@e),0,1);return np.linalg.norm(v-a-t[:,None]*e,axis=1)
arm=np.minimum.reduce([axis([-.148,.32,.03],[-.150,.14,.05]),axis([-.150,.14,.055],[-.1505,.0,.0625]),axis([-.150,.0,.0625],[-.150,-.075,.066])+.006,axis([.150,.33,.03],[.168,.19,.035]),axis([.10,.33,.0],[.165,.17,.02])])
right=S((np.interp(y,[-.5,-.44,-.42,-.3,-.12,-.04],[-.082,-.086,-.098,-.100,-.112,-.128])-x)/.012)*S((.092-z)/.01);left=S((x-np.interp(y,[-.5,-.2,0,.1,.2,.3,.4],[.105,.110,.107,.100,.095,.105,.115]))/.012)*S((np.interp(y,[-.5,-.1,.1,.4],[.075,.05,.03,.03])-z)/.012)
back=S((-.028-z)/.010)
g=np.maximum(np.maximum(right,left)*S((arm-.027-.012*S((y-.22)/.08)*(x<0))/.008),back)
# plain ties, the fluted band and the plain top on the shoulder
band=np.where(x<0,-.405,-.363);band=-.395+(band+.395)*S((z+.055)/.03)
ties=np.minimum.reduce([S((abs(y-.157)-.012)/.008),S((abs(y+.067)-.012)/.008),S((abs(y-band)-.022)/.006)])
g*=ties*S((.385-y)/.03)*S((y+.492)/.006)
g*=1-S((np.linalg.norm(v-np.array([.150,.378,.012]),axis=1)<.05).astype(float))
np.save('g.npy',g)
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
yw,t,D,sc,cx,cy=np.load('Vcam.npy');ca,sa=np.cos(yw),np.sin(yw);R=np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]])@np.array([[ca,0,-sa],[0,1,0],[sa,0,ca]])
c256=c/6;dr=np.c_[(c256[:,0]-cx)/sc/D,-(c256[:,1]-cy)/sc/D,-np.ones(len(c))]@R;o=np.array([0,0,D])@R
I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);loc,ri,ti=I.intersects_location(np.tile(o,(len(dr),1)),dr,multiple_hits=False)
Kv=cKDTree(v);_,iv=Kv.query(loc);seen=[(p,rp[i]/6/sc*1.0) for p,i,j in zip(loc,ri,iv) if g[j]>.3];print('seen roses on the garland',len(seen),'of',len(pts),'radius',np.mean([r for _,r in seen]))
rng=np.random.default_rng(3);cen=[p for p,_ in seen];rad=[r for _,r in seen]
idx=np.nonzero(g>.75)[0];idx=rng.permutation(idx)[:60000]
for ro,gap in((.0235,1.0),(.0190,.92),(.0145,.86),(.0115,.80),(.0085,.8)):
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
    u=np.cross([0,1,0],nn);u/=np.linalg.norm(u)+1e-9;w=np.cross(nn,u);e=v[ids]-c0;X,Y=e@u,e@w;ph=rng.uniform(0,6.28);th=np.arctan2(Y,X)+ph
    rho=np.hypot(X,Y)/r*(1+rng.uniform(.015,.05)*np.cos(rng.integers(4,7)*th+ph))                                             # five outer petals
    dome=np.sqrt(np.clip(1-(rho/1.08)**2,0,1))
    if r>.0105:
        turn=(rho*1.9+th/(2*np.pi)*(1 if rng.random()<.5 else -1))%1                        # petals wound round the heart, each a low step
        step=np.where(turn<.72,turn/.72,(1-turn)/.28);fade=S((rho-.12)/.12)*S((1.05-rho)/.15)
        hh=dome*.62+.24*(step-.5)*fade+.16*np.exp(-(rho/.16)**2)
        hh+=-.10*np.exp(-((np.abs(((th*5/(2*np.pi))%1)-.5))/.05)**2)*S((rho-.6)/.2)*S((1.05-rho)/.1)
    else:                                                                                   # a leaf or bud with a middle rib
        a1=X*np.cos(ph)+Y*np.sin(ph);b1=-X*np.sin(ph)+Y*np.cos(ph);l=np.hypot(a1/1.25,b1/.8)/r;hh=np.sqrt(np.clip(1-l*l,0,1))*.7-.16*np.exp(-(b1/r/.09)**2)*S((1-l)/.3)
    amp=.0108*(r/.0185)**.7;hh=hh*amp;b=hh>H[ids];H[ids[b]]=hh[b]
side=S((.035-z)/.02)*S((.019-abs(y-band))/.006);q=np.where(abs(n[:,0])>abs(n[:,2]),z,x)
flute=-.0022*(1-abs(np.sin(np.pi*q/.0125)))**2*side*(abs(n[:,1])<.6)*np.maximum(np.maximum(right,left)*S((arm-.027)/.008),back)
w=v+n*((H-.0042)*g+flute)[:,None]
np.savez('Wr.npz',v=w.astype('f4'),f=f,up=1)
