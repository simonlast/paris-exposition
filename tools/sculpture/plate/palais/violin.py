"""The violin and bow of Music, built from their real shape on the axis read off the plate's figure; the melted ones are cut away."""
import sys;sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__file__),'..'))
import numpy as np,manifold3d as m3
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
d=np.load('muc.npz');M=man(d['v'],d['f']);print(M.status())
T,S=np.array([.112,.853,.035]),np.array([.2146,.684,.185]);u=S-T;L=np.linalg.norm(u);u/=L;n=np.array([-.64,.42,.64]);n-=(n@u)*u;n/=np.linalg.norm(n);w=np.cross(n,u)   # u along, w across, n out of the belly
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
# take the old one away, leaving head, hand, arms and hair
wide=m3.Manifold.extrude(C.scale([1.95,1.06]).translate([0,.0]),.20*k*2).translate([0,0,-.20*k])+m3.Manifold.cube([.20*k,.40*k,.20*k],True).translate([0,.45*k,0])
cut=P(wide)+cap([.165,.80,.05],[.180,.64,.045],.032)
keep=ell([.088,.893,.035],[.058,.064,.075])+cap([.06,.83,.0],[.03,.77,.0],.038)+cap([.147,.715,.122],[.150,.735,.128],.021)+cap([.14,.61,-.01],[.142,.708,.12],.0265)+cap([.02,.70,0],[.02,.77,-.01],.084)+cap([.075,.705,.06],[.075,.72,.06],.036)+cap([.13,.76,-.04],[.14,.62,-.01],.045)+m3.Manifold.cube([.5,.5,.5]).translate([-.2,.5,-.52])
N=M-(cut-keep)
A=np.array([-.205,.672,.135]);B=np.array([.136,.805,.103]);b=B+(B-A)/np.linalg.norm(B-A)*.045
N=N-(cap([-.150,.690,.137],[.150,.822,.133],.021)-cap([-.13,.69,-.05],[-.165,.70,.09],.03)-ell([-.19,.695,.13],[.032,.04,.05]))
e=(b-A)/np.linalg.norm(b-A);dn=np.cross(e,np.cross([0,-1,0],e));dn/=np.linalg.norm(dn)
bow=cap(A,b,.0046,.0036)+cap(A+e*.03+dn*.012,b+dn*.004,.0026,.0022)+cap(b,b+dn*.010,.0026,.0016)+cap(A+e*.02,A+e*.03+dn*.011,.004)
parts=N.decompose();parts.sort(key=lambda q:-q.volume());print([round(q.volume()*1e6,1) for q in parts[:6]])
from soften import soften
N=parts[0]
for c_,r_,g_ in(([.165,.66,.05],.055,3.5),([.14,.76,.125],.034,1.6),([.14,.815,.005],.062,3.5),([.09,.795,.035],.045,3.),([-.155,.695,.12],.03,1.5),([.10,.78,.05],.04,2.)):N=soften(N,c_,r_,g_)
hw=w if w[0]<0 else -w
at=lambda s_,a,c:T+u*s_+hw*a+n*c
F=m3.Manifold()
for i in range(4):
    s_=.140+.0155*i;lift=[.0,.002,.0,-.002][i]
    F+=cap(at(s_-.004,.034,-.006),at(s_-.002,.029,.026+lift),.0076,.0072)+cap(at(s_-.002,.029,.026+lift),at(s_+.001,.014,.034+lift),.0072,.0064)+cap(at(s_+.001,.014,.034+lift),at(s_+.003,.004,.0225),.0064,.0052)
F+=cap(at(.128,.028,-.016),at(.124,.004,-.020),.0092,.0082)+cap(at(.124,.004,-.020),at(.122,-.015,-.004),.0082,.0066)
F+=m3.Manifold.batch_hull([ell(at(.137,.034,-.008),[.010]*3),ell(at(.187,.034,-.008),[.009]*3),ell([.141,.715,.118],[.020]*3)])
Q=soften(soften(N+F,[.146,.722,.121],.028,2.2),[.14,.70,.115],.03,2.)
g=Q.to_mesh();np.savez('mq.npz',v=np.asarray(g.vert_properties)[:,:3].astype('f4'),f=np.asarray(g.tri_verts).astype('i4'),up=1)
import subprocess;subprocess.run([sys.executable,__import__('os').path.join(__import__('os').path.dirname(__file__),'../one.py'),'mq.npz','mq1.npz','.0014'],check=True);d=np.load('mq1.npz');Q=man(d['v'],d['f']);print('one',Q.status())
R=Q+V+bow;R=max(R.decompose(),key=lambda q:q.volume());g=R.to_mesh();np.savez('muv.npz',v=np.asarray(g.vert_properties)[:,:3].astype('f4'),f=np.asarray(g.tri_verts).astype('i4'),up=1);print(R.status(),R.num_tri(),len(R.decompose()))
