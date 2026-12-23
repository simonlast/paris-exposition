"""new violin, bow, hands and base on the bent figure"""
import sys;sys.path[:0]=['/home/user/w/co','/home/user/paris-exposition/tools/sculpture/body']
import numpy as np,manifold3d as m3,subprocess
from hand import hand,place
from soften import soften
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
d=np.load('fit/w.npz');v=d['v'].astype(float)
# forearm of the violin hand a little forward, about the elbow
E,H=np.array([.165,.60,-.02]),np.array([.195,.77,.065]);a=(H-E)/np.linalg.norm(H-E);s=(v-E)@a;r=np.linalg.norm(v-E-s[:,None]*a,axis=1)
m=np.clip(s/.07,0,1)*np.clip((.062-r)/.012,0,1)*(v[:,0]>.115);t=.50*m*m*(3-2*m);q=v-E;v=E+np.c_[q[:,0],q[:,1]*np.cos(t)-q[:,2]*np.sin(t),q[:,1]*np.sin(t)+q[:,2]*np.cos(t)]
# fuller forearm and shin, as in the plate
def fuller(v,A,B,g,reach,lim=-1.):
    a=(B-A)/np.linalg.norm(B-A);L_=np.linalg.norm(B-A);q=v-A;s=q@a;r=q-s[:,None]*a;d_=np.linalg.norm(r,axis=1);t=np.clip(np.minimum(s/.05,(L_+.02-s)/.04),0,1)*np.clip((v[:,0]-lim)/.012,0,1)*np.clip((reach-d_)/.012,0,1);t=t*t*(3-2*t);return v+r*(t*g)[:,None]
E2=E+np.array([0,.0,.0]);W0=np.array([.1926,.70,.1327]);v=fuller(v,E2,W0,.20,.075,.148)
v=fuller(v,np.array([-.01,.30,.10]),np.array([-.045,.10,.02]),.12,.05)
M=man(v,d['f']);print(M.status(),M.volume())
p1,p2,p3=-0.00698947,0.15282778,0.11440317
def px(x,y,z): return np.array([((x-768)/12640*(1-z*p3)-p1)/p3,((3416-y)/12640*(1-z*p3)-p2)/p3,z])
T=px(785,322,.022);S=px(1108,448,.17);u=S-T;L=np.linalg.norm(u);u/=L;n=np.array([-.2,.86,.46]);n-=(n@u)*u;n/=np.linalg.norm(n);w=np.cross(n,u);print('violin',L)
k=L/.590;Rm=np.c_[w,u,n];P=lambda M_,o=T:M_.transform(np.c_[Rm,o])
half=[(0,.0),(.001,.02),(.006,.05),(.018,.078),(.040,.097),(.070,.104),(.100,.101),(.122,.090),(.136,.079),(.142,.0815),(.146,.0815),(.150,.070),(.162,.060),(.178,.0555),(.194,.0565),(.210,.063),(.219,.0735),(.223,.0735),(.232,.072),(.250,.0795),(.275,.0835),(.300,.080),(.325,.066),(.343,.043),(.353,.018),(.356,0)]
from scipy.interpolate import splprep,splev
h0=np.array(half);from scipy.interpolate import PchipInterpolator as PI;q=np.r_[0,np.cumsum(np.hypot(*np.diff(h0,axis=0).T))];h=PI(q,h0)(np.linspace(0,q[-1],110));o=np.vstack([np.c_[h[:,1],h[:,0]],np.c_[-h[::-1,1],h[::-1,0]][1:-1]])
C=m3.CrossSection([ (o*k).tolist()]);I=C.offset(-.004*k,m3.JoinType.Round)
ell=lambda c,r:m3.Manifold.sphere(1,96).scale(list(r)).translate(list(c))
t=.036*k
ribs=m3.Manifold.extrude(I,t).translate([0,0,-t/2])
arch=m3.Manifold.extrude(C,.06*k).translate([0,0,-.03*k])
dome=ell([0,.178*k,0],[.24*k,.40*k,.036*k]);edge=m3.Manifold.extrude(C,.006*k)
body=ribs+(arch^dome)+edge.translate([0,0,t/2-.004*k])+edge.translate([0,0,-t/2-.002*k])
def cap(a,b,r,q=None,s=48):
    a,b=np.array(a,float),np.array(b,float);q=r if q is None else q;return m3.Manifold.batch_hull([m3.Manifold.sphere(r,s).translate(a.tolist()),m3.Manifold.sphere(q,s).translate(b.tolist())])
bx=lambda c,e:m3.Manifold.cube([x*k for x in e],True).translate([x*k for x in c])
top=.036
neck=m3.Manifold.batch_hull([bx([0,.35,.012],[.034,.01,.03]),bx([0,.485,.018],[.026,.01,.022])])
board=m3.Manifold.batch_hull([bx([0,.235,top+.016],[.044,.006,.008]),bx([0,.49,.032],[.028,.006,.008])])
tail=m3.Manifold.batch_hull([bx([0,.01,top-.010],[.020,.006,.010]),bx([0,.06,top-.004],[.030,.006,.012]),bx([0,.115,top+.002],[.038,.006,.007])])
bridge=m3.Manifold.batch_hull([bx([0,.195,top],[.046,.008,.01]),bx([0,.195,top+.026],[.036,.005,.004])])
box=m3.Manifold.batch_hull([bx([0,.49,.018],[.028,.008,.024]),bx([0,.57,-.012],[.022,.01,.022])])
scroll=m3.Manifold.cylinder(.040*k,.017*k,.017*k,40,True).rotate([0,90,0]).translate([0,.578*k,-.004*k])+m3.Manifold.cylinder(.054*k,.008*k,.008*k,40,True).rotate([0,90,0]).translate([0,.578*k,-.004*k])
pegs=m3.Manifold()
for y,s in((.51,1),(.525,-1),(.54,1),(.555,-1)):pegs+=cap(np.array([0,y,.005])*k,np.array([s*.045,y,.005])*k,.0042*k)+ell(np.array([s*.05,y,.005])*k,np.array([.010,.009,.005])*k)
strings=m3.Manifold()
for x in():strings+=cap(np.array([x,.11,top+.016])*k,np.array([x,.195,top+.029])*k,.0022*k,s=8)+cap(np.array([x,.195,top+.029])*k,np.array([x*.6,.49,.0375])*k,.0022*k,s=8)
holes=m3.Manifold()
for s in(-1,1):holes+=cap(np.array([s*.052,.155,top])*k,np.array([s*.030,.225,top+.004])*k,.0042*k)+cap(np.array([s*.056,.16,top])*k,np.array([s*.056,.16,top])*k+1e-6,.007*k)+cap(np.array([s*.026,.22,top])*k,np.array([s*.026,.22,top])*k+1e-6,.007*k)
V=P(((body-holes)+neck+board+tail+bridge+box+scroll+pegs+strings))
at=lambda s_,a,c:T+u*s_+w*a+n*c
# square block under the feet instead of the bent plate, the rock at the left stays
box=lambda a,b:m3.Manifold.cube([float(y-x) for x,y in zip(a,b)]).translate([float(x) for x in a])
low=box([-.6,-.2,-.6],[.6,.034,.6])-box([-.25,.012,.02],[.02,.2,.4])
N=M-low-box([-.4,.55,.166],[-.08,.85,.5])+box([-.080,-.045,-.232],[.166,.040,.104])
# the rock under her right foot and the stone that rises behind her hip to the elbow, both in the plate
from scipy.ndimage import map_coordinates
grain=np.random.default_rng(7).normal(size=(32,32,32));
def noise(q):
    t_=0
    for size_,amp in ((.055,.0065),(.027,.0028),(.013,.0010)):
        c_=map_coordinates(grain,(np.asarray(q)/size_+7).T,order=3,mode='grid-wrap');t_=t_+amp*(1.2-2*np.abs(c_))
    return t_
def stone(pts,rad):
    """rough stone: balls joined by a hull, broken up by folded noise"""
    m_=m3.Manifold.batch_hull([m3.Manifold.sphere(1,48).scale([float(t_) for t_ in r_]).translate([float(t_) for t_ in p_]) for p_,r_ in zip(pts,rad)]).refine_to_length(.0032)
    g_=m_.to_mesh();V_=np.asarray(g_.vert_properties)[:,:3].astype(float);F_=np.asarray(g_.tri_verts);nn=np.asarray(trimesh.Trimesh(V_,F_,process=False).vertex_normals);return man(V_+nn*noise(V_)[:,None],F_)
import trimesh
rk=stone([[-.066,.010,.10],[-.03,.0,.115],[.02,.012,.09],[-.03,.016,.02]],[[.036,.032,.045],[.05,.034,.04],[.04,.026,.05],[.06,.026,.05]])
N=N+(rk^box([-.3,-.045,-.3],[.3,.3,.4]))
for P_,R_ in (([px(762,1400,-.142),px(790,1180,-.146),px(845,930,-.142)],[[.068,.05,.062],[.064,.045,.058],[.056,.045,.052]]),([px(842,985,-.146),px(864,840,-.132),px(882,705,-.110)],[[.058,.045,.056],[.054,.045,.052],[.042,.036,.048]])):N=N+stone(P_,R_)
N=N-box([-.5,-.1,-.6],[.6,-.045,.6])
# hands
tip=v[np.argmax(((v-E)@a)*(v[:,0]>.15)*(v[:,1]>.7)*(v[:,1]<.8)*(np.linalg.norm(v-H,axis=1)<.12))]
def add(side,wrist,along,back,size,curl):
    V_,F_=hand(side,curl);return man(place(V_,np.array(wrist,float),along,back,size),F_)
exec(open('fit/hands.py').read())
parts=N.decompose();print([round(q.volume()*1e6) for q in parts][:6]);N=max(parts,key=lambda q:q.volume())
g=N.to_mesh();np.savez('fit/n.npz',v=np.asarray(g.vert_properties)[:,:3].astype('f4'),f=np.asarray(g.tri_verts).astype('i4'),up=1)
R=N+V+bow
g=R.to_mesh();np.savez('fit/r.npz',v=np.asarray(g.vert_properties)[:,:3].astype('f4'),f=np.asarray(g.tri_verts).astype('i4'),up=1);print(R.status(),R.num_tri(),[round(q.volume()*1e6,1) for q in R.decompose()][:6])
