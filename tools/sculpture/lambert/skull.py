import numpy as np
from scipy.optimize import least_squares
d=np.load('G3.npz');v,f,k=d['v'].astype(float),d['f'],int(d['split']);c=v[k:]
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
b=(c[:,1]>-.098)&(c[:,0]>-.092)&(c[:,0]<.004)&(c[:,2]>.075);p=c[b];print('head',p.min(0),p.max(0))
C0=(p.min(0)+p.max(0))/2
# he faces away from the photograph: face normal is about -z. fit an upright ellipsoid to everything but the face
nf=(p-C0);use=(nf[:,2]>-.012)|(nf[:,1]>.015)
def res(q):return (np.sqrt((((p[use][::9]-q[:3])/q[3:])**2).sum(1))-1)*.04
q=least_squares(res,[*C0,.043,.043,.043],loss='soft_l1',f_scale=.002).x;print('ellipsoid',q.round(4),'rms',np.sqrt((res(q)**2).mean()))
q[4]*=1.03
e=(c-q[:3])/q[3:];r=np.linalg.norm(e,axis=1);u=e/np.maximum(r,1e-9)[:,None]
up=S((u[:,1]+.5)/.5);fc=u@np.array([.5,0,-.866]);back=1-S((fc-.05)/.35)*(1-.85*S((u[:,1]-.62)/.25))
w=up*back*S((1.45-r)/.2)*b.astype(float)
# soften the selection's own edge
w*=S((c[:,1]+.098)/.02)
g=(1-w)+w*(1/np.maximum(r,1e-6))*(1+.0)
# short locks, a couple of millimetres deep, running round the skull
th=np.arctan2(u[:,0],u[:,2]);ph=np.arcsin(np.clip(u[:,1],-1,1))
lock=np.sin(7*th+9*ph+1.7*np.sin(5*ph+2*th))*np.sin(8*ph-3*th+1.3*np.sin(4*th))
g*=1+.016*w*lock*S((1-abs(u[:,1]))/.3)
v[k:]=q[:3]+(c-q[:3])*g[:,None];np.savez('G3.npz',v=v.astype('f4'),f=f,up=1,split=k)
