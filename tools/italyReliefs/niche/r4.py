from tidy import *
d=np.load('R3s.npz');F,lo,h=field(d['v'].astype(float),d['f'])
x,y,z=[lo[i]+h*np.arange(F.shape[i]).reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)]
def cut(F,B,k=.006):   # take B (inside < 0) away, with a soft edge
    a=-B;q=np.clip(k-np.abs(F-a),0,None)/k;return np.maximum(F,a)+q*q*k/4
B1=np.maximum.reduce(np.broadcast_arrays(.318-y,np.abs(x-.025)-.034,z+.072))
B2=np.maximum.reduce(np.broadcast_arrays(x+.1335,y+.075+.8*(x+.15),z*0))
F=cut(F,B1.astype('f4'));F=cut(F,B2.astype('f4'),.012)
v,f=mesh(F,lo,h,'R4')
# her head as large as on the plate
c=np.array([-.005,.335,-.02]);k=1+.08*S((v[:,1]-.322)/.05);v=c+(v-c)*k[:,None]
np.savez('R4.npz',v=v.astype('f4'),f=f,up='y');print(np.ptp(v,0))
# the plates show a clinging dress, not a bare belly and thigh: cloth is laid over both
F,lo,h=field(v,f)
x,y=[lo[i]+h*np.arange(F.shape[i]) for i in(0,1)];X,Y=np.meshgrid(x,y,indexing='ij');Zs=lo[2]+h*np.arange(F.shape[2])
ins=F<0;top=np.where(ins.any(2),Zs[F.shape[2]-1-ins[:,:,::-1].argmax(2)],-.2)
k=np.hypot(*np.mgrid[-22:23,-22:23])<=22
hg=top.copy();hg[Y>.150]=-.2
en=nd.grey_closing(np.where(X<.004,hg,-.2),footprint=k);en=np.maximum(en,-.12)
en=nd.gaussian_filter(en,5)
# folds: they leave the belt together, spread over the belly and run down the inside of the thigh
u=(X+.062-.10*(.13-Y))/(1+2.2*np.clip(.13-Y,0,1));ph=u*2*np.pi/.0165+1.2*np.sin(Y*31)+.8*np.sin(Y*17+X*40)
fold=(np.cos(ph)*.5+.5)**2.2;var=.55+.45*np.sin(Y*23+u*150);am=.0052*S((.150-Y)/.03)*S((Y+.235)/.10)*(.35+.65*S((X+.115)/.05))
W=S((en-.012)/.03)*S((nd.minimum_filter(top,9)-.0)/.02)*S((.142-Y)/.030)*S((Y+.235)/.05)*S((X+.122)/.03)*S((.000-X)/.014)
W=nd.gaussian_filter(W,3)*W
H=en+fold*var*am-.0016;H=np.where(W>.02,H-(1-W)*.014,-.3)
g=np.stack(np.gradient(nd.gaussian_filter(H,1),h),0);sl=1/np.sqrt(1+np.clip((g**2).sum(0),0,16))
C=(Zs[None,None]-H[...,None])*sl[...,None];C=np.maximum(C,(top[...,None]-.05)-Zs[None,None]).astype('f4')
q=np.clip(.004-np.abs(F-C),0,None)/.004;F=np.minimum(F,C)-q*q*.001
v,f=mesh(F,lo,h,'R5');np.savez('R5.npz',v=v.astype('f4'),f=f,up='y')
