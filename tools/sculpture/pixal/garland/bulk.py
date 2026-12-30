"""bulk.py : outline of the garland's mass by height and angle, from the calm shape"""
import numpy as np;from look import load
m,I,_=load('o/j3.npz');ys=np.arange(-.08,1.6,.01);t=np.arange(0,361,2.);Y,T=np.meshgrid(ys,t,indexing='ij');D=np.c_[np.cos(np.radians(T.ravel())),0*T.ravel(),np.sin(np.radians(T.ravel()))]
o=np.c_[-1.60+D[:,0]*2,Y.ravel(),11.22+D[:,2]*2];l,r,_=I.intersects_location(o,-D,multiple_hits=False);R=np.full(len(D),np.nan);R[r]=2-np.linalg.norm(l-o[r],axis=1)
R=R.reshape(Y.shape);R=np.where(np.isnan(R)|(R<.02),np.nanmedian(R),R);np.savez('o/bulk.npz',r=R,y=ys,t=t);print(np.nanmedian(R,0)[::15].round(2))
