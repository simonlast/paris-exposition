"""The slab TRELLIS put behind her is wider than the plate shows on her left: cut to her outline there. Her left forearm goes behind her back."""
import numpy as np,manifold3d as m3
d=np.load('d2.npz');M=m3.Manifold(m3.Mesh(d['v'].astype('f4'),d['f'].astype('u4')))
S=lambda c,r:m3.Manifold.sphere(1,64).scale([r]*3 if np.isscalar(r) else list(r)).translate(list(c))
cap=lambda a,b,r,q=None:m3.Manifold.batch_hull([S(a,r),S(b,q or r)])
P=[(.030,1.05),(.030,.97),(.045,.90),(.050,.84),(.085,.80),(.098,.74),(.098,.60),(.100,.50),(.098,.42),(.092,.35),(.084,.28),(.088,.18),(.092,.065),(.3,.065),(.3,1.05)]
side=m3.Manifold.extrude(m3.CrossSection([np.array(P[::-1])]),.2).translate([0,0,-.2])
if side.volume()<=0:side=m3.Manifold.extrude(m3.CrossSection([np.array(P)]),.2).translate([0,0,-.2])
keep=S([.045,.93,.005],[.056,.068,.060])+cap([.045,.87,0],[.05,.82,0],.045)+cap([.05,.80,-.01],[.115,.805,-.02],.036)+cap([.116,.80,-.02],[.118,.70,-.05],.027,.020)+cap([.03,.74,-.0],[.03,.60,.0],.085)+cap([.045,.56,-.01],[.05,.46,-.01],.083)+cap([.075,.47,-.01],[.06,.32,.045],.062,.05)+cap([.055,.32,.05],[.09,.10,.0],.05,.04)+cap([.09,.10,-.02],[.11,.085,.08],.035)
o=M-(side-keep)
arm=cap([.118,.70,-.052],[.052,.632,-.086],.0205,.019)+S([-.019,.768,.034],[.031,.031,.030])+S([.077,.772,.034],[.031,.031,.030])
o=o+arm;p=sorted(o.decompose(),key=lambda q:-q.volume())[0];g=p.to_mesh();print(o.status(),p.volume());np.savez('d3.npz',v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts),up=1)
