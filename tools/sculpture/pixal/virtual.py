"""virtual.py out.npz mesh solo.npz az,az,.. weight: the 1937 print, and beside it the joined shape itself seen from the sides that no photograph shows, in the tones of the print"""
import sys,numpy as np,cv2,fitmask as F
from scipy import ndimage as nd
S=np.load(sys.argv[3]);z=np.load(sys.argv[2]);v,f=z['v'].astype(float),z['f'];cen=S['centre'];L=float(S['side']);N=1536;s0=S['im'][0][...,0];fg=s0[s0>8].astype(float)
im,ok,P=[S['im'][0]],[S['ok'][0]],[S['P'][0]]
for a in sys.argv[4].split(','):
    a=np.radians(float(a));o=cen+10*np.array([np.sin(a)*np.cos(.05),np.sin(.05),np.cos(a)*np.cos(.05)]);w=(cen-o)/10;r=np.cross(w,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,w);K=np.array([[N/L*10,0,N/2],[0,N/L*10,N/2],[0,0,1]]);p=K@np.stack([r,-u,w])@np.hstack([np.eye(3),-o[:,None]])
    g,h=F.clay(v,f,p,(0,0,N,N),.5);g=cv2.resize(g,(N,N),interpolation=cv2.INTER_CUBIC).astype(float);h=cv2.resize(h.astype('u1')*255,(N,N),interpolation=cv2.INTER_LINEAR)/255.;b=g[h>.9];g=((g-b.mean())/b.std()*fg.std()+fg.mean()).clip(20,255)*h;im.append(np.repeat(g[...,None],3,-1).astype('u1'));ok.append(np.ones((N,N),bool));P.append(p)
W=np.r_[float(sys.argv[5]),np.full(len(im)-1,1.)];np.savez(sys.argv[1],im=np.stack(im),ok=np.stack(ok),P=np.stack(P),A=S['A'],centre=cen,side=L,w=W);cv2.imwrite('/tmp/virt.jpg',np.hstack([cv2.resize(i,(420,420)) for i in im]))
