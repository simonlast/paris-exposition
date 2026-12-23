from tidy import *
d=np.load('L3s.npz');v=d['v'].astype(float);f=d['f']
n=v[(abs(v[:,1]-.362)<.003)&(abs(v[:,0]-.012)<.05)];c=np.array([(n[:,0].min()+n[:,0].max())/2,0,(n[:,2].min()+n[:,2].max())/2]);print('neck',n.min(0),n.max(0))
# the plates show his head turned to the inscription
a=np.radians(26)*S((v[:,1]-.325)/.060);r=np.hypot(v[:,0]-c[0],v[:,2]-c[2]);a=a*np.maximum(S((.090-r)/.03),S((v[:,1]-.362)/.015))
X,Z=v[:,0]-c[0],v[:,2]-c[2];v[:,0]=c[0]+X*np.cos(a)+Z*np.sin(a);v[:,2]=c[2]-X*np.sin(a)+Z*np.cos(a)
np.savez('L4u.npz',v=v.astype('f4'),f=f,up=1)
v[:,0]=c[0]+(v[:,0]-c[0])*(1-.045*S((.345-v[:,1])/.05));np.savez('L5u.npz',v=v.astype('f4'),f=f,up=1)
