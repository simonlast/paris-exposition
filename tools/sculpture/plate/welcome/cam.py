import numpy as np,cv2
from scipy.optimize import minimize
def proj(p,v):  # el, distance, focal px, shift
    el,d,f,cx,cy=p;c,s=np.cos(el),np.sin(el);y=v[:,1]*c-v[:,2]*s;z=v[:,1]*s+v[:,2]*c;w=d-z;return np.c_[cx+f*d*v[:,0]/w,cy-f*d*y/w]
if __name__=='__main__':
    import fast_simplification as fs
    q=np.load('cs.npz');v,f=fs.simplify(q['v'].astype('f4'),q['f'].astype('i4'),target_count=16000,agg=8);v=v.astype(float)
    m=(cv2.imread('cut.png',-1)[...,3]>128).astype('u1');h=cv2.resize(m,(768,768),interpolation=0)
    def sil(p):
        u=proj(p,v)/2;im=np.zeros_like(h)
        for t in u[f].round().astype(np.int32): cv2.fillConvexPoly(im,t,1)
        return im
    c=lambda p:1-(lambda i:(i&h).sum()/(i|h).sum())(sil(p));b=None
    for el in(0,-.15,.15):
        for d in (1.6,3):
            x0=np.array([el,d,1428,768,768.]);S=np.vstack([x0,x0+np.diag([.08,.6,60,15,15])]);o=minimize(c,x0,method='Nelder-Mead',options=dict(initial_simplex=S,maxiter=130));print(el,d,round(o.fun,4),o.x.round(3),flush=True);b=o if b is None or o.fun<b.fun else b
    np.save('cam.npy',b.x);i=cv2.resize(sil(b.x),(1536,1536),interpolation=0);a=cv2.imread('cut.png');a[...,2]=np.where(i>0,255,a[...,2]);cv2.polylines(a,[c_ for c_ in cv2.findContours(m,0,1)[0]],True,(0,255,0),2);cv2.imwrite('fit.jpg',a[:,350:1186])
