"""head widths after A45523S and A47919S: his a sixth too wide, hers a sixteenth too large"""
import numpy as np
S=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
d=np.load('L7u.npz');v=d['v'].astype(float);k=v[:,1]>.40;a=np.radians(26);s=np.array([np.cos(a),0,-np.sin(a)]);t=v@s;c=(t[k].min()+t[k].max())/2
w=S((v[:,1]-.338)/.05);v+=((t-c)*(-.155)*w)[:,None]*s;np.savez('L8u.npz',v=v.astype('f4'),f=d['f'],up=1)
d=np.load('R7u.npz');v=d['v'].astype(float);c=np.array([-.005,.345,-.02]);w=1-.062*S((v[:,1]-.330)/.05);v=c+(v-c)*w[:,None];np.savez('R8u.npz',v=v.astype('f4'),f=d['f'],up=1);print(np.ptp(v,0))
# A47919S shows her almost from the front: her head comes back from the side
d=np.load('R8u.npz');v=d['v'].astype(float);w=S((v[:,1]-.318)/.075);k=(v[:,1]>.33)&(v[:,1]<.345);c=(v[k].min(0)+v[k].max(0))/2;a=np.radians(23)*w
x,z=v[:,0]-c[0],v[:,2]-c[2];v[:,0]=c[0]+x*np.cos(a)+z*np.sin(a);v[:,2]=c[2]+z*np.cos(a)-x*np.sin(a)
q=np.radians(12);s=np.array([np.cos(q),0,np.sin(q)]);t=(v-c)@s;v-=(.10*w*t)[:,None]*s   # wide in the summer photograph, narrow in the winter one: between them
y=v[:,1].max();v[:,1]-=.055*S((v[:,1]-.325)/.05)*(y-v[:,1])   # and her chin a little lower
np.savez('R9u.npz',v=v.astype('f4'),f=d['f'],up=1)
# the square end of a fold under her neck, behind, melts into the back
from tidy import *
import tidy
d=np.load('R9u.npz');v=d['v'].astype(float);F,lo,h=field(v,d['f']);src=open(tidy.__file__.replace('tidy','r7')).read();exec(src[src.index('X=[lo'):src.index('close((-.10')])
k=(abs(v[:,0]+.02)<.02)&(abs(v[:,1]-.32)<.006);b=v[k][:,2].min();print('back',b)
for x in(-.045,-.02,.005):soft((x,.318,b+.012),.045,4,4)
for y in(.316,.290):
    k=(abs(v[:,0]-.05)<.015)&(abs(v[:,1]-y)<.006);soft((.05,y,v[k][:,2].min()+.006),.040,5,4)
v,f=mesh(F,lo,h,'R9');np.savez('R9u.npz',v=v.astype('f4'),f=f,up=1)
