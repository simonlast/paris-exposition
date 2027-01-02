"""headviews.py out.npz cx cy cz L tone names : one part alone in its own small box, from the photographs that show it. tone 0 print as it is, 1 shadows lifted evenly"""
import sys,cv2,json,numpy as np
A_=sys.argv[:];sys.argv=['x','/tmp/_v.npz','m1937'];src=open('/home/user/w/new/pixal/views.py').read().split("names=sys.argv")[0];exec(src)
cen=np.array([float(x) for x in A_[2:5]]);L=float(A_[5]);tone=float(A_[6]);names=A_[7].split(',');R=float(A_[8]) if len(A_)>8 else L*.47
V=[]
for n in names:
    g,ok,P,B=view(n,{'m1937':0,'side':16,'front':14,'back':20}[n]);yy,xx=np.mgrid[:N,:N];r=np.hypot(xx-N/2,yy-N/2)/N*L;cut=r>R;f=g.astype(float)/255;on=g>3
    if tone:
        l=cv2.GaussianBlur(f*on,(0,0),N*.05)/np.maximum(cv2.GaussianBlur(on.astype(float),(0,0),N*.05),.05);t=(f/np.maximum(l,.02))*.38;f=f*(1-tone)+t.clip(0,1)*tone;f=np.where(on,np.maximum(f,.04),0)
    f[cut]=0;V.append(((f*255).clip(0,255).astype('u1'),ok|cut,P,B))
A=V[0][3];cv2.imwrite('/tmp/hv.jpg',np.hstack([cv2.resize(v[0],(640,640),interpolation=cv2.INTER_AREA) for v in V]))
np.savez(A_[1],im=np.stack([np.repeat(v[0][...,None],3,-1) for v in V]),ok=np.stack([v[1] for v in V]),P=np.stack([v[2] for v in V]),A=A,centre=cen,side=L,w=np.ones(len(V)))
