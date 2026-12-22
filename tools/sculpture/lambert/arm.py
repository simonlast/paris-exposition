import numpy as np,sys
d=np.load('G2.npz');v,f,k=d['v'].astype(float),d['f'],int(d['split']);c=v[k:].copy()
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
goal=np.array([.136,-.045,.088]);tip=np.array([.099,-.064,.150]);sh=np.array([.022,-.14,.128])
ax=tip-sh;L=np.linalg.norm(ax);ax/=L;t=(c-sh)@ax/L;r=c-sh-np.clip(t,0,1.1)[:,None]*ax*L
w=S(t)*S((.05-np.linalg.norm(r,axis=1))/.012)
g=1-.2*S((t-.6)/.35)
c=np.where((w>0)[:,None],c+(g-1)[:,None]*r*(w>0)[:,None]+w[:,None]*(goal-tip),c)
# his other hand goes up under her fingers
q=S((-.012-c[:,0])/.02);tl=np.array([-.057,.001,.026]);gl=np.array([float(x) for x in sys.argv[1].split(',')])
q=q*S((.052-np.hypot(c[:,0]+.06,c[:,2]-.026))/.02)
u=S((c[:,1]+.12)/.09)*q
axis=np.array([-.057,0,.026]);fat=1+.35*S((c[:,1]+.05)/.03)*q
for j in(0,2):c[:,j]=np.where(u>0,axis[j]+(c[:,j]-axis[j])*fat,c[:,j])
c+=u[:,None]*(gl-tl);v[k:]=c;np.savez('G3.npz',v=v.astype('f4'),f=f,up=1,split=k)
