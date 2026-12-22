"""The critic's corrections: heavier legs still bound to the slab, and leaves cut into a flat-sided block."""
import sys;sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture')
import numpy as np,pack
Y0=.27296
def ss(t,a,b): k=np.clip((t-a)/(b-a),0,1);return k*k*(3-2*k)
def warp(v,y0):
    v=np.asarray(v,float).copy();x,y,z=v[:,0],v[:,1]-y0,v[:,2]
    # front-back depth of the legs, thickest at knee and calf; feet and hips keep theirs
    k=1+np.interp(y,[.30,.42,.60,.80,1.0,1.2,1.38],[0,.34,.46,.42,.30,.14,0]);w=ss(z,-.068,-.03)*(1-ss(abs(x+.02),.25,.32))
    c=np.interp(y,[.3,.5,.7,.9,1.1,1.3],[.0,-.005,.008,.022,.03,.04]);nz=c+(z-c)*k
    v[:,2]=np.where((y>.28)&(y<1.4),z+w*(np.maximum(nz,np.minimum(z,-.05))-z),z)
    # the block of leaves: tips past its faces are pressed back to a nearly flat side
    lf=ss(y,1.24,1.30);soft=lambda q,L,s:np.where(s*q>s*L,L+.5*(q-L),q)
    for a,L,s in((0,-.432,-1),(0,.405,1),(2,-.336,-1),(2,.170,1)): v[:,a]+=lf*(soft(v[:,a],L,s)-v[:,a])*(1 if a==0 or s<0 else ss(y,1.9,2.0))
    t=y0+2.452;v[:,1]=soft(v[:,1],t,1);return v
for a,b,y0 in(('Ns','Nw',Y0),('mass','mw',Y0),('U2','Uw',Y0),('J2','Jw',0)):
    q=dict(np.load(a+'.npz'));o=q['v'];q['v']=warp(o,y0).astype('f8' if a!='J2' else 'f4')
    if a=='J2':
        n=np.array(pack.normals(np.asarray(q['v'],float),q['f']));same=np.linalg.norm(q['v']-o,axis=1)<1e-5;n[same]=q['n'][same];q['n']=n.astype('f4')
    np.savez(b+'.npz',**q)
