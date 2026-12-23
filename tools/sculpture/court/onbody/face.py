"""her left cheek, which the plate leaves in shade, is made the mirror of the sound right one"""
from scipy.optimize import least_squares as lsq
Fv=lambda p:nd.map_coordinates(F,[(p[...,i]-lo[i])/h for i in range(3)],order=1,mode='nearest')
Rh=T['head'][0];n0=Rh@np.array([np.cos(np.radians(13)),np.sin(np.radians(13)),0.]);o0=HD([.003,.4285,.085])
nose=HD([.004,.425,.084]);sl,G=box(nose-.05,nose+.05);k_=(np.abs(F[sl])<.0035)&(np.linalg.norm(G-nose,axis=-1)<.040);Pn=G[k_][::7]
e1=np.cross(n0,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(n0,e1)
def plane(q):n=n0+q[0]*e1+q[1]*e2;n/=np.linalg.norm(n);return n,o0+q[2]*n0
def dif(q):
    n,o=plane(q);m=Pn-2*((Pn-o)@n)[:,None]*n;return np.r_[(Fv(m)-Fv(Pn))*1000,q[:2]*.0]
s_=[lsq(dif,[a,b,0],loss='soft_l1',f_scale=1.) for a in(-.12,0,.12) for b in(-.15,0,.15)];s_=min(s_,key=lambda r:r.cost);nm,om=plane(s_.x);print('mirror',np.degrees(s_.x[:2]).round(1),(s_.x[2]*1989).round(1),'mm, off by',np.abs(dif(s_.x)[:-2]).mean().round(2),len(Pn))
if nm[0]<0:nm=-nm
c_=HD([-.0138,.445,.030]);sl,G=box(c_-.115,c_+.115);d_=(G-om)@nm;m=G-2*d_[...,None]*nm
old=(G-T['head'][2])@Rh/T['head'][1]                      # the head's own frame: y up, z to the front
e=np.linalg.norm((old-np.array([-.0138,.446,.030]))/np.array([.080,.080,.085]),axis=-1)
w=S((d_+.004)/.010)*S((1.05-e)/.18)*S((old[...,1]-np.interp(old[...,2],[-.03,0,.012,.030,.045,.1],[.408,.410,.412,.402,.384,.378]))/.016)*S((old[...,2]+.055)/.030)
f=F[sl];F[sl]=f*(1-w)+Fv(m)*w

# no step where the two halves meet behind the jaw: the seam is run soft, the face itself is left alone
f=F[sl];b=4*w*(1-w)*S((d_-.012)/.012)*S((.075-old[...,2])/.02)*S((1.35-e)/.2)
b=np.clip(nd.gaussian_filter(b,4)*1.8,0,1)
for _ in range(6):f=f*(1-b)+nd.gaussian_filter(f,5)*b
F[sl]=f
