"""The sculptor's surface is sleek; the printed plate's dots left pits. The whole figure is read as one field and smoothed, much on body and cloth, little on head, hands and foot."""
from soften import *
from weldn import ss
d=np.load('cs.npz');V=d['v'].astype(float);D,X,Y,Z,h=field(V,d['f'],V.min(0),V.max(0),h=.0018,reach=.022,N=5000000)
y=Y[None,:,None];x=X[:,None,None];z=Z[None,None,:]
A=nd.gaussian_filter(D,1.0);B=nd.gaussian_filter(D,2.6);C=nd.gaussian_filter(D,[3.2,5.5,3.2])
head=ss((y-.335)/.03);hand=ss((abs(x)-.15)/.03)*ss((.13-y)/.03);foot=ss((-.385-y)/.02)*ss((z-.01)/.02)
back=ss((-z+.02)/.03);arm=ss((abs(x)-.085)/.03)
w=np.clip(head+hand+foot,0,1);G=C*(1-w)+A*w;G=G*(1-arm*(1-w))+B*arm*(1-w);hb=head*ss((-z+.03)/.03);G=G*(1-hb)+B*hb
v,t,_,_=marching_cubes(np.pad(G,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];m=max(trimesh.Trimesh(v,t).split(only_watertight=False),key=lambda q:len(q.faces))
if m.volume<0:m.invert()
M=man(m.vertices,m.faces);print(M.status(),M.num_tri());np.savez('c1.npz',v=np.asarray(m.vertices).astype('f4'),f=np.asarray(m.faces).astype('i4'),up=1)
